import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PantryLine } from "./pantry-testimonials";

export const officeSpeakers = {
  intro: { actor: "JM arriving at the office", label: "JM" },
  jm: { actor: "Seated Business Man by Quaternius", label: "JM" },
  presenter: { actor: "JM at the whiteboard", label: "JM" },
  window: { actor: "Colleague by the window", label: "Colleague by the window" },
  aisle: { actor: "Colleague by the aisle", label: "Colleague by the aisle" },
  pantryOne: { actor: "Pantry visitor one", label: "Pantry visitor" },
  pantryTwo: { actor: "Pantry visitor two", label: "Pantry visitor" },
  pantryThree: { actor: "Pantry visitor three", label: "Pantry visitor" },
  pantryFour: { actor: "Pantry visitor four", label: "Pantry visitor" },
};

export type OfficeSpeaker = keyof typeof officeSpeakers;

export type ConversationChoices = {
  speaker: OfficeSpeaker;
  label: string;
  animate?: boolean;
  options: { text: string; select: () => void }[];
};
export const pantrySpeakers = ["pantryOne", "pantryTwo", "pantryThree", "pantryFour"] as const;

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

export function OfficeDialogue({ ready, welcomeLine, presentationLine, pantryLine, choices, dialogueRef, requestFrame }: {
  ready: boolean;
  welcomeLine?: { speaker: "intro" | "jm"; text: string };
  presentationLine?: string;
  pantryLine?: PantryLine;
  choices?: ConversationChoices;
  dialogueRef: RefObject<HTMLDivElement | null>;
  requestFrame: RefObject<(() => void) | null>;
}) {
  const [line, setLine] = useState<(typeof dialogue)[number] | null>(null);
  const next = useRef(0);

  useEffect(() => {
    if (!ready) return;
    let timer: number;
    function speak() {
      const current = dialogue[next.current];
      next.current = (next.current + 1) % dialogue.length;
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

  const current = welcomeLine ?? (presentationLine
    ? { speaker: "presenter" as const, text: presentationLine }
    : pantryLine
      ? { speaker: pantrySpeakers[pantryLine.visitor], text: pantryLine.text }
      : ready ? line : null);
  const credit = welcomeLine || presentationLine ? undefined : pantryLine?.testimonial;
  const speaker = current?.speaker ?? choices?.speaker;

  useLayoutEffect(() => {
    if (dialogueRef.current) dialogueRef.current.style.visibility = "hidden";
  }, [speaker, dialogueRef]);

  useLayoutEffect(() => {
    requestFrame.current?.();
  }, [speaker, current?.text, choices?.label, requestFrame]);

  return (
    <div ref={dialogueRef} className="office-conversation" data-speaker={speaker} data-choices={Boolean(choices)} hidden={!speaker}>
      <p className="office-speech" data-speaker={current?.speaker} data-testimonial={Boolean(credit)} hidden={!current}
        aria-live="polite" aria-atomic="true">
        {credit ? (
          <>
            <q>{credit.text}</q>
            <span className="office-speech-credit">{credit.author}<span>{credit.role}</span></span>
          </>
        ) : current ? (
          <>
            <span className="sr-only">{officeSpeakers[current.speaker].label} says </span>
            {current.text}
          </>
        ) : null}
      </p>
      {choices && (
        <div className="office-conversation-options" data-animate={choices.animate} role="group" aria-label={choices.label}>
          {choices.options.map(({ text, select }) => <button key={text} type="button" onClick={select}>{text}</button>)}
        </div>
      )}
    </div>
  );
}
