// Decides what is heard when: turns what happens in the fight into sounds, and
// moves the music up a level each round.

import { footfallsBy } from '../render/poses.js';

const LAST_MUSIC_ROUND = 3;
const RESULT_SECONDS = 2.6; // the win or lose sound plays before the music returns

// Fight events that sound where they happen. Repeated ones vary a little.
const PLACED = {
  swing: { vary: 0.1 },
  hit: { vary: 0.07 },
  block: { vary: 0.05 },
  jump: { vary: 0.05 },
  land: { vary: 0.08 },
  guardBreak: {},
  ko: {},
};

export function createSoundtrack(audio) {
  const footfalls = [0, 0];

  return {
    react(event) {
      const { type } = event;
      if (type in PLACED) audio.play(type, { x: event.x, ...PLACED[type] });
      if (type === 'guessChecked' && event.actedOn) audio.play(event.correct ? 'read' : 'fooled');
      if (type === 'roundStart') {
        audio.play('roundStart');
        audio.setMood(`round${Math.min(event.round, LAST_MUSIC_ROUND)}`);
      }
      if (type === 'fight') audio.play('fight');
      if (type === 'roundEnd' && event.reason === 'time') audio.play('roundStart');
      if (type === 'matchEnd') {
        audio.play(event.winner === 0 ? 'win' : 'lose');
        audio.setMood('title', RESULT_SECONDS);
      }
    },

    // A step is heard each time a foot lands in the walking animation.
    followFeet(fighters) {
      fighters.forEach((fighter, side) => {
        const count = fighter.state === 'walk' ? footfallsBy(fighter.steps) : 0;
        if (count > footfalls[side]) audio.play('step', { x: fighter.x, vary: 0.15 });
        footfalls[side] = count;
      });
    },
  };
}
