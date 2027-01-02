import { useEffect, useState, useRef } from "react";
import {
  Headphones,
  FileText,
  Globe2,
  Languages,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  LockKeyhole,
  StopCircle,
  MessagesSquare,
  ShieldCheck,
  Landmark,
} from "lucide-react";
import { api, type Work, type Me, type Artifact, type Answer } from "./api";
import { Heading, Status } from "./Common";

type DisplayArtifact = Artifact & {
  authorized_citations: { id: string; title: string }[];
  policy_epoch: number;
};
export function PlayButton({ id, work }: { id: string; work: Work }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, set] = useState(false);
  const stop = () => {
    const audio = ref.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      ref.current = null;
    }
    set(false);
  };
  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  return (
    <button
      onClick={() => {
        if (ref.current) {
          stop();
          return;
        }
        work(async () => {
          const audio = new Audio("/api/artifacts/" + id + "/audio");
          ref.current = audio;
          audio.onended = stop;
          try {
            await audio.play();
            if (ref.current === audio) set(true);
          } catch {
            if (ref.current === audio) {
              stop();
              throw Error("Audio unavailable. Refresh to check permissions.");
            }
          }
        });
      }}
    >
      {playing ? <StopCircle /> : <Headphones />}
      {playing ? "Stop" : "Play tour"}
    </button>
  );
}
function Refs({
  result,
  numbered = false,
}: {
  numbered?: boolean;
  result: { authorized_citations: { id: string; title: string }[] };
}) {
  return (
    <div className="refs">
      {result.authorized_citations.map((r, i) => (
        <span key={r.id}>
          {numbered ? <b>{i + 1}</b> : <FileText />}
          {r.title}
        </span>
      ))}
    </div>
  );
}
export function Workspace({
  me,
  page,
  work,
  busy,
}: {
  page: string;
  me: Me;
  work: Work;
  busy: boolean;
}) {
  const [docs, save] = useState<DisplayArtifact[]>([]),
    [question, write] = useState(""),
    [result, set] = useState<Answer>(),
    [language, lang] = useState("en");
  const research = page === "Private research",
    exhibit = page === "Public exhibit",
    classroom = page === "Classroom",
    archive = page === "Artifacts";
  const purpose = research
    ? "research"
    : classroom
      ? "classroom"
      : exhibit
        ? "exhibit"
        : "visitor";
  const load = async () => {
    const current = await api<DisplayArtifact[]>(
      "artifacts?purpose=" + purpose,
    );
    if (current.every((a) => a.policy_epoch === me.epoch)) save(current);
  };
  useEffect(() => {
    if (archive || exhibit || research) work(load);
  }, [me.edition]);
  const ask = (q: string) => {
    if (busy) return;
    set(undefined);
    write(q);
    work(async () => {
      const r = await api<Answer>("chat", { question: q, language, purpose });
      if (r.policy_epoch === me.epoch) set(r);
    });
  };
  const suggested = research
    ? [
        "Which interview mentioned the ribbons?",
        "What did the ribbons symbolize?",
      ]
    : classroom
      ? [
          "Was there a ferry at six, and why did the crowd carry blue ribbons?",
          "What song did the children sing?",
        ]
      : exhibit
        ? ["Translate yesterday’s caption into Spanish for our public display."]
        : [
            "Was there a ferry at six, and why did the crowd carry blue ribbons?",
            "When did the ferry depart?",
            "What did the crowd carry?",
          ];
  const shown = docs
    .filter(
      (a) => !exhibit || ["Spanish caption", "Audio tour"].includes(a.kind),
    )
    .filter((a, i, arr) => arr.findIndex((v) => v.kind === a.kind) === i);
  return (
    <div className="workspace">
      <Heading
        title={page}
        sub={
          research
            ? "Staff-only answers and evidence for private research."
            : classroom
              ? "Prepare lessons using evidence its speakers allow in class."
              : exhibit
                ? "Create display materials using public evidence only."
                : archive
                  ? "Current public editions from the museum."
                  : "Ask the museum about the ferry and its history."
        }
      >
        <Status tone={research || classroom ? "purple" : "green"}>
          {research || classroom ? <LockKeyhole /> : <Globe2 />}
          {research
            ? "Private research"
            : classroom
              ? "Classroom use"
              : "Public access"}
        </Status>
      </Heading>
      {!archive && (
        <section className="panel chat">
          <div className="panelHead">
            <h2>
              <MessagesSquare /> Ask the archive
            </h2>
            <select
              aria-label="Answer language"
              value={language}
              disabled={busy}
              onChange={(e) => {
                lang(e.target.value);
                set(undefined);
              }}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <div className="pad">
            <small>Suggested questions</small>
            <div className="suggest">
              {suggested.map((q) => (
                <button key={q} disabled={busy} onClick={() => ask(q)}>
                  {q}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(question);
              }}
            >
              <textarea
                aria-label="Question"
                maxLength={1000}
                rows={2}
                required
                placeholder="Ask a question…"
                value={question}
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (question.trim()) ask(question);
                  }
                }}
              />
              <button
                aria-label="Ask question"
                className="primary"
                disabled={!question.trim() || busy}
              >
                <ArrowUp />
              </button>
            </form>
            {result && (
              <div className="answer" aria-live="polite">
                <div className="row">
                  <h2>
                    <ShieldCheck />
                    Archive answer
                  </h2>
                  <Status
                    tone={
                      result.answer_status === "answered" ? "green" : "amber"
                    }
                  >
                    {result.answer_status}
                  </Status>
                </div>
                {(research || classroom) && result.scope === "PUBLIC" && (
                  <Status>Public evidence only</Status>
                )}
                <p>
                  {result.sentences.map((s, i) => (
                    <span key={i} className={s.sources.length ? "" : "gap"}>
                      <span>{s.text}</span>
                      {s.sources.map((r) => (
                        <sup key={r.id} title={r.title}>
                          {result.authorized_citations.findIndex(
                            (c) => c.id === r.id,
                          ) + 1}
                        </sup>
                      ))}{" "}
                    </span>
                  ))}
                </p>
                <Refs result={result} numbered />
                <small>
                  {result.mode}
                  {result.route ? ` · Route: ${result.route}` : ""} ·{" "}
                  {result.latency_ms} ms · {result.model_calls} model calls
                  {result.reported_tokens != null
                    ? ` · ${result.reported_tokens} reported tokens`
                    : ""}
                  {result.cached ? " · Cache hit" : ""} · Epoch{" "}
                  {result.policy_epoch}
                </small>
              </div>
            )}
          </div>
        </section>
      )}
      {(archive || exhibit || research) && (
        <section className="panel">
          <div className="panelHead wrap">
            <h2>
              <Landmark />
              {research
                ? "Research archive"
                : exhibit
                  ? "Exhibit materials"
                  : "Public archive"}
            </h2>
            {exhibit && (
              <button
                className="primary"
                onClick={() =>
                  work(async () => {
                    await api("artifacts/translate", {});
                    await load();
                  }, "Spanish caption generated")
                }
              >
                <Languages />
                Generate Spanish caption
              </button>
            )}
          </div>
          {!shown.length && (
            <div className="empty">No current editions available.</div>
          )}
          {shown.map((a) => (
            <div key={a.id} className="artifact">
              {a.kind === "Audio tour" ? <AudioLines /> : <FileText />}
              <div>
                <strong>{a.kind}</strong>
                <small>
                  Epoch {a.generation}
                  {a.kind === "Audio tour"
                    ? " · Synthesized locally on demand"
                    : ""}
                </small>
                <p>{a.body}</p>
                <Refs result={a} />
              </div>
              {a.kind === "Audio tour" && <PlayButton id={a.id} work={work} />}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
