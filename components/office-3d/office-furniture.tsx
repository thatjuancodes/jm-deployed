import { createPortal, type ThreeEvent, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { type AnimationAction, type AnimationClip, AnimationMixer, Box3, Group, Mesh, type Object3D, SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneRig } from "three/addons/utils/SkeletonUtils.js";
import { officeSpeakers } from "../office-dialogue";
import type { TalkPhase } from "../office-talk";
import { DeskMouse } from "./desk-mouse";
import { Box, useTexture } from "./geometry";
import { MeetingLaptop } from "./meeting-laptop";
import { WorkstationMonitors } from "./monitor";
import { OfficeIntro, type OfficeIntroControls } from "./office-intro";
import { pantryWorktopDepth } from "./pantry";
import { PresentingCharacter, seatedOffset, workstationChairYaw } from "./presenting-character";
import {
  chairPosition, deskPosition, meetingTableExtension, meetingTablePosition, officeEntrance, pantryCoffeePosition,
  pantryRefrigeratorPosition, waterCoolerPosition, whiteboardPosition,
} from "./room";
import { createCanvasTexture } from "./textures";
import { WhiteboardNotes } from "./whiteboard-notes";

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
  "/models/business-man-presenting-JFrLIKqvCH.glb",
  "/models/water-cooler-zWi9p5FSxD.glb",
  "/models/refrigerator-0UWI09eTftZ.glb",
  "/models/coffee-machine-EWVe4TaOiB.glb",
  "/models/lounge-couch-cZltkfbEKS8.glb",
  "/models/modern-rug-6acMdZwnCkQ.glb",
  "/models/fiddle-leaf-2ag6_uuqsnb.glb",
  "/models/white-pot-plant-7ig0HcyfT93.glb",
];
const deskHeight = 1.43;
// The supplied refrigerator mesh has its door face baked in at a -133° heading.
const refrigeratorYaw = 133 * Math.PI / 180;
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
  depth?: number,
) {
  model.rotation.set(...rotation);
  const bounds = new Box3().setFromObject(model, true);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());

  model.position.sub(new Vector3(center.x, bounds.min.y, center.z));
  const fitted = new Group();
  fitted.add(enableModelShadows(model));
  fitted.scale.setScalar(height / size.y);
  if (depth !== undefined) fitted.scale.z = depth / size.z;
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

function useCharacterPlayback(
  characters: { model: Object3D; clip?: AnimationClip; listeningClip?: AnimationClip }[],
  motion: "working" | "listening" | "paused",
) {
  const invalidate = useThree((state) => state.invalidate);
  const enabled = motion !== "paused";
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const tracks = useMemo(() => characters.flatMap(({ model, clip, listeningClip }) => {
    if (!clip) return [];
    const mixer = new AnimationMixer(model);
    return [{
      mixer,
      working: mixer.clipAction(clip),
      listening: listeningClip ? mixer.clipAction(listeningClip) : null,
      active: null as AnimationAction | null,
    }];
  }), [characters]);

  useLayoutEffect(() => {
    for (const track of tracks) {
      if (!enabled) {
        track.mixer.stopAllAction();
        track.active = null;
        continue;
      }

      const next = motion === "listening" && track.listening ? track.listening : track.working;
      if (track.active === next) continue;
      const previous = track.active;
      next.reset().setEffectiveWeight(1).play();
      if (previous && !reducedMotion.matches) {
        next.crossFadeFrom(previous, 0.6, false);
      } else {
        previous?.stop();
      }
      track.active = next;
      track.mixer.update(0);
    }
    invalidate();
  }, [tracks, enabled, motion, reducedMotion, invalidate]);

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;

    function syncPlayback() {
      window.clearInterval(timer);
      if (reducedMotion.matches) {
        for (const track of tracks) {
          if (track.working !== track.active) track.working.stop();
          if (track.listening !== track.active) track.listening?.stop();
          track.active?.reset().setEffectiveWeight(1).play();
          track.mixer.update(0);
        }
        invalidate();
        return;
      }
      if (document.hidden) return;

      let previousTime = performance.now();
      timer = window.setInterval(() => {
        const time = performance.now();
        const delta = (time - previousTime) / 1000;
        tracks.forEach(({ mixer }) => mixer.update(delta));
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
      for (const track of tracks) {
        track.mixer.stopAllAction();
        track.active = null;
      }
    };
  }, [tracks, enabled, reducedMotion, invalidate]);
}

function WorkingCharacter({ model, seated }: { model: Object3D; seated: boolean }) {
  const mouse = model.getObjectByName("WorkstationMouse");
  const primaryButton = mouse?.getObjectByName("MousePrimaryButton");
  useLayoutEffect(() => {
    model.traverse((object) => {
      if (object instanceof SkinnedMesh) object.visible = seated;
    });
  }, [model, seated]);
  return (
    <>
      <primitive
        object={model}
        name={officeSpeakers.jm.actor}
        position={seatedOffset}
        rotation={[0, workstationChairYaw, 0]}
      />
      {mouse && primaryButton ? <DeskMouse mount={mouse} primaryButton={primaryButton} /> : null}
    </>
  );
}

export function OfficeFurniture({ phase, step, intro, onStart, onArrive, onReturn }: {
  phase: TalkPhase;
  step: number;
  intro?: OfficeIntroControls;
  onStart: () => void;
  onArrive: () => void;
  onReturn: () => void;
}) {
  const scene = useThree((state) => state.scene);
  const [
    deskAsset, chairAsset, whiteboardAsset, meetingTableAsset, meetingChairAsset,
    workerAsset, womanAsset, casualAsset, laptopAsset, presenterAsset, waterCoolerAsset, refrigeratorAsset, coffeeAsset,
    couchAsset, rugAsset, fiddleLeafAsset, whitePotAsset,
  ] = useLoader(GLTFLoader, modelUrls);
  const [desk, chair, whiteboard, worker] = useMemo(() => [
    fitModel(deskAsset.scene.clone(), [0, -Math.PI / 2, 0], deskHeight),
    fitModel(chairAsset.scene.clone(), [0, workstationChairYaw, 0], 1.76),
    whiteboardAsset.scene.clone(),
    enableModelShadows(cloneRig(workerAsset.scene)),
  ], [deskAsset, chairAsset, whiteboardAsset, workerAsset]);
  const presenter = useMemo(() => enableModelShadows(cloneRig(presenterAsset.scene)), [presenterAsset.scene]);
  const meetingTable = useMemo(() => extendMeetingTable(meetingTableAsset.scene.clone()), [meetingTableAsset.scene]);
  const waterCooler = useMemo(() => fitModel(waterCoolerAsset.scene.clone(), [0, -Math.PI / 12, 0], 2.42), [waterCoolerAsset.scene]);
  const refrigerator = useMemo(() => fitModel(refrigeratorAsset.scene.clone(), [0, refrigeratorYaw, 0], 2.66, pantryWorktopDepth), [refrigeratorAsset.scene]);
  const coffeeMachine = useMemo(() => fitModel(coffeeAsset.scene.clone(), [0, 0, 0], 0.81), [coffeeAsset.scene]);
  const [couch, rug, fiddleLeaf, pantryPlant, deskPlant] = useMemo(() => [
    fitModel(couchAsset.scene.clone(), [0, -Math.PI / 2, 0], 1.46),
    fitModel(rugAsset.scene.clone(), [0, 0, 0], 0.026, 2.15),
    fitModel(fiddleLeafAsset.scene.clone(), [0, 0.3, 0], 2.45),
    fitModel(whitePotAsset.scene.clone(), [0, 0.45, 0], 1.48),
    fitModel(whitePotAsset.scene.clone(), [0, -0.75, 0], 1.26),
  ], [couchAsset, rugAsset, fiddleLeafAsset, whitePotAsset]);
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
      listeningClip: womanAsset.animations.find((clip) => clip.name === "Listening"),
      screen: "notes",
      actor: officeSpeakers.window.actor,
    },
    casual: {
      model: enableModelShadows(cloneRig(casualAsset.scene)),
      clip: casualAsset.animations[0],
      listeningClip: casualAsset.animations.find((clip) => clip.name === "Listening"),
      screen: "review",
      actor: officeSpeakers.aisle.actor,
    },
  } as const), [womanAsset, casualAsset]);
  const seatedWorker = useMemo(() => [{ model: worker, clip: workerAsset.animations[0] }], [worker, workerAsset]);
  const seatedAttendees = useMemo(() => [attendees.woman, attendees.casual], [attendees]);
  useCharacterPlayback(seatedWorker, phase === "idle" && !intro ? "working" : "paused");
  useCharacterPlayback(seatedAttendees, intro ? "paused" : phase === "presenting" ? "listening" : "working");

  return (
    <>
      <group position={deskPosition}>
        <primitive object={desk} name="Adjustable Desk by jeff cobesign" />
        <WorkstationMonitors deskHeight={deskHeight} />
        <Keyboard />
      </group>
      <group position={chairPosition}>
        <primitive object={chair} name="Chair by CMHT Oculus" />
        <WorkingCharacter model={worker} seated={phase === "idle" && !intro} />
      </group>
      {intro ? createPortal(
        <OfficeIntro model={presenter} animations={presenterAsset.animations} chair={chair} controls={intro} />,
        scene,
      ) : phase !== "idle" && (
        <PresentingCharacter model={presenter} animations={presenterAsset.animations}
          chair={chair} phase={phase} onArrive={onArrive} onReturn={onReturn} />
      )}
      <group position={meetingTablePosition}>
        <primitive
          object={meetingTable}
          name="Table by CreativeTrio"
          onClick={phase === "idle" && !intro ? (event: ThreeEvent<MouseEvent>) => {
            if (event.delta > 5) return;
            event.stopPropagation();
            onStart();
          } : undefined}
        />
        {meetingChairs.map((seat, index) => {
          const attendee = "attendee" in seat ? attendees[seat.attendee] : undefined;
          return (
            <group key={seat.chair.uuid} position={[seat.x, 0, seat.z]} rotation={[0, seat.yaw, 0]}>
              <primitive object={seat.chair} name={`Meeting chair ${index + 1}`} />
              {attendee ? (
                <>
                  <primitive object={attendee.model} name={attendee.actor} position={[0, 0, -0.08]} />
                  <MeetingLaptop source={laptopAsset.scene} screen={attendee.screen} />
                </>
              ) : null}
            </group>
          );
        })}
      </group>
      <primitive
        object={whiteboard}
        name="Whiteboard by Poly by Google"
        position={whiteboardPosition}
        rotation={[0, Math.PI / 2, 0]}
        scale={2.9}
      />
      <primitive object={waterCooler} name="Water Cooler by J-Toastie" position={waterCoolerPosition} />
      <primitive object={refrigerator} name="Refrigerator by Tiff Eidmann" position={pantryRefrigeratorPosition} />
      <primitive object={coffeeMachine} name="Coffee Machine by J-Toastie" position={pantryCoffeePosition} />
      <primitive object={rug} name="Modern rug by Poly by Google" position={[officeEntrance.x, 0.002, officeEntrance.z - 1.28]} />
      <group name="Entrance lounge">
        <primitive object={couch} name="Couch by CMHT Oculus" position={[7.65, 0.002, 2.45]} />
        <primitive object={fiddleLeaf} name="Lounge fiddle-leaf plant" position={[7.88, 0.002, 5.28]} />
      </group>
      <primitive object={pantryPlant} name="Water cooler white-pot plant"
        position={[waterCoolerPosition[0] - 0.07, 0.01, waterCoolerPosition[2] + 1.18]} />
      <primitive object={deskPlant} name="Workstation white-pot plant" position={[deskPosition[0] + 1.95, 0.002, chairPosition[2] + 1.03]} />
      {phase === "presenting" && <WhiteboardNotes step={step} />}
    </>
  );
}
