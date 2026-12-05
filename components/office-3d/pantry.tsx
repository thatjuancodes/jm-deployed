import { useCallback } from "react";
import { Vector2 } from "three";
import { Box, useTexture } from "./geometry";
import { createCanvasTexture, seededRandom } from "./textures";

const wallDepth = 0.18;
const counterHeight = 1.43;
const counterDepth = 1.13;
const mainCounterZ = 0.72;
const worktop = "#bdbbb0";
const worktopOffset = 0.014;
export const pantryWorktopDepth = counterDepth + 0.065;
export const pantryDoorFromFront = 2.365;
export const pantryDoorWidth = 1.57;
const cabinet = "#52645a";
const trim = "#58564e";
const shelfWood = "#77513a";

export const pantryFixtures = {
  cooler: [0.56, 0.012, 0.95],
  refrigerator: [6.75, 0.012, mainCounterZ + worktopOffset],
  coffeeMachine: [3.49, counterHeight + 0.009, 0.76],
} as const;

function paintTiles(width: number, height: number, floor: boolean) {
  const columns = Math.max(1, Math.round(width / (floor ? 0.73 : 0.62)));
  const rows = Math.max(1, Math.round(height / (floor ? 0.73 : 0.34)));
  const { context, texture } = createCanvasTexture(columns * 64, rows * 64);
  const random = seededRandom(floor ? 42 : 156);
  context.fillStyle = floor ? "#505553" : "#96978d";
  context.fillRect(0, 0, columns * 64, rows * 64);

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const tone = (floor ? 102 : 174) + Math.floor(random() * 12);
      context.fillStyle = floor
        ? `rgb(${tone + 3} ${tone + 6} ${tone + 4})`
        : `rgb(${tone + 13} ${tone + 14} ${tone + 5})`;
      context.fillRect(column * 64 + 1, row * 64 + 1, 62, 62);
    }
  }
  return texture;
}

export function TiledPantryWall({ width, height, position, yaw = 0 }: {
  width: number;
  height: number;
  position: [number, number, number];
  yaw?: number;
}) {
  const paint = useCallback(() => paintTiles(width, height, false), [width, height]);
  const tile = useTexture(paint);

  return (
    <Box size={[width, height, wallDepth]} position={position} rotation={[0, yaw, 0]} color="#ffffff"
      radius={0.009} map={tile} roughness={0.65} castShadow receiveShadow />
  );
}

function PantryCounter({ width, bays }: { width: number; bays: number }) {
  const top = 0.086;
  const toeKick = 0.12;
  const faceWidth = width / bays;
  const faceHeight = counterHeight - toeKick - top - 0.045;

  return (
    <group name="Pantry counter">
      <Box size={[width - 0.1, toeKick, counterDepth - 0.17]} position={[0, toeKick / 2, -0.035]} color="#333b35" />
      <Box size={[width, counterHeight - toeKick - top, counterDepth]} position={[0, (toeKick + counterHeight - top) / 2, 0]}
        color={cabinet} radius={0.012} castShadow receiveShadow />
      <Box size={[width + 0.083, top, pantryWorktopDepth]} position={[0, counterHeight - top / 2, worktopOffset]}
        color={worktop} radius={0.021} roughness={0.48} castShadow receiveShadow />
      {Array.from({ length: bays }, (_, index) => {
        const x = (index + 0.5) * faceWidth - width / 2;
        return (
          <group key={index} position={[x, 0, counterDepth / 2]}>
            <Box size={[faceWidth - 0.038, faceHeight, 0.046]} position={[0, toeKick + faceHeight / 2 + 0.016, 0.015]}
              color="#607367" radius={0.012} roughness={0.61} receiveShadow />
            <Box size={[faceWidth * 0.29, 0.026, 0.06]} position={[0, counterHeight - 0.26, 0.052]}
              color="#b4a58c" radius={0.009} metalness={0.51} />
          </group>
        );
      })}
    </group>
  );
}

const mugProfile = [
  new Vector2(0, 0), new Vector2(0.079, 0), new Vector2(0.09, 0.017), new Vector2(0.099, 0.17),
  new Vector2(0.086, 0.17), new Vector2(0.078, 0.022), new Vector2(0, 0.022),
];

function ShelfMug({ x, color }: { x: number; color: string }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[mugProfile, 18]} />
        <meshStandardMaterial color={color} roughness={0.37} />
      </mesh>
      <mesh position={[0.112, 0.09, 0]} castShadow>
        <torusGeometry args={[0.041, 0.011, 8, 16]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
    </group>
  );
}

function OpenPantryShelves() {
  const width = 3.72;
  const shelfYs = [2.36, 2.91];

  return (
    <group name="Open pantry shelves" position={[3.64, 0, 0.32]}>
      {shelfYs.map((y) => (
        <group key={y} position={[0, y, 0]}>
          <Box size={[width, 0.076, 0.49]} color={shelfWood} radius={0.013} castShadow receiveShadow />
          {[-1.42, 1.42].map((x) => (
            <Box key={x} size={[0.065, 0.2, 0.13]} position={[x, -0.12, -0.155]} color="#39403b" />
          ))}
        </group>
      ))}
      <group position={[-0.8, shelfYs[0] + 0.038, 0.05]}>
        <ShelfMug x={-0.31} color="#eee5d2" />
        <ShelfMug x={0} color="#eee5d2" />
        <ShelfMug x={0.31} color="#93a49c" />
      </group>
      <group position={[0.65, shelfYs[1] + 0.038, 0.02]}>
        <ShelfMug x={0} color="#c6b79f" />
        <ShelfMug x={0.32} color="#eee5d2" />
      </group>
      {[0.7, 1.12].map((x, index) => (
        <group key={x} position={[x, shelfYs[0] + 0.038, 0.02]}>
          <mesh position={[0, 0.1 + index * 0.022, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.114, 0.12, 0.2 + index * 0.044, 18]} />
            <meshStandardMaterial color={index === 0 ? "#a7967c" : "#778a7f"} roughness={0.47} />
          </mesh>
          <mesh position={[0, 0.206 + index * 0.044, 0]} castShadow>
            <cylinderGeometry args={[0.118, 0.116, 0.025, 18]} />
            <meshStandardMaterial color="#554438" roughness={0.63} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Pantry({ left, back, width, front }: { left: number; back: number; width: number; front: number }) {
  const depth = front - back;
  const paintFloor = useCallback(() => paintTiles(width, depth, true), [width, depth]);
  const floor = useTexture(paintFloor);
  const cabinetWall = { start: 1.48, end: 6.05, height: 3.17 };
  const doorwayStart = depth - pantryDoorFromFront;
  const doorwayEnd = doorwayStart + pantryDoorWidth;
  const cutawayHeight = 0.61;
  const sideHeight = 0.84;
  const sideSegments = [[0, doorwayStart], [doorwayEnd, depth]] as const;
  const backSegments = [
    { start: 0, end: cabinetWall.start, height: 1.22 },
    cabinetWall,
    { start: cabinetWall.end, end: width, height: 1.22 },
  ];

  return (
    <group name="Front-left pantry" position={[left, 0, back]}>
      <mesh name="Pantry tile floor" position={[width / 2, 0.008, depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial map={floor} roughness={0.76} />
      </mesh>

      <group name="Tiled pantry partitions">
        {backSegments.map(({ start, end, height }) => (
          <group key={start} position={[(start + end) / 2, 0, 0]}>
            <TiledPantryWall width={end - start} height={height} position={[0, height / 2, 0]} />
            <Box size={[end - start + 0.035, 0.049, 0.196]} position={[0, height, 0]} color={trim} />
          </group>
        ))}
        {sideSegments.map(([start, end]) => (
          <group key={start} position={[width, 0, (start + end) / 2]} rotation={[0, -Math.PI / 2, 0]}>
            <TiledPantryWall width={end - start} height={sideHeight} position={[0, sideHeight / 2, 0]} />
            <Box size={[end - start + 0.04, 0.054, 0.197]} position={[0, sideHeight, 0]} color={trim} />
          </group>
        ))}
        <TiledPantryWall width={width + 0.08} height={cutawayHeight} position={[width / 2, cutawayHeight / 2, depth]} />
        <Box size={[width + 0.11, 0.054, 0.197]} position={[width / 2, cutawayHeight, depth]} color={trim} />
        <Box size={[0.2, 0.018, doorwayEnd - doorwayStart]} position={[width, 0.009, (doorwayStart + doorwayEnd) / 2]} color={trim} />
      </group>

      <group position={[3.78, 0.009, mainCounterZ]}>
        <PantryCounter width={4.33} bays={4} />
      </group>
      <group position={[0.67, 0.009, depth - 1.195]} rotation={[0, Math.PI / 2, 0]}>
        <PantryCounter width={1.76} bays={2} />
      </group>
      <OpenPantryShelves />
    </group>
  );
}
