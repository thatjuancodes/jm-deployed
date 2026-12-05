import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  type AnimationAction, type AnimationClip, AnimationMixer, CurvePath, Group, LineCurve3, LoopOnce,
  MathUtils, type Object3D, QuadraticBezierCurve3, Vector3,
} from "three";
import { officeSpeakers } from "../office-dialogue";
import type { TalkPhase } from "../office-talk";
import { chairPosition, meetingTablePosition, officeDoor, whiteboardPosition } from "./room";

export const workstationChairYaw = Math.PI - 0.12;
export const seatedOffset = [0.015, -0.013, 0.07] as const;
const boardYaw = Math.PI / 2 - 0.26;
const seat = new Vector3(...chairPosition).add(new Vector3(...seatedOffset));
const board = new Vector3(whiteboardPosition[0] + 1.1, seat.y, whiteboardPosition[2] - 1.05);
const meetingAisleZ = meetingTablePosition[2] + 2.66;
const waypoints = [
  seat,
  new Vector3(seat.x - 0.88, seat.y, seat.z + 0.53),
  new Vector3(officeDoor.x, seat.y, officeDoor.z - 0.82),
  new Vector3(officeDoor.x, seat.y, officeDoor.z + 1.14),
  new Vector3(1.35, seat.y, meetingAisleZ),
  new Vector3(board.x, seat.y, meetingAisleZ),
  board,
];

function createRoute() {
  const route = new CurvePath<Vector3>();
  let start = waypoints[0];
  for (let index = 1; index < waypoints.length - 1; index++) {
    const corner = waypoints[index];
    const incoming = start.clone().sub(corner).normalize();
    const outgoing = waypoints[index + 1].clone().sub(corner).normalize();
    const before = corner.clone().addScaledVector(incoming, 0.38);
    const after = corner.clone().addScaledVector(outgoing, 0.38);
    route.add(new LineCurve3(start, before));
    route.add(new QuadraticBezierCurve3(before, corner, after));
    start = after;
  }
  route.add(new LineCurve3(start, board));
  return route;
}

const route = createRoute();
const walkSpeed = 1.93;
const walkDuration = route.getLength() / walkSpeed;

function turn(from: number, to: number, amount: number) {
  const difference = to - from;
  return from + Math.atan2(Math.sin(difference), Math.cos(difference)) * amount;
}

export function PresentingCharacter({ model, animations, chair, phase, onArrive, onReturn }: {
  model: Object3D;
  animations: AnimationClip[];
  chair: Object3D;
  phase: Exclude<TalkPhase, "idle">;
  onArrive: () => void;
  onReturn: () => void;
}) {
  const walker = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const playback = useMemo(() => {
    const mixer = new AnimationMixer(model);
    const [walkClip, riseClip, presentClip] = animations;
    const rise = mixer.clipAction(riseClip).setLoop(LoopOnce, 1);
    rise.clampWhenFinished = true;
    return {
      mixer, walk: mixer.clipAction(walkClip), rise, present: mixer.clipAction(presentClip),
      riseDuration: riseClip.duration, active: null as AnimationAction | null,
    };
  }, [model, animations]);
  const clock = useRef({ elapsed: 0, finished: false });
  const sampleAhead = useMemo(() => new Vector3(), []);
  const sampleBehind = useMemo(() => new Vector3(), []);

  function play(action: AnimationAction, speed = 1, fade = 0.2) {
    if (playback.active === action) return;
    const previous = playback.active;
    action.reset().setEffectiveTimeScale(speed);
    if (speed < 0) action.time = action.getClip().duration;
    action.play();
    if (previous && fade > 0) {
      action.crossFadeFrom(previous, fade, false);
    } else {
      previous?.stop();
    }
    playback.active = action;
    playback.mixer.update(0);
  }

  useLayoutEffect(() => {
    clock.current = { elapsed: 0, finished: false };
    const actor = walker.current!;
    if (phase === "walking") {
      actor.position.copy(seat);
      actor.rotation.y = workstationChairYaw;
      play(playback.rise, 1, 0);
    } else if (phase === "presenting") {
      actor.position.copy(board);
      actor.rotation.y = boardYaw;
      chair.position.z = 0.32;
      play(playback.present, 1, reducedMotion.matches ? 0 : 0.24);
    } else {
      play(playback.walk, 1.14);
    }
    invalidate();
  }, [phase, playback, chair, reducedMotion, invalidate]);

  useLayoutEffect(() => {
    const wake = () => invalidate();
    reducedMotion.addEventListener("change", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      reducedMotion.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", wake);
      playback.mixer.stopAllAction();
      playback.active = null;
      chair.position.z = 0;
    };
  }, [invalidate, playback, reducedMotion, chair]);

  useFrame((_, delta) => {
    const actor = walker.current;
    const time = clock.current;
    if (!actor || time.finished || document.hidden) return;
    if (reducedMotion.matches) {
      if (phase === "presenting") return;
      time.finished = true;
      if (phase === "walking") onArrive();
      else onReturn();
      return;
    }

    // Clamp a frame after tab suspension so the character does not jump ahead.
    const frameSeconds = Math.min(delta, 0.083);
    time.elapsed += frameSeconds;
    if (phase === "presenting") {
      playback.mixer.update(frameSeconds);
      invalidate();
      return;
    }

    const leaving = phase === "walking";
    const movingTime = leaving ? time.elapsed - playback.riseDuration : time.elapsed;
    if (movingTime >= 0 && movingTime < walkDuration) {
      play(playback.walk, 1.14);
      const progress = movingTime / walkDuration;
      const position = leaving ? progress : 1 - progress;
      route.getPoint(position, actor.position);
      route.getPoint(Math.min(1, position + 0.016), sampleAhead);
      route.getPoint(Math.max(0, position - 0.016), sampleBehind);
      sampleAhead.sub(sampleBehind).multiplyScalar(leaving ? 1 : -1);
      const heading = Math.atan2(sampleAhead.x, sampleAhead.z);
      const initialYaw = leaving ? workstationChairYaw : boardYaw;
      const finalYaw = leaving ? boardYaw : workstationChairYaw;
      actor.rotation.y = turn(initialYaw, heading, MathUtils.smoothstep(movingTime, 0, 0.44));
      actor.rotation.y = turn(actor.rotation.y, finalYaw, MathUtils.smoothstep(movingTime, walkDuration - 0.62, walkDuration));
    }

    if (leaving) {
      chair.position.z = 0.32 * MathUtils.smoothstep(time.elapsed, 0, playback.riseDuration);
      if (movingTime >= walkDuration) {
        time.finished = true;
        onArrive();
      }
    } else if (movingTime >= walkDuration) {
      actor.position.copy(seat);
      actor.rotation.y = workstationChairYaw;
      play(playback.rise, -1, 0.18);
      const seatedProgress = (movingTime - walkDuration) / playback.riseDuration;
      chair.position.z = 0.32 * (1 - MathUtils.smoothstep(seatedProgress, 0, 1));
      if (seatedProgress >= 1) {
        time.finished = true;
        onReturn();
      }
    }
    playback.mixer.update(frameSeconds);
    if (!time.finished) invalidate();
  });

  return (
    <group ref={walker}>
      <primitive object={model} name={officeSpeakers.presenter.actor} />
    </group>
  );
}
