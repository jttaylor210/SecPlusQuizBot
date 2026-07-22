# SY0-701 objective coverage

Exam: **SY0-701** (objectives v5.0)

Unofficial study mapping for Black IT Academy. Objective titles follow the public CompTIA outline; topic hints are short paraphrases for authors — not a full redistribution of CompTIA materials. Always verify against the official PDF.

Source: [Official CompTIA objectives PDF](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/0f9b974d3b1837fe85ab8e6553f4d623/CompTIA-Security-Plus-SY0-701-Exam-Objectives.pdf)

Generated: 2026-07-22
Questions in bank: **110**

## 1.0 General Security Concepts (12%)

| ID | Title | Questions |
|----|-------|----------:|
| 1.1 | Compare and contrast various types of security controls | 6 |
| 1.2 | Summarize fundamental security concepts | 12 |
| 1.3 | Explain the importance of change management processes and the impact to security | 1 |
| 1.4 | Explain the importance of using appropriate cryptographic solutions | 6 |

## 2.0 Threats, Vulnerabilities, and Mitigations (22%)

| ID | Title | Questions |
|----|-------|----------:|
| 2.1 | Compare and contrast common threat actors and motivations | 5 |
| 2.2 | Explain common threat vectors and attack surfaces | 6 |
| 2.3 | Explain various types of vulnerabilities | 8 |
| 2.4 | Given a scenario, analyze indicators of malicious activity | 7 |
| 2.5 | Explain the purpose of mitigation techniques used to secure the enterprise | 4 |

## 3.0 Security Architecture (18%)

| ID | Title | Questions |
|----|-------|----------:|
| 3.1 | Compare and contrast security implications of different architecture models | 2 |
| 3.2 | Given a scenario, apply security principles to secure enterprise infrastructure | 7 |
| 3.3 | Compare and contrast concepts and strategies to protect data | 4 |
| 3.4 | Explain the importance of resilience and recovery in security architecture | 4 |

## 4.0 Security Operations (28%)

| ID | Title | Questions |
|----|-------|----------:|
| 4.1 | Given a scenario, apply common security techniques to computing resources | 1 |
| 4.2 | Explain the security implications of proper hardware, software, and data asset management | 1 |
| 4.3 | Explain various activities associated with vulnerability management | 1 |
| 4.4 | Explain security alerting and monitoring concepts and tools | 2 |
| 4.5 | Given a scenario, modify enterprise capabilities to enhance security | 4 |
| 4.6 | Given a scenario, implement and maintain identity and access management | 5 |
| 4.7 | Explain the importance of automation and orchestration related to secure operations | 1 |
| 4.8 | Explain appropriate incident response activities | 8 |
| 4.9 | Given a scenario, use data sources to support an investigation | 1 |

## 5.0 Security Program Management and Oversight (20%)

| ID | Title | Questions |
|----|-------|----------:|
| 5.1 | Summarize elements of effective security governance | 2 |
| 5.2 | Explain elements of the risk management process | 3 |
| 5.3 | Explain the processes associated with third-party risk assessment and management | 3 |
| 5.4 | Summarize elements of effective security compliance | 2 |
| 5.5 | Explain types and purposes of audits and assessments | 2 |
| 5.6 | Given a scenario, implement security awareness practices | 2 |

## Summary

- Objectives with ≥1 question: **28/28**
- Uncovered: _none_

## How mentors use this

1. Pick an uncovered or thinly covered objective ID.
2. Skim topic hints in `data/objectives.json`.
3. Add a scenario question to `data/questions.json` with matching `objectiveId`.
4. Run `npm run coverage` and `npm run check-bank`.
