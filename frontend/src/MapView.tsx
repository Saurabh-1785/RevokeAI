import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  ArrowUpRight,
  Mic,
  CalendarDays,
  Newspaper,
  Copy,
  FileText,
  Headphones,
  Languages,
  MessageSquareText,
  BookOpen,
  GitBranch,
} from "lucide-react";
import { scopeName, scopes, type Scope, type Data } from "./api";
import { Status } from "./Common";
import { ChangeSummary, FlowEdge } from "./Propagation";
export const icon = (name: string) =>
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
export function MapView({
  applied,
  d,
  full,
  go,
}: {
  applied: RefObject<number | null>;
  d: Data;
  full: boolean;
  go: (p: string) => void;
}) {
  const event = d.events[0];
  const [initial] = useState(() =>
    applied.current === d.epoch && event?.epoch === d.epoch
      ? scopes.find((s) => event.views?.[s])
      : undefined,
  );
  const [playing, play] = useState(
    () => !!initial && !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [scope, set] = useState<Scope>(initial || "PUBLIC"),
    [node, select] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!initial) return;
    applied.current = null;
    scroller.current?.closest("section")?.scrollIntoView({ block: "center" });
    if (!playing) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => play(false);
    const timer = setTimeout(finish, 1500);
    motion.addEventListener("change", finish);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", finish);
    };
  }, [initial, applied]);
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
  const edges: [number, string, string, boolean, string, string?][] = [];
  claims.forEach((c) =>
    c.supports.forEach((j) =>
      j.members.forEach((m) =>
        edges.push([
          d.sources[m.id] ? 0 : 1,
          m.id,
          c.id,
          view[c.id].valid.includes(j.id),
          j.id + ":" + m.id,
          j.id,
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
    <section className={"panel map" + (playing ? " propagating" : "")}>
      <div className="panelHead">
        <h2>Evidence lineage</h2>
        <div className="spacer" />
        <Toggle
          scope={scope}
          set={(s) => {
            play(false);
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
      {impact && <ChangeSummary d={d} impact={impact} />}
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
                  <FlowEdge
                    key={fromId + toId}
                    curve={`M0 ${from} C-22 ${from}, -22 ${to}, 0 ${to}`}
                    valid={valid}
                    dashed
                    hot={hot}
                    dim={!!node && !hot}
                    playing={playing}
                    delay={180}
                    pulse={
                      impact?.changes[toId]
                        ? valid
                          ? "var(--teal)"
                          : "var(--red)"
                        : undefined
                    }
                    replaced={false}
                  />
                );
              })}
              {edges.map(([i, a, b, valid, key, support]) => {
                const same = i === 1 && !!d.claims[b];
                const x = 260 + i * 370,
                  from = y(i, a),
                  to = y(same ? 1 : i + 1, b);
                const curve = same
                  ? `M370 ${from} C336 ${from}, 336 ${to}, 370 ${to}`
                  : `M${x} ${from} C${x + 60} ${from},${x + 50} ${to},${x + 110} ${to}`;
                const change = impact?.changes[b];
                const replaced =
                  !!support &&
                  !!impact?.replaced.includes(b) &&
                  change?.after.valid[0] === support;
                const affected = impact?.artifacts[b];
                const changed =
                  support &&
                  change &&
                  (change.before.valid.includes(support) !== valid ||
                    (valid && impact?.changes[a]));
                const pulse = replaced
                  ? "var(--blue)"
                  : affected
                    ? affected === "STALE"
                      ? "var(--amber)"
                      : "var(--red)"
                    : changed
                      ? valid
                        ? "var(--teal)"
                        : "var(--red)"
                      : undefined;
                const hot = node === a || node === b;
                return (
                  <FlowEdge
                    key={key}
                    previous={
                      !!support &&
                      change?.before.valid[0] === support &&
                      change.after.valid[0] !== support
                    }
                    {...{ curve, valid, hot, playing, replaced, pulse }}
                    dim={!!node && !hot}
                    delay={affected ? 925 : replaced ? 495 : same ? 450 : 185}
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
                const switched = impact?.replaced.includes(id);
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
                      (switched ? " switched" : "") +
                      (!ok ? " denied" : "")
                    }
                    style={{
                      animationDelay:
                        (i === 0
                          ? id === event?.source_id
                            ? 0
                            : 500
                          : i === 1
                            ? switched
                              ? 845
                              : 560
                            : 1240) + "ms",
                      left: i * 37 + "%",
                      top: y(i, id),
                      opacity:
                        node && node !== id && !focus.includes(id) ? 0.52 : 1,
                    }}
                    aria-label={
                      label(id) +
                      " · " +
                      status +
                      (switched ? " · New source" : "")
                    }
                    onClick={() => select(node === id ? "" : id)}
                  >
                    <Icon />
                    <span>
                      {label(id)}
                      {switched && <small>New source</small>}
                    </span>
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
