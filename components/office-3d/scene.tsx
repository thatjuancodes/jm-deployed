"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { type Camera, Object3D, OrthographicCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { officeSpeakers, type OfficeSpeaker } from "../office-dialogue";
import type { TalkPhase } from "../office-talk";
import type { PantryLine } from "../pantry-testimonials";
import { OfficeFurniture } from "./office-furniture";
import { PantryVisitors } from "./pantry-visitors";
import {
  deskHotspot, deskPosition, leftWallFace, meetingHotspot, pantryWindowCenterZ, Room,
  roomDimensions, testimonialsHotspot, waterCoolerPosition,
} from "./room";

const cameraPosition: [number, number, number] = [11, 8.95, 13];
const cameraTarget: [number, number, number] = [0, 1.78, 0];
const workstationTarget = new Vector3(deskPosition[0], 1.99, deskPosition[2] - 0.3);
const pantryTarget = new Vector3(waterCoolerPosition[0] + 2.65, 1.63, waterCoolerPosition[2] + 2.24);
const yaw = Math.atan2(cameraPosition[0], cameraPosition[2]);
const pitch = Math.atan2(cameraPosition[1] - cameraTarget[1], Math.hypot(cameraPosition[0], cameraPosition[2]));
const polarAngle = Math.PI / 2 - pitch;
const orbitLimit = 5 * Math.PI / 180;
const initialZoom = 0.9;
const detailZoom = 4;
const floorWidth = roomDimensions.width + 0.2;
const floorDepth = roomDimensions.depth + 1.15;

function fitOverview(width: number, height: number, azimuth: number, elevation: number) {
  const sceneWidth = floorWidth * Math.cos(azimuth) + floorDepth * Math.sin(azimuth);
  const sceneHeight = (roomDimensions.height + 0.35) * Math.cos(elevation) +
    (floorWidth * Math.sin(azimuth) + floorDepth * Math.cos(azimuth)) * Math.sin(elevation);
  return Math.min(width / sceneWidth, height / sceneHeight) * 0.98;
}

function OfficeCamera({ controlsRef, focusDeskRef, focusPantryRef }: {
  controlsRef: RefObject<OrbitControls | null>;
  focusDeskRef: RefObject<(() => void) | null>;
  focusPantryRef: RefObject<(() => void) | null>;
}) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...cameraTarget);
    controls.enablePan = false;
    controls.zoomToCursor = true;
    controls.minAzimuthAngle = yaw - orbitLimit;
    controls.maxAzimuthAngle = yaw + orbitLimit;
    controls.minPolarAngle = polarAngle - orbitLimit;
    controls.maxPolarAngle = polarAngle + orbitLimit;
    controls.rotateSpeed = 0.35;
    controls.cursorStyle = "grab";
    controls.update();
    controls.saveState();
    controlsRef.current = controls;

    return () => {
      controlsRef.current = null;
      controls.dispose();
    };
  }, [camera, canvas, controlsRef]);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !(camera instanceof OrthographicCamera) || width <= 0 || height <= 0) return;
    const fitZoom = fitOverview(width, height, yaw, pitch);
    const overviewZoom = fitZoom * initialZoom;
    camera.zoom *= overviewZoom / controls.zoom0;
    controls.zoom0 = overviewZoom;
    controls.minZoom = overviewZoom * 0.62;
    controls.maxZoom = fitZoom * detailZoom;

    const updateFraming = () => {
      const x = camera.position.x - controls.target.x;
      const y = camera.position.y - controls.target.y;
      const z = camera.position.z - controls.target.z;
      const azimuth = Math.atan2(x, z);
      const elevation = Math.atan2(y, Math.hypot(x, z));
      // Widen the view on steeper tilts without changing the controls' zoom level.
      const frameScale = Math.max(1, fitZoom / fitOverview(width, height, azimuth, elevation));
      camera.right = width * frameScale / 2;
      camera.left = -camera.right;
      camera.top = height * frameScale / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      invalidate();
    };

    updateFraming();
    controls.addEventListener("change", updateFraming);
    controls.update();
    const focus = (target: Vector3, zoom: number) => {
      if (controls.target.distanceToSquared(target) < 0.01) {
        controls.reset();
        return;
      }

      camera.position.sub(controls.target).add(target);
      controls.target.copy(target);
      camera.zoom = Math.min(controls.zoom0 * zoom, controls.maxZoom);
      controls.update();
      updateFraming();
    };

    focusDeskRef.current = () => focus(workstationTarget, 3.2);
    focusPantryRef.current = () => focus(pantryTarget, 2.38);
    return () => {
      controls.removeEventListener("change", updateFraming);
      focusDeskRef.current = null;
      focusPantryRef.current = null;
    };
  }, [camera, controlsRef, focusDeskRef, focusPantryRef, height, invalidate, width]);

  return null;
}

function RendererStatus({ onReady, onUnavailable }: { onReady: () => void; onUnavailable: () => void }) {
  const renderer = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = renderer.domElement;
    let frame = requestAnimationFrame(revealScene);

    function revealScene() {
      if (renderer.info.render.calls > 0) {
        onReady();
      } else {
        frame = requestAnimationFrame(revealScene);
      }
    }

    canvas.addEventListener("webglcontextlost", onUnavailable);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onUnavailable);
    };
  }, [renderer, onReady, onUnavailable]);

  return null;
}

function OfficeLighting() {
  const shadowExtent = Math.hypot(roomDimensions.width, roomDimensions.depth) / 2 + 1;
  const pantrySunTarget = useMemo(() => {
    const target = new Object3D();
    target.position.set(leftWallFace + 4.12, 0.1, pantryWindowCenterZ - 0.16);
    return target;
  }, []);

  return (
    <>
      <hemisphereLight args={["#edf0f9", "#b19b7e", 1.8]} />
      <directionalLight
        position={[4.5, 7.5, -17]}
        color="#ffd295"
        intensity={3.05}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={0.2}
        shadow-camera-far={34}
        shadow-bias={-0.00015}
        shadow-normalBias={0.012}
        shadow-radius={2.2}
      />
      <primitive object={pantrySunTarget} />
      <spotLight
        name="Sunlight through left pantry windows"
        position={[leftWallFace - 5, 5.55, pantryWindowCenterZ + 0.78]}
        target={pantrySunTarget}
        color="#ffdb9e"
        intensity={68}
        distance={19}
        decay={1.35}
        angle={0.4}
        penumbra={0.28}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-near={0.55}
        shadow-camera-far={16}
        shadow-bias={-0.00015}
        shadow-normalBias={0.012}
      />
      <directionalLight position={[4.5, 3.2, 5.2]} color="#e5e9f1" intensity={1.05} />
      <pointLight position={[deskPosition[0] + 1.8, 3.05, deskPosition[2] + 2.1]} color="#ffc487" intensity={6} distance={6.1} />
      <pointLight position={[deskPosition[0] + 0.49, 2.84, deskPosition[2] - 1.23]} color="#98b9fa" intensity={3.2} distance={5.75} />
    </>
  );
}

function placeHotspot(element: HTMLButtonElement, point: readonly [number, number, number], projected: Vector3,
  camera: Camera, size: { width: number; height: number }) {
  projected.set(...point).project(camera);
  const x = Math.round((projected.x + 1) * size.width / 2);
  const y = Math.round((1 - projected.y) * size.height / 2);
  const onScreen = x >= 24 && x <= size.width - 24 && y >= 24 && y <= size.height - 54 && Math.abs(projected.z) <= 1;
  element.style.visibility = onScreen ? "visible" : "hidden";
  if (onScreen) {
    element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    element.style.setProperty("--hotspot-x", `${x}px`);
  }
}

function OfficeOverlayAnchors({ bubbleRef, meetingHotspotRef, deskHotspotRef, pantryHotspotRef, requestFrame }: {
  bubbleRef: RefObject<HTMLParagraphElement | null>;
  meetingHotspotRef: RefObject<HTMLButtonElement | null>;
  deskHotspotRef: RefObject<HTMLButtonElement | null>;
  pantryHotspotRef: RefObject<HTMLButtonElement | null>;
  requestFrame: RefObject<(() => void) | null>;
}) {
  const projected = useMemo(() => new Vector3(), []);
  const target = useRef<{ speaker: OfficeSpeaker; head: Object3D } | null>(null);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    requestFrame.current = invalidate;
    return () => { requestFrame.current = null; };
  }, [invalidate, requestFrame]);

  useFrame(({ camera, scene, size }) => {
    const bubble = bubbleRef.current;
    const table = meetingHotspotRef.current;
    const desk = deskHotspotRef.current;
    const pantry = pantryHotspotRef.current;
    const speaker = bubble?.dataset.speaker as OfficeSpeaker | undefined;
    const showBubble = bubble && !bubble.hidden && speaker;
    if (table || desk || pantry || showBubble) camera.updateMatrixWorld();
    if (table) placeHotspot(table, meetingHotspot, projected, camera, size);
    if (desk) placeHotspot(desk, deskHotspot, projected, camera, size);
    if (pantry) placeHotspot(pantry, testimonialsHotspot, projected, camera, size);

    if (!showBubble) {
      target.current = null;
      return;
    }

    if (target.current?.speaker !== speaker) {
      const head = scene.getObjectByName(officeSpeakers[speaker].actor)?.getObjectByName("Head");
      target.current = head ? { speaker, head } : null;
    }
    if (!target.current) {
      bubble.style.visibility = "hidden";
      return;
    }

    target.current.head.getWorldPosition(projected);
    projected.y += 0.62;
    projected.project(camera);
    if (Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 || Math.abs(projected.z) > 1) {
      bubble.style.visibility = "hidden";
      return;
    }

    const x = Math.round((projected.x + 1) * size.width / 2);
    const y = Math.round((1 - projected.y) * size.height / 2);
    const width = bubble.offsetWidth;
    const height = bubble.offsetHeight;
    const left = Math.max(10, Math.min(x - width / 2, size.width - width - 10));
    const tail = Math.max(10, Math.min(x - left, width - 10));
    bubble.style.transform = `translate3d(${left}px, ${y}px, 0)`;
    bubble.style.setProperty("--speech-tail-x", `${tail}px`);
    bubble.style.visibility = y >= height + 10 ? "visible" : "hidden";
  });
  return null;
}

export default function OfficeScene({
  controlsRef,
  focusDeskRef,
  focusPantryRef,
  bubbleRef,
  meetingHotspotRef,
  deskHotspotRef,
  pantryHotspotRef,
  requestFrame,
  ready,
  requestedPantryQuote,
  onPantrySpeech,
  phase,
  step,
  onStart,
  onArrive,
  onReturn,
  onReady,
  onUnavailable,
}: {
  controlsRef: RefObject<OrbitControls | null>;
  focusDeskRef: RefObject<(() => void) | null>;
  focusPantryRef: RefObject<(() => void) | null>;
  bubbleRef: RefObject<HTMLParagraphElement | null>;
  meetingHotspotRef: RefObject<HTMLButtonElement | null>;
  deskHotspotRef: RefObject<HTMLButtonElement | null>;
  pantryHotspotRef: RefObject<HTMLButtonElement | null>;
  requestFrame: RefObject<(() => void) | null>;
  ready: boolean;
  requestedPantryQuote: number;
  onPantrySpeech: (line: PantryLine | null) => void;
  phase: TalkPhase;
  step: number;
  onStart: () => void;
  onArrive: () => void;
  onReturn: () => void;
  onReady: () => void;
  onUnavailable: () => void;
}) {
  return (
    <Canvas
      orthographic
      camera={{ position: cameraPosition, near: 0.1, far: 55 }}
      dpr={[1, 1.5]}
      frameloop="demand"
      shadows="percentage"
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <OfficeCamera controlsRef={controlsRef} focusDeskRef={focusDeskRef} focusPantryRef={focusPantryRef} />
      <OfficeLighting />
      <Suspense fallback={null}>
        <Room>
          <OfficeFurniture phase={phase} step={step} onStart={onStart} onArrive={onArrive} onReturn={onReturn} />
        </Room>
        <OfficeOverlayAnchors bubbleRef={bubbleRef} meetingHotspotRef={meetingHotspotRef} deskHotspotRef={deskHotspotRef}
          pantryHotspotRef={pantryHotspotRef} requestFrame={requestFrame} />
        <PantryVisitors enabled={ready} request={requestedPantryQuote} onSpeech={onPantrySpeech} />
      </Suspense>
      <RendererStatus onReady={onReady} onUnavailable={onUnavailable} />
    </Canvas>
  );
}
