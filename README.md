<div align="center">

<img src="frontend/public/mark.svg" width="84" alt="RevokeAI logo">

# RevokeAI

**When permission changes, each sentence survives only if it still has an allowed source.**

[![Live demo](https://img.shields.io/badge/Live_demo-revokeai.onrender.com-0b6377)](https://revokeai.onrender.com)
[![AWS](https://img.shields.io/badge/AWS-Lightsail-1d5591)](https://revokeai.t2fy5qxg7vacp.eu-central-1.cs.amazonlightsail.com/)
[![Tests](https://github.com/Saurabh-1785/RevokeAI/actions/workflows/ci.yml/badge.svg)](https://github.com/Saurabh-1785/RevokeAI/actions/workflows/ci.yml)
![HackOrbit PS 02](https://img.shields.io/badge/HackOrbit-PS_02-ef8f74)

[**Try it live**](https://revokeai.onrender.com) · [**AWS deployment**](https://revokeai.t2fy5qxg7vacp.eu-central-1.cs.amazonlightsail.com/) · [Demo script](DEMO.md) · [Judge questions](JUDGES_QA.md) · [Technical guide](docs/TECHNICAL.md)

<a href="https://revokeai.onrender.com"><img src="results/screenshots/sign-in.png" alt="RevokeAI sign-in page with a ferry crossing a harbor at dawn"></a>

</div>

## The problem

A museum recorded Lina's interview. It became a transcript, captions, a Spanish audio tour and cached chatbot answers. Then she wrote:

> "Please take my story out of the public tour and chatbot, including translations. You can keep it for staff research."

Deleting the recording leaves the copies. Hiding her name leaves the story. Removing every document that used her interview also removes facts the museum can prove without her.

**RevokeAI tracks which source supports each sentence, for each audience.** When Lina withdraws, her private story leaves public answers, captions and audio. The ferry time stays, because a public timetable proves it.

## The same question, three times

*"Was there a ferry at six, and why did the crowd carry blue ribbons?"*

| What a visitor is told | Before | After Lina withdraws | After a newspaper is added |
|---|---|---|---|
| The ferry departed at 06:00. | ✅ Lina's interview | ✅ **Ferry timetable** | ✅ Ferry timetable |
| The crowd carried blue ribbons. | ✅ Lina's interview | ❌ No allowed source | ✅ **Harbor Gazette** |
| The ribbons commemorated the old ferry captain. | ✅ Lina's interview | ❌ No allowed source | ❌ Still private |

Staff can still ask about all of it in private research, as Lina allowed.

![The evidence graph after Lina withdraws, with the ferry departure now supported by the timetable](results/screenshots/withdrawal.png)

## Why not just filter by name?

We measured both obvious alternatives on the same archive, right after the withdrawal.

| Approach | Private facts still served | Public facts kept |
|---|:---:|:---:|
| Hide everything that names Lina | 11 of 13 | 5 of 5 |
| Remove every document she contributed to | 0 of 13 | 1 of 5 |
| **RevokeAI** | **0 of 13** | **5 of 5** |

The name filter fails because the captions, audio script and copied report repeat her story without naming her. The numbers cover this fictional archive. [Read the full report](results/BENCHMARK.md).

## Try it in two minutes

Open the **[live demo](https://revokeai.onrender.com)**. Pick a role and select **Sign in**. The password `123456` is already filled in. The free server sleeps when idle, so the first visit can take a minute.

The same app also runs on **[AWS Lightsail](https://revokeai.t2fy5qxg7vacp.eu-central-1.cs.amazonlightsail.com/)**, which has its own sign-in passwords.

1. **Administrator → Overview.** Follow **Lina's story** across the top of the page.
2. **Read consent letter → Read letter → Preview this change → Apply change.** Watch the ferry departure switch to the timetable.
3. **Public chat.** Ask about the morning at the pier and select a citation number to see its source.
4. **Overview → Add newspaper → Apply change**, then ask again. The ribbons return and the reason stays private.
5. **Before & after** shows every audience side by side. **Audit lab** runs the privacy checks.

Select **Reset demo** to start over. The demo is shared and holds only fictional records, so please don't add real information.

## What it does

| The challenge asks for | RevokeAI | Where |
|---|---|---|
| Act on Lina's request | Reads the letter, quotes the words behind each proposed change, and waits for a person to approve | Overview |
| A legitimate source for every answer | Rebuilds each answer from currently allowed evidence, with a source for each sentence | Public chat |
| Different rules for different audiences | Separate permissions for the public, staff research and classrooms | Public chat, Private research, Classroom |
| Translations and copies | Rebuilds the Spanish caption and audio tour. A copied report follows the permission of its original | Public exhibit, Artifacts |
| A comparison before and after | Replays one question for four audiences at three stages | Before & after |
| A comparison with name filtering | Measures privacy and retained facts for three approaches | Benchmark |

<table>
  <tr>
    <td width="50%"><img src="results/screenshots/public-after.png" alt="Visitor answer after the withdrawal"><br><sub><b>Visitor answer.</b> Only the departure time remains.</sub></td>
    <td width="50%"><img src="results/screenshots/compare.png" alt="Answers compared before and after"><br><sub><b>Before & after.</b> What was kept, withdrawn and returned.</sub></td>
  </tr>
  <tr>
    <td><img src="results/screenshots/benchmark.png" alt="Comparison with name filtering"><br><sub><b>Benchmark.</b> Three approaches, same archive.</sub></td>
    <td><img src="results/screenshots/dark-withdrawal.png" alt="Evidence graph in the dark theme"><br><sub><b>Dark theme.</b> Follows the device setting.</sub></td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
  L[Speaker's letter] -->|proposed change| P{Admin previews<br/>and applies}
  P --> G[Evidence graph]
  S[Interviews, timetable,<br/>newspaper, copies] --> G
  G --> V1[Public view]
  G --> V2[Classroom view]
  G --> V3[Research view]
  V1 & V2 & V3 --> R[Answer builder]
  Q[Question] --> R
  M[Optional AI model] -.->|picks or orders<br/>allowed public facts| R
  R --> C[Recheck permissions] --> A[Answer with a source<br/>for each sentence]
```

1. **Evidence graph.** Each fact lists the sources that can prove it. One allowed proof is enough to keep it.
2. **Views per audience.** The server picks the view from the signed-in role before it searches for an answer.
3. **Targeted updates.** A change touches only the facts and outputs that depend on that source. Affected cached answers are cleared.
4. **A final check.** Permissions are checked again just before an answer is sent.

**Where is the AI?** The demo runs offline with approved facts and fixed wording. An optional model can read letters, match reworded questions and order facts. It only proposes or picks from approved facts, and the server writes the answer. We tested this with simulated model replies, not a live model.

**Built with** Python, FastAPI, SQLite, React 19, TypeScript, Vite, eSpeak NG, Docker, pytest and Playwright.

## Tested

| Check | Result |
|---|---|
| Backend tests | 100 passed |
| Privacy and accuracy audit | 40 of 40 at each of the three stages, 0 disclosures observed |
| Browser test in Chrome | Passed for all three roles, with 17 layouts checked at four screen widths |
| Graph update at 10,000 facts | 3.9 ms median, against 65.4 ms for a full recalculation, in memory |

GitHub Actions runs the backend and browser tests on every push. See the [measurements and their limits](docs/TECHNICAL.md#release-evidence).

## Run it yourself

You need Python 3.11 or newer and Node.js 22.12 or newer. No API key is required.

```bash
git clone https://github.com/Saurabh-1785/RevokeAI.git
cd RevokeAI
```

**Windows**

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start.ps1
```

**Linux or WSL**

```bash
bash scripts/start.sh
```

**Docker**

```bash
docker build -t revokeai .
docker run --rm -p 127.0.0.1:8000:8000 revokeai
```

Then open **http://127.0.0.1:8000**.

| Role | Username | Password | Can use |
|---|---|---|---|
| Administrator | `admin` | `123456` | Everything, including consent changes |
| Museum staff | `staff` | `123456` | Research, classroom and public exhibit |
| Public visitor | `visitor` | `123456` | Public chat and the public tour |

To host your own copy, use [Render's one-click deploy](https://render.com/deploy?repo=https://github.com/Saurabh-1785/RevokeAI). Set `REVOKE_ADMIN_PASSWORD`, `REVOKE_STAFF_PASSWORD` and `REVOKE_VISITOR_PASSWORD` if it should not be open to everyone.

## What it doesn't do

- It controls what this application shows. It doesn't retrain a model or make one forget.
- It can't recall screenshots, downloads or audio someone already heard.
- Withdrawn records stay in the archive for the audiences that are still allowed.
- Passing our checks doesn't prove that no disclosure is possible.
- All people, statements and records are fictional.

## Read more

| Document | What's inside |
|---|---|
| [Technical guide](docs/TECHNICAL.md) | Architecture, imports, optional AI, API and testing |
| [Demo script](DEMO.md) | The two-minute walkthrough |
| [Judge questions](JUDGES_QA.md) | Short answers to likely questions |
| [Benchmark report](results/BENCHMARK.md) | Full measurements and method |
| [Final audit](FINAL_AUDIT.md) | Review of an earlier build, with its findings |

## Team

[Saurabh-1785](https://github.com/Saurabh-1785) and [Hridanshu4004](https://github.com/Hridanshu4004), for HackOrbit PS 02, *The interview that lived on*.
