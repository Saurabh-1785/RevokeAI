import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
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
    [password, setPass] = useState("");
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
                  onChange={() => {
                    setUser(value);
                    setPass("");
                  }}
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
    [page, go] = useState("Overview"),
    [open, menu] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [failure, setFailure] = useState("");
  const [updated, setUpdated] = useState(false);
  const applied = useRef<number | null>(null);
  const previous = useRef<Me | undefined>(undefined);
  const start = (m: Me) => {
    const old = previous.current;
    if (m.role !== old?.role) setUpdated(false);
    else if (m.epoch !== old?.epoch) {
      setUpdated(true);
      setNotice("");
      setFailure("");
    }
    if (m.role !== old?.role) {
      applied.current = null;
      go(
        m.role === "admin"
          ? "Overview"
          : m.role === "staff"
            ? "Private research"
            : "Public chat",
      );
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
    window.addEventListener("pageshow", poll);
    return () => {
      mounted = false;
      clearInterval(id);
      window.removeEventListener("pageshow", poll);
    };
  }, []);
  const work: Work = async (job, message) => {
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      await job();
      if (message) setNotice(message);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Request failed");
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
          onClick={() => {
            setUpdated(false);
            go(name);
            menu(false);
            setFailure("");
            window.scrollTo(0, 0);
          }}
        >
          <Icon />
          {name}
        </button>
      );
    });
  const banner = (failure || notice) && (
    <div className={"toast " + (failure ? "failure" : "")} role="alert">
      {failure || notice}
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
        <div className="empty">Opening archive…</div>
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
      {open && <div className="scrim" onClick={() => menu(false)} />}
      <aside className={open ? "open" : ""}>
        <Logo />
        <div className="sideLabel">Workspace</div>
        {admin && nav(["Overview", "Claim graph", "Sources", "Artifacts"])}
        {nav(["Public chat"])}
        {!admin && nav(["Artifacts"])}
        {me.role !== "visitor" && (
          <>
            <div className="sideLabel">Staff tools</div>
            {nav(["Private research", "Classroom", "Public exhibit"])}
          </>
        )}
        {admin && (
          <>
            <div className="sideLabel">Evaluation</div>
            {nav(["Before & after", "Audit lab", "Benchmark"])}
          </>
        )}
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
      <div className="body">
        <header>
          <button
            className="hamb plain"
            aria-label="Navigation"
            onClick={() => menu(!open)}
          >
            <Menu />
          </button>
          <div className="crumb">
            <Landmark /> Maritime Museum <ChevronRight />{" "}
            <strong>{page}</strong>
          </div>
          <div className="spacer" />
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
              key={me.epoch}
              {...{ page, go, work, start, me, busy }}
            />
          ) : (
            <Workspace
              updated={updated}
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
