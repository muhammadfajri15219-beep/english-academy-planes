export interface ForceSettings {
  thrust: number; // 0..100
  lift: number; // 0..100
  drag: number; // 0..100
  weight: number; // 0..100
}

export interface FlightMetrics {
  netForward: number; // thrust - drag (-100..100)
  netVertical: number; // lift - weight (-100..100)
  forwardSpeed: number; // m/s display 20..220
  climbRate: number; // vertical velocity
  pitchAngleRad: number;
  flightStatus: "Climbing" | "Steady Cruise" | "Descending" | "Stalling";
}

export function computeFlightMetrics(forces: ForceSettings): FlightMetrics {
  const netForward = forces.thrust - forces.drag;
  const netVertical = forces.lift - forces.weight;

  // Base speed scaled by netForward and thrust
  const rawSpeed = 95 + netForward * 0.85 + forces.thrust * 0.25;
  const forwardSpeed = Math.max(20, Math.min(240, Math.round(rawSpeed)));

  const climbRate = Math.max(-8, Math.min(8, netVertical * 0.08));
  const pitchAngleRad = Math.max(
    -0.38,
    Math.min(0.42, netVertical * 0.0045)
  );

  let flightStatus: FlightMetrics["flightStatus"] = "Steady Cruise";
  if (forces.thrust < 15 && forces.drag > 60) {
    flightStatus = "Stalling";
  } else if (netVertical > 8) {
    flightStatus = "Climbing";
  } else if (netVertical < -8) {
    flightStatus = "Descending";
  }

  return {
    netForward,
    netVertical,
    forwardSpeed,
    climbRate,
    pitchAngleRad,
    flightStatus,
  };
}

export interface FlightPlaneState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  pitch: number;
  roll: number;
}

export interface FlightInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
}

export function stepFlightPlane(
  state: FlightPlaneState,
  input: FlightInput,
  forces: ForceSettings,
  dt: number
): FlightPlaneState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const metrics = computeFlightMetrics(forces);

  const steerX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const steerY = (input.up ? 1 : 0) - (input.down ? 1 : 0);

  const targetVx = steerX * 14;
  const targetVy = steerY * 10 + metrics.climbRate * 0.35;

  const damp = 1 - Math.exp(-6.5 * clampedDt);
  const vx = state.vx + (targetVx - state.vx) * damp;
  const vy = state.vy + (targetVy - state.vy) * damp;

  const x = Math.max(-18, Math.min(18, state.x + vx * clampedDt));
  const y = Math.max(-4.5, Math.min(10.5, state.y + vy * clampedDt));

  const boostSpeed = input.boost ? 14 : 0;
  const speed = 14 + Math.max(0, metrics.netForward * 0.14) + boostSpeed;
  const z = state.z - speed * clampedDt;

  const targetRoll = -steerX * 0.45;
  const targetPitch = steerY * 0.28 + metrics.pitchAngleRad * 0.35;
  const roll = state.roll + (targetRoll - state.roll) * damp;
  const pitch = state.pitch + (targetPitch - state.pitch) * damp;

  return { x, y, z, vx, vy, pitch, roll };
}
