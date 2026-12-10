"""Torch-free HuBERT-CTC inference for EchoVoice.

Why this exists
---------------
The fine-tuned checkpoint is a standard ``HubertForCTC`` model, so it would
normally run through ``torch`` + ``transformers``. On this machine, though,
Windows Smart App Control blocks ``torch_python.dll`` (WinError 4551) because
the PyTorch wheels ship unsigned native libraries. ``onnxruntime`` is allowed
(Microsoft-signed), but no ONNX export of the checkpoint exists and exporting
one requires torch in the first place -- a chicken-and-egg problem.

This module implements the *inference* forward pass of ``HubertForCTC`` in
NumPy, reading the weights straight from ``model.safetensors``. The maths is a
direct transcription of ``transformers.models.hubert.modeling_hubert`` with
``do_stable_layer_norm=True`` (pre-norm encoder), so results match the torch
model. It is only ever imported when the torch path is unavailable.

The public surface is small::

    engine = HubertCTCNumpy(model_dir)
    text = engine.transcribe(waveform_float32_16k)

Nothing here trains, computes gradients, or needs GPU support.
"""

from __future__ import annotations

import json
import os
from typing import Dict, List

import numpy as np
from scipy.special import erf

try:  # safetensors ships a tiny Rust extension but is allowed by SAC
    from safetensors.numpy import load_file as _load_safetensors
except Exception:  # pragma: no cover
    _load_safetensors = None


GELU_SQRT_2 = float(np.sqrt(2.0))


def gelu(x: np.ndarray) -> np.ndarray:
    """Exact (erf-based) GELU, matching ``torch.nn.functional.gelu`` default."""
    return (0.5 * x * (1.0 + erf(x / GELU_SQRT_2))).astype(np.float32, copy=False)


def layer_norm(x: np.ndarray, weight: np.ndarray, bias: np.ndarray, eps: float) -> np.ndarray:
    """LayerNorm over the last axis (torch uses biased variance)."""
    mean = x.mean(axis=-1, keepdims=True)
    var = x.var(axis=-1, keepdims=True)
    return ((x - mean) / np.sqrt(var + eps) * weight + bias).astype(np.float32, copy=False)


def conv1d(
    x: np.ndarray,
    weight: np.ndarray,
    bias: np.ndarray | None,
    stride: int = 1,
    padding: int = 0,
    groups: int = 1,
) -> np.ndarray:
    """1-D convolution for ``x`` shaped (batch, channels, time)."""
    if padding:
        x = np.pad(x, ((0, 0), (0, 0), (padding, padding)))

    batch, in_channels, length = x.shape
    out_channels, in_per_group, kernel = weight.shape
    if in_per_group * groups != in_channels:
        raise ValueError("conv1d: channel/group mismatch")

    out_len = (length - kernel) // stride + 1
    if out_len <= 0:
        raise ValueError("conv1d: input shorter than kernel")

    # (batch, in_channels, out_len, kernel)
    windows = np.lib.stride_tricks.sliding_window_view(x, kernel, axis=2)[:, :, ::stride, :]

    if groups == 1:
        out = np.einsum("bclk,ock->bol", windows, weight, optimize=True)
    else:
        out_per_group = out_channels // groups
        win_g = windows.reshape(batch, groups, in_per_group, out_len, kernel)
        w_g = weight.reshape(groups, out_per_group, in_per_group, kernel)
        out = np.einsum("bgclk,gock->bgol", win_g, w_g, optimize=True)
        out = out.reshape(batch, out_channels, out_len)

    if bias is not None:
        out = out + bias[None, :, None]
    return out.astype(np.float32, copy=False)


class HubertCTCNumpy:
    """NumPy re-implementation of the ``HubertForCTC`` forward pass."""

    def __init__(self, model_dir: str):
        if _load_safetensors is None:
            raise RuntimeError("safetensors is not installed")

        self.model_dir = model_dir
        with open(os.path.join(model_dir, "config.json"), "r", encoding="utf-8") as fh:
            self.config = json.load(fh)
        with open(os.path.join(model_dir, "vocab.json"), "r", encoding="utf-8") as fh:
            self.vocab: Dict[str, int] = json.load(fh)

        weights = _load_safetensors(os.path.join(model_dir, "model.safetensors"))
        self.w = {k: v.astype(np.float32, copy=False) for k, v in weights.items()}

        cfg = self.config
        self.hidden = int(cfg["hidden_size"])
        self.heads = int(cfg["num_attention_heads"])
        self.head_dim = self.hidden // self.heads
        self.scale = float(self.head_dim) ** -0.5
        self.num_layers = int(cfg["num_hidden_layers"])
        self.layer_norm_eps = float(cfg.get("layer_norm_eps", 1e-5))
        self.conv_kernel = list(cfg["conv_kernel"])
        self.conv_stride = list(cfg["conv_stride"])
        self.pos_kernel = int(cfg["num_conv_pos_embeddings"])
        self.pos_groups = int(cfg["num_conv_pos_embedding_groups"])
        self.stable_ln = bool(cfg.get("do_stable_layer_norm", False))
        self.blank_id = int(cfg.get("pad_token_id", 0))

        self._id_to_token = {idx: tok for tok, idx in self.vocab.items()}
        self._special_ids = {idx for tok, idx in self.vocab.items() if tok.startswith("<")}

        # Positional-conv weight normalisation (nn.utils.weight_norm, dim=2).
        # weight_norm computes ||v|| over every dim except `dim` (the kernel
        # axis here), so weight_g has shape (1, 1, kernel) and w = g * v / ||v||.
        g = self.w["hubert.encoder.pos_conv_embed.conv.weight_g"]
        v = self.w["hubert.encoder.pos_conv_embed.conv.weight_v"]
        v_norm = np.sqrt(np.sum(v * v, axis=(0, 1), keepdims=True))
        self.pos_weight = (g * v / (v_norm + 1e-12)).astype(np.float32)
        self.pos_bias = self.w["hubert.encoder.pos_conv_embed.conv.bias"]

    # -- feature extractor -------------------------------------------------
    def _feature_extractor(self, x: np.ndarray) -> np.ndarray:
        # x: (1, time) -> (1, 1, time)
        h = x[:, None, :]
        for i in range(len(self.conv_kernel)):
            pre = f"hubert.feature_extractor.conv_layers.{i}"
            h = conv1d(
                h,
                self.w[pre + ".conv.weight"],
                self.w.get(pre + ".conv.bias"),
                stride=self.conv_stride[i],
                groups=1,
            )
            h = np.transpose(h, (0, 2, 1))
            h = layer_norm(h, self.w[pre + ".layer_norm.weight"], self.w[pre + ".layer_norm.bias"], 1e-5)
            h = np.transpose(h, (0, 2, 1))
            h = gelu(h)
        return h  # (1, 512, frames)

    # -- positional conv ---------------------------------------------------
    def _pos_conv(self, h: np.ndarray) -> np.ndarray:
        # h: (1, frames, hidden)
        x = np.transpose(h, (0, 2, 1))
        y = conv1d(
            x,
            self.pos_weight,
            self.pos_bias,
            stride=1,
            padding=self.pos_kernel // 2,
            groups=self.pos_groups,
        )
        if self.pos_kernel % 2 == 0:  # HubertSamePadLayer removes one trailing frame
            y = y[:, :, :-1]
        y = gelu(y)
        return np.transpose(y, (0, 2, 1))

    # -- one encoder layer (pre-norm / stable variant) ---------------------
    def _encoder_layer(self, h: np.ndarray, i: int) -> np.ndarray:
        pre = f"hubert.encoder.layers.{i}"
        x = layer_norm(
            h,
            self.w[pre + ".layer_norm.weight"],
            self.w[pre + ".layer_norm.bias"],
            self.layer_norm_eps,
        )

        # attention: q/k/v projections, reshape to heads
        q = x @ self.w[pre + ".attention.q_proj.weight"].T + self.w[pre + ".attention.q_proj.bias"]
        k = x @ self.w[pre + ".attention.k_proj.weight"].T + self.w[pre + ".attention.k_proj.bias"]
        v = x @ self.w[pre + ".attention.v_proj.weight"].T + self.w[pre + ".attention.v_proj.bias"]

        t = h.shape[1]
        q = q.reshape(t, self.heads, self.head_dim).transpose(1, 0, 2)
        k = k.reshape(t, self.heads, self.head_dim).transpose(1, 0, 2)
        v = v.reshape(t, self.heads, self.head_dim).transpose(1, 0, 2)

        scores = np.matmul(q, np.transpose(k, (0, 2, 1))) * self.scale
        scores -= scores.max(axis=-1, keepdims=True)
        probs = np.exp(scores)
        probs /= probs.sum(axis=-1, keepdims=True)

        ctx = np.matmul(probs, v).transpose(1, 0, 2).reshape(t, self.hidden)
        attn = ctx @ self.w[pre + ".attention.out_proj.weight"].T + self.w[pre + ".attention.out_proj.bias"]

        h = h + attn[None, :, :]

        # feed-forward with its own pre-norm
        ff = layer_norm(
            h,
            self.w[pre + ".final_layer_norm.weight"],
            self.w[pre + ".final_layer_norm.bias"],
            self.layer_norm_eps,
        )
        ff = ff @ self.w[pre + ".feed_forward.intermediate_dense.weight"].T + self.w[
            pre + ".feed_forward.intermediate_dense.bias"
        ]
        ff = gelu(ff)
        ff = ff @ self.w[pre + ".feed_forward.output_dense.weight"].T + self.w[
            pre + ".feed_forward.output_dense.bias"
        ]
        return (h + ff).astype(np.float32, copy=False)

    # -- public API --------------------------------------------------------
    def logits(self, waveform: np.ndarray) -> np.ndarray:
        """Return per-frame logits shaped (frames, vocab)."""
        x = np.asarray(waveform, dtype=np.float32).reshape(-1)
        if x.size == 0:
            return np.zeros((0, len(self.vocab)), dtype=np.float32)

        # zero_mean_unit_var_norm (Wav2Vec2FeatureExtractor, do_normalize=True)
        x = (x - x.mean()) / np.sqrt(x.var() + 1e-7)
        x = x[None, :].astype(np.float32)

        feats = self._feature_extractor(x)          # (1, 512, frames)
        feats = np.transpose(feats, (0, 2, 1))      # (1, frames, 512)
        h = layer_norm(
            feats,
            self.w["hubert.feature_projection.layer_norm.weight"],
            self.w["hubert.feature_projection.layer_norm.bias"],
            self.layer_norm_eps,
        )
        h = h @ self.w["hubert.feature_projection.projection.weight"].T + self.w[
            "hubert.feature_projection.projection.bias"
        ]

        h = h + self._pos_conv(h)

        for i in range(self.num_layers):
            h = self._encoder_layer(h, i)

        h = layer_norm(
            h,
            self.w["hubert.encoder.layer_norm.weight"],
            self.w["hubert.encoder.layer_norm.bias"],
            self.layer_norm_eps,
        )
        h = h[0]
        return (h @ self.w["lm_head.weight"].T + self.w["lm_head.bias"]).astype(np.float32)

    def decode_ids(self, ids: List[int]) -> str:
        """CTC-decode token ids the way ``Wav2Vec2CTCTokenizer`` does."""
        tokens = [self._id_to_token.get(i, "") for i in ids if i not in self._special_ids]
        grouped: List[str] = []
        for tok in tokens:
            if not grouped or grouped[-1] != tok:
                grouped.append(tok)
        return "".join(grouped).replace("|", " ").strip().lower()

    def transcribe(self, waveform: np.ndarray) -> str:
        logits = self.logits(waveform)
        if logits.size == 0:
            return ""
        return self.decode_ids(np.argmax(logits, axis=-1).tolist())
