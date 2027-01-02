import { useEffect, useState } from "react";
import {
  ArrowRight,
  EyeOff,
  FileText,
  SearchCheck,
  MessagesSquare,
  Users,
} from "lucide-react";
import { api, type Comparison, type Work } from "./api";
import { Skeleton, Cards, Heading, Status } from "./Common";

const presets = [
  "Was there a ferry at six, and why did the crowd carry blue ribbons?",
  "Which interview mentioned the ribbons?",
  "What song did the children sing?",
];
type Cell = Comparison["stages"][number]["cells"][number];

function Evidence({
  cell,
  previous,
  baseline,
  changes,
}: {
  cell: Cell;
  previous?: Cell;
  baseline: boolean;
  changes: boolean;
}) {
  const withheld = cell.withheld.filter(
    (w) => !changes || !previous?.withheld.some((s) => s.text === w.text),
  );
  const sentences = cell.sentences.filter((s) => !changes || s.change);
  if (!sentences.length && !withheld.length)
    return <small>{baseline ? "Original answer" : "No changes"}</small>;
  return (
    <>
      {sentences
        .filter((s) => s.sources.length)
        .map((s) => {
          const state = s.change || (baseline ? "Original" : "Kept");
          return (
            <div key={s.text} className="line">
              <Status
                tone={
                  s.change === "new source"
                    ? "blue"
                    : baseline
                      ? "neutral"
                      : "green"
                }
              >
                {state}
              </Status>
              <div>{s.text}</div>
              {s.sources.map((t) => (
                <span key={t} className="cite">
                  <FileText />
                  {t}
                </span>
              ))}
            </div>
          );
        })}
      {withheld.map((s) => (
        <div key={s.text} className="line withheld">
          <Status tone="red">Withdrawn</Status>
          <s>{s.text}</s>
          <small>No allowed source</small>
        </div>
      ))}
      {sentences
        .filter((s) => !s.sources.length)
        .map((s) => (
          <p className="gap" key={s.text}>
            {s.text}
          </p>
        ))}
    </>
  );
}

export function Compare({ work, busy }: { work: Work; busy: boolean }) {
  const [question, write] = useState(presets[0]),
    [result, set] = useState<Comparison>(),
    [audience, filter] = useState(""),
    [changes, toggle] = useState(false),
    [stage, select] = useState(0);
  const run = (q: string) => {
    write(q);
    work(async () =>
      set(await api<Comparison>("admin/compare", { question: q })),
    );
  };
  useEffect(() => run(presets[0]), []);
  const audiences = result?.stages[0].cells || [];
  const rows = audiences
    .map((c, row) => ({ name: c.audience, row }))
    .filter(
      ({ name, row }) =>
        (!audience || name === audience) &&
        (!changes ||
          result?.stages.some(
            (s) =>
              s.cells[row].withheld.length ||
              s.cells[row].sentences.some((t) => t.change),
          )),
    );
  return (
    <>
      <Heading
        title="Before & after"
        sub="Replay the same question on a separate copy of the demo archive."
      />
      {!result && busy && <Skeleton label="Comparing answers" />}
      {result && (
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
            [MessagesSquare, "Answers compared", result.answers, "neutral"],
            [Users, "Audiences", audiences.length, "neutral"],
          ]}
        />
      )}
      <section className="panel compareAsk">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(question);
          }}
        >
          <textarea
            rows={1}
            aria-label="Question to compare"
            value={question}
            maxLength={1000}
            onChange={(e) => write(e.target.value)}
          />
          <select
            className="presets"
            aria-label="Example questions"
            value=""
            onChange={(e) => write(e.target.value)}
          >
            <option disabled value="">
              Examples
            </option>
            {presets.map((q, i) => (
              <option key={q} value={q}>
                {["Ferry and ribbons", "Interview", "Farewell song"][i]}
              </option>
            ))}
          </select>
          <button className="primary" disabled={busy || !question.trim()}>
            Compare
            <ArrowRight />
          </button>
        </form>
        {result && (
          <div className="filterBar">
            <select
              aria-label="Audience"
              value={audience}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All audiences</option>
              {audiences.map((c) => (
                <option key={c.audience}>{c.audience}</option>
              ))}
            </select>
            <label className="check">
              <input
                type="checkbox"
                checked={changes}
                onChange={(e) => toggle(e.target.checked)}
              />
              Changes only
            </label>
            <small>Totals include all audiences and stages.</small>
          </div>
        )}
      </section>
      {result && (
        <>
          {question !== result.question && (
            <p>Showing results for “{result.question}”</p>
          )}
          <div className="stageTabs toggle" role="group" aria-label="Stage">
            {result.stages.map((s, i) => (
              <button
                key={s.title}
                aria-pressed={stage === i}
                className={stage === i ? "selected" : ""}
                onClick={() => select(i)}
              >
                {s.title}
              </button>
            ))}
          </div>
          {rows.length ? (
            <section className="panel compareWrap">
              <table className="compare">
                <thead>
                  <tr>
                    <th scope="col">Audience</th>
                    {result.stages.map((s, i) => (
                      <th
                        key={s.title}
                        scope="col"
                        className={i === stage ? "current" : ""}
                      >
                        {s.title}
                        <small>{s.note}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ row, name }) => (
                    <tr key={name}>
                      <th scope="row">
                        <span>{name}</span>
                      </th>
                      {result.stages.map((s, i) => (
                        <td
                          key={s.title}
                          className={i === stage ? "current" : ""}
                        >
                          <Evidence
                            cell={s.cells[row]}
                            previous={result.stages[i - 1]?.cells[row]}
                            baseline={i === 0}
                            changes={changes}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : (
            <div className="panel empty">
              No changes for this audience. Clear the filter to see all answers.
            </div>
          )}
        </>
      )}
    </>
  );
}
