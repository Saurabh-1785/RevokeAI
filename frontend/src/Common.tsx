import { useRef, useLayoutEffect, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
export function Status({
  children,
  tone = "green",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"status " + tone}>{children}</span>;
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
export function Modal({
  className,
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog aria-label={title} className={className} ref={ref} onCancel={close}>
      <div className="panelHead">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close} className="plain">
          <X />
        </button>
      </div>
      <div className="pad">{children}</div>
    </dialog>
  );
}
export function Cards({
  items,
}: {
  items: [LucideIcon, string, string | number, string][];
}) {
  return (
    <div className="metrics">
      {items.map(([Icon, name, value, tone]) => (
        <section className="panel stat" key={name}>
          <div className={"badgeIcon " + tone}>
            <Icon />
          </div>
          <div>
            <small>{name}</small>
            <strong>{value}</strong>
          </div>
        </section>
      ))}
    </div>
  );
}

export function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="skeleton">
      <i />
      <i />
      <i />
    </div>
  );
}
