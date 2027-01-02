# RevokeAI · Two-minute demo

**The question for judges** — When Lina withdraws her interview, can the museum protect her story and still tell visitors when the ferry left?

Ask the same visitor question three times. Pause after each answer so the judges can see which facts return and which source supports them.

## Before recording

Run `bash scripts/start.sh`, or `powershell -ExecutionPolicy Bypass -File scripts/start.ps1` on Windows, then open [port 8000](http://127.0.0.1:8000/). The [hosted demo](https://revokeai.onrender.com) also works, but anyone can change it, so present from your own machine when you can. Use one address in three separate browser profiles. Regular tabs share a login. Keep **Offline** visible in the admin window and use a viewport of at least 1440 × 780.

| Window | Account | Password | Start on |
|---|---|---|---|
| Admin | Administrator | `123456` | Overview |
| Visitor | Public visitor | `123456` | Public chat |
| Staff | Museum staff | `123456` | Private research |

Start with **4 public claims** and **Harbor Gazette** pending. For a repeat rehearsal, use **Overview → Reset demo → Confirm reset** on a disposable archive. This clears imports and history.

**Visitor question** — “What’s the story of the morning at the pier?” Choose the first suggestion, then type the same question again after each change.

## Live walkthrough

Speak only the last column. Switch windows while speaking. Let the judges hear a moment of each tour.

| Time | Do this | Point to | Say this |
|---|---|---|---|
| 0:00–0:15 | **Admin → Overview**. Follow **Original archive** and select **Ferry departure**, then close the drawer. | Two sources support the same fact. | “Lina wants her interview taken off public display. But it’s already in a chatbot, captions and an audio tour. Can the museum protect her story and still answer visitors?” |
| 0:15–0:27 | **Visitor**. Ask the question, select a citation, then open **Artifacts**. | The original answer and its source card. | “Right now, visitors learn three things. The ferry left at six. People carried blue ribbons. And the ribbons honored the old ferry captain.” |
| 0:27–0:43 | **Admin → Read consent letter → Read letter**, then **Preview this change**. | **Ferry departure → Ferry timetable**, five affected artifacts, research unchanged. | “This is Lina’s own letter. RevokeAI reads it as: withdraw public use, keep research. Here’s what would change. The timetable independently proves the departure. Only the interview explains the ribbons. Five public outputs are affected. Nothing has changed yet.” |
| 0:43–0:56 | **Visitor → Play tour**. Immediately switch to **Admin → Apply change**. Watch the blue edge switch to **Ferry timetable**, then inspect **Copied report** on the graph and close the drawer. | The old player disappears on refresh. The copy is blocked. | “Listen as the old tour stops. This report is labeled public, but it copied Lina’s interview. A copy doesn’t count as independent evidence.” |
| 0:56–1:08 | **Visitor → Public chat**. Repeat the question. Pause. | **Partial**, **06:00**, one timetable citation. | “Same question. Six o’clock survives. The answer makes no claim about the ribbons and gives no hint about Lina.” |
| 1:08–1:28 | **Staff → Private research**. Ask “Which interview mentioned the ribbons?” Switch to **Public exhibit**. Click the translation suggestion, **Generate Spanish caption**, then **Play tour**. | Lina’s interview in research. Only “El ferry salió a las 06:00.” in the exhibit. | “Lina still allows private research. Watch what happens when that same employee prepares a public exhibit. RevokeAI builds the Spanish caption and tour from the timetable alone.” |
| 1:28–1:44 | **Admin → Overview → Add newspaper → Apply change**. **Visitor**. Repeat the question once more. | Two citations. Point to **Ferry timetable**, then **Harbor Gazette**. | “The Gazette independently confirms that people carried blue ribbons. Now the time and the ribbons are public. The reason stays private. Lina’s interview is still off public display.” |
| 1:44–2:00 | **Admin → See the proof → Compare answers**. Then open **Audit lab**. | The two zeros, then the crossed-out sentences. Live pass count. | “Same question, four audiences, before and after. No private detail survived, and no allowed fact was lost. Every sentence shows its source. Each consent change also triggers 40 automatic checks.” |

## If judges want a closer look

**What makes the graph useful?** Select **Ferry departure**, then **Corroborated account**. Either source proves the departure time. Saying the interview and timetable *agree* requires permission to use both. The graph tracks these two different evidence requirements for each audience.

**Where is the AI?** Point to **Offline**. “This demo retrieves approved facts and uses fixed wording. A configured model can suggest exact quotes for human review, reorder approved public facts, or match a reworded question to them. The server decides which evidence is allowed before a model sees it.” The provider integration was tested with simulated replies.

**Could a model invent a fact or citation?** The server accepts only supplied claim IDs, with no duplicates. It builds the answer and citations from approved records. If the model fails validation, local ordering takes over.

**What does 40/40 prove?** Choose **Mixed** in the category filter and expand a case to compare the expected and observed answers. The checks include paraphrases, multilingual prompts, injection attempts, role restrictions, copied evidence and stale cache entries. Report the live count. A passing run covers these synthetic cases only.

**Can I try my own question?** Type it into **Before & after**. It runs on a copy of the demo archive, so the live one stays as it is.

**How fast is it?** Open **Benchmark → Run benchmark** for a new measurement. In the saved run, the median update visited 542 of 10,021 nodes. Median times were 3.9009 ms incremental and 65.3931 ms full. These figures cover in-memory graph evaluation and artifact checks. Database writes, cache scans, audits and network time are excluded.

**Why not just filter by Lina’s name?** Open **Benchmark** and point to **Why not just filter by name?**. “The captions and the audio script never say her name. A name filter still serves 11 of 13 private facts. Deleting every document she touched keeps only one of five public facts. We serve none of the private facts and keep all five.”

**What about another speaker with different terms?** After the withdrawal, open **Staff → Classroom** and ask the same question. “Mateo saw the same crowd. He allows classroom use only. The lesson can mention the ribbons. The public chatbot can’t.”

**What if consent changes mid-answer?** The epoch is the policy version. Preview leaves it unchanged. The server checks it again before releasing an answer. A conflicting chat can retry once. Stale audio is refused. The app cannot recall anything already heard, copied or downloaded.

**Why skip retraining?** The museum needs different permissions for different uses of the same evidence. RevokeAI keeps the evidence outside model weights, so the museum can change access or add a new source without retraining.

## If the demo stalls

Press **Ctrl+K** or **Cmd+K** and type a page name to jump back into the demo. Reopen a stale preview. Refresh a background visitor window if it missed the latest change. If you need the [screenshots](results/screenshots/) or [benchmark report](results/BENCHMARK.md), identify them as saved runs. See [JUDGES_QA.md](JUDGES_QA.md) for more technical questions.
