"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ChevronRight, LockKeyhole, LockKeyholeOpen, Maximize, MessagesSquare, UsersRound } from "lucide-react";
import { Component, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { officePoster } from "./office-content";
import { OfficeDialogue } from "./office-dialogue";
import { OfficeMusic } from "./office-music";
import { OfficeTalk, type TalkPhase, talkSlides } from "./office-talk";
import type { PantryLine } from "./pantry-testimonials";

const OfficeScene = dynamic(() => import("./office-3d/scene"), { ssr: false });

type PreviewState = "checking" | "loading" | "ready" | "unavailable";
type WelcomePhase = "arrival" | "desk" | "choices" | "exploring";

const deskIntroduction = "Here I coordinate engineers and AI agents, review their output, and decide with the team what’s ready to ship.";
const deskIntroductionDuration = 6000;
const zoomStep = 1 / 1.24;
const orbitKeyStep = 2 * Math.PI / 180;
const panKeyStep = 46;
const mobileCameraQuery = "(max-width: 760px), (pointer: coarse)";
const keyActions: Partial<Record<string, (controls: OrbitControls) => void>> = {
  ArrowLeft: (controls) => controls.enableRotate ? controls.rotateLeft(orbitKeyStep) : controls.pan(panKeyStep, 0),
  ArrowRight: (controls) => controls.enableRotate ? controls.rotateLeft(-orbitKeyStep) : controls.pan(-panKeyStep, 0),
  ArrowUp: (controls) => controls.enableRotate ? controls.rotateUp(orbitKeyStep) : controls.pan(0, panKeyStep),
  ArrowDown: (controls) => controls.enableRotate ? controls.rotateUp(-orbitKeyStep) : controls.pan(0, -panKeyStep),
  "+": (controls) => controls.dollyIn(zoomStep),
  "=": (controls) => controls.dollyIn(zoomStep),
  "-": (controls) => controls.dollyOut(zoomStep),
  Home: (controls) => controls.reset(),
};

class PreviewBoundary extends Component<{
  children: ReactNode;
  onUnavailable: () => void;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function OfficeHotspot({ buttonRef, label, onClick }: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="office-hotspot" ref={buttonRef} onClick={onClick} aria-label={label}>
      <span className="office-hotspot-dot" aria-hidden="true" />
      <span className="office-hotspot-label" aria-hidden="true">{label}</span>
    </button>
  );
}

export function OfficePreview() {
  const [preview, setPreview] = useState<PreviewState>("checking");
  const [mobile, setMobile] = useState(false);
  const [locked, setLocked] = useState(false);
  const [welcomePhase, setWelcomePhase] = useState<WelcomePhase>("arrival");
  const [introLine, setIntroLine] = useState<string>();
  const [phase, setPhase] = useState<TalkPhase>("idle");
  const [step, setStep] = useState(0);
  const [pantryLine, setPantryLine] = useState<PantryLine | null>(null);
  const [requestedPantryQuote, requestPantryQuote] = useState(0);
  const controls = useRef<OrbitControls | null>(null);
  const focusDesk = useRef<(() => void) | null>(null);
  const focusPantry = useRef<((toggle?: boolean) => void) | null>(null);
  const focusMeeting = useRef<(() => void) | null>(null);
  const overview = useRef<(() => void) | null>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const speechBubble = useRef<HTMLParagraphElement | null>(null);
  const meetingHotspot = useRef<HTMLButtonElement | null>(null);
  const deskHotspot = useRef<HTMLButtonElement | null>(null);
  const pantryHotspot = useRef<HTMLButtonElement | null>(null);
  const requestFrame = useRef<(() => void) | null>(null);
  const ready = preview === "ready";
  const introPlaying = welcomePhase === "arrival" && preview !== "unavailable";
  const interactive = ready && !introPlaying;
  const exploring = interactive && welcomePhase === "exploring";
  const welcomeLine = introPlaying && introLine ? { speaker: "intro" as const, text: introLine }
    : welcomePhase === "desk" ? { speaker: "jm" as const, text: deskIntroduction } : undefined;
  const onReady = useCallback(() => setPreview((current) => current === "loading" ? "ready" : current), []);
  const onUnavailable = useCallback(() => setPreview("unavailable"), []);
  const finishIntro = useCallback((skip = false) => {
    controls.current?.reset();
    setIntroLine(undefined);
    setWelcomePhase((current) => current === "arrival" ? skip ? "choices" : "desk" : current);
  }, []);
  const onStartTalk = useCallback(() => {
    if (!interactive || phase !== "idle" || welcomePhase === "desk") return;
    setWelcomePhase("exploring");
    setLocked(false);
    focusMeeting.current?.();
    viewer.current?.focus({ preventScroll: true });
    setStep(0);
    setPhase("walking");
  }, [interactive, phase, welcomePhase]);
  const onArrive = useCallback(() => setPhase((current) => current === "walking" ? "presenting" : current), []);
  const onReturn = useCallback(() => {
    controls.current?.reset();
    setPhase((current) => current === "returning" ? "idle" : current);
  }, []);
  const onEndTalk = useCallback(() => {
    viewer.current?.focus({ preventScroll: true });
    setPhase("returning");
  }, []);

  function showPantry(toggle = true) {
    setWelcomePhase("exploring");
    focusPantry.current?.(toggle);
    requestPantryQuote((request) => request + 1);
    viewer.current?.focus({ preventScroll: true });
  }

  function exploreOffice() {
    setWelcomePhase("exploring");
    overview.current?.();
    viewer.current?.focus({ preventScroll: true });
  }

  const openPreview = useCallback(() => {
    try {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (probe) {
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        setPreview("loading");
        return;
      }
    } catch {
      // The still remains visible if the browser blocks graphics contexts.
    }

    onUnavailable();
  }, [onUnavailable]);

  useEffect(() => {
    const query = window.matchMedia(mobileCameraQuery);
    const syncCamera = () => {
      setMobile(query.matches);
      if (query.matches) setLocked(false);
    };
    syncCamera();
    query.addEventListener("change", syncCamera);
    openPreview();
    return () => query.removeEventListener("change", syncCamera);
  }, [openPreview]);

  useEffect(() => {
    if (welcomePhase !== "arrival") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      if (motion.matches) finishIntro(true);
    };
    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => motion.removeEventListener("change", syncMotion);
  }, [finishIntro, welcomePhase]);

  useEffect(() => {
    if (!ready || welcomePhase !== "desk") return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden) {
        timer = window.setTimeout(() => setWelcomePhase("choices"), deskIntroductionDuration);
      }
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [ready, welcomePhase]);

  useEffect(() => {
    requestFrame.current?.();
  }, [ready, phase, pantryLine]);

  function handleCameraKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && introPlaying) {
      event.preventDefault();
      finishIntro(true);
      return;
    }
    if (event.key === "Escape" && phase === "presenting") {
      event.preventDefault();
      onEndTalk();
      return;
    }
    if (event.target !== event.currentTarget) return;
    if (event.altKey || event.ctrlKey || event.metaKey || !controls.current?.enabled) return;
    const action = keyActions[event.key];
    if (action) {
      event.preventDefault();
      action(controls.current);
    }
  }

  return (
    <main className="office-landing">
      <header className="sr-only">
        <h1>JM Alvarez</h1>
        <p>Lead AI FDE</p>
      </header>
      {!ready && introPlaying && <div className="office-opening-light" aria-hidden="true" />}
      {!ready && !introPlaying && (
        <picture>
          <source media="(max-width: 760px) and (orientation: portrait)" srcSet={officePoster.mobileSrc} />
          <Image src={officePoster.src} alt={officePoster.alt} className="office-poster" fill sizes="100vw" draggable={false} fetchPriority="high" />
        </picture>
      )}
      {(preview === "loading" || ready) && (
        <div
          className="office-webgl"
          ref={viewer}
          data-ready={ready}
          tabIndex={ready ? 0 : -1}
          onKeyDown={handleCameraKey}
          onPointerDown={(event) => {
            if (event.target instanceof HTMLCanvasElement) event.currentTarget.focus({ preventScroll: true });
          }}
          onDoubleClick={(event) => {
            if (event.target instanceof HTMLCanvasElement && controls.current?.enabled) controls.current.reset();
          }}
          aria-hidden={!ready}
          role="region"
          aria-label="Interactive 3D office"
          aria-describedby={interactive ? "office-camera-hint" : undefined}
        >
          <PreviewBoundary onUnavailable={onUnavailable}>
            <OfficeScene
              controlsRef={controls}
              focusDeskRef={focusDesk}
              focusPantryRef={focusPantry}
              focusMeetingRef={focusMeeting}
              overviewRef={overview}
              bubbleRef={speechBubble}
              meetingHotspotRef={meetingHotspot}
              deskHotspotRef={deskHotspot}
              pantryHotspotRef={pantryHotspot}
              requestFrame={requestFrame}
              ready={ready}
              mobile={mobile}
              locked={locked}
              intro={introPlaying}
              onIntroLine={setIntroLine}
              onIntroComplete={finishIntro}
              requestedPantryQuote={requestedPantryQuote}
              onPantrySpeech={setPantryLine}
              phase={phase}
              step={step}
              onStart={onStartTalk}
              onArrive={onArrive}
              onReturn={onReturn}
              onReady={onReady}
              onUnavailable={onUnavailable}
            />
          </PreviewBoundary>
          {exploring && phase === "idle" && (
            <>
              <OfficeHotspot buttonRef={meetingHotspot} label="Collaborate and present" onClick={onStartTalk} />
              <OfficeHotspot buttonRef={deskHotspot} label="Orchestrate agentic swarms" onClick={() => focusDesk.current?.()} />
              <OfficeHotspot buttonRef={pantryHotspot} label="Water cooler testimonials" onClick={() => showPantry()} />
            </>
          )}
          <OfficeDialogue
            ready={exploring && phase === "idle" && !pantryLine}
            welcomeLine={welcomeLine}
            presentationLine={phase === "presenting" ? talkSlides[step].quote : undefined}
            pantryLine={exploring && phase === "idle" ? pantryLine ?? undefined : undefined}
            bubbleRef={speechBubble}
            requestFrame={requestFrame}
          />
          {interactive && phase !== "idle" && <OfficeTalk phase={phase} step={step} onStep={setStep} onSkip={onArrive} onEnd={onEndTalk} />}
        </div>
      )}
      {ready && introPlaying && (
        <div className="office-camera-controls">
          <button type="button" onClick={() => {
            finishIntro(true);
            viewer.current?.focus({ preventScroll: true });
          }}>Skip intro</button>
        </div>
      )}
      {interactive && welcomePhase === "choices" && (
        <div className="office-welcome-choices" role="group" aria-label="Choose what to explore">
          <button type="button" onClick={onStartTalk}>
            <UsersRound size={17} aria-hidden="true" />
            How do you manage teams?
            <ChevronRight size={15} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => showPantry(false)}>
            <MessagesSquare size={17} aria-hidden="true" />
            What do co-workers say about you?
            <ChevronRight size={15} aria-hidden="true" />
          </button>
          <button type="button" onClick={exploreOffice}>
            <Maximize size={17} aria-hidden="true" />
            See everything
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
      {exploring && !mobile && (
        <div className="office-camera-controls" role="group" aria-label="Office camera">
          <button type="button" disabled={locked} onClick={() => overview.current?.()}>
            <Maximize size={14} aria-hidden="true" />
            Overview
          </button>
          <button type="button" aria-pressed={locked} title={locked ? "Unlock the camera" : "Lock the camera"}
            onClick={() => setLocked((value) => !value)}>
            {locked ? <LockKeyhole size={14} aria-hidden="true" /> : <LockKeyholeOpen size={14} aria-hidden="true" />}
            Lock view
          </button>
        </div>
      )}
      <OfficeMusic />
      <p className="sr-only" id="office-camera-hint">
        {mobile ? "Drag or use the arrow keys to pan across the office. Pinch or use plus and minus to zoom." :
          "Drag to tilt the view. Hold Control or Command while dragging to pan. Scroll or use plus and minus to zoom."}
        Double-click or press Home to return to JM’s desk. The monitors show a demo workflow with research, build, and review agents.
        Select Collaborate and present to join JM at the whiteboard. Select Orchestrate agentic swarms to zoom in on his monitors.
        Select Water cooler testimonials to zoom in on the pantry conversation.
      </p>
      <a className="sr-only focus:not-sr-only focus:absolute focus:bottom-4 focus:left-4 focus:z-10 focus:rounded focus:bg-surface focus:p-3" href="/model-credits">
        Model credits
      </a>
    </main>
  );
}
