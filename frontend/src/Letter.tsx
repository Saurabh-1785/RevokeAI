import { useState } from "react";
import { Mail, ScanEye } from "lucide-react";
import { api, scopeName, type Data, type Scope } from "./api";
import { Status } from "./Common";

const sample =
  "Please take my story out of the public tour and chatbot, including translations. You can keep it for staff research.";
type Reading = {
  source_id: string;
  changes: {
    audience: Scope;
    allowed: boolean;
    quote: string;
    current: boolean;
  }[];
  unclear: string[];
  mode: string;
};

export function Letter({
  d,
  live,
  busy,
  preview,
}: {
  d: Data;
  live: boolean;
  busy: boolean;
  preview: (c: {
    source_id: string;
    audience: Scope;
    allowed: boolean;
  }) => void;
}) {
  const [source, pick] = useState(d.interview),
    [letter, write] = useState(sample),
    [model, useModel] = useState(false),
    [reading, set] = useState<Reading>(),
    [err, error] = useState(""),
    [waiting, wait] = useState(false);
  const clear = () => set(undefined);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        error("");
        clear();
        wait(true);
        try {
          set(
            await api<Reading>("admin/consent/letter", {
              source_id: source,
              letter,
              use_model: model,
            }),
          );
        } catch (e) {
          error(e instanceof Error ? e.message : "Could not read the letter");
        } finally {
          wait(false);
        }
      }}
    >
      <p>
        Paste what the speaker wrote. The archive suggests permission changes.
        Nothing changes until you preview and apply each one.
      </p>
      <label>
        Speaker’s record
        <select
          value={source}
          disabled={waiting}
          onChange={(e) => {
            pick(e.target.value);
            clear();
          }}
        >
          {Object.values(d.sources)
            .filter((s) => !s.origin)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
        </select>
      </label>
      <label>
        Letter
        <textarea
          required
          rows={4}
          maxLength={4000}
          disabled={waiting}
          value={letter}
          onChange={(e) => {
            write(e.target.value);
            clear();
          }}
        />
      </label>
      {live && (
        <label className="check">
          <input
            type="checkbox"
            checked={model}
            onChange={(e) => useModel(e.target.checked)}
          />
          Send this letter to the configured AI model
        </label>
      )}
      <button
        className="primary wide"
        disabled={waiting || busy || !letter.trim()}
      >
        <Mail />
        {waiting ? "Reading…" : "Read letter"}
      </button>
      {err && <p role="alert">{err}</p>}
      {reading && (
        <div className="impact" aria-live="polite">
          <small>{reading.mode} reading</small>
          {reading.changes.map((c) => (
            <div key={c.audience} className="request">
              <div className="row">
                <strong>{scopeName(c.audience)}</strong>
                <Status tone={c.allowed ? "green" : "red"}>
                  {c.allowed ? "Allow" : "Withdraw"}
                </Status>
              </div>
              <p>“{c.quote}”</p>
              {c.allowed === c.current ? (
                <small>Already set this way.</small>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    preview({
                      source_id: reading.source_id,
                      audience: c.audience,
                      allowed: c.allowed,
                    })
                  }
                >
                  <ScanEye />
                  Preview this change
                </button>
              )}
            </div>
          ))}
          {reading.unclear.map((q) => (
            <div key={q} className="request">
              <Status tone="amber">Needs your decision</Status>
              <p>“{q}”</p>
            </div>
          ))}
          {!reading.changes.length && !reading.unclear.length && (
            <p>No permission request found. Use Consent control instead.</p>
          )}
        </div>
      )}
    </form>
  );
}
