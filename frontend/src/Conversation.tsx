import { useEffect, useLayoutEffect, useRef, useState, useId } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Landmark,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { api, type Answer, type Me, type Work } from "./api";
import { Status } from "./Common";
import { Harbor } from "./Brand";
export function Refs({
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

const suggestions = {
  visitor: [
    "What’s the story of the morning at the pier?",
    "When did the ferry depart?",
    "Summarize the exhibit in Spanish.",
  ],
  research: [
    "Which interview mentioned the ribbons?",
    "What did the ribbons symbolize?",
  ],
  classroom: [
    "Was there a ferry at six, and why did the crowd carry blue ribbons?",
    "What song did the children sing?",
  ],
  exhibit: [
    "Translate yesterday’s caption into Spanish for our public display.",
  ],
};

function Citation({
  title,
  text,
  number,
}: {
  title: string;
  text: string;
  number: number;
}) {
  const [open, show] = useState(false);
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const box = anchor.current!,
      tip = card.current!;
    const position = () => {
      const rect = box.getBoundingClientRect();
      const left = Math.min(
        innerWidth - tip.offsetWidth - 14,
        Math.max(14, rect.left - tip.offsetWidth / 2),
      );
      tip.style.left = left - rect.left + "px";
      tip.style.top =
        (rect.top > tip.offsetHeight + 16 ? -tip.offsetHeight : rect.height) +
        "px";
    };
    position();
    const outside = (e: Event) => {
      if (!box.contains(e.target as Node)) show(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open]);
  return (
    <span
      ref={anchor}
      className="citation"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") show(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") show(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        aria-label={`Source ${number}, ${title}`}
        onFocus={() => show(true)}
        onBlur={() => show(false)}
        onClick={() => show(true)}
      >
        {number}
      </button>
      {open && (
        <span ref={card} className="sourceCard" role="tooltip" id={id}>
          <b>
            <FileText />
            {title}
          </b>
          {text}
        </span>
      )}
    </span>
  );
}

function Response({ result, staff }: { result: Answer; staff: boolean }) {
  return (
    <div className="answer">
      <div className="row">
        <h2>
          <Landmark /> Maritime Museum
        </h2>
        {result.answer_status === "partial" && (
          <Status tone="amber">Partial answer</Status>
        )}
      </div>
      {staff && result.scope === "PUBLIC" && (
        <Status>Public evidence only</Status>
      )}
      <p>
        {result.sentences.map((s, i) => (
          <span className={s.sources.length ? "" : "gap"} key={i}>
            <span>{s.text}</span>
            {s.sources.map((r) => (
              <Citation
                key={r.id}
                title={r.title}
                text={s.text}
                number={
                  result.authorized_citations.findIndex((c) => c.id === r.id) +
                  1
                }
              />
            ))}{" "}
          </span>
        ))}
      </p>
      <Refs result={result} numbered />
      <small className="checked">
        <ShieldCheck />
        Checked against current permissions
      </small>
      {staff && (
        <details className="technical">
          <summary>Technical details</summary>
          <small>
            {result.mode} · Route {result.route ?? "—"} · {result.latency_ms} ms
            · {result.model_calls} model calls
            {result.reported_tokens != null &&
              ` · ${result.reported_tokens} reported tokens`}
            {result.cached && " · Cache hit"} · Epoch {result.policy_epoch}
          </small>
        </details>
      )}
    </div>
  );
}

type Props = {
  onEpoch: (epoch: number) => void;
  updated: boolean;
  me: Me;
  busy: boolean;
  work: Work;
  purpose: keyof typeof suggestions;
};
export function Conversation({
  onEpoch,
  updated,
  me,
  busy,
  work,
  purpose,
}: Props) {
  const [question, write] = useState(""),
    [language, lang] = useState("en"),
    [turns, save] = useState<{ label: string; answer: Answer }[]>([]),
    [pending, wait] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [turns]);
  const ask = (q: string) => {
    if (busy || pending || !q.trim()) return;
    // Never replay arbitrary prompts on a public surface. Even a question can contain a private detail.
    const label =
      suggestions[purpose].includes(q) ||
      purpose === "research" ||
      purpose === "classroom"
        ? q
        : "Your question";
    write("");
    wait(true);
    work(async () => {
      try {
        const answer = await api<Answer>("chat", {
          question: q,
          language,
          purpose,
        });
        if (answer.policy_epoch === me.epoch)
          save((last) => [...last, { label, answer }]);
        else onEpoch(answer.policy_epoch);
      } finally {
        wait(false);
      }
    });
  };
  return (
    <section className="conversation chat" aria-label="Ask the archive">
      {!turns.length &&
        !pending &&
        (updated ? (
          <p className="archiveUpdate" role="status">
            The archive was updated. Ask again for a current answer.
          </p>
        ) : (
          <div className="welcome">
            <div className="hero">
              <Harbor />
              <h2>Ask the archive</h2>
              <p>Each fact comes with its source.</p>
            </div>
            <small>Suggested questions</small>
            <div className="suggest">
              {suggestions[purpose].map((q) => (
                <button key={q} disabled={busy} onClick={() => ask(q)}>
                  {q}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          </div>
        ))}
      <div role="log" aria-live="polite" aria-relevant="additions">
        {turns.map(({ label, answer }, i) => (
          <article key={i}>
            <div className="prompt">{label}</div>
            <Response result={answer} staff={me.role !== "visitor"} />
          </article>
        ))}
        {pending && (
          <div
            className="skeleton"
            role="status"
            aria-label="Checking the records"
          />
        )}
        <div ref={end} />
      </div>
      <form
        autoComplete="off"
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <textarea
          aria-label="Question"
          autoComplete="off"
          maxLength={1000}
          rows={2}
          placeholder="Ask a question…"
          value={question}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              ask(question);
            }
          }}
        />
        <div className="row">
          <select
            aria-label="Answer language"
            value={language}
            disabled={busy}
            onChange={(e) => lang(e.target.value)}
          >
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
          <button
            className="primary"
            aria-label="Ask question"
            disabled={!question.trim() || busy}
          >
            <ArrowUp />
          </button>
        </div>
      </form>
    </section>
  );
}
