"""
EchoVoice - export the fine-tuned HuBERT checkpoint from the training notebook.

hubert_percept_final.py trains with load_best_model_at_end=True, so after
trainer.train() the best checkpoint is already loaded into trainer.model.
Paste the two lines below (before/after evaluation) so the ./asr-model folder
can be zipped/downloaded from Colab and pointed to by ECHOVOICE_MODEL_DIR when
deploying the backend (see Documentation/README_backend.md).
"""

trainer.save_model("./asr-model")          # weights + config
processor.save_pretrained("./asr-model")   # tokenizer / feature extractor