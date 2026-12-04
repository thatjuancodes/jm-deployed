import { type ThreeElements, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { CanvasTexture } from "three";
import { approvalStage, createAgentScreen, stillStage } from "./agent-screens";
import { Box } from "./geometry";

export function MonitorStand() {
  return (
    <group>
      <Box
        size={[0.52, 0.042, 0.31]}
        position={[0, 0.026, 0.004]}
        color="#383e46"
        roughness={0.43}
        metalness={0.55}
        radius={0.02}
        castShadow
      />
      <Box
        size={[0.115, 0.32, 0.1]}
        position={[0, 0.188, -0.07]}
        rotation={[-0.15, 0, 0]}
        color="#373c43"
        roughness={0.38}
        metalness={0.54}
        radius={0.024}
      />
      <Box size={[0.25, 0.145, 0.105]} position={[0, 0.337, -0.046]} color="#262c33" />
    </group>
  );
}

/** Bends a tessellated screen toward the viewer at either edge. */
function ScreenSurface({ width, height }: { width: number; height: number }) {
  const surface = useMemo(() => {
    const segments = 20;
    const positions = [];
    const uv = [];
    const indices = [];
    for (let segment = 0; segment <= segments; segment++) {
      const t = segment / segments;
      const x = (t - 0.5) * width;
      const z = 0.024 * (2 * t - 1) ** 2;
      positions.push(x, -height / 2, z, x, height / 2, z);
      uv.push(t, 0, t, 1);
      const vertex = segment * 2;
      if (segment < segments) {
        indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
      }
    }

    return {
      positions: new Float32Array(positions),
      uv: new Float32Array(uv),
      indices: new Uint16Array(indices),
    };
  }, [width, height]);

  return (
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[surface.positions, 3]} />
      <bufferAttribute attach="attributes-uv" args={[surface.uv, 2]} />
      <bufferAttribute attach="index" args={[surface.indices, 1]} />
    </bufferGeometry>
  );
}

function CurvedMonitor({
  texture,
  width = 1.24,
  ...group
}: Pick<ThreeElements["group"], "position" | "rotation" | "scale"> & { texture: CanvasTexture; width?: number }) {
  const height = width * 0.54;

  return (
    <group {...group}>
      <MonitorStand />
      <group position={[0, 0.255 + height / 2, 0]}>
        <Box
          size={[width + 0.054, height + 0.055, 0.076]}
          color="#1b2128"
          metalness={0.32}
          roughness={0.36}
          radius={0.026}
          castShadow
        />
        <mesh position={[0, 0.008, 0.039]}>
          <ScreenSurface width={width - 0.018} height={height - 0.018} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        <Box
          size={[0.019, 0.009, 0.012]}
          position={[width / 2 - 0.068, -height / 2 - 0.01, 0.039]}
          color="#8fbcae"
          radius={0.004}
        />
      </group>
    </group>
  );
}

const stageDuration = 3600;
const pulseInterval = stageDuration / 2;
const pulseDuration = 1000;
const frameInterval = 1000 / 16;
const runDuration = stageDuration * (approvalStage + 1);

export function WorkstationMonitors({ deskHeight }: { deskHeight: number }) {
  const [roster, orchestration, handoffs] = useMemo(() => [
    createAgentScreen("roster"),
    createAgentScreen("orchestration"),
    createAgentScreen("handoffs"),
  ], []);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let startedAt = 0;
    let elapsed = 0;
    let displayedStage = stillStage;
    let displayedPulse: number | null = null;

    function updateScreens(stage: number, pulse: number | null) {
      const stageChanged = stage !== displayedStage;
      if (stageChanged) {
        roster.draw(stage);
        handoffs.draw(stage);
      }
      if (stageChanged || pulse !== displayedPulse) {
        orchestration.draw(stage, pulse);
        invalidate();
      }
      displayedStage = stage;
      displayedPulse = pulse;
    }

    function tick() {
      elapsed = (performance.now() - startedAt) % runDuration;
      const stage = Math.floor(elapsed / stageDuration);
      const stageTime = elapsed % stageDuration;
      const pulseTime = stageTime % pulseInterval;
      const moving = stage < approvalStage && pulseTime < pulseDuration;

      updateScreens(stage, moving ? pulseTime / pulseDuration : null);
      const untilStageChange = stageDuration - stageTime;
      const untilPulse = moving ? frameInterval : pulseInterval - pulseTime;
      const delay = stage === approvalStage ? untilStageChange : Math.min(untilStageChange, untilPulse);
      timer = window.setTimeout(tick, delay);
    }

    function syncPlayback() {
      window.clearTimeout(timer);
      if (reducedMotion.matches) {
        updateScreens(stillStage, null);
      } else if (!document.hidden) {
        startedAt = performance.now() - elapsed;
        tick();
      }
    }

    syncPlayback();
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      window.clearTimeout(timer);
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      roster.texture.dispose();
      orchestration.texture.dispose();
      handoffs.texture.dispose();
    };
  }, [roster, orchestration, handoffs, invalidate]);

  return (
    <>
      <CurvedMonitor position={[-0.96, deskHeight, -0.57]} rotation={[0, 0.33, 0]} scale={0.72} texture={roster.texture} />
      <CurvedMonitor position={[0, deskHeight, -0.68]} width={1.32} scale={0.72} texture={orchestration.texture} />
      <CurvedMonitor position={[0.96, deskHeight, -0.57]} rotation={[0, -0.33, 0]} scale={0.72} texture={handoffs.texture} />
    </>
  );
}
