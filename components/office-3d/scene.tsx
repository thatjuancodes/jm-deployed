"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { type Camera, type Group, MathUtils, MOUSE, Object3D, OrthographicCamera, TOUCH, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { officeSpeakers, type OfficeSpeaker } from "../office-dialogue";
import type { TalkPhase } from "../office-talk";
import type { PantryLine } from "../pantry-testimonials";
import { OfficeFurniture } from "./office-furniture";
import { PantryVisitors } from "./pantry-visitors";
import {
  chairPosition, deskHotspot, deskPosition, leftWallFace, meetingHotspot, pantryWindowCenterZ, Room,
  roomDimensions, testimonialsHotspot, waterCoolerPosition, whiteboardPosition,
} from "./room";

const cameraPosition: [number, number, number] = [11, 8.95, 13];
const cameraTarget = new Vector3(0, 1.78, 0);
const cameraOffset = new Vector3(...cameraPosition).sub(cameraTarget);
const workstationTarget = new Vector3(deskPosition[0], 1.99, deskPosition[2] - 0.3);
const homeTarget = new Vector3(chairPosition[0] + 0.12, 1.94, chairPosition[2] - 0.45);
const desktopHomeTarget = new Vector3(chairPosition[0] + 0.05, 2.01, chairPosition[2] - 0.14);
const pantryTarget = new Vector3(waterCoolerPosition[0] + 2.65, 1.63, waterCoolerPosition[2] + 2.24);
const meetingTarget = new Vector3(whiteboardPosition[0] + 1.65, 1.87, whiteboardPosition[2] - 0.74);
const yaw = Math.atan2(cameraOffset.x, cameraOffset.z);
const pitch = Math.atan2(cameraOffset.y, Math.hypot(cameraOffset.x, cameraOffset.z));
const polarAngle = Math.PI / 2 - pitch;
const orbitLimit = 5 * Math.PI / 180;
const initialZoom = 0.9;
const detailZoom = 4.9;
const floorWidth = roomDimensions.width + 0.2;
const floorDepth = roomDimensions.depth + 1.15;

function fitOverview(width: number, height: number, azimuth: number, elevation: number) {
  const sceneWidth = floorWidth * Math.cos(azimuth) + floorDepth * Math.sin(azimuth);
  const sceneHeight = (roomDimensions.height + 0.35) * Math.cos(elevation) +
    (floorWidth * Math.sin(azimuth) + floorDepth * Math.cos(azimuth)) * Math.sin(elevation);
  return Math.min(width / sceneWidth, height / sceneHeight) * 0.98;
}

export type OfficeCameraActions = {
  home: () => void;
  overview: () => void;
  desk: () => void;
  pantry: (toggle?: boolean) => void;
  whiteboard: () => void;
};

function OfficeCamera({ controlsRef, cameraActions, mobile, locked }: {
  controlsRef: RefObject<OrbitControls | null>;
  cameraActions: RefObject<OfficeCameraActions | null>;
  mobile: boolean;
  locked: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);
  const cameraAnimation = useRef<((seconds: number) => boolean) | null>(null);

  useLayoutEffect(() => {
    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(mobile ? homeTarget : desktopHomeTarget);
    controls.enablePan = true;
    controls.enableRotate = !mobile;
    controls.cursor.copy(cameraTarget);
    controls.maxTargetRadius = Math.hypot(floorWidth, floorDepth) / 2 + 0.5;
    if (mobile) {
      controls.mouseButtons.LEFT = MOUSE.PAN;
      controls.touches.ONE = TOUCH.PAN;
      controls.touches.TWO = TOUCH.DOLLY_PAN;
    } else {
      controls.mouseButtons.RIGHT = null;
    }
    controls.zoomToCursor = true;
    controls.minAzimuthAngle = yaw - orbitLimit;
    controls.maxAzimuthAngle = yaw + orbitLimit;
    controls.minPolarAngle = polarAngle - orbitLimit;
    controls.maxPolarAngle = polarAngle + orbitLimit;
    controls.rotateSpeed = 0.35;
    controls.cursorStyle = "grab";
    camera.position.copy(controls.target).add(cameraOffset);
    if (camera instanceof OrthographicCamera) camera.zoom = 1;
    controls.update();
    controls.saveState();
    controlsRef.current = controls;

    return () => {
      controlsRef.current = null;
      controls.dispose();
    };
  }, [camera, canvas, controlsRef, mobile]);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !(camera instanceof OrthographicCamera) || width <= 0 || height <= 0) return;
    const fitZoom = fitOverview(width, height, yaw, pitch);
    const overviewZoom = fitZoom * initialZoom;
    const homeZoom = overviewZoom * (mobile ? 3.35 : 3.05);
    controls.minZoom = overviewZoom * 0.62;
    controls.maxZoom = fitZoom * (mobile ? 5.6 : detailZoom);
    camera.zoom = MathUtils.clamp(camera.zoom * homeZoom / controls.zoom0, controls.minZoom, controls.maxZoom);
    controls.zoom0 = homeZoom;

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
    const positionCamera = (target: Vector3, zoom: number, offset: Vector3) => {
      camera.position.copy(target).add(offset);
      controls.target.copy(target);
      camera.zoom = zoom;
      controls.update();
      updateFraming();
    };
    const cancelTransition = () => { cameraAnimation.current = null; };
    controls.addEventListener("start", cancelTransition);

    const transitionTo = (destination: Vector3, destinationZoom: number, resetAngle = false) => {
      cancelTransition();
      const start = controls.target.clone();
      const startOffset = camera.position.clone().sub(start);
      const endOffset = resetAngle ? cameraOffset : startOffset;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        positionCamera(destination, destinationZoom, endOffset);
        return;
      }
      const target = start.clone();
      const offset = startOffset.clone();
      const startZoom = camera.zoom;
      let zoom = startZoom;
      let elapsed = 0;
      cameraAnimation.current = (seconds) => {
        if (!controls.enabled || camera.zoom !== zoom || controls.target.distanceToSquared(target) > 0.000001) return false;
        elapsed += Math.min(seconds, 0.05);
        const progress = MathUtils.smoothstep(elapsed, 0, 0.72);
        target.lerpVectors(start, destination, progress);
        offset.lerpVectors(startOffset, endOffset, progress);
        zoom = MathUtils.lerp(startZoom, destinationZoom, progress);
        positionCamera(target, zoom, offset);
        return progress < 1;
      };
      invalidate();
    };

    const home = () => transitionTo(controls.target0, controls.zoom0, true);
    const focus = (target: Vector3, zoom: number, toggle: boolean) => {
      if (!controls.enabled) return;
      const targetZoom = Math.min(overviewZoom * zoom, controls.maxZoom);
      if (toggle && controls.target.distanceToSquared(target) < 0.01 && Math.abs(camera.zoom / targetZoom - 1) < 0.01) {
        home();
      } else {
        transitionTo(target, targetZoom);
      }
    };
    cameraActions.current = {
      home,
      overview: () => transitionTo(cameraTarget, overviewZoom),
      desk: () => focus(workstationTarget, mobile ? 4.25 : 3.85, true),
      pantry: (toggle = true) => focus(pantryTarget, mobile ? 3 : 2.38, toggle),
      whiteboard: () => transitionTo(meetingTarget, overviewZoom * (mobile ? 2.7 : 2.48)),
    };
    return () => {
      cancelTransition();
      controls.removeEventListener("start", cancelTransition);
      controls.removeEventListener("change", updateFraming);
      cameraActions.current = null;
    };
  }, [camera, cameraActions, controlsRef, height, invalidate, mobile, width]);

  useLayoutEffect(() => {
    if (controlsRef.current) controlsRef.current.enabled = !locked;
  }, [controlsRef, locked, mobile]);

  useFrame((_, delta) => {
    if (cameraAnimation.current && !cameraAnimation.current(delta)) cameraAnimation.current = null;
  });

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

type FaceBounds = { left: number; right: number; top: number; bottom: number };

function isJM(speaker: string) {
  return speaker === "intro" || speaker === "jm" || speaker === "presenter";
}

function placeSpeechBubble(bubble: HTMLDivElement, x: number, anchorY: number, faces: FaceBounds[],
  size: { width: number; height: number }) {
  const width = bubble.offsetWidth;
  const height = bubble.offsetHeight;
  const inset = 10;
  const rightLimit = size.width - width - inset;
  const topLimit = height + inset;
  const left = Math.max(inset, Math.min(x - width / 2, rightLimit));
  const preferredBottom = Math.max(topLimit, Math.min(anchorY, size.height - inset));

  // Lift in screen space so nearby faces stay clear even as the camera tilts or zooms.
  faces.sort((a, b) => b.bottom - a.bottom);
  const clearBottom = (column: number) => {
    let bottom = preferredBottom;
    for (const face of faces) {
      if (column < face.right && column + width > face.left && bottom > face.top && bottom - height < face.bottom) {
        bottom = face.top;
      }
    }
    return bottom;
  };

  let column = left;
  let bottom = clearBottom(column);
  if (bottom < topLimit) {
    // At the top edge, look for the closest clear spot beside the speaker.
    let distance = Infinity;
    for (const candidate of faces.flatMap((face) => [face.left - width, face.right])) {
      if (candidate < inset || candidate > rightLimit || Math.abs(candidate - left) >= distance) continue;
      const candidateBottom = clearBottom(candidate);
      if (candidateBottom < topLimit) continue;
      column = candidate;
      bottom = candidateBottom;
      distance = Math.abs(candidate - left);
    }
  }

  if (bottom < topLimit || rightLimit < inset || topLimit > size.height - inset) {
    bubble.style.visibility = "hidden";
    return;
  }

  const tail = Math.max(10, Math.min(x - column, width - 10));
  bubble.style.transform = `translate3d(${column}px, ${bottom}px, 0)`;
  bubble.style.setProperty("--speech-tail-offset", `${tail - width / 2}px`);
  bubble.style.visibility = "visible";
}

function OfficeOverlayAnchors({ dialogueRef, meetingHotspotRef, deskHotspotRef, pantryHotspotRef, requestFrame, phase, intro }: {
  dialogueRef: RefObject<HTMLDivElement | null>;
  meetingHotspotRef: RefObject<HTMLButtonElement | null>;
  deskHotspotRef: RefObject<HTMLButtonElement | null>;
  pantryHotspotRef: RefObject<HTMLButtonElement | null>;
  requestFrame: RefObject<(() => void) | null>;
  phase: TalkPhase;
  intro: boolean;
}) {
  const projected = useMemo(() => new Vector3(), []);
  const rig = useRef<{
    phase: TalkPhase; intro: boolean; heads: { speaker: string; actor: Object3D; head: Object3D }[];
  } | null>(null);
  const choiceAnchor = useRef<{ speaker: string; point: Vector3 } | null>(null);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    requestFrame.current = invalidate;
    return () => { requestFrame.current = null; };
  }, [invalidate, requestFrame]);

  useFrame(({ camera, scene, size }) => {
    const bubble = dialogueRef.current;
    const table = meetingHotspotRef.current;
    const desk = deskHotspotRef.current;
    const pantry = pantryHotspotRef.current;
    const speaker = bubble?.dataset.speaker as OfficeSpeaker | undefined;
    const showBubble = bubble && !bubble.hidden && speaker;
    const showChoices = showBubble && bubble.dataset.choices === "true";
    if (!showChoices) choiceAnchor.current = null;
    if (table || desk || pantry || showBubble) camera.updateMatrixWorld();
    if (table) placeHotspot(table, meetingHotspot, projected, camera, size);
    if (desk) placeHotspot(desk, deskHotspot, projected, camera, size);
    if (pantry) placeHotspot(pantry, testimonialsHotspot, projected, camera, size);

    if (!showBubble || !(camera instanceof OrthographicCamera)) return;

    if (rig.current?.phase !== phase || rig.current.intro !== intro) {
      const heads = Object.entries(officeSpeakers).flatMap(([speaker, { actor: name }]) => {
        // The seated rig retains the mouse even while JM is away from the desk.
        if (intro ? speaker !== "intro" : speaker === "intro" || (speaker === "jm" && phase !== "idle")) return [];
        const actor = scene.getObjectByName(name);
        const head = actor?.getObjectByName("Head");
        return actor && head ? [{ speaker, actor, head }] : [];
      });
      rig.current = { phase, intro, heads };
    }

    const scale = size.height * camera.zoom / (camera.top - camera.bottom);
    const faceWidth = 0.3 * scale + 8;
    const faces: FaceBounds[] = [];
    let subject: Object3D | undefined;
    for (const character of rig.current.heads) {
      if (!character.actor.visible) continue;
      if (character.speaker === speaker) subject = character.head;
      character.head.getWorldPosition(projected).project(camera);
      if (Math.abs(projected.z) > 1) continue;
      const x = (projected.x + 1) * size.width / 2;
      const y = (1 - projected.y) * size.height / 2;
      const crown = isJM(character.speaker) ? 0.51 * scale + 6 : 0.58 * scale + 8;
      faces.push({ left: x - faceWidth, right: x + faceWidth, top: y - crown, bottom: y + 0.16 * scale + 8 });
    }

    if (!subject) {
      bubble.style.visibility = "hidden";
      return;
    }

    // Keep clickable choices steady while the seated or standing character gestures.
    if (showChoices && choiceAnchor.current?.speaker !== speaker) {
      choiceAnchor.current = { speaker, point: subject.getWorldPosition(new Vector3()) };
    }
    if (choiceAnchor.current) projected.copy(choiceAnchor.current.point);
    else subject.getWorldPosition(projected);
    projected.project(camera);
    if (Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 || Math.abs(projected.z) > 1) {
      bubble.style.visibility = "hidden";
      return;
    }

    const x = (projected.x + 1) * size.width / 2;
    const y = (1 - projected.y) * size.height / 2;
    const lift = isJM(speaker)
      ? (showChoices ? 0.56 : 0.51) * scale + 7
      : 0.9 * scale + 10;
    placeSpeechBubble(bubble, x, y - lift, faces, size);
  });
  return null;
}

export default function OfficeScene({
  controlsRef,
  cameraActions,
  dialogueRef,
  meetingHotspotRef,
  deskHotspotRef,
  pantryHotspotRef,
  requestFrame,
  ready,
  mobile,
  locked,
  intro,
  onIntroLine,
  onIntroComplete,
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
  cameraActions: RefObject<OfficeCameraActions | null>;
  dialogueRef: RefObject<HTMLDivElement | null>;
  meetingHotspotRef: RefObject<HTMLButtonElement | null>;
  deskHotspotRef: RefObject<HTMLButtonElement | null>;
  pantryHotspotRef: RefObject<HTMLButtonElement | null>;
  requestFrame: RefObject<(() => void) | null>;
  ready: boolean;
  mobile: boolean;
  locked: boolean;
  intro: boolean;
  onIntroLine: (line?: string) => void;
  onIntroComplete: () => void;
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
  const room = useRef<Group>(null);
  return (
    <Canvas
      orthographic
      camera={{ position: cameraPosition, near: 0.1, far: 55 }}
      dpr={[1, 1.5]}
      frameloop="demand"
      shadows="percentage"
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <OfficeCamera controlsRef={controlsRef} cameraActions={cameraActions} mobile={mobile} locked={locked || intro} />
      <OfficeLighting />
      <Suspense fallback={null}>
        <group ref={room} visible={!intro} name="Office interior">
          <Room>
            <OfficeFurniture phase={phase} step={step} onStart={onStart} onArrive={onArrive} onReturn={onReturn}
              intro={intro ? { camera: controlsRef, room, onLine: onIntroLine, onComplete: onIntroComplete } : undefined} />
          </Room>
          <PantryVisitors enabled={ready && !intro} request={requestedPantryQuote} onSpeech={onPantrySpeech} />
        </group>
        <OfficeOverlayAnchors dialogueRef={dialogueRef} meetingHotspotRef={meetingHotspotRef} deskHotspotRef={deskHotspotRef}
          pantryHotspotRef={pantryHotspotRef} requestFrame={requestFrame} phase={phase} intro={intro} />
      </Suspense>
      <RendererStatus onReady={onReady} onUnavailable={onUnavailable} />
    </Canvas>
  );
}
