import { createPortal, useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { type AnimationAction, AnimationMixer, LoopOnce, MathUtils, Vector2, Vector3 } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneRig } from "three/addons/utils/SkeletonUtils.js";
import { officeSpeakers, pantrySpeakers } from "../office-dialogue";
import { type PantryLine, testimonialPairs } from "../pantry-testimonials";
import { officeEntrance, pantryCoffeePosition, pantryDoorCenterZ, waterCoolerPosition } from "./room";
import { createWalkingRoute, turnToward } from "./walking-route";

const visitorModels = [
  "/models/pantry-visitor-mQnGoME1ez.glb",
  "/models/pantry-visitor-qJ2gsTUBHL.glb",
  "/models/pantry-visitor-kZ3DmIoGip.glb",
  "/models/pantry-visitor-sOUciDsoVV.glb",
];
const strideSpeed = 1.95;
const stagger = 1.16;
const incomingStart = 35;
const greetingTime = 6.8;
const standingSpots = [
  new Vector3(waterCoolerPosition[0] + 0.77, 0.01, waterCoolerPosition[2] + 1.27),
  new Vector3(waterCoolerPosition[0] + 2.43, 0.01, waterCoolerPosition[2] + 2.08),
  new Vector3(pantryCoffeePosition[0] + 0.87, 0.01, pantryCoffeePosition[2] + 1.37),
  new Vector3(pantryCoffeePosition[0] + 2.53, 0.01, pantryCoffeePosition[2] + 2.04),
];
const doorwayWaypoints = [
  new Vector3(officeEntrance.x, 0.012, officeEntrance.z + 0.76),
  new Vector3(officeEntrance.x, 0.012, officeEntrance.z - 0.67),
  new Vector3(3.66, 0.012, pantryDoorCenterZ),
  new Vector3(-1.15, 0.012, pantryDoorCenterZ),
];
const routes = standingSpots.map((end, index) => {
  const turn = index < 2 ? new Vector3(-3.48, 0.012, 4.65) : new Vector3(-2.44, 0.012, 4.45);
  return createWalkingRoute([...doorwayWaypoints, turn, end], 0.44);
});
const travel = routes.map((route) => route.getLength() / strideSpeed);
const arrivals = [Math.max(travel[0], travel[1] + stagger), Math.max(travel[2], travel[3] + stagger)];
const departures = [Math.max(travel[0] + stagger, travel[1]), Math.max(travel[2] + stagger, travel[3])];

type TimeCue = PantryLine & { at: number; duration: number };

const breakLines: readonly TimeCue[][] = [
  [
    { at: 2.4, duration: 2.8, visitor: 0, text: "Coffee or water?" },
    { at: 6.1, duration: 4.0, visitor: 1, text: "Coffee. I’ve still got an hour of meetings." },
    { at: 12.4, duration: 6.5, visitor: 0, text: testimonialPairs[0][0].text, testimonial: testimonialPairs[0][0] },
    { at: 20.5, duration: 4.0, visitor: 0, text: "What was it like working with JM on the product side?" },
    { at: 26.1, duration: 6.7, visitor: 1, text: testimonialPairs[0][1].text, testimonial: testimonialPairs[0][1] },
  ],
  [
    { at: 2.6, duration: 3.2, visitor: 2, text: "Is there any coffee left?" },
    { at: 6.7, duration: 4.0, visitor: 3, text: "Enough for one more cup. Mugs are on the shelf." },
    { at: 12.6, duration: 7.3, visitor: 2, text: testimonialPairs[1][0].text, testimonial: testimonialPairs[1][0] },
    { at: 21.3, duration: 3.4, visitor: 2, text: "What was he like as a teammate?" },
    { at: 26.0, duration: 6.8, visitor: 3, text: testimonialPairs[1][1].text, testimonial: testimonialPairs[1][1] },
  ],
];

const greetings: readonly TimeCue[][] = [
  [
    { at: 0.6, duration: 2.6, visitor: 2, text: "Room for two more?" },
    { at: 3.9, duration: 2.8, visitor: 1, text: "Of course. We’re just finishing up." },
  ],
  [
    { at: 0.6, duration: 2.6, visitor: 0, text: "How’s your morning going?" },
    { at: 3.9, duration: 2.8, visitor: 3, text: "Better after this. Need a mug?" },
  ],
];

const sipStarts = [[8.0, 29.0], [1.1, 15.4]];

function createActor(asset: GLTF, visitor: number) {
  const model = cloneRig(asset.scene);
  model.name = officeSpeakers[pantrySpeakers[visitor]].actor;
  model.traverse((object) => {
    if (object.type === "SkinnedMesh") {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  const mixer = new AnimationMixer(model);
  const [walk, idle, talk, sip] = asset.animations;
  const idleAction = mixer.clipAction(idle).play();
  const sipAction = mixer.clipAction(sip).setLoop(LoopOnce, 1);
  sipAction.clampWhenFinished = true;
  mixer.update(0);

  const partner = standingSpots[visitor ^ 1];
  const spot = standingSpots[visitor];
  const partnerYaw = Math.atan2(partner.x - spot.x, partner.z - spot.z);
  model.visible = visitor < 2;
  model.position.copy(spot);
  model.rotation.y = partnerYaw;

  return {
    model,
    mixer,
    cup: model.getObjectByName("CupGrip"),
    partnerYaw,
    walk: mixer.clipAction(walk),
    idle: idleAction,
    talk: mixer.clipAction(talk),
    sip: sipAction,
    action: idleAction as AnimationAction,
  };
}

function play(actor: ReturnType<typeof createActor>, clip: "walk" | "idle" | "talk" | "sip", staticPose: boolean) {
  const next = actor[clip];
  if (next === actor.action) return;
  const speed = clip === "walk" ? next.getClip().duration / 1.26 : 1;
  next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).play();
  if (staticPose) actor.action.stop();
  else next.crossFadeFrom(actor.action, 0.24, false);
  actor.action = next;
  actor.mixer.update(0);
}

const cupProfile = [
  new Vector2(0, 0), new Vector2(0.077, 0), new Vector2(0.085, 0.013), new Vector2(0.102, 0.21),
  new Vector2(0.092, 0.21), new Vector2(0.075, 0.018), new Vector2(0, 0.018),
];

function Cup({ water }: { water: boolean }) {
  return (
    <group name={water ? "Water glass" : "Coffee mug"}>
      <mesh>
        <latheGeometry args={[cupProfile, 18]} />
        <meshStandardMaterial color={water ? "#c4e7e6" : "#f2dfbd"} transparent={water}
          opacity={water ? 0.66 : 1} depthWrite={!water} roughness={water ? 0.23 : 0.48} />
      </mesh>
      <mesh position={[0, water ? 0.128 : 0.171, 0]}>
        <cylinderGeometry args={[0.08, 0.07, 0.009, 18]} />
        <meshStandardMaterial color={water ? "#8fcbcd" : "#62402e"} roughness={0.28} />
      </mesh>
      {!water && (
        <mesh position={[0.118, 0.107, 0]}>
          <torusGeometry args={[0.05, 0.013, 8, 14]} />
          <meshStandardMaterial color="#f2dfbd" roughness={0.48} />
        </mesh>
      )}
    </group>
  );
}

function lineAt(lines: readonly TimeCue[], time: number) {
  return lines.find(({ at, duration }) => time >= at && time < at + duration);
}

export function PantryVisitors({ enabled, request, onSpeech }: {
  enabled: boolean;
  request: number;
  onSpeech: (line: PantryLine | null) => void;
}) {
  const assets = useLoader(GLTFLoader, visitorModels);
  const actors = useMemo(() => assets.map(createActor), [assets]);
  const invalidate = useThree((state) => state.invalidate);
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const clock = useRef({ elapsed: 0, resident: 0, request: 0, line: undefined as TimeCue | undefined });
  const ahead = useMemo(() => new Vector3(), []);
  const behind = useMemo(() => new Vector3(), []);

  useEffect(() => {
    let frames: number | undefined;
    function syncFrames() {
      window.clearInterval(frames);
      if (!enabled || document.hidden) return;
      if (reducedMotion.matches) frames = window.setInterval(() => invalidate(), 180);
      invalidate();
    }

    syncFrames();
    document.addEventListener("visibilitychange", syncFrames);
    reducedMotion.addEventListener("change", syncFrames);
    return () => {
      window.clearInterval(frames);
      document.removeEventListener("visibilitychange", syncFrames);
      reducedMotion.removeEventListener("change", syncFrames);
    };
  }, [enabled, invalidate, reducedMotion]);

  useEffect(() => {
    invalidate();
  }, [request, invalidate]);

  useFrame((_, delta) => {
    if (!enabled || document.hidden) return;
    const breakClock = clock.current;
    const staticPose = reducedMotion.matches;
    const seconds = Math.min(delta, staticPose ? 0.22 : 0.083);
    breakClock.elapsed += seconds;

    const incoming = 1 - breakClock.resident;
    const allArrived = incomingStart + arrivals[incoming];
    const handoff = allArrived + greetingTime;
    const end = handoff + departures[breakClock.resident];
    if (breakClock.elapsed >= end) {
      breakClock.elapsed -= end;
      breakClock.resident = incoming;
      if (!staticPose) invalidate();
      return;
    }

    if (breakClock.request !== request) {
      breakClock.request = request;
      const upcoming = breakLines[breakClock.resident].find(({ at, testimonial }) => testimonial && at > breakClock.elapsed);
      if (upcoming && !breakClock.line?.testimonial) {
        breakClock.elapsed = Math.max(breakClock.elapsed, upcoming.at - 0.68);
      }
    }

    const t = breakClock.elapsed;
    const greetingProgress = MathUtils.smoothstep(t, allArrived, allArrived + 0.85) *
      (1 - MathUtils.smoothstep(t, handoff - 0.95, handoff));
    const greeting = lineAt(greetings[breakClock.resident], t - allArrived);
    const line = lineAt(breakLines[breakClock.resident], t) ?? greeting;
    if (line !== breakClock.line) {
      breakClock.line = line;
      onSpeech(line ?? null);
    }

    actors.forEach((actor, visitor) => {
      const pair = Math.floor(visitor / 2);
      const slot = visitor % 2;
      const resident = pair === breakClock.resident;
      const enteringTime = t - incomingStart - slot * stagger;
      const leavingTime = t - handoff - (1 - slot) * stagger;
      const duration = travel[visitor];
      const walkingIn = !resident && enteringTime >= 0 && enteringTime < duration;
      const walkingOut = resident && leavingTime >= 0 && leavingTime < duration;
      const wasVisible = actor.model.visible;
      actor.model.visible = resident
        ? leavingTime < (staticPose ? 0 : duration)
        : staticPose ? t >= allArrived : enteringTime >= 0;

      if (!actor.model.visible) return;
      const moving = !staticPose && (walkingIn || walkingOut);
      let facing = actor.partnerYaw;
      if (actor.cup) actor.cup.visible = !moving;
      if (moving) {
        const route = routes[visitor];
        const progress = walkingOut ? 1 - leavingTime / duration : enteringTime / duration;
        route.getPoint(progress, actor.model.position);
        route.getPoint(Math.min(1, progress + 0.02), ahead);
        route.getPoint(Math.max(0, progress - 0.02), behind);
        ahead.sub(behind).multiplyScalar(walkingOut ? -1 : 1);
        const heading = Math.atan2(ahead.x, ahead.z);
        facing = walkingOut
          ? turnToward(actor.partnerYaw, heading, MathUtils.smoothstep(leavingTime, 0, 0.62))
          : turnToward(heading, actor.partnerYaw, MathUtils.smoothstep(enteringTime, duration - 0.85, duration));
        play(actor, "walk", false);
      } else {
        const spot = standingSpots[visitor];
        actor.model.position.copy(spot);
        if (!staticPose && greetingProgress > 0) {
          const other = standingSpots[(1 - pair) * 2 + slot];
          const otherYaw = Math.atan2(other.x - spot.x, other.z - spot.z);
          const attention = greeting?.visitor === visitor ? 0.56 : 0.34;
          facing = turnToward(actor.partnerYaw, otherYaw, greetingProgress * attention);
        }
        const sipping = resident && sipStarts[slot].some((start) => t >= start && t < start + 2.6);
        play(actor, staticPose ? "idle" : line?.visitor === visitor ? "talk" : sipping ? "sip" : "idle", staticPose);
      }

      // Continue each turn from the last rendered pose across line and clip changes.
      if (staticPose || !wasVisible) {
        actor.model.rotation.y = facing;
      } else {
        const yaw = actor.model.rotation.y;
        const blend = 1 - Math.exp(-seconds * (moving ? 9 : 4.6));
        const turn = turnToward(yaw, facing, blend) - yaw;
        const step = seconds * (moving ? 4.2 : 1.65);
        actor.model.rotation.y = yaw + MathUtils.clamp(turn, -step, step);
      }
      if (!staticPose) actor.mixer.update(seconds);
    });

    if (!staticPose) invalidate();
  });

  return (
    <group name="Pantry visitors">
      {actors.map(({ model, cup }, visitor) => (
        <group key={model.uuid}>
          <primitive object={model} />
          {cup && createPortal(<Cup water={visitor % 2 === 0} />, cup)}
        </group>
      ))}
    </group>
  );
}
