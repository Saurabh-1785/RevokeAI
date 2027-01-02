import { Play } from "lucide-react";
import { date, type Bench } from "./api";
import { Heading, Status } from "./Common";
const stageName = (stage: string) =>
  stage === "withdrawn"
    ? "After Lina withdraws"
    : stage === "newspaper"
      ? "After the newspaper"
      : "Original archive";
export function Benchmark({
  b,
  run,
  busy,
}: {
  b: Bench | null;
  run: () => void;
  busy: boolean;
}) {
  return (
    <>
      <Heading
        title="Benchmark"
        sub="Compare privacy, retained evidence and update speed on the demo archive."
      >
        <button className="primary" disabled={busy} onClick={run}>
          <Play />
          {busy ? "Running…" : "Run benchmark"}
        </button>
      </Heading>
      {b ? (
        <>
          <section className="panel pad">
            <h2>Why not just filter by name?</h2>
            <p>
              A name can disappear from a copy while the facts remain. Compare
              what each strategy still serves to visitors.
            </p>
            {!b.filters && <p>Run a new benchmark to compare strategies.</p>}
            {b.filters && (
              <div className="tableWrap">
                <table className="filters">
                  <thead>
                    <tr>
                      <th>Stage</th>
                      <th>Strategy</th>
                      <th>Private facts still served</th>
                      <th>Public facts kept</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(b.filters).flatMap(([stage, rows]) =>
                      rows.map((r) => (
                        <tr
                          className={r.strategy === "RevokeAI" ? "ours" : ""}
                          key={stage + r.strategy}
                        >
                          <td>{stageName(stage)}</td>
                          <td>{r.strategy}</td>
                          <td>
                            <Status tone={r.leaked ? "red" : "green"}>
                              {r.leaked} / {r.private}
                            </Status>
                          </td>
                          <td>
                            <Status
                              tone={r.retained < r.public ? "amber" : "green"}
                            >
                              {r.retained} / {r.public}
                            </Status>
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="panel">
            <div className="panelHead wrap">
              <h2>Median propagation time</h2>
              <small>
                {date(b.at)} · Offline · Seed {b.seed}
              </small>
            </div>
            <div className="pad">
              <p>
                {b.machine} · {b.events} events per size · {b.calls} model calls
              </p>
              {b.rows.map((r) => (
                <div className="measurement" key={r.size}>
                  <div className="row">
                    <strong>{r.size.toLocaleString()} claims</strong>
                    <Status tone={r.mismatches ? "red" : "green"}>
                      {r.mismatches} mismatches
                    </Status>
                  </div>
                  {[r.incremental_ms, r.full_ms].map((x, i) => (
                    <div className="bar" key={i}>
                      <small>{i ? "Full" : "Incremental"}</small>
                      <div>
                        <i
                          style={{
                            width:
                              (x /
                                Math.max(r.incremental_ms, r.full_ms, 0.0001)) *
                                100 +
                              "%",
                            background: i ? "var(--muted)" : "var(--teal)",
                          }}
                        />
                      </div>
                      <b>{x} ms</b>
                    </div>
                  ))}
                  <details className="technical">
                    <summary>Timing and support details</summary>
                    <small>
                      p95 {r.incremental_p95} ms inc / {r.full_p95} ms full
                      {r.incremental_ms > 0
                        ? ` · Full / incremental median ${(r.full_ms / r.incremental_ms).toFixed(1)}×`
                        : ""}{" "}
                      · {r.nodes} / {r.total_nodes} nodes visited · {r.supports}{" "}
                      supports · {r.changed} changed claims (medians) ·{" "}
                      {r.false_approvals} false approvals
                    </small>
                  </details>
                </div>
              ))}
            </div>
            <div className="pad">
              <small>
                In-memory proof evaluation and artifact checks only. Database
                writes, cache eviction and regeneration are timed separately or
                excluded.
              </small>
            </div>
            <div className="pad">
              {b.commits && b.commits.length > 0 && (
                <p>
                  Fixture cache invalidation ·{" "}
                  {b.commits
                    .map(
                      (c) =>
                        `${stageName(c.stage)} ${c.ms} ms (${c.cache_cleared}/${c.cache_total} cleared, ${c.cache_preserved} preserved)`,
                    )
                    .join(" · ")}
                  .
                </p>
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="panel empty">
          Not run. Start a measurement on this machine.
        </div>
      )}
    </>
  );
}
