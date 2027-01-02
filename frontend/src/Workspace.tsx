import { Conversation, Refs } from "./Conversation";
import { useLayoutEffect, useEffect, useState, useRef } from "react";
import {
  Headphones,
  FileText,
  Globe2,
  Languages,
  AudioLines,
  LockKeyhole,
  StopCircle,
  Landmark,
} from "lucide-react";
import { api, type Work, type Me, type Artifact } from "./api";
import { Skeleton, Heading, Status } from "./Common";

type DisplayArtifact = Artifact & {
  authorized_citations: { id: string; title: string }[];
  policy_epoch: number;
};
export function PlayButton({ id, work }: { id: string; work: Work }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, set] = useState(false);
  const stop = () => {
    const audio = ref.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      ref.current = null;
    }
    set(false);
  };
  useLayoutEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  return (
    <button
      onClick={() => {
        if (ref.current) {
          stop();
          return;
        }
        work(async () => {
          const audio = new Audio("/api/artifacts/" + id + "/audio");
          ref.current = audio;
          audio.onended = stop;
          try {
            await audio.play();
            if (ref.current === audio) set(true);
          } catch {
            if (ref.current === audio) {
              stop();
              throw Error("Audio unavailable. Refresh to check permissions.");
            }
          }
        });
      }}
    >
      {playing ? <StopCircle /> : <Headphones />}
      {playing ? "Stop" : "Play tour"}
    </button>
  );
}
export function Workspace({
  updated,
  onEpoch,
  me,
  page,
  work,
  busy,
}: {
  updated: boolean;
  onEpoch: (epoch: number) => void;
  page: string;
  me: Me;
  work: Work;
  busy: boolean;
}) {
  const [docs, save] = useState<DisplayArtifact[]>([]);
  const research = page === "Private research",
    exhibit = page === "Public exhibit",
    classroom = page === "Classroom",
    archive = page === "Artifacts";
  const purpose = research
    ? "research"
    : classroom
      ? "classroom"
      : exhibit
        ? "exhibit"
        : "visitor";
  const [pending, wait] = useState(true),
    [failed, fail] = useState(false);
  const load = async () => {
    wait(true);
    fail(false);
    try {
      const current = await api<DisplayArtifact[]>(
        "artifacts?purpose=" + purpose,
      );
      if (current.every((a) => a.policy_epoch === me.epoch)) save(current);
      else onEpoch(Math.max(...current.map((a) => a.policy_epoch)));
    } catch (e) {
      fail(true);
      throw e;
    } finally {
      wait(false);
    }
  };
  useEffect(() => {
    if (archive || exhibit || research) work(load);
  }, [me.edition]);
  const shown = docs
    .filter(
      (a) => !exhibit || ["Spanish caption", "Audio tour"].includes(a.kind),
    )
    .filter((a, i, arr) => arr.findIndex((v) => v.kind === a.kind) === i);
  return (
    <div className={"workspace " + purpose + (archive ? " editions" : "")}>
      <Heading
        title={page}
        sub={
          research
            ? "Staff-only answers and evidence for private research."
            : classroom
              ? "Prepare lessons using evidence its speakers allow in class."
              : exhibit
                ? "Create display materials using public evidence only."
                : archive
                  ? "Current public editions from the museum."
                  : "Explore the ferry crossing through the museum’s records."
        }
      >
        <Status tone={research || classroom ? "purple" : "green"}>
          {research || classroom ? <LockKeyhole /> : <Globe2 />}
          {research
            ? "Private research"
            : classroom
              ? "Classroom use"
              : "Public access"}
        </Status>
      </Heading>
      {!archive && (
        <Conversation {...{ onEpoch, updated, me, busy, work, purpose }} />
      )}
      {(archive || exhibit || research) && (
        <section className="panel">
          <div className="panelHead wrap">
            <h2>
              <Landmark />
              {research
                ? "Research archive"
                : exhibit
                  ? "Exhibit materials"
                  : "Public archive"}
            </h2>
            {exhibit && (
              <button
                className="primary"
                onClick={() =>
                  work(async () => {
                    await api("artifacts/translate", {});
                    await load();
                  }, "Spanish caption generated")
                }
              >
                <Languages />
                Generate Spanish caption
              </button>
            )}
          </div>
          {failed && (
            <div className="empty">
              Could not load editions.{" "}
              <button onClick={() => work(load)}>Retry</button>
            </div>
          )}
          {pending && !shown.length && <Skeleton label="Loading editions" />}
          {!pending && !failed && !shown.length && (
            <div className="empty">No current editions available.</div>
          )}
          {shown.map((a) => (
            <div key={a.id} className="artifact">
              {a.kind === "Audio tour" ? <AudioLines /> : <FileText />}
              <div>
                <strong>{a.kind}</strong>
                <small>
                  {me.role !== "visitor" && <>Epoch {a.generation} · </>}
                  {a.kind === "Audio tour"
                    ? "Synthesized locally on demand"
                    : "Museum edition"}
                </small>
                <p>{a.body}</p>
                <Refs result={a} />
              </div>
              {a.kind === "Audio tour" && (
                <PlayButton key={me.edition} id={a.id} work={work} />
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
