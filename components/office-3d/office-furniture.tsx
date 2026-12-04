import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { type AnimationClip, AnimationMixer, Box3, Group, Mesh, type Object3D, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneRig } from "three/addons/utils/SkeletonUtils.js";
import { DeskMouse } from "./desk-mouse";
import { Box, useTexture } from "./geometry";
import { MeetingLaptop } from "./meeting-laptop";
import { WorkstationMonitors } from "./monitor";
import { chairPosition, deskPosition, leftWallFace, meetingTableExtension, meetingTablePosition } from "./room";
import { createCanvasTexture } from "./textures";

const modelUrls = [
  "/models/adjustable-desk-7Z0bva7ec1s.glb",
  "/models/office-chair-aB4-AS93Wd7.glb",
  "/models/whiteboard-3H2QAoXoHnC.glb",
  "/models/table-KndwzSWSHR.glb",
  "/models/meeting-chair-79mGqpyr6MK.glb",
  "/models/business-man-mouse-JFrLIKqvCH.glb",
  "/models/animated-woman-seated-nIItLV9nxS.glb",
  "/models/casual-character-seated-kZ3DmIoGip.glb",
  "/models/laptop-UGOWjMUC5U.glb",
];
const deskHeight = 1.43;
const workstationChairYaw = Math.PI - 0.12;
const whiteboardCenters = [-1.9, 1.9].map((offset) => meetingTablePosition[2] + offset);
const meetingSeats = [
  { x: -0.86, z: -1.35, yaw: 0, attendee: "woman" },
  { x: 0.86, z: -1.35, yaw: 0 },
  { x: meetingTableExtension - 0.86, z: -1.35, yaw: 0 },
  { x: meetingTableExtension + 0.86, z: -1.35, yaw: 0 },
  { x: -0.86, z: 1.35, yaw: Math.PI },
  { x: 0.86, z: 1.35, yaw: Math.PI, attendee: "casual" },
  { x: meetingTableExtension - 0.86, z: 1.35, yaw: Math.PI },
  { x: meetingTableExtension + 0.86, z: 1.35, yaw: Math.PI },
] as const;

function enableModelShadows(model: Object3D) {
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

function extendMeetingTable(model: Group) {
  const table = fitModel(model, [0, 0, 0], 1.38);
  table.updateMatrixWorld(true);
  const { min, max } = new Box3().setFromObject(table, true);
  const centerX = (min.x + max.x) / 2;
  const originalLength = max.x - min.x;
  const vertex = new Vector3();

  table.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry.clone();
    const positions = geometry.getAttribute("position");
    const toLocal = object.matrixWorld.clone().invert();

    // Shift only the far end so the legs retain their proportions and the aisle stays clear.
    for (let index = 0; index < positions.count; index++) {
      vertex.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld);
      if (vertex.x <= centerX) continue;
      vertex.x += originalLength;
      vertex.applyMatrix4(toLocal);
      positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }

    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    object.geometry = geometry;
  });

  return table;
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

function useCharacterPlayback(characters: { model: Object3D; clip?: AnimationClip }[]) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const mixers = characters.flatMap(({ model, clip }) => {
      if (!clip) return [];
      const mixer = new AnimationMixer(model);
      mixer.clipAction(clip).play();
      return [mixer];
    });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    function syncPlayback() {
      window.clearInterval(timer);
      if (reducedMotion.matches) {
        mixers.forEach((mixer) => mixer.setTime(0));
        invalidate();
        return;
      }
      if (document.hidden) return;

      let previousTime = performance.now();
      timer = window.setInterval(() => {
        const time = performance.now();
        const delta = (time - previousTime) / 1000;
        mixers.forEach((mixer) => mixer.update(delta));
        previousTime = time;
        invalidate();
      }, 1000 / 24);
    }

    syncPlayback();
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      window.clearInterval(timer);
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      mixers.forEach((mixer) => {
        mixer.stopAllAction();
        mixer.uncacheRoot(mixer.getRoot());
      });
    };
  }, [characters, invalidate]);
}

function WorkingCharacter({ model }: { model: Object3D }) {
  const mouse = model.getObjectByName("WorkstationMouse");
  const primaryButton = mouse?.getObjectByName("MousePrimaryButton");
  return (
    <>
      <primitive
        object={model}
        name="Seated Business Man by Quaternius"
        position={[0.015, -0.013, 0.07]}
        rotation={[0, workstationChairYaw, 0]}
      />
      {mouse && primaryButton ? <DeskMouse mount={mouse} primaryButton={primaryButton} /> : null}
    </>
  );
}

export function OfficeFurniture() {
  const [
    deskAsset, chairAsset, whiteboardAsset, meetingTableAsset, meetingChairAsset,
    workerAsset, womanAsset, casualAsset, laptopAsset,
  ] = useLoader(GLTFLoader, modelUrls);
  const [desk, chair, whiteboards, worker] = useMemo(() => [
    fitModel(deskAsset.scene.clone(), [0, -Math.PI / 2, 0], deskHeight),
    fitModel(chairAsset.scene.clone(), [0, workstationChairYaw, 0], 1.76),
    whiteboardCenters.map((z) => ({ z, model: whiteboardAsset.scene.clone() })),
    enableModelShadows(cloneRig(workerAsset.scene)),
  ], [deskAsset, chairAsset, whiteboardAsset, workerAsset]);
  const meetingTable = useMemo(() => extendMeetingTable(meetingTableAsset.scene.clone()), [meetingTableAsset.scene]);
  useEffect(() => () => {
    meetingTable.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
  }, [meetingTable]);
  const meetingChairs = useMemo(() => {
    const chair = fitModel(meetingChairAsset.scene.clone(), [0, 0, 0], 1.76);
    return meetingSeats.map((seat) => ({ ...seat, chair: chair.clone() }));
  }, [meetingChairAsset]);
  const attendees = useMemo(() => ({
    woman: {
      model: enableModelShadows(cloneRig(womanAsset.scene)),
      clip: womanAsset.animations[0],
      screen: "notes",
    },
    casual: {
      model: enableModelShadows(cloneRig(casualAsset.scene)),
      clip: casualAsset.animations[0],
      screen: "review",
    },
  } as const), [womanAsset, casualAsset]);
  const characters = useMemo(() => [
    { model: worker, clip: workerAsset.animations[0] },
    attendees.woman,
    attendees.casual,
  ], [worker, workerAsset, attendees]);
  useCharacterPlayback(characters);

  return (
    <>
      <group position={deskPosition}>
        <primitive object={desk} name="Adjustable Desk by jeff cobesign" />
        <WorkstationMonitors deskHeight={deskHeight} />
        <Keyboard />
      </group>
      <group position={chairPosition}>
        <primitive object={chair} name="Chair by CMHT Oculus" />
        <WorkingCharacter model={worker} />
      </group>
      <group position={meetingTablePosition}>
        <primitive object={meetingTable} name="Table by CreativeTrio" />
        {meetingChairs.map((seat, index) => {
          const attendee = "attendee" in seat ? attendees[seat.attendee] : undefined;
          return (
            <group key={seat.chair.uuid} position={[seat.x, 0, seat.z]} rotation={[0, seat.yaw, 0]}>
              <primitive object={seat.chair} name={`Meeting chair ${index + 1}`} />
              {attendee ? (
                <>
                  <primitive object={attendee.model} position={[0, 0, -0.08]} />
                  <MeetingLaptop source={laptopAsset.scene} screen={attendee.screen} />
                </>
              ) : null}
            </group>
          );
        })}
      </group>
      {whiteboards.map(({ z, model }, index) => (
        <primitive
          key={z}
          object={model}
          name={`Whiteboard ${index + 1} by Poly by Google`}
          position={[leftWallFace + 0.005, 2.15, z]}
          rotation={[0, Math.PI / 2, 0]}
          scale={2.9}
        />
      ))}
    </>
  );
}
