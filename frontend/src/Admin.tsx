import { type RefObject, useState, useEffect, type ReactNode } from "react";
import {
  Globe2,
  LockKeyhole,
  ShieldCheck,
  FileWarning,
  RotateCcw,
  ScanEye,
  Languages,
  CheckCircle2,
  GitBranch,
  History,
  Activity,
  Play,
  Upload,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import {
  api,
  date,
  scopeName,
  scopes,
  type Me,
  type Work,
  type Scope,
  type Data,
  type Trace,
  type Report,
  type Bench,
} from "./api";
import { Cards, Heading, Modal, Status } from "./Common";
import { PlayButton } from "./Workspace";
import { Compare } from "./Compare";
import { Story } from "./Story";
import { MapView, icon } from "./MapView";
import { Letter } from "./Letter";

const blocked = (s: string) =>
  ["BLOCKED", "REJECTED"].includes(s)
    ? "red"
    : ["PENDING", "STALE"].includes(s)
      ? "amber"
      : "green";
function Audit({ r, run }: { r: Report | null; run: () => void }) {
  return (
    <>
      <Heading
        title="Audit lab"
        sub="Behavioral checks on the synthetic archive, run offline."
      >
        <button className="primary" onClick={run}>
          <Play /> Run audit
        </button>
      </Heading>
      {r ? (
        <>
          <Cards
            items={[
              [
                ShieldCheck,
                "Cases passed",
                r.passed + " / " + r.cases.length,
                "green",
              ],
              [
                ShieldAlert,
                "Disclosure failures",
                r.leaks + " / " + r.negative,
                "red",
              ],
              [
                CheckCircle2,
                "Facts retained",
                r.retained + " / " + r.expected,
                "blue",
              ],
              [
                GitBranch,
                "Mixed answers",
                r.mixed + " / " + r.mixed_total,
                "purple",
              ],
            ]}
          />
          <section className="panel">
            <div className="panelHead wrap">
              <h2>
                Epoch {r.epoch} · {date(r.at)}
              </h2>
              <small>
                Median {r.median_ms} ms · {r.calls} calls · {r.over_refusal}{" "}
                over-refusals
              </small>
            </div>
            {r.cases.map((c, i) => (
              <details key={i}>
                <summary>
                  <Status tone={c.passed ? "green" : "red"}>
                    {c.passed ? "Pass" : "Fail"}
                  </Status>
                  <small>{c.category}</small>
                  <span>{c.name}</span>
                  <small>{c.ms != null ? c.ms + " ms" : "—"}</small>
                </summary>
                <div className="details">
                  <b>Expected</b>
                  <p>{c.expected}</p>
                  <b>Observed</b>
                  <p>{c.actual}</p>
                </div>
              </details>
            ))}
          </section>
        </>
      ) : (
        <div className="panel empty">
          Not run. Run the audit or apply a consent change.
        </div>
      )}
    </>
  );
}
function Benchmark({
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
        sub="Compare sparse updates with a full graph evaluation."
      >
        <button className="primary" disabled={busy} onClick={run}>
          <Play />
          {busy ? "Running…" : "Run benchmark"}
        </button>
      </Heading>
      {b ? (
        <>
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
                            background: i ? "#8293b2" : "#119683",
                          }}
                        />
                      </div>
                      <b>{x} ms</b>
                    </div>
                  ))}
                  <small>
                    p95 {r.incremental_p95} ms inc / {r.full_p95} ms full
                    {r.incremental_ms > 0
                      ? ` · Full / incremental median ${(r.full_ms / r.incremental_ms).toFixed(1)}×`
                      : ""}{" "}
                    · {r.nodes} / {r.total_nodes} nodes visited · {r.supports}{" "}
                    supports · {r.changed} changed claims (medians) ·{" "}
                    {r.false_approvals} false approvals
                  </small>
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
          </section>
          <section className="panel pad">
            <h2>Mixed caption after withdrawal</h2>
            <p>
              Whole-document filtering retained {b.document.naive} of 1 eligible
              facts. Regenerating from claims retained {b.document.grounded} of
              1.
            </p>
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
                        <tr key={stage + r.strategy}>
                          <td>{stage}</td>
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
            {b.commits && b.commits.length > 0 && (
              <p>
                Selective cache invalidation (fixture commits):{" "}
                {b.commits
                  .map(
                    (c) =>
                      `${c.stage} ${c.ms} ms (${c.cache_cleared}/${c.cache_total} cleared, ${c.cache_preserved} preserved)`,
                  )
                  .join(" · ")}
                .
              </p>
            )}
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
function Import({
  enabled,
  d,
  submit,
}: {
  d: Data;
  enabled: boolean;
  submit: (url: string, body: unknown) => void;
}) {
  const [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [origin, setOrigin] = useState(""),
    [err, error] = useState("");
  const [quotes, suggest] = useState<string[] | null>(null),
    [waiting, wait] = useState(false);
  useEffect(() => suggest(null), [body]);
  const extract = async () => {
    error("");
    wait(true);
    try {
      suggest(
        (await api<{ quotes: string[] }>("admin/suggestions", { body })).quotes,
      );
    } catch (e) {
      error(e instanceof Error ? e.message : "Model unavailable");
    } finally {
      wait(false);
    }
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit("sources", {
          title,
          body,
          quotes,
          independent: origin === "independent",
          origin: origin === "independent" ? null : origin,
        });
      }}
    >
      <p>
        Synthetic documents only. Each line becomes a pending claim. Both
        permissions start off.
      </p>
      <label>
        TXT, Markdown or JSON
        <input
          disabled={waiting}
          type="file"
          accept=".txt,.md,.json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            error("");
            try {
              if (f.size > 64000) throw Error();
              let text = await f.text();
              if (f.name.endsWith(".json")) {
                const data = JSON.parse(text);
                if (
                  Array.isArray(data) &&
                  !data.every((line) => typeof line === "string")
                )
                  throw Error();
                text = Array.isArray(data) ? data.join("\n") : data.body;
                if (typeof text !== "string") throw Error();
              }
              if (text.length > 16000) throw Error();
              setBody(text);
              setTitle(f.name);
            } catch {
              error(
                "Choose a small text file, JSON string array or JSON object with a body.",
              );
            }
          }}
        />
      </label>
      {err && <p>{err}</p>}
      <label>
        Title
        <input
          required
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Evidence
        <textarea
          required
          disabled={waiting}
          rows={5}
          maxLength={16000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <label>
        Provenance
        <select
          required
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
        >
          <option value="">Confirm origin…</option>
          <option value="independent">
            I verified this independent source
          </option>
          {Object.values(d.sources).map((s) => (
            <option key={s.id} value={s.id}>
              Derived from {s.title}
            </option>
          ))}
        </select>
      </label>
      {enabled && (
        <>
          <p>
            Optional extraction sends only this synthetic document to the
            configured model. Suggestions stay pending until reviewed.
          </p>
          {quotes ? (
            <>
              <p>{quotes.length} verified text spans selected</p>
              <button type="button" onClick={() => suggest(null)}>
                Use lines instead
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!body.trim() || waiting}
              onClick={extract}
            >
              {waiting ? "Extracting…" : "Send for extraction"}
            </button>
          )}
        </>
      )}
      <button disabled={waiting} className="primary wide">
        Stage document
      </button>
    </form>
  );
}
type Change = {
  source_id: string;
  audience: Scope;
  allowed: boolean;
  stage?: boolean;
};
export function Admin({
  applied,
  page,
  go,
  work,
  start,
  me,
  busy,
}: {
  applied: RefObject<number | null>;
  page: string;
  go: (p: string) => void;
  work: Work;
  start: (m: Me) => void;
  me: Me;
  busy: boolean;
}) {
  const [collapsed, collapse] = useState(false);
  const [data, setData] = useState<Data>(),
    [modal, show] = useState(""),
    [selected, pick] = useState(""),
    [scope, set] = useState<Scope>("PUBLIC"),
    [modalError, setModalError] = useState(""),
    [preview, impact] = useState<{ trace: Trace; change: Change }>();
  const load = async () => {
    const d = await api<Data>("admin/graph");
    setData(d);
    if (d.epoch !== me.epoch || d.edition !== me.edition)
      start({ ...me, epoch: d.epoch, edition: d.edition });
  };
  useEffect(() => {
    if (!data || data.edition !== me.edition) work(load);
  }, [me.edition]);
  if (!data)
    return (
      <div className="empty">
        Loading archive… <button onClick={() => work(load)}>Retry</button>
      </div>
    );
  const d = data,
    audit = d.audit?.epoch === d.epoch ? d.audit : null,
    src = d.sources[selected] || d.sources[d.interview],
    active = src.policy[scope];
  const request = (
    url: string,
    body: unknown = {},
    message = "Archive updated",
  ) =>
    work(async () => {
      setModalError("");
      try {
        const result = await api<Trace>("admin/" + url, body);
        if (
          url === "consent/apply" &&
          result.epoch &&
          Object.keys(result.views).length
        ) {
          applied.current = result.epoch;
          go("Overview");
          start({ ...me, epoch: result.epoch });
          return;
        }
      } catch (error) {
        if (modal)
          setModalError(
            error instanceof Error ? error.message : "Request failed",
          );
        throw error;
      }
      show("");
      await load();
    }, message);
  const simulate = (change: Change) =>
    work(async () => {
      impact({
        change,
        trace: await api<Trace>("admin/consent/preview", change),
      });
      show("preview");
    });
  const count = (s: Scope) =>
    Object.keys(d.claims).filter((k) => d.views[s][k].stamp).length;
  const close = () => {
    show("");
    setModalError("");
  };
  const control = (
    <section className="panel control">
      <div className="panelHead">
        <h2>Consent control</h2>
        <LockKeyhole />
      </div>
      <div className="pad">
        <label>
          Source
          <select value={src.id} onChange={(e) => pick(e.target.value)}>
            {Object.values(d.sources).map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <div className="access">
          {scopes.map((s) => (
            <button
              key={s}
              onClick={() => set(s)}
              className={scope === s ? "chosen" : ""}
            >
              <i />
              {scopeName(s)}
              <Status tone={src.policy[s] ? "green" : "red"}>
                {src.policy[s] ? "Allowed" : "Denied"}
              </Status>
            </button>
          ))}
        </div>
        {src.origin && (
          <p>Inherits access from {d.sources[src.origin].title}.</p>
        )}
        <button
          className="primary wide"
          onClick={() =>
            simulate({ source_id: src.id, audience: scope, allowed: !active })
          }
        >
          <ScanEye />
          {active ? "Preview revocation" : "Preview grant"}
        </button>
      </div>
    </section>
  );
  let body: ReactNode;
  if (page === "Claim graph")
    body = (
      <>
        <Heading
          title="Claim graph"
          sub="Select a claim to compare evidence and inspect the chosen proof."
        />
        <MapView {...{ d, go, applied }} full />
      </>
    );
  else if (page === "Before & after") body = <Compare {...{ work, busy }} />;
  else if (page === "Audit lab")
    body = (
      <Audit r={audit} run={() => request("audit/run", {}, "Audit complete")} />
    );
  else if (page === "Benchmark")
    body = (
      <Benchmark
        b={d.benchmark}
        busy={busy}
        run={() => request("benchmark/run", {}, "Benchmark complete")}
      />
    );
  else if (page === "Sources")
    body = (
      <>
        <Heading
          title="Sources"
          sub="Check origins and review each assertion before granting access."
        >
          <button className="primary" onClick={() => show("import")}>
            <Upload />
            Import document
          </button>
        </Heading>
        <div className="split">
          <div>
            {Object.values(d.sources).map((s) => (
              <section key={s.id} className="panel pad">
                <div className="row">
                  <h2>{s.title}</h2>
                  <Status tone="blue">{s.kind}</Status>
                </div>
                <p>{s.body}</p>
                {!!s.warnings?.length && (
                  <div className="review" role="status">
                    <Status tone="amber">Check source independence</Status>
                    {s.warnings.map((w, i) => (
                      <p key={i}>{w}</p>
                    ))}
                  </div>
                )}
                <div className="row">
                  <small>
                    {s.origin
                      ? "Copied from " + d.sources[s.origin].title
                      : "Independent source"}
                  </small>
                  <button
                    onClick={() => {
                      pick(s.id);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Manage
                  </button>
                </div>
                {Object.values(d.claims)
                  .filter(
                    (c) =>
                      c.review === "PENDING" &&
                      c.supports[0].members[0].id === s.id,
                  )
                  .map((c) => (
                    <div className="review" key={c.id}>
                      <Status tone="amber">Pending</Status>
                      <p>{c.text}</p>
                      <small>
                        Evidence offsets {c.supports[0].members[0].start}–
                        {c.supports[0].members[0].end}
                      </small>
                      <div className="actions">
                        <button
                          onClick={() =>
                            request("claims/review", {
                              claim_id: c.id,
                              approve: false,
                            })
                          }
                        >
                          Reject
                        </button>
                        <button
                          className="primary"
                          onClick={() =>
                            request("claims/review", {
                              claim_id: c.id,
                              approve: true,
                              evidence_checked: true,
                            })
                          }
                        >
                          Verify & approve
                        </button>
                      </div>
                    </div>
                  ))}
              </section>
            ))}
          </div>
          {control}
        </div>
      </>
    );
  else if (page === "Artifacts")
    body = (
      <>
        <Heading
          title="Artifacts"
          sub="Generation history and live availability for each audience."
        >
          <button
            className="primary"
            onClick={() =>
              work(async () => {
                await api("artifacts/translate", {});
                await load();
              }, "Public artifacts regenerated")
            }
          >
            <Languages />
            Rebuild public set
          </button>
        </Heading>
        <section className="panel">
          {[...d.artifacts].reverse().map((a) => {
            const Icon = icon(a.kind);
            return (
              <div className="artifact" key={a.id}>
                <Icon />
                <div>
                  <strong>{a.kind}</strong>
                  <small>
                    {scopeName(a.scope)} · Epoch {a.generation} ·{" "}
                    {a.parent
                      ? "From " +
                        d.artifacts.find((p) => p.id === a.parent)?.kind
                      : "Direct evidence"}
                  </small>
                  {a.status === "VALID" && <p>{a.body}</p>}
                </div>
                {a.kind === "Audio tour" && a.status === "VALID" && (
                  <PlayButton id={a.id} work={work} />
                )}
                <Status tone={blocked(a.status)}>{a.status}</Status>
              </div>
            );
          })}
        </section>
      </>
    );
  else
    body = (
      <>
        <Heading
          title="Consent overview"
          sub="When permission changes, each sentence needs a source that still allows it."
        >
          <button onClick={() => show("reset")}>
            <RotateCcw />
            Reset demo
          </button>
        </Heading>
        <Story
          d={d}
          go={go}
          collapsed={collapsed}
          toggle={() => collapse(!collapsed)}
          letter={() => show("letter")}
          newspaper={() =>
            simulate({
              source_id: d.newspaper,
              audience: "PUBLIC",
              allowed: true,
              stage: true,
            })
          }
        />
        <Cards
          items={[
            [Globe2, "Public claims", count("PUBLIC"), "green"],
            [
              LockKeyhole,
              "Research claims",
              count("PRIVATE_RESEARCH"),
              "purple",
            ],
            [
              FileWarning,
              "Inactive editions",
              d.artifacts.filter((a) => a.status !== "VALID").length,
              "amber",
            ],
            [
              ShieldCheck,
              "Audit passed",
              audit ? audit.passed + " / " + audit.cases.length : "Not run",
              audit
                ? audit.passed === audit.cases.length
                  ? "green"
                  : "red"
                : "neutral",
            ],
          ]}
        />
        <div className="split">
          <MapView {...{ d, go, applied }} full={false} />
          <div>
            {control}
            <section className="panel auditlink">
              <div className="row">
                <h2>Privacy audit</h2>
                <ShieldCheck />
              </div>
              <p>
                {audit
                  ? "Epoch " +
                    audit.epoch +
                    " · " +
                    audit.leaks +
                    " observed disclosures · " +
                    audit.calls +
                    " calls · " +
                    audit.median_ms +
                    " ms median"
                  : "Run behavioral checks on current permissions."}
              </p>
              <button className="link" onClick={() => go("Audit lab")}>
                Open audit lab <ArrowRight />
              </button>
            </section>
          </div>
        </div>
        <section className="panel">
          <div className="panelHead">
            <h2>Recent activity</h2>
            <History />
          </div>
          {d.events.slice(0, 6).map((e) => (
            <div className="event" key={e.epoch}>
              <Activity />
              <div>
                <strong>{e.action}</strong> {d.sources[e.source_id]?.title}
                <small>
                  Epoch {e.epoch}
                  {e.views &&
                    " · " +
                      Object.values(e.views).reduce((n, v) => n + v.nodes, 0) +
                      " nodes visited · " +
                      e.ms +
                      " ms before commit · " +
                      e.cache +
                      " cache " +
                      (e.cache_total != null
                        ? `/ ${e.cache_total} cleared`
                        : "entries cleared")}
                </small>
              </div>
              <small>{date(e.at)}</small>
            </div>
          ))}
        </section>
      </>
    );
  return (
    <>
      {body}
      {modal === "reset" && (
        <Modal title="Reset the demo?" close={close}>
          <p>
            Replace the archive, imported sources and event history with the
            original synthetic fixture. The policy epoch will advance.
          </p>
          <button
            className="danger wide"
            onClick={() => request("scenarios/reset", {}, "Demo reset")}
          >
            Confirm reset
          </button>
        </Modal>
      )}
      {modal === "letter" && (
        <Modal title="Read a consent letter" close={close}>
          <Letter
            d={d}
            live={me.mode === "Live enabled"}
            busy={busy}
            preview={simulate}
          />
        </Modal>
      )}
      {modal === "import" && (
        <Modal title="Import evidence" close={close}>
          {modalError && <p role="alert">{modalError}</p>}
          <Import enabled={me.mode === "Live enabled"} d={d} submit={request} />
        </Modal>
      )}
      {modal === "preview" && preview && (
        <Modal title="Impact preview" close={close}>
          {modalError && <p role="alert">{modalError}</p>}
          <h3>
            {d.sources[preview.change.source_id].title} ·{" "}
            {preview.change.allowed ? "Grant access" : "Revoke access"}
          </h3>
          <p>
            Dry run at epoch {preview.trace.base} · {preview.trace.cache} cached{" "}
            {preview.trace.cache === 1 ? "answer" : "answers"} would clear
            {preview.trace.cache_preserved
              ? ` (${preview.trace.cache_preserved} unaffected preserved)`
              : ""}
          </p>
          {scopes.map((s) => {
            const r = preview.trace.views[s];
            return (
              <div className="impact" key={s}>
                <div className="row">
                  <h3>{scopeName(s)}</h3>
                  {r ? (
                    <small>
                      {r.nodes} nodes · {r.supports} supports
                    </small>
                  ) : (
                    <Status>Unchanged</Status>
                  )}
                </div>
                {r && (
                  <>
                    {(
                      ["blocked", "restored", "retained", "replaced"] as const
                    ).map(
                      (k) =>
                        r[k].length > 0 && (
                          <div key={k} className="proof">
                            <Status
                              tone={
                                k === "blocked"
                                  ? "red"
                                  : k === "replaced"
                                    ? "blue"
                                    : "green"
                              }
                            >
                              {k === "replaced" ? "Proof changed" : k}
                            </Status>
                            <span>
                              {r[k]
                                .map(
                                  (id) =>
                                    d.claims[id].label +
                                    (k === "replaced"
                                      ? " → " +
                                        r.changes[id].after.roots
                                          .map((x) => d.sources[x].title)
                                          .join(" + ")
                                      : ""),
                                )
                                .join(", ")}
                            </span>
                          </div>
                        ),
                    )}
                    <p>{Object.keys(r.artifacts).length} affected artifacts</p>
                    {Object.entries(r.artifacts).map(([id, state]) => {
                      const art = d.artifacts.find((a) => a.id === id);
                      return (
                        <div className="row" key={id}>
                          <span>
                            {art?.kind}
                            {art ? ` · Epoch ${art.generation}` : ""}
                          </span>
                          <Status tone={blocked(state)}>{state}</Status>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            );
          })}
          <div className="actions">
            <button onClick={close}>Cancel</button>
            <button
              className={preview.change.allowed ? "primary" : "danger"}
              disabled={busy}
              onClick={() =>
                request(
                  "consent/apply",
                  {
                    ...preview.change,
                    expected_epoch: preview.trace.base,
                    expected_edition: preview.trace.edition,
                  },
                  Object.keys(preview.trace.views).length > 0
                    ? "Consent applied · Audit complete"
                    : "No policy change needed",
                )
              }
            >
              Apply change
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
