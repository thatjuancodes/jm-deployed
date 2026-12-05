import { type ReactNode, useCallback } from "react";
import { type CanvasTexture, DoubleSide } from "three";
import { Box, useTexture } from "./geometry";
import { paintContactShadow, paintPlaster, paintWalnutFloor, paintWindow } from "./textures";

const originalFloor = { width: 7.1, depth: 5.85 };
const floorScale = Math.sqrt(6);
export const roomDimensions = {
  width: originalFloor.width * floorScale,
  depth: originalFloor.depth * floorScale,
  height: 3.78,
};
const wallThickness = 0.18;
export const leftWallFace = -roomDimensions.width / 2 + wallThickness / 2;
const windowJambWidth = 0.12;
const rearWallZ = -roomDimensions.depth / 2;
const windowWidth = roomDimensions.width - 2 * windowJambWidth;
const paneCount = Math.max(1, Math.round(windowWidth / 1.6));
const partitionedOfficeBounds = {
  left: windowWidth / 2 - 4 * (windowWidth / paneCount),
  right: roomDimensions.width / 2 - wallThickness / 2,
  back: rearWallZ + 0.12,
};
export const officeDoor = {
  x: partitionedOfficeBounds.left + 0.94 + 1.58 / 2,
  z: partitionedOfficeBounds.back + 5.05,
  width: 1.58,
};
export const deskPosition: [number, number, number] = [
  partitionedOfficeBounds.right - 2.65,
  0,
  partitionedOfficeBounds.back + 1.9,
];
export const chairPosition: [number, number, number] = [deskPosition[0] - 0.27, 0, deskPosition[2] + 1.15];
export const meetingTablePosition: [number, number, number] = [leftWallFace + 4.4, 0.001, rearWallZ + 2.85];
export const meetingTableExtension = 3.46;
export const whiteboardPosition = [leftWallFace + 0.005, 2.15, rearWallZ + 2.28] as const;
export const meetingHotspot = [meetingTablePosition[0] + meetingTableExtension / 2, 1.4, meetingTablePosition[2]] as const;
export const deskHotspot = [deskPosition[0] + 0.88, 1.47, deskPosition[2] + 0.43] as const;

export function WoodenFloor({ width, depth }: { width: number; depth: number }) {
  const paintFloor = useCallback(
    () => paintWalnutFloor(width / originalFloor.width, depth / originalFloor.depth),
    [width, depth],
  );
  const wood = useTexture(paintFloor);

  return (
    <group>
      <Box
        size={[width + 0.17, 0.28, depth + 0.17]}
        position={[0, -0.162, 0]}
        color="#25282e"
        radius={0.075}
        roughness={0.46}
        metalness={0.14}
        receiveShadow
      />
      <Box size={[width + 0.02, 0.062, depth + 0.02]} position={[0, -0.032, 0]} color="#55372a" radius={0.013} />
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial map={wood} bumpMap={wood} bumpScale={0.009} roughness={0.61} />
      </mesh>
    </group>
  );
}

export function Window({ width, height, paneCount }: { width: number; height: number; paneCount: number }) {
  const paintGlass = useCallback(() => paintWindow(width / height), [width, height]);
  const glass = useTexture(paintGlass);
  const frame = "#2d383f";

  return (
    <group>
      <Box size={[width + 0.17, height + 0.16, 0.12]} position={[0, 0, -0.05]} color="#1f2c37" radius={0.027} />
      <mesh position={[0, 0, 0.014]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={glass} toneMapped={false} />
      </mesh>
      {Array.from({ length: paneCount + 1 }, (_, index) => (
        <Box
          key={index}
          size={[index === 0 || index === paneCount ? 0.075 : 0.052, height + 0.125, 0.105]}
          position={[(index / paneCount - 0.5) * width, 0, 0.061]}
          color={frame}
          roughness={0.39}
          metalness={0.5}
          radius={0.01}
          castShadow
        />
      ))}
      {[-1, -0.39, 1].map((fraction) => (
        <Box
          key={fraction}
          size={[width + 0.125, fraction === -0.39 ? 0.051 : 0.087, 0.116]}
          position={[0, fraction * height / 2, 0.06]}
          color={frame}
          roughness={0.39}
          metalness={0.46}
          radius={0.015}
          castShadow
        />
      ))}
      <Box
        size={[width + 0.28, 0.059, 0.26]}
        position={[0, -height / 2 - 0.067, 0.083]}
        color="#3e3a34"
        radius={0.012}
        castShadow
      />
    </group>
  );
}

function PartitionedOffice({ left, right, back, height, plaster }: {
  left: number;
  right: number;
  back: number;
  height: number;
  plaster: CanvasTexture;
}) {
  const front = officeDoor.z;
  const depth = front - back;
  const centerZ = (front + back) / 2;
  const doorLeft = officeDoor.x - officeDoor.width / 2;
  const doorRight = officeDoor.x + officeDoor.width / 2;
  const doorTop = 3.19;
  const sillHeight = 0.43;
  const headerBottom = height - 0.18;
  const wall = "#726d64";
  const trim = "#373d43";

  return (
    <group name="Partitioned right office">
      <Box
        size={[wallThickness, height, depth]}
        position={[left, height / 2, centerZ]}
        color={wall}
        map={plaster}
        castShadow
        receiveShadow
      />
      <Box size={[0.22, 0.064, depth]} position={[left, height, centerZ]} color={trim} />

      <Box
        size={[wallThickness, 0.91, depth]}
        position={[right, 0.455, centerZ]}
        color={wall}
        map={plaster}
        castShadow
        receiveShadow
      />
      <Box size={[0.22, 0.059, depth]} position={[right, 0.91, centerZ]} color={trim} />

      <Box
        size={[right - left, height - headerBottom, wallThickness]}
        position={[(left + right) / 2, (height + headerBottom) / 2, front]}
        color={wall}
        map={plaster}
        castShadow
        receiveShadow
      />
      {[[left, doorLeft], [doorRight, right]].map(([start, end]) => (
        <group key={start} position={[(start + end) / 2, 0, front]}>
          <Box
            size={[end - start, sillHeight, wallThickness]}
            position={[0, sillHeight / 2, 0]}
            color={wall}
            map={plaster}
            castShadow
            receiveShadow
          />
          <Box size={[end - start, 0.05, 0.13]} position={[0, sillHeight, 0]} color={trim} />
          <mesh position={[0, (sillHeight + headerBottom) / 2, 0]}>
            <planeGeometry args={[end - start, headerBottom - sillHeight]} />
            <meshBasicMaterial color="#c4d7df" opacity={0.11} transparent depthWrite={false} side={DoubleSide} />
          </mesh>
        </group>
      ))}
      {[doorLeft, doorRight, (doorRight + right) / 2, right].map((x) => (
        <Box
          key={x}
          size={[0.075, headerBottom, 0.12]}
          position={[x, headerBottom / 2, front]}
          color={trim}
          castShadow
        />
      ))}
      <Box
        size={[doorRight - doorLeft, 0.075, 0.12]}
        position={[(doorLeft + doorRight) / 2, doorTop, front]}
        color={trim}
        castShadow
      />
      <Box size={[doorRight - doorLeft, 0.012, 0.22]} position={[(doorLeft + doorRight) / 2, 0.009, front]} color={trim} />
    </group>
  );
}

export function Walls() {
  const { width, depth, height } = roomDimensions;
  const plaster = useTexture(paintPlaster);
  const wall = "#625f59";
  const caps = "#302e2f";
  const skirting = "#393630";
  const sideX = -width / 2;
  const rearZ = rearWallZ;
  const windowHeight = height - 0.65;
  const windowBottom = 0.37;
  const windowTop = windowBottom + windowHeight;

  return (
    <group>
      <Box size={[wallThickness, height, depth]} position={[sideX, height / 2, 0]} color={wall} map={plaster} radius={0.032} receiveShadow />
      <Box size={[wallThickness + 0.042, 0.071, depth + 0.035]} position={[sideX, height, 0.01]} color={caps} radius={0.018} />
      <Box size={[0.043, 0.13, depth - 0.09]} position={[sideX + 0.10, 0.072, -0.029]} color={skirting} radius={0.013} />

      <Box size={[width, windowBottom, wallThickness]} position={[0, windowBottom / 2, rearZ]} color={wall} map={plaster} castShadow receiveShadow />
      <Box size={[width, height - windowTop, wallThickness]} position={[0, (height + windowTop) / 2, rearZ]} color={wall} map={plaster} castShadow receiveShadow />
      <Box size={[width + 0.04, 0.071, wallThickness + 0.042]} position={[-0.012, height, rearZ]} color={caps} radius={0.018} />
      <Box size={[width - 0.17, 0.112, 0.049]} position={[0.066, 0.061, rearZ + 0.1]} color={skirting} radius={0.012} />

      {[-1, 1].map((side) => (
        <Box
          key={side}
          size={[windowJambWidth, windowHeight, wallThickness]}
          position={[side * (width - windowJambWidth) / 2, windowBottom + windowHeight / 2, rearZ]}
          color={wall}
          map={plaster}
          castShadow
          receiveShadow
        />
      ))}

      <group position={[0, windowBottom + windowHeight / 2, rearZ + 0.078]}>
        <Window width={windowWidth} height={windowHeight} paneCount={paneCount} />
      </group>
      <PartitionedOffice {...partitionedOfficeBounds} height={height} plaster={plaster} />
    </group>
  );
}

export function Room({ children }: { children: ReactNode }) {
  const contactShadow = useTexture(paintContactShadow);

  return (
    <group>
      <mesh position={[0, -0.308, 0.17]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roomDimensions.width + 3.1, roomDimensions.depth + 3.05]} />
        <meshBasicMaterial map={contactShadow} transparent opacity={0.86} depthWrite={false} />
      </mesh>
      <WoodenFloor width={roomDimensions.width} depth={roomDimensions.depth} />
      <Walls />
      {[
        { x: deskPosition[0], z: deskPosition[2], width: 4.1, depth: 3.1, opacity: 0.64 },
        { x: chairPosition[0], z: chairPosition[2], width: 2.28, depth: 2.04, opacity: 0.86 },
        {
          x: meetingTablePosition[0] + meetingTableExtension / 2,
          z: meetingTablePosition[2],
          width: 4.3 + meetingTableExtension,
          depth: 2.5,
          opacity: 0.56,
        },
      ].map(({ x, z, width, depth, opacity }) => (
        <mesh key={z} position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width, depth]} />
          <meshBasicMaterial map={contactShadow} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
      {children}
    </group>
  );
}
