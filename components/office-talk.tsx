import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type TalkPhase = "idle" | "walking" | "presenting" | "returning";

export const talkSlides = [
  {
    title: "Start with one real task",
    board: ["Pick a repeatable task", "Define what done looks like"],
    quote: "One ticket first. The swarm will cope.",
    detail: "Pick a recurring task you already know how to check, like drafting a test plan. Give the assistant an example, a clear outcome, and a stopping point.",
  },
  {
    title: "Give each agent one job",
    board: ["Research → Draft → Review", "Name a human owner"],
    quote: "Three agents. One ticket. Someone still owns it.",
    detail: "Split research, drafting, and review into small tasks. Pass the evidence and acceptance criteria at each handoff. Give one person the final call before anything ships.",
  },
  {
    title: "Ask for evidence you can check",
    board: ["Check sources", "Run the tests yourself"],
    quote: "‘All tests pass’ is my favorite unverified claim.",
    detail: "Check key claims against original sources. Run the tests on realistic inputs and inspect the results. If you can’t explain a change, keep it out of the release until you can.",
  },
  {
    title: "Protect the context you share",
    board: ["Use approved tools", "Redact client details"],
    quote: "A prompt box is a very tempting place to overshare.",
    detail: "Check your organization’s data rules before pasting client material. Use approved tools, redact sensitive details, and start with synthetic examples. Ask for approval before an agent sends or changes anything externally.",
  },
  {
    title: "Try one thing each week",
    board: ["Same task, same examples", "Compare time and errors"],
    quote: "New model on Monday. Same test case on Friday.",
    detail: "Pick one new capability and try it on the same examples you use today. Compare total time, including review, and count the errors that slip through. Keep what helps.",
  },
  {
    title: "Make learning a team habit",
    board: ["Pair on a real example", "Share what broke"],
    quote: "Bring one win and one spectacular failure.",
    detail: "Pair on an actual task, then share a working example and a failure in your team’s playbook. Give people time to practice and adjust the workflow with them.",
  },
] as const;

export function OfficeTalk({ phase, step, onStep, onSkip, onEnd }: {
  phase: TalkPhase;
  step: number;
  onStep: (step: number) => void;
  onSkip: () => void;
  onEnd: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const slide = talkSlides[step];
  const isLast = step === talkSlides.length - 1;

  useEffect(() => {
    if (phase === "presenting") titleRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (phase !== "presenting" || paused || isLast) return;
    let timer: number | undefined;
    function scheduleAdvance() {
      window.clearTimeout(timer);
      if (!document.hidden) {
        timer = window.setTimeout(() => onStep(step + 1), 3500 + slide.detail.length * 52);
      }
    }

    scheduleAdvance();
    document.addEventListener("visibilitychange", scheduleAdvance);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", scheduleAdvance);
    };
  }, [phase, paused, isLast, onStep, slide, step]);

  if (phase === "idle") return null;

  if (phase !== "presenting") {
    return (
      <div className="office-talk-travel">
        <p role="status">{phase === "walking" ? "JM is heading to the whiteboard" : "JM is heading back to his desk"}</p>
        {phase === "walking" && <button type="button" onClick={onSkip}>Skip walk</button>}
      </div>
    );
  }

  return (
    <section className="office-talk" aria-labelledby="office-talk-title">
      <header className="office-talk-header">
        <h2 id="office-talk-title" tabIndex={-1} ref={titleRef}>AI at work</h2>
        <button className="office-talk-icon" type="button" onClick={onEnd} aria-label="End talk and return to desk">
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="office-talk-slide" aria-live="polite" aria-atomic="true">
        <span className="office-talk-count">{step + 1} / {talkSlides.length}</span>
        <h3>{slide.title}</h3>
        <p>{slide.detail}</p>
      </div>
      <footer className="office-talk-controls">
        <button className="office-talk-icon" type="button" disabled={step === 0} onClick={() => onStep(step - 1)} aria-label="Previous topic">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button className="office-talk-icon" type="button" disabled={isLast} onClick={() => setPaused((current) => !current)} aria-label={paused ? "Resume automatic advance" : "Pause automatic advance"}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
        {isLast ? (
          <button type="button" className="office-talk-done" onClick={onEnd}>Back to desk</button>
        ) : (
          <button className="office-talk-icon" type="button" onClick={() => onStep(step + 1)} aria-label="Next topic">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
      </footer>
    </section>
  );
}
