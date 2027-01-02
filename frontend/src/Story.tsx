import { ChevronDown, ChevronUp, Check, ArrowRight } from "lucide-react";
import { type Data } from "./api";

type Props = {
  d: Data;
  collapsed: boolean;
  toggle: () => void;
  go: (p: string) => void;
  letter: () => void;
  newspaper: () => void;
};

export function Story({ d, collapsed, toggle, go, letter, newspaper }: Props) {
  const publicInterview = d.sources[d.interview].policy.PUBLIC;
  const published = d.sources[d.newspaper].policy.PUBLIC;
  const current = publicInterview ? (published ? 1 : 0) : published ? 3 : 2;
  const steps = [
    {
      title: "Original archive",
      text: "The original answer came from Lina’s interview.",
      action: "Ask the archive",
      run: () => go("Public chat"),
    },
    {
      title: "Lina withdraws",
      text: d.sources[d.interview].policy.PRIVATE_RESEARCH
        ? "Staff can still use her account for research."
        : "Check the terms of Lina’s request.",
      action: "Read consent letter",
      run: letter,
      done: !publicInterview,
    },
    {
      title: "Newspaper arrives",
      text: "The Gazette confirms what the crowd carried.",
      action: published ? "Inspect sources" : "Add newspaper",
      run: published ? () => go("Sources") : newspaper,
      done: published,
    },
    {
      title: "See the proof",
      text: "Compare each sentence across audiences.",
      action: "Compare answers",
      run: () => go("Before & after"),
    },
  ];
  return (
    <section className="story panel" aria-label="Guided story">
      <div className="row">
        <strong>Follow Lina’s story</strong>
        <button className="plain" aria-expanded={!collapsed} onClick={toggle}>
          {collapsed ? (
            <>
              Show guide <ChevronDown />
            </>
          ) : (
            <>
              Hide guide <ChevronUp />
            </>
          )}
        </button>
      </div>
      {!collapsed && (
        <ol>
          {steps.map((step, i) => (
            <li
              key={step.title}
              aria-current={i === current ? "step" : undefined}
            >
              <h3>
                <b>{i + 1}</b>
                {step.title}
                {step.done && <Check aria-label="Complete" />}
              </h3>
              <p>{step.text}</p>
              <button className="link" onClick={step.run}>
                {step.action}
                <ArrowRight />
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
