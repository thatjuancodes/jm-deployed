import { useEffect, useState } from "react";

export type TalkPhase = "idle" | "walking" | "presenting" | "returning";

export const talkSlides = [
  {
    title: "Start with one real task",
    board: ["Pick a repeatable task", "Define what done looks like"],
    lines: [
      "I start with a recurring task the team already knows how to check.",
      "Drafting a test plan is a good place to start.",
      "I give the assistant an example, a clear outcome, and a stopping point.",
    ],
  },
  {
    title: "Give each agent one job",
    board: ["Research → Draft → Review", "Name a human owner"],
    lines: [
      "I split research, drafting, and review into small tasks.",
      "The evidence and acceptance criteria go with the work at each handoff.",
      "One person owns the final call before anything ships.",
    ],
  },
  {
    title: "Ask for evidence you can check",
    board: ["Check sources", "Run the tests yourself"],
    lines: [
      "We check key claims against original sources.",
      "We run the tests on realistic inputs and inspect the results.",
      "If we can’t explain a change, it stays out of the release until we can.",
    ],
  },
  {
    title: "Protect the context you share",
    board: ["Use approved tools", "Redact client details"],
    lines: [
      "We check the organization’s data rules before sharing client material.",
      "We use approved tools, redact sensitive details, and start with synthetic examples.",
      "An agent needs approval before it sends or changes anything externally.",
    ],
  },
  {
    title: "Try one thing each week",
    board: ["Same task, same examples", "Compare time and errors"],
    lines: [
      "Each week, we try one new capability on examples we already use.",
      "We compare the total time, including review, and count the errors that slip through.",
      "We keep what helps.",
    ],
  },
  {
    title: "Make learning a team habit",
    board: ["Pair on a real example", "Share what broke"],
    lines: [
      "I pair with people on real tasks and share the examples in our playbook.",
      "That includes the failures.",
      "Then we make time to practice and adjust the workflow together.",
    ],
  },
] as const;

export const deskSpeech = [
  "At my desk, I break the plan into work for engineers and AI agents.",
  "Then we review their work and decide what’s ready to ship.",
].map((text) => ({ text, topic: 0 }));

export const presentationSpeech = talkSlides.flatMap(({ lines }, topic) =>
  lines.map((text) => ({ text, topic })),
);

type SpeechLine = { text: string; topic: number };
type Delivery = {
  script: readonly SpeechLine[];
  index: number;
  speaking: boolean;
  finished: boolean;
};

function sentenceDuration(text: string) {
  return Math.max(1750, text.trim().split(/\s+/).length * 335 + 450);
}

export function useOfficeSpeech(script: readonly SpeechLine[] | undefined) {
  const [delivery, setDelivery] = useState<Delivery | null>(null);

  useEffect(() => {
    if (!script?.length) {
      setDelivery(null);
      return;
    }

    let timer: number | undefined;
    let index = 0;
    let speaking = true;

    function schedule() {
      window.clearTimeout(timer);
      if (document.hidden || !script || index >= script.length) return;
      const duration = speaking ? sentenceDuration(script[index].text) : 440;
      timer = window.setTimeout(advance, duration);
    }

    function advance() {
      if (!script) return;
      if (!speaking) index += 1;
      speaking = !speaking;
      const finished = index >= script.length;
      setDelivery({ script, index: Math.min(index, script.length - 1), speaking: speaking && !finished, finished });
      schedule();
    }

    setDelivery({ script, index, speaking, finished: false });
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [script]);

  return delivery?.script === script ? delivery : null;
}
