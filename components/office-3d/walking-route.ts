import { CurvePath, LineCurve3, QuadraticBezierCurve3, Vector3 } from "three";

export function createWalkingRoute(waypoints: Vector3[], cornerRadius: number) {
  const route = new CurvePath<Vector3>();
  let start = waypoints[0];
  for (let index = 1; index < waypoints.length - 1; index++) {
    const corner = waypoints[index];
    const incoming = start.clone().sub(corner).normalize();
    const outgoing = waypoints[index + 1].clone().sub(corner).normalize();
    const before = corner.clone().addScaledVector(incoming, cornerRadius);
    const after = corner.clone().addScaledVector(outgoing, cornerRadius);
    route.add(new LineCurve3(start, before));
    route.add(new QuadraticBezierCurve3(before, corner, after));
    start = after;
  }
  route.add(new LineCurve3(start, waypoints[waypoints.length - 1]));
  return route;
}

export function turnToward(from: number, to: number, amount: number) {
  const difference = to - from;
  return from + Math.atan2(Math.sin(difference), Math.cos(difference)) * amount;
}
