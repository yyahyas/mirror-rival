// Shows the tutorial's current task, with the right controls for the device.

import { TASKS } from '../tutorial/lesson.js';

// keys: what to press on a keyboard. button: which touch button to light up.
const WORDS = {
  walk: { say: 'Walk up to your shadow', keys: ['D'], touch: 'Hold the right arrow', button: 'right', hint: 'or →' },
  jump: { say: 'Jump', keys: ['W'], touch: 'Tap Jump', button: 'jump' },
  punch: { say: 'Punch it twice', keys: ['J'], touch: 'Get close and tap Punch', button: 'punch', hint: 'Step in when it slides away' },
  block: { say: 'Block its punch', keys: ['K'], touch: 'Hold Block', button: 'block', hint: 'Hold it' },
  predict: { say: 'Now punch, again and again', keys: ['J'], touch: 'Keep tapping Punch', button: 'punch', hint: 'The card above is its guess' },
};
const PRAISE = ['Good', 'Good', 'Nice hits', 'Well blocked', 'It saw that coming'];

export function createLessonView(touchButtons) {
  const box = document.querySelector('#lesson');
  const say = box.querySelector('.say');
  const how = box.querySelector('.how');
  const dots = box.querySelector('.dots');
  dots.replaceChildren(...TASKS.map(() => document.createElement('i')));
  let shown = null;

  function clearButtons() {
    for (const button of Object.values(touchButtons)) button.classList.remove('wanted');
  }

  function explain({ keys, touch, hint = '' }) {
    const forKeys = document.createElement('span');
    forKeys.className = 'for-keys';
    forKeys.append(...keys.map((key) => Object.assign(document.createElement('kbd'), { textContent: key })), ` ${hint}`);
    const forTouch = document.createElement('span');
    forTouch.className = 'for-touch';
    forTouch.textContent = touch;
    how.replaceChildren(forKeys, forTouch);
  }

  return {
    update(lesson) {
      const key = `${lesson.task} ${lesson.isPassed}`;
      if (key === shown) return;
      shown = key;
      const index = TASKS.indexOf(lesson.task);
      const words = WORDS[lesson.task];
      document.body.dataset.task = lesson.task;
      box.classList.toggle('passed', lesson.isPassed);
      say.textContent = lesson.isPassed ? PRAISE[index] : words.say;
      if (!lesson.isPassed) explain(words);
      [...dots.children].forEach((dot, i) => dot.classList.toggle('done', i < index || (i === index && lesson.isPassed)));
      clearButtons();
      if (!lesson.isPassed) touchButtons[words.button].classList.add('wanted');
    },
    reset() {
      shown = null;
      delete document.body.dataset.task;
      clearButtons();
    },
  };
}
