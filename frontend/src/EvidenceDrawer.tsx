import { Modal, Status } from "./Common";
import { scopeName, type Scope, type Data } from "./api";

export function EvidenceDrawer({
  d,
  scope,
  node,
  close,
}: {
  d: Data;
  scope: Scope;
  node: string;
  close: () => void;
}) {
  const view = d.views[scope];
  const art = (id: string) => d.artifacts.find((a) => a.id === id);
  const label = (id: string) =>
    d.sources[id]?.title || d.claims[id]?.label || art(id)?.kind || id;
  const source = d.sources[node],
    claim = d.claims[node],
    artifact = art(node);
  const allowed = artifact ? artifact.status === "VALID" : !!view[node]?.stamp;
  const pending =
    claim?.review === "PENDING" ||
    artifact?.status === "STALE" ||
    (node === d.newspaper &&
      !view[node]?.stamp &&
      !d.events.some((e) => e.source_id === node));
  const roots = artifact
    ? [...new Set(Object.values(artifact.proofs).flatMap((p) => p.roots))]
    : view[node]?.roots || [];
  const explanation =
    artifact?.status === "STALE"
      ? "The evidence changed. Rebuild this edition before sharing it."
      : artifact && !allowed
        ? "This edition no longer has the required evidence."
        : claim?.review === "PENDING"
          ? "A reviewer must verify this statement before it can be used."
          : claim?.review === "REJECTED"
            ? "A reviewer rejected this statement."
            : source
              ? !source.policy[scope]
                ? "This source has no permission for this audience."
                : source.origin
                  ? allowed
                    ? `Allowed because the original source, ${label(source.origin)}, also permits this use.`
                    : `Blocked because the original source, ${label(source.origin)}, cannot be used here.`
                  : "This independent source permits use by this audience."
              : allowed
                ? `Allowed because ${roots.map(label).join(" and ")} ${roots.length === 1 ? "supports" : "support"} it.`
                : "No complete set of allowed sources supports this statement.";
  return (
    <Modal className="drawer" title={label(node)} close={close}>
      <Status tone={allowed ? "green" : pending ? "amber" : "red"}>
        {scopeName(scope)} ·{" "}
        {allowed ? "Allowed" : pending ? "Needs review" : "Blocked"}
      </Status>
      <p className="explanation">{explanation}</p>
      <div className="inspect">
        <h3>Technical proof</h3>
        {source && (
          <>
            <p>{source.body}</p>
            <p>
              {source.origin
                ? "Copied from " +
                  label(source.origin) +
                  (view[node].roots.length
                    ? " (root: " + view[node].roots.map(label).join(", ") + ")"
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
    </Modal>
  );
}
