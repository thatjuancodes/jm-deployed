import { type ReactNode, useCallback } from "react";
import { type CanvasTexture, DoubleSide } from "three";
import { Box, useTexture } from "./geometry";
import { Pantry, pantryDoorFromFront, pantryDoorWidth, pantryFixtures, TiledPantryWall } from "./pantry";
import { createCanvasTexture, paintContactShadow, paintPlaster, paintWalnutFloor, paintWindow } from "./textures";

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
export const officeEntrance = { x: 5.85, z: roomDimensions.depth / 2 - 0.08, width: 1.82 };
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
const originalPantryBack = 2.58;
const pantryFront = roomDimensions.depth / 2 - 0.11;
const pantryBounds = {
  left: leftWallFace,
  back: originalPantryBack - (pantryFront - originalPantryBack) / 2,
  width: roomDimensions.width / 2,
  front: pantryFront,
};
const pantryWindow = {
  start: originalPantryBack + 0.26,
  end: pantryBounds.front - 0.18,
  bottom: 1.49,
  top: 3.42,
};
export const pantryWindowCenterZ = (pantryWindow.start + pantryWindow.end) / 2;
export const pantryDoorCenterZ = pantryBounds.front - pantryDoorFromFront + pantryDoorWidth / 2;

function pantryPosition([x, y, z]: readonly [number, number, number]) {
  return [pantryBounds.left + x, y, pantryBounds.back + z] as const;
}

export const waterCoolerPosition = pantryPosition(pantryFixtures.cooler);
export const testimonialsHotspot = [waterCoolerPosition[0] + 0.65, 0.04, waterCoolerPosition[2] + 2.9] as const;
export const pantryRefrigeratorPosition = pantryPosition(pantryFixtures.refrigerator);
export const pantryCoffeePosition = pantryPosition(pantryFixtures.coffeeMachine);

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

function paintEntranceNameplate() {
  const { context, texture } = createCanvasTexture(768, 224);
  context.fillStyle = "#182532";
  context.fillRect(0, 0, 768, 224);
  context.strokeStyle = "#899f9a";
  context.lineWidth = 3;
  context.strokeRect(12, 12, 744, 200);
  context.textAlign = "center";
  context.fillStyle = "#f3efe7";
  context.font = "600 78px system-ui, sans-serif";
  context.fillText("JM Alvarez", 384, 111);
  context.fillStyle = "#a7dfc9";
  context.font = "650 37px monospace";
  context.letterSpacing = "4px";
  context.fillText("Lead AI FDE", 384, 175);
  return texture;
}

function OfficeEntrance() {
  const { x, z, width } = officeEntrance;
  const height = 3.24;
  const frame = "#3e4548";
  const leftWallWidth = 1.48;
  const leftWallX = -(width + leftWallWidth) / 2;
  const nameplateHeight = height * 2 / 3;
  const leftWallHeight = nameplateHeight + 0.3;
  const rightWallWidth = roomDimensions.width / 2 - x - width / 2;
  const sideWallLength = z - officeDoor.z;
  const sideWallX = roomDimensions.width / 2 - x - wallThickness / 2;
  const nameplate = useTexture(paintEntranceNameplate);
  return (
    <group name="Front-right office entrance" position={[x, 0, z]}>
      <Box size={[width + 0.58, 0.21, 1.13]} position={[0, -0.104, 0.49]} color="#3a3936" radius={0.043} receiveShadow />
      <Box size={[width + 0.16, 0.04, 0.29]} position={[0, 0.003, 0.026]} color="#686158" radius={0.008} />
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.14, height, 0.24]} position={[side * (width + 0.14) / 2, height / 2, 0]}
          color={frame} castShadow receiveShadow />
      ))}
      <Box size={[width + 0.28, 0.14, 0.24]} position={[0, height, 0]} color={frame} castShadow />
      <Box size={[leftWallWidth, leftWallHeight, wallThickness]} position={[leftWallX, leftWallHeight / 2, 0]}
        color="#746d63" castShadow receiveShadow />
      <Box size={[leftWallWidth + 0.02, 0.056, 0.205]} position={[leftWallX, leftWallHeight, 0]} color={frame} />
      <group name="JM Alvarez entrance nameplate" position={[leftWallX, nameplateHeight, wallThickness / 2 + 0.018]} scale={0.5}>
        <Box size={[width + 0.22, 0.6, 0.071]} position={[0, 0, 0]} color="#39494d" radius={0.018} castShadow />
        <mesh position={[0, 0, 0.037]}>
          <planeGeometry args={[width + 0.18, 0.566]} />
          <meshBasicMaterial map={nameplate} toneMapped={false} />
        </mesh>
      </group>
      <Box size={[rightWallWidth, 0.65, 0.18]} position={[width / 2 + rightWallWidth / 2, 0.325, 0]} color="#746d63" castShadow receiveShadow />
      <Box size={[rightWallWidth + 0.02, 0.056, 0.205]} position={[width / 2 + rightWallWidth / 2, 0.65, 0]} color={frame} />
      <Box size={[wallThickness, 0.6, sideWallLength]} position={[sideWallX, 0.3, -sideWallLength / 2]}
        color="#746d63" castShadow receiveShadow />
      <Box size={[0.205, 0.055, sideWallLength]} position={[sideWallX, 0.6, -sideWallLength / 2]} color={frame} />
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
  const pantryWindowHeight = pantryWindow.top - pantryWindow.bottom;
  const leftSolidLength = pantryBounds.back - rearZ;
  const leftPantryLength = depth / 2 - pantryBounds.back;
  const leftPantryCenter = pantryBounds.back + leftPantryLength / 2;

  return (
    <group>
      <Box size={[wallThickness, height, leftSolidLength]} position={[sideX, height / 2, rearZ + leftSolidLength / 2]}
        color={wall} map={plaster} radius={0.018} castShadow receiveShadow />
      <TiledPantryWall width={leftPantryLength} height={pantryWindow.bottom}
        position={[sideX, pantryWindow.bottom / 2, leftPantryCenter]} yaw={Math.PI / 2} />
      <Box size={[wallThickness, height - pantryWindow.top, leftPantryLength]}
        position={[sideX, (height + pantryWindow.top) / 2, leftPantryCenter]} color={wall} map={plaster} castShadow receiveShadow />
      {[[pantryBounds.back, pantryWindow.start], [pantryWindow.end, depth / 2]].map(([start, end]) => (
        <Box key={start} size={[wallThickness, pantryWindowHeight, end - start]}
          position={[sideX, pantryWindow.bottom + pantryWindowHeight / 2, (start + end) / 2]}
          color={wall} map={plaster} castShadow receiveShadow />
      ))}
      <group name="Left pantry windows" position={[sideX + 0.078, pantryWindow.bottom + pantryWindowHeight / 2, pantryWindowCenterZ]}
        rotation={[0, Math.PI / 2, 0]}>
        <Window width={pantryWindow.end - pantryWindow.start} height={pantryWindowHeight} paneCount={3} />
      </group>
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
      <Pantry {...pantryBounds} />
      <OfficeEntrance />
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
        { x: waterCoolerPosition[0], z: waterCoolerPosition[2], width: 1.16, depth: 1.14, opacity: 0.62, y: 0.01 },
        { x: pantryRefrigeratorPosition[0], z: pantryRefrigeratorPosition[2], width: 2.08, depth: 2.11, opacity: 0.64, y: 0.01 },
        {
          x: meetingTablePosition[0] + meetingTableExtension / 2,
          z: meetingTablePosition[2],
          width: 4.3 + meetingTableExtension,
          depth: 2.5,
          opacity: 0.56,
        },
      ].map(({ x, y = 0.004, z, width, depth, opacity }) => (
        <mesh key={z} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width, depth]} />
          <meshBasicMaterial map={contactShadow} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
      {children}
    </group>
  );
}
