import { useState, useEffect, useRef } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Modal } from "./Common";

export const sections = (role: string) =>
  [
    {
      name: "Workspace",
      items:
        role === "admin"
          ? ["Overview", "Claim graph", "Sources", "Artifacts", "Public chat"]
          : ["Public chat", "Artifacts"],
    },
    {
      name: "Staff tools",
      items:
        role === "visitor"
          ? []
          : ["Private research", "Classroom", "Public exhibit"],
    },
    {
      name: "Evaluation",
      items:
        role === "admin" ? ["Before & after", "Audit lab", "Benchmark"] : [],
    },
  ].filter((group) => group.items.length);

const pages = (role: string) => sections(role).flatMap((s) => s.items);
export const route = (name: string) =>
  "#/" + name.toLowerCase().replace(/[^a-z]+/g, "-");
export function resolve(role: string, hash: string) {
  return (
    pages(role).find((p) => route(p) === hash) ??
    (role === "admin"
      ? "Overview"
      : role === "staff"
        ? "Private research"
        : "Public chat")
  );
}

export function Palette({
  role,
  go,
  close,
}: {
  role: string;
  go: (p: string) => void;
  close: () => void;
}) {
  const [search, write] = useState(""),
    [current, select] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const commands = pages(role).map((name) => ({ name, run: () => go(name) }));
  commands.push(
    {
      name: "Ask the museum",
      run: () => {
        go("Public chat");
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLTextAreaElement>(".composer textarea")
            ?.focus(),
        );
      },
    },
    { name: "Back to top", run: () => window.scrollTo(0, 0) },
  );
  const results = commands.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const execute = (i: number) => {
    close();
    results[i]?.run();
  };
  return (
    <Modal className="palette" title="Quick navigation" close={close}>
      <label>
        <Search />
        <input
          role="combobox"
          aria-label="Search pages and actions"
          aria-expanded="true"
          aria-controls="choices"
          aria-activedescendant={results.length ? "item-" + current : undefined}
          autoComplete="off"
          ref={ref}
          placeholder="Search pages and actions"
          value={search}
          onChange={(e) => {
            write(e.target.value);
            select(0);
          }}
          onKeyDown={(e) => {
            if (!results.length) return;
            if (e.key === "Enter") execute(current);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const i =
                (current + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
                results.length;
              select(i);
              document
                .getElementById("item-" + i)
                ?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
      </label>
      <div id="choices" role="listbox" aria-label="Available commands">
        {results.map(({ name }, i) => (
          <button
            role="option"
            key={name}
            tabIndex={-1}
            aria-selected={current === i}
            id={"item-" + i}
            onClick={() => execute(i)}
          >
            {name}
            <ArrowRight />
          </button>
        ))}
      </div>
      {!results.length && <p role="status">No matching pages or actions.</p>}
    </Modal>
  );
}
