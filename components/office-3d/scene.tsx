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
const floorWidth = roomDimensions.width + 0.2;
const floorDepth = roomDimensions.depth + 0.2;
const overviewWidth = floorWidth * Math.cos(yaw) + floorDepth * Math.sin(yaw);
const overviewHeight = (roomDimensions.height + 0.35) * Math.cos(pitch) +
  (floorWidth * Math.sin(yaw) + floorDepth * Math.cos(yaw)) * Math.sin(pitch);

function OfficeCamera({ controlsRef }: { controlsRef: RefObject<OrbitControls | null> }) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const controls = new OrbitControls(camera, canvas);
    const renderFrame = () => invalidate();
    controls.target.set(...cameraTarget);
    controls.enablePan = false;
    controls.zoomToCursor = true;
    controls.minPolarAngle = Math.PI / 10;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.rotateSpeed = 0.65;
    controls.cursorStyle = "grab";
    controls.update();
    controls.saveState();
    controls.addEventListener("change", renderFrame);
    controlsRef.current = controls;

    return () => {
      controlsRef.current = null;
      controls.removeEventListener("change", renderFrame);
      controls.dispose();
    };
  }, [camera, canvas, controlsRef, invalidate]);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !(camera instanceof OrthographicCamera) || width <= 0 || height <= 0) return;
    const overviewZoom = Math.min(width / overviewWidth, height / overviewHeight) * 0.98;
    camera.zoom *= overviewZoom / controls.zoom0;
    controls.zoom0 = overviewZoom;
    controls.minZoom = overviewZoom * 0.62;
    controls.maxZoom = overviewZoom * 2.8;
    camera.updateProjectionMatrix();
    controls.update();
    invalidate();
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
      <hemisphereLight args={["#e1e7f2", "#785a47", 1.54]} />
      <directionalLight
        position={[3.8, 7.8, 4.65]}
        color="#ffe1c1"
        intensity={1.88}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={0.2}
        shadow-camera-far={28}
        shadow-bias={-0.00015}
        shadow-normalBias={0.018}
        shadow-radius={2.5}
      />
      <directionalLight position={[4.5, 3.2, 5.2]} color="#b5c8e8" intensity={0.45} />
      <pointLight position={[deskPosition[0] + 1.8, 3.05, deskPosition[2] + 2.1]} color="#ffc487" intensity={12} distance={6.1} />
      <pointLight position={[deskPosition[0] + 0.49, 2.84, deskPosition[2] - 1.23]} color="#98b9fa" intensity={5.5} distance={5.75} />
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
