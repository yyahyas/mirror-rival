// The jointed body. A pose says where the hips, hands and feet are; this works out
// where every body part has to go so that arms and legs reach them.
//
// Poses use world units measured from the point between the feet: x is forward,
// y is up. Results use screen directions: y is down, angles turn clockwise.

export const BONES = { torso: 57, upperArm: 34, foreArm: 33, fist: 8, thigh: 50, shin: 49, ankle: 8, footLength: 17 };

const KNEE_FORWARD = -1;
const ELBOW_DOWN = 1;
const DOWNWARD = Math.PI / 2; // limbs are drawn hanging straight down

// Parts are listed from the back of the drawing to the front.
export const PART_ORDER = [
  { part: 'upperArm', limb: 'farArm' },
  { part: 'foreArm', limb: 'farArm' },
  { part: 'thigh', limb: 'farLeg' },
  { part: 'shin', limb: 'farLeg' },
  { part: 'foot', limb: 'farLeg' },
  { part: 'thigh', limb: 'nearLeg' },
  { part: 'shin', limb: 'nearLeg' },
  { part: 'foot', limb: 'nearLeg' },
  { part: 'pelvis', limb: 'body' },
  { part: 'torso', limb: 'body' },
  { part: 'head', limb: 'body' },
  { part: 'upperArm', limb: 'nearArm' },
  { part: 'foreArm', limb: 'nearArm' },
];

// Returns one { x, y, angle } per entry of PART_ORDER.
export function solveSkeleton(pose) {
  const hip = { x: pose.hipX, y: -pose.hipY };
  const up = { x: Math.sin(pose.lean), y: -Math.cos(pose.lean) };
  const along = (distance, side = 0) => ({
    x: hip.x + up.x * distance - up.y * side,
    y: hip.y + up.y * distance + up.x * side,
  });

  // Turning the chest moves one shoulder forward and the other back.
  const nearShoulder = along(BONES.torso - 5, pose.twist * 9);
  const farShoulder = along(BONES.torso - 5, -pose.twist * 9);

  const farArm = armTo(farShoulder, pose.farHandX, -pose.farHandY);
  const nearArm = armTo(nearShoulder, pose.nearHandX, -pose.nearHandY);
  const farLeg = legTo({ x: hip.x + 4, y: hip.y }, pose.farFootX, -pose.farFootY, pose.farFootAngle);
  const nearLeg = legTo({ x: hip.x - 4, y: hip.y }, pose.nearFootX, -pose.nearFootY, pose.nearFootAngle);
  const body = [
    { ...hip, angle: pose.lean * 0.5 },
    { ...hip, angle: pose.lean },
    { ...along(BONES.torso + 3), angle: pose.lean * 0.55 + pose.head },
  ];
  return [...farArm, ...farLeg, ...nearLeg, ...body, ...nearArm];
}

function armTo(shoulder, x, y) {
  const reach = BONES.foreArm + BONES.fist;
  const { joint, first, second } = bendTowards(shoulder, x, y, BONES.upperArm, reach, ELBOW_DOWN);
  return [
    { ...shoulder, angle: first - DOWNWARD },
    { ...joint, angle: second - DOWNWARD },
  ];
}

function legTo(hip, x, y, footAngle) {
  // Lifting the heel raises the ankle while the toes stay where they are.
  const ankleX = x + (1 - Math.cos(footAngle)) * BONES.footLength * 0.5;
  const ankleY = y - BONES.ankle - Math.max(0, Math.sin(footAngle)) * BONES.footLength;
  const { joint, end, first, second } = bendTowards(hip, ankleX, ankleY, BONES.thigh, BONES.shin, KNEE_FORWARD);
  return [
    { ...hip, angle: first - DOWNWARD },
    { ...joint, angle: second - DOWNWARD },
    { ...end, angle: footAngle },
  ];
}

// Two bones reaching for a point (the law of cosines). If the point is too far
// away, the limb straightens towards it.
function bendTowards(start, x, y, upper, lower, side) {
  const wanted = Math.hypot(x - start.x, y - start.y);
  const distance = Math.min(upper + lower - 0.3, Math.max(Math.abs(upper - lower) + 3, wanted));
  const direction = Math.atan2(y - start.y, x - start.x);
  const end = { x: start.x + Math.cos(direction) * distance, y: start.y + Math.sin(direction) * distance };

  const corner = (upper ** 2 + distance ** 2 - lower ** 2) / (2 * upper * distance);
  const first = direction + side * Math.acos(Math.min(1, Math.max(-1, corner)));
  const joint = { x: start.x + Math.cos(first) * upper, y: start.y + Math.sin(first) * upper };
  return { joint, end, first, second: Math.atan2(end.y - joint.y, end.x - joint.x) };
}
