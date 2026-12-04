import { extend, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { CanvasTexture } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const RoundedBox = extend(RoundedBoxGeometry);

type BoxProps = Pick<ThreeElements["mesh"], "castShadow" | "receiveShadow" | "position" | "rotation"> & {
  size: [number, number, number];
  color: string;
  radius?: number;
  metalness?: number;
  roughness?: number;
  map?: CanvasTexture;
};

export function Box({
  size,
  color,
  radius = 0.025,
  metalness = 0,
  roughness = 0.64,
  map,
  ...mesh
}: BoxProps) {
  return (
    <mesh {...mesh}>
      <RoundedBox args={[...size, 2, radius]} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} map={map} />
    </mesh>
  );
}

export function useTexture(create: () => CanvasTexture) {
  const texture = useMemo(create, [create]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
