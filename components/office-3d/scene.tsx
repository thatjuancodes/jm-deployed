"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useEffect, useLayoutEffect } from "react";
import { OrthographicCamera } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { OfficeFurniture } from "./office-furniture";
import { deskPosition, Room, roomDimensions } from "./room";

const cameraPosition: [number, number, number] = [11, 8.95, 13];
const cameraTarget: [number, number, number] = [0, 1.78, 0];
const yaw = Math.atan2(cameraPosition[0], cameraPosition[2]);
const pitch = Math.atan2(cameraPosition[1] - cameraTarget[1], Math.hypot(cameraPosition[0], cameraPosition[2]));
const polarAngle = Math.PI / 2 - pitch;
const orbitLimit = 5 * Math.PI / 180;
const initialZoom = 0.9;
const detailZoom = 4;
const floorWidth = roomDimensions.width + 0.2;
const floorDepth = roomDimensions.depth + 0.2;

function fitOverview(width: number, height: number, azimuth: number, elevation: number) {
  const sceneWidth = floorWidth * Math.cos(azimuth) + floorDepth * Math.sin(azimuth);
  const sceneHeight = (roomDimensions.height + 0.35) * Math.cos(elevation) +
    (floorWidth * Math.sin(azimuth) + floorDepth * Math.cos(azimuth)) * Math.sin(elevation);
  return Math.min(width / sceneWidth, height / sceneHeight) * 0.98;
}

function OfficeCamera({ controlsRef }: { controlsRef: RefObject<OrbitControls | null> }) {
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
    return () => controls.removeEventListener("change", updateFraming);
  }, [camera, controlsRef, height, invalidate, width]);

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
      <directionalLight position={[4.5, 3.2, 5.2]} color="#e5e9f1" intensity={1.05} />
      <pointLight position={[deskPosition[0] + 1.8, 3.05, deskPosition[2] + 2.1]} color="#ffc487" intensity={6} distance={6.1} />
      <pointLight position={[deskPosition[0] + 0.49, 2.84, deskPosition[2] - 1.23]} color="#98b9fa" intensity={3.2} distance={5.75} />
    </>
  );
}

export default function OfficeScene({
  controlsRef,
  onReady,
  onUnavailable,
}: {
  controlsRef: RefObject<OrbitControls | null>;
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
      <OfficeCamera controlsRef={controlsRef} />
      <OfficeLighting />
      <Suspense fallback={null}>
        <Room>
          <OfficeFurniture />
        </Room>
      </Suspense>
      <RendererStatus onReady={onReady} onUnavailable={onUnavailable} />
    </Canvas>
  );
}
