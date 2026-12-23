// The window used for the pause menu and for short messages.

export function createPanel() {
  const panel = document.querySelector('#panel');
  const box = panel.querySelector('.box');
  const title = document.querySelector('#panel-title');
  const text = document.querySelector('#panel-text');
  const buttons = document.querySelector('#panel-buttons');
  const options = document.querySelector('#panel-options');

  return {
    // actions: [[label, whatToDo], ...]; the first is the main button.
    // settings: switches (value is true or false) and sliders (value is 0 to 1),
    // [{ label, value, onChange }, ...]. With settings, the controls are shown too.
    show(heading, message, actions, settings = []) {
      box.classList.toggle('with-options', settings.length > 0);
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
      options.replaceChildren(...settings.map((setting) => (typeof setting.value === 'boolean' ? createSwitch(setting) : createSlider(setting))));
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

// onRelease is called when the slider is let go, for example to play a sample.
function createSlider({ label, value, onChange, onRelease }) {
  const row = document.createElement('label');
  row.className = 'slider';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = 100;
  slider.step = 5;
  slider.value = Math.round(value * 100);
  const showFill = () => slider.style.setProperty('--fill', `${slider.value}%`);
  showFill();
  slider.addEventListener('input', () => {
    showFill();
    onChange(slider.value / 100);
  });
  if (onRelease) slider.addEventListener('change', onRelease);
  row.append(label, slider);
  return row;
}
