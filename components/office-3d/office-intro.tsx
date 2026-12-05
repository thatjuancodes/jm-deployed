import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  type AnimationAction, type AnimationClip, AnimationMixer, Group, type InstancedMesh, MathUtils,
  type MeshBasicMaterial, Object3D, OrthographicCamera, Quaternion, type SpotLight, Vector3,
} from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { officeSpeakers } from "../office-dialogue";
import { useTexture } from "./geometry";
import { seatedOffset, workstationChairYaw } from "./presenting-character";
import { chairPosition, officeDoor, officeEntrance } from "./room";
import { createCanvasTexture, paintContactShadow, seededRandom } from "./textures";
import { createWalkingRoute, turnToward } from "./walking-route";

export type OfficeIntroControls = {
  camera: RefObject<OrbitControls | null>;
  room: RefObject<Group | null>;
  onLine: (line?: string) => void;
  onComplete: () => void;
};

const start = new Vector3(officeEntrance.x, 0, officeEntrance.z + 12.2);
const seat = new Vector3(...chairPosition).add(new Vector3(...seatedOffset));
const route = createWalkingRoute([
  start,
  new Vector3(officeEntrance.x, 0, officeEntrance.z + 0.62),
  new Vector3(officeEntrance.x, 0.03, officeEntrance.z - 1.53),
  new Vector3(officeDoor.x, 0, officeDoor.z + 1.05),
  new Vector3(officeDoor.x, 0, officeDoor.z - 0.82),
  new Vector3(seat.x - 0.88, 0, seat.z + 0.53),
  seat,
], 0.35);

const dropAt = 0.68;
const landAt = 1.34;
const standAt = 2.04;
const greetAt = 3.84;
const walkAt = greetAt + 7.79;
const walkDuration = route.getLength() / 3.25;
const sitAt = walkAt + walkDuration;
const introduction = [
  { at: greetAt, end: greetAt + 1.12, text: "Hi!" },
  { at: greetAt + 1.48, end: greetAt + 3.19, text: "I’m JM Alvarez." },
  { at: greetAt + 3.62, end: greetAt + 5.84, text: "I’m a Lead AI FDE." },
  { at: greetAt + 6.29, end: walkAt, text: "Come on in." },
  { at: walkAt + 0.44, end: walkAt + 3.45, text: "I help teams build useful AI products." },
  { at: walkAt + 3.94, end: walkAt + 7.12, text: "We start with a problem worth solving." },
];
const audienceYaw = 0.58;
const brushTimes = [1.99, 2.53];
const greetingGestures = [
  { arm: 0, at: -0.21, end: 1.32, hand: [-0.62, 2.47, 0.36], weight: 0.92, wave: true },
  { arm: 0, at: 1.4, end: 3.11, hand: [-0.19, 2.08, 0.37], weight: 0.73 },
  { arm: 1, at: 3.57, end: 5.83, hand: [0.55, 2.06, 0.5], weight: 0.75 },
  { arm: 0, at: 6.19, end: 7.75, hand: [-0.67, 2.04, 0.48], weight: 0.74 },
] as const;
const dustBursts = [
  { at: landAt, count: 16, x: 0, y: 0.065, z: 0 },
  { at: 2.31, count: 8, x: 0.24, y: 1.99, z: 0.29 },
  { at: 2.85, count: 8, x: -0.22, y: 1.97, z: 0.22 },
];
const dustCount = dustBursts.reduce((count, burst) => count + burst.count, 0);

function paintSpotlight() {
  const { context, texture } = createCanvasTexture(256, 256);
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 125);
  gradient.addColorStop(0, "#ffe8b24f");
  gradient.addColorStop(0.38, "#f5d6a432");
  gradient.addColorStop(0.76, "#e5ba7413");
  gradient.addColorStop(1, "#e5ba7400");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return texture;
}

function armBones(model: Object3D, side: "L" | "R") {
  const upper = model.getObjectByName(`UpperArm${side}`);
  const lower = model.getObjectByName(`LowerArm${side}`);
  const wrist = model.getObjectByName(`Wrist${side}`);
  return upper && lower && wrist
    ? { upper, lower, wrist, upperPose: new Quaternion(), lowerPose: new Quaternion(), guided: false }
    : null;
}

function aimBone(bone: Object3D, child: Object3D, destination: Vector3) {
  if (!bone.parent) return;
  const origin = bone.getWorldPosition(new Vector3());
  const current = child.getWorldPosition(new Vector3()).sub(origin).normalize();
  const direction = destination.clone().sub(origin).normalize();
  const inverseParent = bone.parent.getWorldQuaternion(new Quaternion()).invert();
  const rotation = new Quaternion().setFromUnitVectors(
    current.applyQuaternion(inverseParent),
    direction.applyQuaternion(inverseParent),
  );
  bone.quaternion.premultiply(rotation);
}

function guideHand(arm: NonNullable<ReturnType<typeof armBones>>, target: Vector3, weight: number) {
  const shoulder = arm.upper.getWorldPosition(new Vector3());
  const elbow = arm.lower.getWorldPosition(new Vector3());
  const wrist = arm.wrist.getWorldPosition(new Vector3());
  const upperLength = shoulder.distanceTo(elbow);
  const lowerLength = elbow.distanceTo(wrist);
  const hand = wrist.lerp(target, weight);
  const direction = hand.clone().sub(shoulder).normalize();
  const distance = MathUtils.clamp(shoulder.distanceTo(hand), 0.12, upperLength + lowerLength - 0.01);
  const along = (upperLength ** 2 + distance ** 2 - lowerLength ** 2) / (2 * distance);
  const bend = elbow.sub(shoulder);
  bend.addScaledVector(direction, -bend.dot(direction)).normalize();
  const joint = shoulder.clone().addScaledVector(direction, along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));

  arm.upperPose.copy(arm.upper.quaternion);
  arm.lowerPose.copy(arm.lower.quaternion);
  arm.guided = true;
  aimBone(arm.upper, arm.lower, joint);
  aimBone(arm.lower, arm.wrist, hand);
}

function brushSleeve(model: Object3D, arm: NonNullable<ReturnType<typeof armBones>>, side: number, progress: number) {
  const sweep = MathUtils.smoothstep(progress, 0.26, 0.77);
  const blend = MathUtils.smoothstep(progress, 0, 0.26) * (1 - MathUtils.smoothstep(progress, 0.76, 1));
  const lapel = model.localToWorld(new Vector3(-side * 0.15, 2.2 - sweep * 0.52, 0.31));
  guideHand(arm, lapel, blend);
}

function headGaze(model: Object3D) {
  const head = model.getObjectByName("Head");
  return head && {
    head, pose: new Quaternion(), world: new Quaternion(), parent: new Quaternion(),
    correction: new Quaternion(), weight: new Quaternion(), forward: new Vector3(),
    direction: new Vector3(), applied: false,
  };
}

function lookAtVisitor(gaze: NonNullable<ReturnType<typeof headGaze>>, cameraPosition: Vector3, amount: number, nod: number) {
  const { head, pose, world, parent, correction, weight, forward, direction } = gaze;
  if (!head.parent) return;
  pose.copy(head.quaternion);
  head.getWorldPosition(direction).negate().add(cameraPosition);
  direction.y -= nod * direction.length();
  direction.normalize();
  head.getWorldQuaternion(world);
  forward.set(0, 0, 1).applyQuaternion(world);
  correction.setFromUnitVectors(forward, direction);
  const angle = 2 * Math.acos(MathUtils.clamp(correction.w, -1, 1));
  const strength = angle > 0.85 ? amount * 0.85 / angle : amount;
  weight.identity().slerp(correction, strength);
  head.parent.getWorldQuaternion(parent).invert();
  head.quaternion.copy(parent.multiply(weight).multiply(world));
  gaze.applied = true;
}

export function OfficeIntro({ model, animations, chair, controls }: {
  model: Object3D;
  animations: AnimationClip[];
  chair: Object3D;
  controls: OfficeIntroControls;
}) {
  const actor = useRef<Group>(null);
  const dust = useRef<InstancedMesh>(null);
  const contact = useRef<Group>(null);
  const pool = useRef<MeshBasicMaterial>(null);
  const lamp = useRef<SpotLight>(null);
  const clock = useRef({ time: 0, line: undefined as string | undefined, finished: false });
  const invalidate = useThree((state) => state.invalidate);
  const spotlight = useTexture(paintSpotlight);
  const shadow = useTexture(paintContactShadow);
  const target = useMemo(() => new Object3D(), []);
  const point = useMemo(() => new Vector3(), []);
  const ahead = useMemo(() => new Vector3(), []);
  const behind = useMemo(() => new Vector3(), []);
  const fragment = useMemo(() => new Object3D(), []);
  const particles = useMemo(() => {
    const random = seededRandom(42);
    return dustBursts.flatMap(({ at, count, x, y, z }) => Array.from({ length: count }, () => {
      const direction = random() * Math.PI * 2;
      const speed = 0.6 + random() * 1.25;
      return {
        at: at + random() * 0.09, life: 0.4 + random() * 0.45,
        x, y, z, dx: Math.cos(direction) * speed, dz: Math.sin(direction) * speed,
        lift: 0.7 + random() * 0.65, size: 0.023 + random() * 0.035,
      };
    }));
  }, []);
  const playback = useMemo(() => {
    const mixer = new AnimationMixer(model);
    const [walk, rise, present] = animations;
    return {
      mixer, walk: mixer.clipAction(walk), rise: mixer.clipAction(rise), present: mixer.clipAction(present),
      active: null as AnimationAction | null,
      arms: [armBones(model, "R"), armBones(model, "L")],
      gaze: headGaze(model),
    };
  }, [model, animations]);

  useEffect(() => {
    const wake = () => invalidate();
    document.addEventListener("visibilitychange", wake);
    invalidate();
    return () => {
      document.removeEventListener("visibilitychange", wake);
      playback.mixer.stopAllAction();
      playback.active = null;
      chair.position.z = 0;
    };
  }, [chair, invalidate, playback]);

  function play(action: AnimationAction, speed: number, fade: number) {
    if (playback.active === action) return;
    const previous = playback.active;
    action.reset().setEffectiveTimeScale(speed).play();
    if (previous && fade) action.crossFadeFrom(previous, fade, false);
    else previous?.stop();
    playback.active = action;
  }

  useFrame((_, delta) => {
    const jm = actor.current;
    const orbit = controls.camera.current;
    const camera = orbit?.object;
    const intro = clock.current;
    if (!jm || !orbit || !(camera instanceof OrthographicCamera) || intro.finished || document.hidden) return;

    const seconds = Math.min(delta, 0.06);
    intro.time += seconds;
    const t = intro.time;
    const moving = t >= walkAt && t < sitAt;
    const sitting = t >= sitAt;
    const sitProgress = MathUtils.smoothstep(t, sitAt, sitAt + 0.84);
    const line = introduction.find(({ at, end }) => t >= at && t < end)?.text;
    if (line !== intro.line) {
      intro.line = line;
      controls.onLine(line);
    }

    if (controls.room.current && t >= walkAt) controls.room.current.visible = true;
    jm.visible = t >= dropAt;
    if (moving) {
      const progress = (t - walkAt) / walkDuration;
      route.getPoint(progress, jm.position);
      route.getPoint(Math.min(1, progress + 0.013), ahead);
      route.getPoint(Math.max(0, progress - 0.013), behind);
      ahead.sub(behind);
      const heading = Math.atan2(ahead.x, ahead.z);
      jm.rotation.y = turnToward(audienceYaw, heading, MathUtils.smoothstep(t, walkAt, walkAt + 0.52));
      jm.rotation.y = turnToward(jm.rotation.y, workstationChairYaw, MathUtils.smoothstep(t, sitAt - 0.59, sitAt));
      play(playback.walk, 1.28, 0.22);
    } else if (sitting) {
      jm.position.copy(seat);
      jm.rotation.y = workstationChairYaw;
      play(playback.rise, 0, 0.2);
      playback.rise.time = playback.rise.getClip().duration * (1 - sitProgress) * 0.999;
    } else {
      const drop = MathUtils.clamp((t - dropAt) / (landAt - dropAt), 0, 1);
      const compression = MathUtils.smoothstep(t, landAt - 0.07, landAt + 0.13) *
        (1 - MathUtils.smoothstep(t, landAt + 0.13, standAt));
      jm.position.copy(start);
      jm.position.y = 5.65 * (1 - drop ** 2);
      jm.position.x -= Math.sin(audienceYaw) * compression * 0.36;
      jm.position.z -= Math.cos(audienceYaw) * compression * 0.36;
      jm.rotation.y = audienceYaw;
      if (t >= greetAt - 0.2) play(playback.present, 0.84, 0.25);
      else {
        play(playback.rise, 0, 0);
        playback.rise.time = playback.rise.getClip().duration * (0.999 - 0.69 * compression);
      }
    }

    for (const arm of playback.arms) {
      if (!arm?.guided) continue;
      arm.upper.quaternion.copy(arm.upperPose);
      arm.lower.quaternion.copy(arm.lowerPose);
      arm.guided = false;
    }
    const gaze = playback.gaze;
    if (gaze?.applied) {
      gaze.head.quaternion.copy(gaze.pose);
      gaze.applied = false;
    }
    playback.mixer.update(seconds);
    playback.arms.forEach((arm, index) => {
      const progress = (t - brushTimes[index]) / 0.62;
      if (arm && progress > 0 && progress < 1) brushSleeve(model, arm, index === 0 ? -1 : 1, progress);
    });
    const greetingTime = t - greetAt;
    const gesture = greetingGestures.find(({ at, end }) => greetingTime >= at && greetingTime < end);
    if (gesture) {
      const arm = playback.arms[gesture.arm];
      if (arm) {
        const progress = (greetingTime - gesture.at) / (gesture.end - gesture.at);
        const lift = MathUtils.smoothstep(progress, 0, 0.3) * (1 - MathUtils.smoothstep(progress, 0.67, 1));
        const reach = new Vector3(...gesture.hand);
        if ("wave" in gesture) reach.x += 0.085 * Math.sin(progress * Math.PI * 4);
        guideHand(arm, model.localToWorld(reach), lift * gesture.weight);
      }
    }

    const spotlightStrength = 1 - MathUtils.smoothstep(t, walkAt, walkAt + 1.1);
    if (pool.current) pool.current.opacity = spotlightStrength;
    if (lamp.current) lamp.current.intensity = 83 * spotlightStrength;
    if (contact.current) {
      contact.current.visible = t >= dropAt && jm.position.z > officeEntrance.z + 1.08;
      contact.current.position.set(jm.position.x, 0.008, jm.position.z);
      contact.current.scale.setScalar(1.05 + jm.position.y * 0.13);
    }
    if (dust.current && t >= landAt && t < greetAt) {
      particles.forEach((particle, index) => {
        const age = t - particle.at;
        const life = age / particle.life;
        const flying = life >= 0 && life < 1;
        fragment.position.set(
          start.x + particle.x + particle.dx * age,
          Math.max(0.02, particle.y + particle.lift * age - 1.4 * age ** 2),
          start.z + particle.z + particle.dz * age,
        );
        fragment.rotation.set(age * 5 + index, age * 3, age * 2);
        fragment.scale.setScalar(flying ? particle.size * (1 - life) : 0);
        fragment.updateMatrix();
        dust.current!.setMatrixAt(index, fragment.matrix);
      });
      dust.current.instanceMatrix.needsUpdate = true;
    }
    if (dust.current) dust.current.visible = t >= landAt && t < greetAt;

    chair.position.z = 0.32 * MathUtils.smoothstep(t, sitAt - 0.55, sitAt) * (1 - sitProgress);
    const focusHeight = MathUtils.lerp(0.25, 1.91, MathUtils.smoothstep(t, dropAt, landAt));
    point.set(moving || sitting ? jm.position.x : start.x, focusHeight, moving || sitting ? jm.position.z : start.z);
    point.lerp(orbit.target0, sitProgress);
    orbit.target.copy(point);
    camera.position.copy(orbit.position0).sub(orbit.target0).add(point);
    camera.zoom = orbit.zoom0;
    camera.lookAt(point);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    if (gaze && t >= greetAt - 0.35 && t < walkAt) {
      const contactStrength = MathUtils.smoothstep(t, greetAt - 0.35, greetAt + 0.14);
      const release = 1 - MathUtils.smoothstep(t, walkAt - 0.47, walkAt);
      const nod = 0.048 * Math.sin(Math.PI * MathUtils.smoothstep(greetingTime, 1.8, 2.62));
      lookAtVisitor(gaze, camera.position, contactStrength * release * 0.94, nod);
    }

    if (sitProgress >= 1) {
      intro.finished = true;
      controls.onComplete();
    } else invalidate();
  });

  return (
    <group name="Office entrance sequence">
      <primitive object={target} position={[start.x, 0, start.z]} />
      <spotLight ref={lamp} position={[start.x + 1.6, 5.55, start.z + 2.35]} target={target}
        color="#ffdfaa" intensity={83} distance={13} angle={0.43} penumbra={0.9} />
      <mesh position={[start.x, 0.002, start.z]} rotation={[-Math.PI / 2, 0, 0]} name="Opening spotlight">
        <planeGeometry args={[6.3, 6.3]} />
        <meshBasicMaterial ref={pool} map={spotlight} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={contact} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.8, 1.5]} />
          <meshBasicMaterial map={shadow} transparent opacity={0.7} depthWrite={false} />
        </mesh>
      </group>
      <instancedMesh ref={dust} args={[undefined, undefined, dustCount]} name="Landing and jacket dust"
        visible={false} frustumCulled={false}>
        <tetrahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#d9c8b3" toneMapped={false} />
      </instancedMesh>
      <group ref={actor} visible={false}>
        <primitive object={model} name={officeSpeakers.intro.actor} />
      </group>
    </group>
  );
}
