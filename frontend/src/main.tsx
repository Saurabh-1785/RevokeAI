import { Palette, resolve, route, sections } from "./Navigation";
import { Skeleton } from "./Common";
import { useState, useEffect, useRef, Fragment } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  Search,
  LayoutDashboard,
  Network,
  FileStack,
  MessageSquareText,
  ShieldCheck,
  ChartNoAxesColumn,
  Landmark,
  LogOut,
  ChevronRight,
  Menu,
  X,
  ArrowRight,
  KeyRound,
  Globe2,
  Mic,
  BookOpen,
  FileText,
  History,
  Database,
  LockKeyhole,
  ScanLine,
  type LucideIcon,
  GraduationCap,
  GitCompareArrows,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { api, type Me, type Work } from "./api";
import { Admin } from "./Admin";
import { Workspace } from "./Workspace";

const pages: Record<string, LucideIcon> = {
  Overview: LayoutDashboard,
  "Claim graph": Network,
  Sources: Database,
  Artifacts: FileStack,
  "Public chat": MessageSquareText,
  "Private research": BookOpen,
  Classroom: GraduationCap,
  "Public exhibit": Globe2,
  "Before & after": GitCompareArrows,
  "Audit lab": ShieldCheck,
  Benchmark: ChartNoAxesColumn,
};
export function Logo() {
  return (
    <div className="logo">
      <img src="/mark.svg" alt="" />
      Revoke<span>AI</span>
    </div>
  );
}
function Login({
  start,
  work,
  busy,
}: {
  start: (m: Me) => void;
  work: Work;
  busy: boolean;
}) {
  const [username, setUser] = useState("admin"),
    [password, setPass] = useState("123456");
  return (
    <main className="login">
      <section className="cover">
        <Logo />
        <div className="coverCopy">
          <span className="eyebrow">
            MARITIME MUSEUM &nbsp; / &nbsp; ARCHIVE
          </span>
          <h1>
            Memory with
            <br />
            <em>consent.</em>
          </h1>
          <p>
            Trace every claim to its source. Control what the archive can share
            as permissions change.
          </p>
        </div>
        <div className="orbit" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ring" style={{ inset: i * 55 }} />
          ))}
          {[Mic, FileText, BookOpen, Globe2, ScanLine, LockKeyhole].map(
            (Icon, i) => (
              <i
                key={i}
                style={{
                  left:
                    50 + Math.cos(i * 1.047 + 0.17) * (i % 2 ? 40 : 31) + "%",
                  top:
                    50 + Math.sin(i * 1.047 + 0.17) * (i % 2 ? 40 : 31) + "%",
                }}
              >
                <Icon />
              </i>
            ),
          )}
          <i className="orb">
            <ShieldCheck />
          </i>
        </div>
        <small>RevokeAI &nbsp; / &nbsp; Revocable Intelligence</small>
      </section>
      <section className="sign">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            work(async () =>
              start(await api<Me>("auth/login", { username, password })),
            );
          }}
        >
          <div className="badgeIcon">
            <KeyRound />
          </div>
          <h1>Sign in to the archive</h1>
          <p>Choose your local demo account.</p>
          <fieldset className="roles">
            <legend>Account</legend>
            {[
              [
                "admin",
                "Administrator",
                "Manage consent and inspect every source.",
              ],
              [
                "staff",
                "Museum staff",
                "Research, prepare lessons and build exhibits.",
              ],
              [
                "visitor",
                "Public visitor",
                "Ask questions and listen to the public tour.",
              ],
            ].map(([value, name, scope]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="account"
                  value={value}
                  checked={username === value}
                  onChange={() => setUser(value)}
                />
                <span>
                  <b>{name}</b>
                  <small>{scope}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPass(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="Enter demo password"
            />
          </label>
          <p className="demoPassword">
            Demo password <b>123456</b> is filled in for every account.
          </p>
          <button className="primary wide" disabled={busy}>
            Sign in <ArrowRight />
          </button>
          <p className="hint">
            <LockKeyhole /> Local demo · Synthetic records only
          </p>
        </form>
      </section>
    </main>
  );
}
function App() {
  const [me, setMe] = useState<Me>(),
    [page, setPage] = useState("Overview"),
    [open, menu] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [failure, setFailure] = useState("");
  const [palette, showPalette] = useState(false);
  const [updated, setUpdated] = useState(false);
  const applied = useRef<number | null>(null);
  const previous = useRef<Me | undefined>(undefined);
  const go = (name: string, replace = false) => {
    const role = previous.current?.role;
    if (!role) return;
    const next = resolve(role, route(name));
    const hash = route(next);
    if (location.hash !== hash || location.search) {
      if (replace) history.replaceState(null, "", location.pathname + hash);
      else history.pushState(null, "", location.pathname + hash);
    }
    setPage(next);
    setUpdated(false);
    menu(false);
    showPalette(false);
    setFailure("");
    setNotice("");
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const navigate = () => {
      const role = previous.current?.role;
      if (role) go(resolve(role, location.hash), true);
    };
    const keys = (e: KeyboardEvent) => {
      if (!previous.current?.role) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (document.querySelector("dialog[open]:not(.palette)")) return;
        menu(false);
        showPalette((v) => !v);
      }
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const nav = document.querySelector("aside")!;
    const buttons = nav.querySelectorAll("button");
    const trigger = document.querySelector<HTMLButtonElement>(".hamb");
    buttons[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu(false);
      if (e.key === "Tab") {
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    };
    const resize = () => {
      if (innerWidth > 960) menu(false);
    };
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
      trigger?.focus();
    };
  }, [open]);
  const start = (m: Me) => {
    const old = previous.current;
    if (m.role !== old?.role) setUpdated(false);
    else if (m.epoch !== old?.epoch) {
      setUpdated(true);
      showPalette(false);
      menu(false);
      setNotice("");
      setFailure("");
    }
    if (m.role !== old?.role) {
      applied.current = null;
      showPalette(false);
      if (m.role) {
        const next = resolve(m.role, location.hash);
        history.replaceState(null, "", location.pathname + route(next));
        setPage(next);
      } else if (old?.role) history.replaceState(null, "", location.pathname);
      menu(false);
      setNotice("");
      setFailure("");
    }
    if (
      m.role !== old?.role ||
      m.epoch !== old?.epoch ||
      m.edition !== old?.edition
    ) {
      setMe(m);
      previous.current = m;
    }
  };
  useEffect(() => {
    let mounted = true;
    let pending = false;
    const poll = async () => {
      if (pending) return;
      pending = true;
      const snapshot = previous.current;
      try {
        const m = await api<Me>("auth/me");
        if (mounted && snapshot === previous.current) {
          setFailure((f) => (f === "Connection lost. Retrying…" ? "" : f));
          start(m);
        }
      } catch {
        if (mounted && snapshot === previous.current) {
          previous.current = undefined;
          setMe(undefined);
          setFailure("Connection lost. Retrying…");
        }
      } finally {
        pending = false;
      }
    };
    poll();
    const id = setInterval(poll, 1200);
    const hide = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      previous.current = undefined;
      flushSync(() => setMe(undefined));
    };
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", poll);
    window.addEventListener("focus", poll);
    return () => {
      mounted = false;
      clearInterval(id);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", poll);
      window.removeEventListener("focus", poll);
    };
  }, []);
  const work: Work = async (job, message) => {
    const session = previous.current;
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      await job();
      if (
        message &&
        session?.role === previous.current?.role &&
        session?.epoch === previous.current?.epoch
      )
        setNotice(message);
    } catch (e) {
      if (session === previous.current)
        setFailure(
          e instanceof Error && !(e instanceof TypeError)
            ? e.message
            : "Could not reach the archive. Check your connection and try again.",
        );
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(""), 4300);
      return () => clearTimeout(id);
    }
  }, [notice]);
  const admin = me?.role === "admin";
  const nav = (items: string[]) =>
    items.map((name) => {
      const Icon = pages[name];
      return (
        <button
          key={name}
          className={name === page ? "active" : ""}
          aria-current={name === page ? "page" : undefined}
          onClick={() => go(name)}
        >
          <Icon />
          {name}
        </button>
      );
    });
  const banner = (failure || notice) && (
    <div className={"toast " + (failure ? "failure" : "")} role="alert">
      {failure || notice}
      {failure && <button onClick={() => location.reload()}>Reload</button>}
      <button
        aria-label="Dismiss"
        className="plain"
        onClick={() => {
          setNotice("");
          setFailure("");
        }}
      >
        <X />
      </button>
    </div>
  );
  if (!me)
    return (
      <>
        {banner}
        <Skeleton label="Opening archive" />
      </>
    );
  if (!me.role)
    return (
      <>
        {banner}
        <Login {...{ start, work, busy }} />
      </>
    );
  return (
    <div className="shell">
      {banner}
      {palette && (
        <Palette role={me.role} go={go} close={() => showPalette(false)} />
      )}
      {open && <div className="scrim" onClick={() => menu(false)} />}
      <aside aria-label="Navigation" className={open ? "open" : ""}>
        <Logo />
        {sections(me.role).map(({ name, items }) => (
          <Fragment key={name}>
            <div className="sideLabel">{name}</div>
            {nav(items)}
          </Fragment>
        ))}
        <div className="profile">
          <b>{me.role[0].toUpperCase()}</b>
          <div>
            <strong>
              {admin
                ? "Administrator"
                : me.role === "staff"
                  ? "Museum staff"
                  : "Visitor"}
            </strong>
            <small>Local demo</small>
          </div>
          <button
            aria-label="Sign out"
            title="Sign out"
            onClick={() =>
              work(async () => {
                await api("auth/logout", {});
                start({ ...me, role: null });
              })
            }
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="body" inert={open}>
        <header>
          <button
            className="hamb plain"
            aria-label="Navigation"
            aria-expanded={open}
            onClick={() => menu(!open)}
          >
            <Menu />
          </button>
          <div className="crumb">
            <Landmark /> Maritime Museum <ChevronRight />{" "}
            <strong>{page}</strong>
          </div>
          <div className="spacer" />
          <button
            aria-label="Quick navigation"
            className="quick"
            onClick={() => showPalette(true)}
          >
            <Search />
            <span>Quick navigation</span>
            <kbd>Ctrl / ⌘ K</kbd>
          </button>
          {me.role !== "visitor" && (
            <>
              <span
                className={"mode" + (me.mode === "Live enabled" ? " live" : "")}
              >
                <i />
                {me.mode}
              </span>
              <span className="epoch">
                <History /> Epoch {me.epoch}
              </span>
            </>
          )}
        </header>
        <main className={"content " + (busy ? "busy" : "")} aria-busy={busy}>
          {admin &&
          ![
            "Public chat",
            "Private research",
            "Classroom",
            "Public exhibit",
          ].includes(page) ? (
            <Admin
              applied={applied}
              key={page + me.epoch}
              start={(next) => {
                if (previous.current === me) start(next);
              }}
              {...{ page, go, work, me, busy }}
            />
          ) : (
            <Workspace
              updated={updated}
              onEpoch={(epoch) => {
                const current = previous.current;
                if (
                  current?.role === me.role &&
                  current.epoch === me.epoch &&
                  epoch > me.epoch
                )
                  start({ ...current, epoch });
              }}
              key={[page, me.role, me.epoch].join("-")}
              {...{ page, me, work, busy }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
