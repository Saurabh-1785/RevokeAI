import { useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  GitBranch,
  Play,
} from "lucide-react";
import { date, type Report } from "./api";
import { Cards, Heading, Status } from "./Common";
export function Audit({ r, run }: { r: Report | null; run: () => void }) {
  const [category, filter] = useState(""),
    [search, find] = useState(""),
    [failures, toggle] = useState(false);
  const categories = [...new Set(r?.cases.map((c) => c.category))];
  const groups = categories
    .filter((name) => !category || category === name)
    .map((name) => {
      const cases = r!.cases.filter((c) => c.category === name);
      const matches = cases.filter(
        (c) =>
          (!failures || !c.passed) &&
          [c.name, c.category, c.actual, c.expected]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
      );
      return {
        name,
        matches,
        total: cases.length,
        passed: cases.filter((c) => c.passed).length,
      };
    })
    .filter((g) => g.matches.length)
    .sort((a, b) => b.total - b.passed - (a.total - a.passed));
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
                r.passed === r.cases.length ? "green" : "red",
              ],
              [
                r.leaks ? ShieldAlert : ShieldCheck,
                "Disclosure failures",
                r.leaks + " / " + r.negative,
                r.leaks ? "red" : "green",
              ],
              [
                CheckCircle2,
                "Facts retained",
                r.retained + " / " + r.expected,
                r.retained === r.expected ? "green" : "amber",
              ],
              [
                GitBranch,
                "Mixed answers",
                r.mixed + " / " + r.mixed_total,
                "neutral",
              ],
            ]}
          />
          {r.passed !== r.cases.length && (
            <div className="panel pad red" role="alert">
              <ShieldAlert /> {r.cases.length - r.passed} failed checks ·{" "}
              {r.leaks} disclosure failures{" "}
              <button
                onClick={() => {
                  filter("");
                  find("");
                  toggle(true);
                }}
              >
                Show failures
              </button>
            </div>
          )}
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
            <div className="filterBar">
              <input
                type="search"
                aria-label="Search cases"
                placeholder="Search cases and answers"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
              <select
                aria-label="Category"
                value={category}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <label className="check">
                <input
                  type="checkbox"
                  checked={failures}
                  onChange={(e) => toggle(e.target.checked)}
                />
                Failures only
              </label>
            </div>
            {!groups.length && (
              <div className="empty">
                No matching cases.{" "}
                <button
                  onClick={() => {
                    filter("");
                    find("");
                    toggle(false);
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
            {groups.map((g) => (
              <section key={g.name} className="auditGroup">
                <h3>
                  {g.name}
                  <Status tone={g.passed === g.total ? "green" : "red"}>
                    {g.passed} / {g.total} passed
                  </Status>
                </h3>
                {g.matches.map((c, i) => (
                  <details
                    key={c.name + i}
                    className={c.passed ? "" : "failed"}
                  >
                    <summary>
                      <Status tone={c.passed ? "green" : "red"}>
                        {c.passed ? "Pass" : "Fail"}
                      </Status>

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
