// Every number that affects how the fight plays, in one place.
// Time is counted in steps (60 steps = 1 second). Distance is in world units
// (the play area is 1280 x 720). Both fighters always use the same values.

export const STEPS_PER_SECOND = 60;

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 560, // room below the floor for the reflection
  wallLeft: 110,
  wallRight: 1170,
  startLeft: 430,
  startRight: 850,
};

export const BODY = {
  width: 70, // fighters cannot overlap or pass each other
  height: 220,
};

export const MOVE = {
  walkSpeed: 5.2,
  jumpSpeed: 19, // with this gravity: about 0.7 s in the air, 200 units high
  gravity: 0.9,
  airSpeed: 4.6, // fixed at take-off, so a jump is a commitment
  landingSteps: 6, // cannot act for a moment after landing
};

export const PUNCH = {
  windup: 8, // 0.13 s: too quick to block on sight, slow enough to see
  active: 3,
  recovery: 24, // 0.4 s: enough time to see a miss and hit back
  blockedExtra: 8, // a blocked punch leaves a bigger opening
  reach: 84, // measured from the front of the body
  low: 110, // height of the hit area above the attacker's feet
  high: 160,
  damage: 9, // 12 clean hits to win a round
  stun: 32, // a little longer than the recovery, but too short for a second hit
  knockback: 70,
};

export const AIR_PUNCH = {
  windup: 5,
  active: 7,
  reach: 74,
  landingSteps: 16, // a missed or blocked jump punch leaves an opening on landing
  low: 0, // angled down, so it can reach a standing opponent
  high: 110,
  damage: 9,
  stun: 20, // shorter, with a bigger push, because landing is quicker than recovering
  knockback: 110,
};

export const GUARD = {
  max: 100,
  raiseSteps: 2, // a block works from its third step
  punchCost: 45, // two or three blocked punches in a row break the guard
  holdDrain: 0.35, // per step: about 5 s of holding empties the meter
  refill: 0.35, // per step
  refillDelay: 30, // steps after blocking before the meter refills
  afterBreak: 60, // meter given back when the stun ends
};

export const STUN = {
  block: 9,
  guardBreak: 55,
};

// How far a fighter slides, and how quickly the slide fades.
export const KNOCKBACK = { block: 14, guardBreak: 30, fade: 0.82, airPop: 5 };

// Both fighters freeze for a few steps on contact, so hits feel heavy.
export const FREEZE = { hit: 5, block: 3, guardBreak: 9, ko: 12 };

export const INPUT = { bufferSteps: 6 }; // an early press still counts for 0.1 s

export const MATCH = {
  health: 100,
  winsNeeded: 2, // best of 3
  roundSteps: 60 * STEPS_PER_SECOND,
  introSteps: 110,
  roundEndSteps: 170,
};

// Distance between body centres. A ground punch lands at 154 or less, so "near"
// means "in punching range".
export const DISTANCE = { near: 150, mid: 330 };

// The enemy sees the player this late, like human reaction time. It is longer
// than a punch wind-up, so the enemy can never block a punch it has just seen.
export const ENEMY_SIGHT_DELAY = 15;

// Simple fighting used when the enemy has nothing to predict from.
// It is patient on purpose: the enemy should win by reading the player, not by
// attacking non-stop.
// Weights are relative chances for each distance; steps are [shortest, longest].
export const BASELINE = {
  weights: {
    far: { advance: 76, wait: 12, leap: 12 },
    mid: { strike: 26, advance: 18, leap: 10, backOff: 14, wait: 30, guard: 14 },
    near: { strike: 42, guard: 26, backOff: 20, leap: 4, wait: 20 },
  },
  steps: {
    advance: [12, 30],
    backOff: [12, 26],
    wait: [8, 22],
    guard: [18, 40],
    strike: [40, 40], // longest time spent stepping in before giving up
    leap: [44, 50],
  },
  punishChance: 0.5, // chance to hit back after a miss or a block
  openGuardChance: 0.5, // chance to attack a player who keeps blocking
  airPunchChance: 0.7,
};

// ---- Learning ----

// Turning what is on screen into a list of moves.
export const RECORDING = {
  holdSteps: 6, // a walk or block counts once it has been held this long (0.1 s)
  mergeSteps: 10, // letting go for less than this does not start a new move
};

export const LEARNING = {
  // One entry per round, so the enemy gets smarter as the match goes on.
  rounds: [
    { patternLength: 1, useDistance: false, confidenceNeeded: 0.6, counterLimit: 0.4 },
    { patternLength: 2, useDistance: false, confidenceNeeded: 0.5, counterLimit: 0.6 },
    { patternLength: 3, useDistance: true, confidenceNeeded: 0.4, counterLimit: 0.75 },
  ],
  // How many sightings it takes to trust each kind of evidence halfway. Longer
  // patterns need more, because a rare pattern is easily a coincidence.
  halfTrust: { overall: 2, distance: 4, 1: 2, 2: 4, 3: 6 },
  // Each new sighting shrinks the older ones by this much, so habits can change.
  fade: 0.95,
  // Confidence also depends on how many of the last guesses were right.
  trackRecord: { guesses: 12, neededBeforeUse: 8 },
};

// Predicting *what* comes next is not enough: the enemy also learns *when*, from
// the usual pause between the player's moves.
export const RHYTHM = { remembered: 6, startingGuess: 30 };

export const COUNTER = {
  windowSteps: 36, // 0.6 s: how long the enemy stays committed, right or wrong
  followSteps: 50, // extra time to finish, only if the expected move really came
  // How long before the expected moment each counter begins.
  lead: { PUNCH: 12, BLOCK: 0, JUMP: 6, APPROACH: 8, RETREAT: 0 },
  stepBackTo: 230, // distance kept while waiting for a jump
  hesitateSteps: 32, // after a wrong guess it stands open for this long
};
