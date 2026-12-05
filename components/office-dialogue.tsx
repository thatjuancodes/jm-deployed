import { type RefObject, useEffect, useLayoutEffect, useState } from "react";

export const officeSpeakers = {
  jm: { actor: "Seated Business Man by Quaternius", label: "JM" },
  presenter: { actor: "JM at the whiteboard", label: "JM" },
  window: { actor: "Colleague by the window", label: "Colleague by the window" },
  aisle: { actor: "Colleague by the aisle", label: "Colleague by the aisle" },
};

export type OfficeSpeaker = keyof typeof officeSpeakers;

const dialogue = [
  { speaker: "jm", text: "Orchestrating coding swarms…" },
  { speaker: "window", text: "Lovely meeting summary. Shame I attended a different meeting." },
  { speaker: "aisle", text: "It says all tests pass. It also says it never ran them." },
  { speaker: "jm", text: "I asked for a small fix. The swarm formed a committee." },
  { speaker: "window", text: "We went AI-first. I’m still looking for the approved tool." },
  { speaker: "aisle", text: "The demo worked. Then I tried it on our actual data." },
  { speaker: "jm", text: "One more prompt… Famous last words." },
  { speaker: "window", text: "The draft took seconds. The fact-checking is my afternoon." },
  { speaker: "aisle", text: "I can generate code faster than I can understand it." },
  { speaker: "jm", text: "The agents want a sync. They share a context window." },
  { speaker: "window", text: "Which client details am I actually allowed to paste?" },
  { speaker: "aisle", text: "It renamed the one thing I asked it to leave alone." },
  { speaker: "jm", text: "Three agents. One ticket. Four opinions." },
  { speaker: "window", text: "Every Friday I learn a tool. Every Monday there’s a new one." },
  { speaker: "aisle", text: "An AI wrote the bug report. Another AI closed it." },
  { speaker: "jm", text: "A swarm is just a stand-up with more tokens." },
  { speaker: "window", text: "My new job is double-checking drafts that sound more certain than I am." },
  { speaker: "aisle", text: "Am I behind, or is everyone just quietly winging it?" },
] satisfies { speaker: OfficeSpeaker; text: string }[];

const quietDuration = 2100;

export function OfficeDialogue({ ready, presentationLine, bubbleRef, requestFrame }: {
  ready: boolean;
  presentationLine?: string;
  bubbleRef: RefObject<HTMLParagraphElement | null>;
  requestFrame: RefObject<(() => void) | null>;
}) {
  const [line, setLine] = useState<(typeof dialogue)[number] | null>(null);

  useEffect(() => {
    if (!ready) return;
    let timer: number;
    let next = 0;

    function speak() {
      const current = dialogue[next];
      next = (next + 1) % dialogue.length;
      setLine(current);
      timer = window.setTimeout(quiet, Math.max(3600, 1700 + current.text.length * 48));
    }

    function quiet() {
      window.clearTimeout(timer);
      setLine(null);
      if (!document.hidden) timer = window.setTimeout(speak, quietDuration);
    }

    quiet();
    document.addEventListener("visibilitychange", quiet);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", quiet);
    };
  }, [ready]);

  const current = presentationLine
    ? { speaker: "presenter" as const, text: presentationLine }
    : ready ? line : null;

  useLayoutEffect(() => {
    if (bubbleRef.current) bubbleRef.current.style.visibility = "hidden";
    requestFrame.current?.();
  }, [current?.speaker, current?.text, bubbleRef, requestFrame]);

  return (
    <p ref={bubbleRef} className="office-speech" data-speaker={current?.speaker} hidden={!current}>
      {current ? (
        <>
          <span className="sr-only">{officeSpeakers[current.speaker].label} says </span>
          {current.text}
        </>
      ) : null}
    </p>
  );
}
