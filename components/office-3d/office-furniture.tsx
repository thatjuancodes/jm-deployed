import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { Box3, Group, Mesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box, useTexture } from "./geometry";
import { WorkstationMonitors } from "./monitor";
import { chairPosition, deskPosition, leftWallFace, meetingTablePosition } from "./room";
import { createCanvasTexture } from "./textures";

const modelUrls = [
  "/models/adjustable-desk-7Z0bva7ec1s.glb",
  "/models/office-chair-aB4-AS93Wd7.glb",
  "/models/whiteboard-3H2QAoXoHnC.glb",
  "/models/table-KndwzSWSHR.glb",
  "/models/meeting-chair-79mGqpyr6MK.glb",
  "/models/business-man-seated-JFrLIKqvCH.glb",
];
const deskHeight = 1.43;
const workstationChairYaw = Math.PI - 0.12;

function enableModelShadows(model: Group) {
  model.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return model;
}

function fitModel(
  model: Group,
  rotation: [number, number, number],
  height: number,
) {
  model.rotation.set(...rotation);
  const bounds = new Box3().setFromObject(model, true);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());

  model.position.sub(new Vector3(center.x, bounds.min.y, center.z));
  const fitted = new Group();
  fitted.add(enableModelShadows(model));
  fitted.scale.setScalar(height / size.y);
  return fitted;
}

function paintKeyboard() {
  const { context, texture } = createCanvasTexture(300, 120);
  context.fillStyle = "#242b32";
  context.fillRect(0, 0, 300, 120);
  context.fillStyle = "#58626e";
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 14; column++) {
      if (row === 4 && column >= 4 && column <= 8) continue;
      context.fillRect(12 + column * 20, 10 + row * 21, 16, 16);
    }
  }
  context.fillRect(92, 94, 96, 16);
  return texture;
}

function Keyboard() {
  const texture = useTexture(paintKeyboard);

  return (
    <group position={[-0.14, deskHeight, 0.15]}>
      <Box size={[0.72, 0.03, 0.29]} position={[0, 0.015, 0]} color="#252a30" radius={0.009} castShadow />
      <mesh position={[0, 0.031, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.68, 0.26]} />
        <meshStandardMaterial map={texture} roughness={0.8} />
      </mesh>
    </group>
  );
}

export function OfficeFurniture() {
  const [deskAsset, chairAsset, whiteboardAsset, meetingTableAsset, meetingChairAsset, workerAsset] = useLoader(GLTFLoader, modelUrls);
  const [desk, chair, whiteboard, meetingTable, worker] = useMemo(() => [
    fitModel(deskAsset.scene.clone(), [0, -Math.PI / 2, 0], deskHeight),
    fitModel(chairAsset.scene.clone(), [0, workstationChairYaw, 0], 1.76),
    whiteboardAsset.scene.clone(),
    fitModel(meetingTableAsset.scene.clone(), [0, 0, 0], 1.38),
    enableModelShadows(workerAsset.scene.clone()),
  ], [deskAsset, chairAsset, whiteboardAsset, meetingTableAsset, workerAsset]);
  const meetingChairs = useMemo(() => {
    const chair = fitModel(meetingChairAsset.scene.clone(), [0, 0, 0], 1.76);

    return [-1.35, 1.35].flatMap((z) => [-0.86, 0.86].map((x) => {
      const seat = chair.clone();
      seat.position.set(x, 0, z);
      seat.rotation.y = z > 0 ? Math.PI : 0;
      return seat;
    }));
  }, [meetingChairAsset]);

  return (
    <>
      <group position={deskPosition}>
        <primitive object={desk} name="Adjustable Desk by jeff cobesign" />
        <WorkstationMonitors deskHeight={deskHeight} />
        <Keyboard />
      </group>
      <group position={chairPosition}>
        <primitive object={chair} name="Chair by CMHT Oculus" />
        <primitive
          object={worker}
          name="Seated Business Man by Quaternius"
          position={[0.015, -0.013, 0.07]}
          rotation={[0, workstationChairYaw, 0]}
        />
      </group>
      <group position={meetingTablePosition}>
        <primitive object={meetingTable} name="Table by CreativeTrio" />
        {meetingChairs.map((chair, index) => (
          <primitive key={chair.uuid} object={chair} name={`Meeting chair ${index + 1}`} />
        ))}
      </group>
      <primitive
        object={whiteboard}
        name="Whiteboard by Poly by Google"
        position={[leftWallFace + 0.005, 2.15, 0.45]}
        rotation={[0, Math.PI / 2, 0]}
        scale={2.9}
      />
    </>
  );
}
