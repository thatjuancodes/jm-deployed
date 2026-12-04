"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { officePoster } from "./office-content";

const OfficeScene = dynamic(() => import("./office-3d/scene"), { ssr: false });

type PreviewState = "checking" | "loading" | "ready" | "unavailable";

const zoomStep = 1 / 1.24;
const orbitKeyStep = 2 * Math.PI / 180;
const keyActions: Partial<Record<string, (controls: OrbitControls) => void>> = {
  ArrowLeft: (controls) => controls.rotateLeft(orbitKeyStep),
  ArrowRight: (controls) => controls.rotateLeft(-orbitKeyStep),
  ArrowUp: (controls) => controls.rotateUp(orbitKeyStep),
  ArrowDown: (controls) => controls.rotateUp(-orbitKeyStep),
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

export function OfficePreview() {
  const [preview, setPreview] = useState<PreviewState>("checking");
  const controls = useRef<OrbitControls | null>(null);
  const ready = preview === "ready";
  const onReady = useCallback(() => setPreview((current) => current === "loading" ? "ready" : current), []);
  const onUnavailable = useCallback(() => setPreview("unavailable"), []);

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
    openPreview();
  }, [openPreview]);

  function handleCameraKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || !controls.current) return;
    const action = keyActions[event.key];
    if (action) {
      event.preventDefault();
      action(controls.current);
    }
  }

  return (
    <main className="office-landing">
      <header className="office-title">
        <h1>JM Alvarez</h1>
        <p>Lead AI FDE</p>
      </header>
      {!ready && (
        <Image src={officePoster.src} alt={officePoster.alt} className="office-poster" fill sizes="100vw" draggable={false} preload />
      )}
      {(preview === "loading" || ready) && (
        <div
          className="office-webgl"
          data-ready={ready}
          tabIndex={ready ? 0 : -1}
          onKeyDown={handleCameraKey}
          onPointerDown={(event) => event.currentTarget.focus({ preventScroll: true })}
          onDoubleClick={() => controls.current?.reset()}
          aria-hidden={!ready}
          role="region"
          aria-label="Interactive 3D office"
          aria-describedby={ready ? "office-camera-hint" : undefined}
        >
          <PreviewBoundary onUnavailable={onUnavailable}>
            <OfficeScene controlsRef={controls} onReady={onReady} onUnavailable={onUnavailable} />
          </PreviewBoundary>
        </div>
      )}
      <p className="sr-only" id="office-camera-hint">
        Drag or use the arrow keys to tilt the view slightly. Scroll over the workstation, pinch, or use plus and minus to zoom.
        Double-click or press Home to reset. The monitors show a demo workflow with research, build, and review agents.
      </p>
      <a className="sr-only focus:not-sr-only focus:absolute focus:bottom-4 focus:left-4 focus:z-10 focus:rounded focus:bg-surface focus:p-3" href="/model-credits">
        Model credits
      </a>
    </main>
  );
}
