import { useEffect, useState } from "react";
import {
  ArrowUp,
  EyeOff,
  FileText,
  MessagesSquare,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { api, type Comparison, type Work } from "./api";
import { Cards, Heading, Status } from "./Common";

const presets = [
  "Was there a ferry at six, and why did the crowd carry blue ribbons?",
  "Which interview mentioned the ribbons?",
  "What song did the children sing?",
];

export function Compare({ work, busy }: { work: Work; busy: boolean }) {
  const [question, write] = useState(presets[0]),
    [result, set] = useState<Comparison>();
  const run = (q: string) => {
    if (busy) return;
    write(q);
    work(async () =>
      set(await api<Comparison>("admin/compare", { question: q })),
    );
  };
  useEffect(() => run(presets[0]), []);
  return (
    <>
      <Heading
        title="Before & after"
        sub="One question, every audience, at each step of Lina’s story."
      />
      <section className="panel pad chat compareAsk">
        <div className="suggest">
          {presets.map((q) => (
            <button key={q} disabled={busy} onClick={() => run(q)}>
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(question);
          }}
        >
          <textarea
            aria-label="Question to compare"
            maxLength={1000}
            rows={2}
            required
            value={question}
            onChange={(e) => write(e.target.value)}
          />
          <button
            aria-label="Compare answers"
            className="primary"
            disabled={!question.trim() || busy}
          >
            <ArrowUp />
          </button>
        </form>
        <small>
          Runs on a fresh copy of the demo archive. Your live archive is not
          changed.
        </small>
      </section>
      {result && (
        <>
          <Cards
            items={[
              [
                EyeOff,
                "Private details that survived",
                result.leaked,
                result.leaked ? "red" : "green",
              ],
              [
                SearchCheck,
                "Allowed facts lost",
                result.lost,
                result.lost ? "red" : "green",
              ],
              [MessagesSquare, "Answers compared", result.answers, "blue"],
              [ShieldCheck, "Audiences", 4, "purple"],
            ]}
          />
          <section className="panel tableWrap compareWrap">
            <table className="compare">
              <thead>
                <tr>
                  <th>Audience</th>
                  {result.stages.map((s) => (
                    <th key={s.title}>
                      {s.title}
                      <small>{s.note}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.stages[0].cells.map((first, row) => (
                  <tr key={first.audience}>
                    <th>{first.audience}</th>
                    {result.stages.map((stage) => {
                      const c = stage.cells[row];
                      return (
                        <td key={stage.title}>
                          <Status
                            tone={c.status === "answered" ? "green" : "amber"}
                          >
                            {c.status}
                          </Status>
                          {c.sentences.map((s, i) => (
                            <div
                              key={i}
                              className={
                                "line" + (s.sources.length ? "" : " gap")
                              }
                            >
                              {s.text}
                              {s.sources.map((t) => (
                                <span key={t} className="cite">
                                  <FileText />
                                  {t}
                                </span>
                              ))}
                              {s.change && (
                                <Status tone="blue">{s.change}</Status>
                              )}
                            </div>
                          ))}
                          {c.withheld.map((w) => (
                            <div key={w.text} className="line withheld">
                              <s>{w.text}</s>
                              <Status tone="red">No allowed source</Status>
                            </div>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
}
