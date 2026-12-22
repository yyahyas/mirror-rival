// The start, pause and result window.

export function createPanel() {
  const panel = document.querySelector('#panel');
  const box = panel.querySelector('.box');
  const title = document.querySelector('#panel-title');
  const text = document.querySelector('#panel-text');
  const buttons = document.querySelector('#panel-buttons');

  return {
    // actions: [[label, whatToDo], ...]; the first is the main button
    show(heading, message, actions, { withControls = true } = {}) {
      box.classList.toggle('no-controls', !withControls);
      title.textContent = heading;
      text.textContent = message;
      buttons.replaceChildren(
        ...actions.map(([label, action]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = label;
          button.addEventListener('click', action);
          return button;
        }),
      );
      panel.hidden = false;
      buttons.firstChild.focus({ preventScroll: true });
    },
    hide() {
      panel.hidden = true;
      buttons.replaceChildren(); // a focused hidden button would swallow key presses
    },
  };
}
