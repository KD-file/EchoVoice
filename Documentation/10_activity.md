# Activity Diagram — EchoVoice (Practice Flow)

![Activity Diagram](activity_diagram.svg)

A parent or guardian assists the child throughout the practice session.

```mermaid
flowchart TD
    A[Start] --> B[Log in]
    B --> C[Home screen]
    C --> D[Select category]
    D --> E[Select word]
    E --> F[Hear word]
    F --> G[Try speaking]
    G --> H[Record audio]
    H --> I[Transcribe via ASR model]
    I --> J[Compute WER / PER / accuracy]
    J --> K[Save attempt to history]
    K --> L[Show feedback & stars]
    L --> M{Practice again?}
    M -- Yes --> E
    M -- No --> N[View reports / history]
    N --> O[End]
```

## Description

1. The user logs in and reaches the Home screen.
2. A category and word are selected.
3. The user listens to the word, then attempts to speak it.
4. Audio is recorded and transcribed by the ASR model.
5. WER, PER, and accuracy are computed and the attempt is saved.
6. Feedback and stars are shown.
7. The user may practice again or view reports/history.