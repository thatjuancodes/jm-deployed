import { createPortal } from "@react-three/fiber";
import { type Object3D, Vector2 } from "three";
import { Box } from "./geometry";

const shellProfile = [
  new Vector2(0, 0.003),
  new Vector2(0.82, 0.003),
  new Vector2(0.98, 0.012),
  new Vector2(1, 0.025),
  new Vector2(0.92, 0.043),
  new Vector2(0.72, 0.059),
  new Vector2(0.4, 0.069),
  new Vector2(0, 0.071),
];

export function DeskMouse({ mount, primaryButton }: { mount: Object3D; primaryButton: Object3D }) {
  return (
    <>
      {createPortal(
        <>
          <mesh scale={[0.092, 1, 0.137]} castShadow receiveShadow>
            <latheGeometry args={[shellProfile, 24]} />
            <meshStandardMaterial color="#3f4750" roughness={0.62} />
          </mesh>
          <Box
            size={[0.073, 0.014, 0.102]}
            position={[-0.043, 0.058, 0.078]}
            rotation={[0.16, 0, 0]}
            radius={0.006}
            color="#4b5560"
          />
          <mesh position={[0, 0.071, 0.061]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.019, 0.019, 0.022, 16]} />
            <meshStandardMaterial color="#1e252e" roughness={0.83} />
          </mesh>
        </>,
        mount,
      )}
      {createPortal(
        <Box size={[0.073, 0.014, 0.102]} rotation={[0.16, 0, 0]} radius={0.006} color="#4b5560" />,
        primaryButton,
      )}
    </>
  );
}
