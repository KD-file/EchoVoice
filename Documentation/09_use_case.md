# Use Case Diagram — EchoVoice

![Use Case Diagram](use_case_diagram.svg)

A parent or guardian assists the child throughout the practice session.

```mermaid
flowchart LR
    actor_child((Child))
    actor_slp((SLP / Clinician))
    actor_parent((Parent / Guardian))

    subgraph EchoVoice System
        uc1((Log in / Sign up))
        uc2((Select category and word))
        uc3((Practice word (Hear / Try)))
        uc4((View feedback & stars))
        uc5((View session history))
        uc6((View reports))
        uc7((Export CSV / PDF))
        uc8((Edit profile))
        uc9((Manage settings))
    end

    actor_child --> uc2
    actor_child --> uc3
    actor_child --> uc4
    actor_child --> uc5
    actor_parent --> uc1
    actor_parent --> uc6
    actor_parent --> uc7
    actor_parent --> uc8
    actor_slp --> uc6
    actor_slp --> uc7
    actor_child --> uc9
```

## Use Cases

- **UC1 Log in / Sign up**: Authenticate or create an account.
- **UC2 Select category and word**: Choose a category and a target word.
- **UC3 Practice word (Hear / Try)**: Listen to the word and attempt pronunciation.
- **UC4 View feedback & stars**: See accuracy, stars, and encouragement.
- **UC5 View session history**: Review past attempts.
- **UC6 View reports**: Summary, daily, weekly, and clinician reports.
- **UC7 Export CSV / PDF**: Download session data and reports.
- **UC8 Edit profile**: Update name, age, gender, birthdate.
- **UC9 Manage settings**: Toggle music and sound.