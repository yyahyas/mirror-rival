// Plays full matches between scripted players and the enemy, and prints how they
// went. Run with: npm run simulate [matches per player]

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as players from '../tests/scriptedPlayers.js';
import { enemyWithoutLearning, playMatch } from '../tests/playMatch.js';

const NAMES = {
  buttonMasher: 'Button-masher',
  ordinaryPlayer: 'Ordinary player',
  variedPlayer: 'Varied player',
  creatureOfHabit: 'Creature of habit',
  randomPlayer: 'Fully random',
};

if (isMainThread) {
  const matches = Number(process.argv[2] ?? 400);
  const rows = await Promise.all(Object.keys(NAMES).map((player) => runInWorker({ player, matches })));
  console.log(`${matches} matches per player. "Read" = share of right guesses among those the enemy acted on.\n`);
  console.table(Object.fromEntries(rows));
} else {
  parentPort.postMessage([NAMES[workerData.player], summarise(workerData)]);
}

function runInWorker(data) {
  return new Promise((resolve, reject) => {
    new Worker(new URL(import.meta.url), { workerData: data }).once('message', resolve).once('error', reject);
  });
}

function summarise({ player, matches }) {
  const wins = { learning: 0, plain: 0 };
  const guesses = [];
  let rounds = 0;
  let steps = 0;
  for (let seed = 1; seed <= matches; seed += 1) {
    const result = playMatch(players[player], seed);
    wins.learning += result.playerWon;
    wins.plain += playMatch(players[player], seed, enemyWithoutLearning).playerWon;
    guesses.push(...result.guesses);
    rounds += result.rounds;
    steps += result.fightSteps;
  }

  const share = (part, whole) => (whole.length ? `${Math.round((100 * part.length) / whole.length)}%` : '-');
  const inRound = (round) => guesses.filter((guess) => guess.round === round);
  const acted = guesses.filter(({ actedOn }) => actedOn);
  return {
    'wins, learning off': `${Math.round((100 * wins.plain) / matches)}%`,
    'wins, learning on': `${Math.round((100 * wins.learning) / matches)}%`,
    'accuracy R1/R2/R3': [1, 2, 3].map((round) => share(inRound(round).filter(({ correct }) => correct), inRound(round))).join(' / '),
    'acted on R1/R2/R3': [1, 2, 3].map((round) => share(inRound(round).filter(({ actedOn }) => actedOn), inRound(round))).join(' / '),
    read: share(acted.filter(({ correct }) => correct), acted),
    'moves per round': Math.round(guesses.length / rounds),
    'round seconds': Math.round(steps / rounds / 60),
  };
}
