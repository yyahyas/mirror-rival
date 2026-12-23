// The start, pause and result window.

export function createPanel() {
  const panel = document.querySelector('#panel');
  const box = panel.querySelector('.box');
  const title = document.querySelector('#panel-title');
  const text = document.querySelector('#panel-text');
  const buttons = document.querySelector('#panel-buttons');
  const switches = document.querySelector('#panel-switches');

  return {
    // actions: [[label, whatToDo], ...]; the first is the main button.
    // settings: optional on/off switches, [{ label, value, onChange }, ...].
    show(heading, message, actions, { withControls = true, settings = [] } = {}) {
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
      switches.replaceChildren(...settings.map(createSwitch));
      panel.hidden = false;
      buttons.firstChild.focus({ preventScroll: true });
    },
    hide() {
      panel.hidden = true;
      buttons.replaceChildren(); // a focused hidden button would swallow key presses
    },
  };
}

function createSwitch({ label, value, onChange }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'switch';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', value);
  button.textContent = label;
  button.addEventListener('click', () => {
    const isOn = button.getAttribute('aria-checked') !== 'true';
    button.setAttribute('aria-checked', isOn);
    onChange(isOn);
  });
  return button;
}
