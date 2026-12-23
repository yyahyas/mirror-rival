import { describe, expect, it } from 'vitest';
import { STEPS_PER_SECOND } from '../src/config/balance.js';
import { NO_COMMAND } from '../src/game/fighter.js';
import { createPractice, stepMatch } from '../src/game/match.js';
import { visibleState } from '../src/game/visible.js';
import { createLesson, TASKS } from '../src/tutorial/lesson.js';
import { seededRandom } from './helpers.js';

const READING_STEPS = 1.5 * STEPS_PER_SECOND; // a person reads each task first

// Follows the instructions like a beginner: reads, then acts, not very quickly.
function beginner(random) {
  let task = null;
  let since = 0;
  let nextPunchAt = 0;
  return (self, shadow, lesson) => {
    since = lesson.task === task ? since + 1 : 0;
    task = lesson.task;
    if (since < READING_STEPS || lesson.isPassed) return NO_COMMAND;
    const distance = Math.abs(shadow.x - self.x);
    if (task === 'walk') return { ...NO_COMMAND, move: 1 };
    if (task === 'jump') return { ...NO_COMMAND, jump: true };
    if (task === 'block') return { ...NO_COMMAND, block: true };
    if (distance > 135) return { ...NO_COMMAND, move: 1 };
    if (since < nextPunchAt) return NO_COMMAND;
    nextPunchAt = since + 45 + Math.floor(random() * 40);
    return { ...NO_COMMAND, punch: true };
  };
}

function takeLesson(player, mostSeconds) {
  const match = createPractice();
  const lesson = createLesson();
  lesson.startRound(1);
  const guesses = [];
  const seen = [];
  let steps = 0;
  while (!lesson.isDone && steps < mostSeconds * STEPS_PER_SECOND) {
    const [left, right] = match.fighters.map(visibleState);
    const commands = [player(left, right, lesson), lesson.decide(right, left)];
    guesses.push(...lesson.takeNews());
    if (seen.at(-1) !== lesson.task) seen.push(lesson.task);
    for (const event of stepMatch(match, commands)) lesson.react(event);
    steps += 1;
  }
  return { lesson, match, guesses, seen, seconds: steps / STEPS_PER_SECOND };
}

describe('the tutorial', () => {
  it('takes a beginner less than a minute and ends with a real, correct prediction', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const { lesson, seen, guesses, seconds } = takeLesson(beginner(seededRandom(seed)), 90);
      expect(lesson.isDone).toBe(true);
      expect(seen).toEqual(TASKS);
      expect(seconds).toBeLessThan(45);
      expect(guesses.at(-1)).toMatchObject({ correct: true, actedOn: true, actual: 'PUNCH' });
      expect(guesses.length).toBeLessThanOrEqual(7);
    }
  });

  it('waits for as long as the player needs, with no way to lose', () => {
    const { lesson, match } = takeLesson(() => NO_COMMAND, 60);
    expect(lesson.task).toBe('walk');
    expect(match.phase).toBe('fight');
    const alwaysWalking = takeLesson((self, shadow, { task }) => ({ ...NO_COMMAND, move: 1, jump: task === 'jump', punch: task === 'punch' }), 90);
    expect(alwaysWalking.lesson.task).toBe('block');
    expect(Math.min(...alwaysWalking.match.fighters.map(({ health }) => health))).toBeGreaterThan(50);
  });
});
