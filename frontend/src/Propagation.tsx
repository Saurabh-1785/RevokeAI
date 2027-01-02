import { useLayoutEffect, useRef } from "react";
import { type Data, type Impact } from "./api";

export function ChangeSummary({ impact, d }: { impact: Impact; d: Data }) {
  const outputs = Object.keys(impact.artifacts).length;
  const items = [
    impact.blocked.length &&
      `${impact.blocked.length} ${impact.blocked.length === 1 ? "fact" : "facts"} withdrawn`,
    impact.replaced.length &&
      `${impact.replaced.length} kept with a new source`,
    impact.restored.length &&
      `${impact.restored.length} ${impact.restored.length === 1 ? "fact" : "facts"} restored`,
    `${outputs} ${outputs === 1 ? "output" : "outputs"} affected`,
  ].filter(Boolean);
  const roots = (ids: string[]) =>
    ids.map((id) => d.sources[id].title).join(" + ");
  return (
    <div role="status" className="changeSummary">
      <strong>{items.join(" · ")}</strong>
      {impact.replaced.map((id) => {
        const { before, after } = impact.changes[id];
        return (
          <div key={id}>
            {d.claims[id].label} · {roots(before.roots)} →{" "}
            <b>{roots(after.roots)}</b>
          </div>
        );
      })}
    </div>
  );
}

type EdgeProps = {
  curve: string;
  valid: boolean;
  hot: boolean;
  dim: boolean;
  delay: number;
  pulse?: string;
  playing: boolean;
  replaced: boolean;
  dashed?: boolean;
  previous?: boolean;
};

export function FlowEdge({
  curve,
  valid,
  hot,
  dim,
  delay,
  pulse,
  playing,
  replaced,
  dashed,
  previous,
}: EdgeProps) {
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  useLayoutEffect(() => {
    if (!playing || !pulse || !path.current || !dot.current) return;
    const line = path.current;
    const length = line.getTotalLength();
    const animation = dot.current.animate(
      Array.from({ length: 33 }, (_, i) => {
        const { x, y } = line.getPointAtLength((i * length) / 32);
        return {
          transform: `translate(${x}px,${y}px)`,
          opacity: i === 0 || i === 32 ? 0 : 1,
        };
      }),
      { duration: 420, delay, easing: "ease-in-out" },
    );
    return () => animation.cancel();
  }, [playing, pulse, curve, delay]);
  return (
    <g opacity={dim ? 0.23 : 1}>
      <path
        className={playing && replaced ? "newEdge" : undefined}
        ref={path}
        d={curve}
        stroke={
          hot
            ? "var(--teal)"
            : replaced
              ? "var(--blue)"
              : valid
                ? "var(--edge)"
                : "var(--inactive)"
        }
        strokeWidth={hot || replaced ? 3 : 1.7}
        fill="none"
        strokeDasharray={dashed || !valid ? "4 4" : undefined}
      />
      {previous && playing && (
        <path
          className="oldEdge"
          d={curve}
          stroke="var(--teal)"
          strokeWidth={3}
          fill="none"
        />
      )}
      {pulse && playing && <circle ref={dot} fill={pulse} opacity="0" r="6" />}
    </g>
  );
}
