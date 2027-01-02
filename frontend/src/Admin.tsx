import { useRef, useState, useEffect, type ReactNode } from "react";
import {
  Globe2,
  LockKeyhole,
  ShieldCheck,
  FileWarning,
  RotateCcw,
  ScanEye,
  ArrowUpRight,
  Plus,
  Mic,
  CalendarDays,
  Newspaper,
  Copy,
  FileText,
  Languages,
  Headphones,
  MessageSquareText,
  CheckCircle2,
  GitBranch,
  History,
  Activity,
  Play,
  BookOpen,
  Upload,
  ArrowRight,
  ShieldAlert,
  Mail,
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
import { Letter } from "./Letter";

const blocked = (s: string) =>
  ["BLOCKED", "REJECTED"].includes(s)
    ? "red"
    : ["PENDING", "STALE"].includes(s)
      ? "amber"
      : "green";
const icon = (name: string) =>
  ({
    INTERVIEW: Mic,
    TIMETABLE: CalendarDays,
    NEWSPAPER: Newspaper,
    DERIVED: Copy,
    "Audio tour": Headphones,
    "Spanish caption": Languages,
    "Cached answer": MessageSquareText,
    "Research notes": BookOpen,
  })[name] || FileText;
function Toggle({ scope, set }: { scope: Scope; set: (s: Scope) => void }) {
  return (
    <div className="toggle">
      {scopes.map((s) => (
        <button
          key={s}
          className={s === scope ? "selected" : ""}
          onClick={() => set(s)}
        >
          {scopeName(s)}
        </button>
      ))}
    </div>
  );
}
function MapView({
  d,
  full,
  go,
}: {
  d: Data;
  full: boolean;
  go: (p: string) => void;
}) {
  const [scope, set] = useState<Scope>("PUBLIC"),
    [node, select] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const view = d.views[scope],
    impact = d.events[0]?.views?.[scope];
  const sources = Object.values(d.sources),
    claims = Object.values(d.claims),
    arts = [
      ...new Map(
        d.artifacts.filter((a) => a.scope === scope).map((a) => [a.kind, a]),
      ).values(),
    ];
  const cols = [
    sources.map((x) => x.id),
    claims.map((x) => x.id),
    arts.map((x) => x.id),
  ];
  const height = Math.max(...cols.map((c) => c.length)) * 56 + 12;
  const y = (i: number, id: string) =>
    ((cols[i].indexOf(id) + 0.5) * height) / cols[i].length;
  const art = (id: string) => d.artifacts.find((a) => a.id === id);
  const label = (id: string) =>
    d.sources[id]?.title || d.claims[id]?.label || art(id)?.kind;
  const originEdges: [string, string, boolean][] = sources
    .filter((s) => s.origin && d.sources[s.origin])
    .map((s) => [s.origin!, s.id, !!view[s.id].stamp]);
  const edges: [number, string, string, boolean, string][] = [];
  claims.forEach((c) =>
    c.supports.forEach((j) =>
      j.members.forEach((m) =>
        edges.push([
          d.sources[m.id] ? 0 : 1,
          m.id,
          c.id,
          view[c.id].valid.includes(j.id),
          j.id + ":" + m.id,
        ]),
      ),
    ),
  );
  arts.forEach((a) =>
    Object.keys(a.proofs).forEach((k) =>
      edges.push([1, k, a.id, a.status === "VALID", "art:" + k + ":" + a.id]),
    ),
  );
  const focus = [
    ...edges
      .filter(([, a, b]) => a === node || b === node)
      .flatMap(([, a, b]) => [a, b]),
    ...originEdges
      .filter(([a, b]) => a === node || b === node)
      .flatMap(([a, b]) => [a, b]),
  ];
  const source = d.sources[node],
    claim = d.claims[node],
    artifact = art(node);
  const newspaperEverAdded = d.events.some((e) => e.source_id === d.newspaper);
  return (
    <section className="panel map">
      <div className="panelHead">
        <h2>Evidence lineage</h2>
        <div className="spacer" />
        <Toggle
          scope={scope}
          set={(s) => {
            set(s);
            select("");
          }}
        />
        {!full && (
          <button
            className="plain desktop"
            aria-label="Expand graph"
            onClick={() => go("Claim graph")}
          >
            <ArrowUpRight />
          </button>
        )}
      </div>
      <div className="scrollControls">
        <button
          className="link"
          onClick={() => scroller.current?.scrollTo({ left: 0 })}
        >
          ← Sources
        </button>
        <button
          className="link"
          onClick={() =>
            scroller.current?.scrollTo({ left: scroller.current.scrollWidth })
          }
        >
          Artifacts →
        </button>
      </div>
      <div className="graphScroll" ref={scroller}>
        <div className="graph">
          <div className="colheads">
            {["Sources", "Claims", "Artifacts"].map((n, i) => (
              <span key={n}>
                {n} <small>{cols[i].length}</small>
              </span>
            ))}
          </div>
          <div className="canvas" style={{ height }}>
            <svg
              viewBox={"0 0 1000 " + height}
              preserveAspectRatio="none"
              width="100%"
              height={height}
            >
              {originEdges.map(([fromId, toId, valid]) => {
                const from = y(0, fromId),
                  to = y(0, toId),
                  hot = node === fromId || node === toId;
                return (
                  <path
                    key={"origin:" + fromId + ":" + toId}
                    d={`M0 ${from} C-22 ${from}, -22 ${to}, 0 ${to}`}
                    stroke={hot ? "#0b9588" : valid ? "#b48a3e" : "#c8ced9"}
                    strokeWidth={hot ? 2.5 : 1.75}
                    opacity={node && !hot ? 0.22 : 1}
                    fill="none"
                    strokeDasharray="4 3"
                  />
                );
              })}
              {edges.map(([i, a, b, valid, edgeKey]) => {
                const isClaimToClaim = i === 1 && !!d.claims[b];
                if (isClaimToClaim) {
                  const from = y(1, a),
                    to = y(1, b),
                    hot = node === a || node === b;
                  return (
                    <path
                      key={edgeKey}
                      d={`M370 ${from} C336 ${from}, 336 ${to}, 370 ${to}`}
                      stroke={hot ? "#0b9588" : valid ? "#79beaf" : "#c8ced9"}
                      strokeWidth={hot ? 2.5 : 1.5}
                      opacity={node && !hot ? 0.22 : 1}
                      fill="none"
                      strokeDasharray={valid ? "" : "4 4"}
                    />
                  );
                }
                const x = 260 + i * 370,
                  from = y(i, a),
                  to = y(i + 1, b),
                  hot = node === a || node === b;
                return (
                  <path
                    key={edgeKey}
                    d={`M${x} ${from} C${x + 60} ${from},${x + 50} ${to},${x + 110} ${to}`}
                    stroke={hot ? "#0b9588" : valid ? "#79beaf" : "#c8ced9"}
                    strokeWidth={hot ? 2.5 : 1.5}
                    opacity={node && !hot ? 0.22 : 1}
                    fill="none"
                    strokeDasharray={valid ? "" : "4 4"}
                  />
                );
              })}
            </svg>
            {cols.map((ids, i) =>
              ids.map((id) => {
                const a = art(id),
                  src = d.sources[id],
                  c = d.claims[id],
                  ok = a ? a.status === "VALID" : !!view[id].stamp;
                const Icon =
                  i === 1 ? GitBranch : icon(src?.kind || a?.kind || "");
                const pending =
                  c?.review === "PENDING" ||
                  (src?.id === d.newspaper &&
                    !src.policy[scope] &&
                    !newspaperEverAdded);
                const changed = impact?.changes[id] || impact?.artifacts[id];
                const status = ok
                  ? "Allowed"
                  : pending
                    ? "Pending"
                    : a?.status || "Blocked";
                return (
                  <button
                    title={label(id) + " · " + status}
                    key={id}
                    className={
                      "node col" +
                      i +
                      (node === id ? " picked" : "") +
                      (changed ? " changed" : "") +
                      (!ok ? " denied" : "")
                    }
                    style={{
                      left: i * 37 + "%",
                      top: y(i, id),
                      opacity:
                        node && node !== id && !focus.includes(id) ? 0.52 : 1,
                    }}
                    onClick={() => select(node === id ? "" : id)}
                  >
                    <Icon />
                    <span>{label(id)}</span>
                    <i
                      className={
                        ok
                          ? "ok"
                          : pending || status === "STALE"
                            ? "paused"
                            : "off"
                      }
                      aria-label={status}
                    />
                  </button>
                );
              }),
            )}
          </div>
        </div>
      </div>
      <div className="legend">
        <span>
          <i className="ok" />
          Allowed
        </span>
        <span>
          <i className="off" />
          Blocked
        </span>
        <span>
          <i className="paused" />
          Pending / stale
        </span>
        {impact && <span>◆ Changed</span>}
        <div className="spacer" />
        Select a node to inspect
      </div>
      {node && (
        <div className="inspect">
          <strong>{label(node)}</strong>
          {source && (
            <>
              <p>{source.body}</p>
              <p>
                {source.origin
                  ? "Copied from " +
                    label(source.origin) +
                    (view[node].roots.length
                      ? " (root: " +
                        view[node].roots.map(label).join(", ") +
                        ")"
                      : "")
                  : "Independent source"}{" "}
                · {scopeName(scope)} label{" "}
                {source.policy[scope] ? "allowed" : "off"} · Effective access{" "}
                {view[node].stamp ? "allowed" : "blocked"}
              </p>
            </>
          )}
          {claim && (
            <>
              <p>{claim.text}</p>
              {claim.supports.map((j, i) => (
                <div key={j.id} className="proof">
                  {i > 0 && <small>OR</small>}{" "}
                  {j.members.map((m) => label(m.id)).join(" AND ")}{" "}
                  <Status
                    tone={view[node].valid.includes(j.id) ? "green" : "red"}
                  >
                    {view[node].valid[0] === j.id
                      ? "Selected"
                      : view[node].valid.includes(j.id)
                        ? "Alternative"
                        : "Blocked"}
                  </Status>
                </div>
              ))}
              <p>
                {view[node].valid.length} valid supports · Roots{" "}
                {view[node].roots.map(label).join(", ") || "—"}
              </p>
            </>
          )}
          {artifact && (
            <>
              <p>
                {artifact.status} · Epoch {artifact.generation} ·{" "}
                {artifact.parent
                  ? "Derived from " + label(artifact.parent)
                  : "Direct generation"}
              </p>
              {Object.entries(artifact.proofs).map(([id, p]) => (
                <p key={id}>
                  {label(id)} ← {p.roots.map(label).join(" + ")}
                </p>
              ))}
            </>
          )}
        </div>
      )}
    </section>
  );
}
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
  page,
  go,
  work,
  start,
  me,
  busy,
}: {
  page: string;
  go: (p: string) => void;
  work: Work;
  start: (m: Me) => void;
  me: Me;
  busy: boolean;
}) {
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
        await api("admin/" + url, body);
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
  const staged = !d.sources[d.newspaper].policy.PUBLIC;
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
        <MapView {...{ d, go }} full />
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
          sub="Monitor access and trace how permissions affect the archive."
        >
          <button onClick={() => show("reset")}>
            <RotateCcw />
            Reset demo
          </button>
          <button onClick={() => show("letter")}>
            <Mail />
            Read consent letter
          </button>
          {staged && (
            <button
              className="primary"
              onClick={() =>
                simulate({
                  source_id: d.newspaper,
                  audience: "PUBLIC",
                  allowed: true,
                  stage: true,
                })
              }
            >
              <Plus />
              Add newspaper
            </button>
          )}
        </Heading>
        <Cards
          items={[
            [Globe2, "Public claims", count("PUBLIC"), "green"],
            [LockKeyhole, "Research claims", count("PRIVATE_RESEARCH"), "blue"],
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
              "purple",
            ],
          ]}
        />
        <div className="split">
          <MapView {...{ d, go }} full={false} />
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
