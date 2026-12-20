'use strict';

// Both languages have static pages. Keep the reader at the same section.
const alternate = document.querySelector('[data-alternate]');
function syncSection() {
  alternate.hash = location.hash;
}
syncSection();
window.addEventListener('hashchange', syncSection);

const mast = document.querySelector('.mast');
const menu = mast.querySelector('.menu-toggle');
function showMenu(expanded) {
  mast.classList.toggle('expanded', expanded);
  menu.setAttribute('aria-expanded', String(expanded));
}
menu.hidden = false;
mast.classList.add('enhanced');
menu.addEventListener('click', event => {
  const opening = !mast.classList.contains('expanded');
  showMenu(opening);
  if (opening && !event.detail) mast.querySelector('.nav a').focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mast.classList.contains('expanded')) {
    showMenu(false);
    menu.focus();
  }
});
mast.addEventListener('focusout', event => {
  if (event.relatedTarget && !mast.contains(event.relatedTarget)) showMenu(false);
});

const picker = document.querySelector('.device-picker');
if (picker) {
  const buttons = picker.querySelectorAll('button');
  const stage = document.querySelector('.gallery-stage');
  const preview = stage.querySelector('img');
  const modes = [...document.querySelectorAll('.mode')];
  let activeMode = modes.find(mode => mode.open) || modes[0];
  let device = stage.dataset.device;

  function updatePreview() {
    preview.src = activeMode.dataset[device];
    preview.alt = activeMode.dataset.alt;
    preview.width = device === 'ipad' ? 1440 : 864;
    preview.height = device === 'ipad' ? 993 : 1878;
    stage.dataset.device = device;
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      device = button.dataset.device;
      for (const control of buttons) {
        control.setAttribute('aria-pressed', String(control === button));
      }
      updatePreview();
    });
  }

  for (const mode of modes) {
    mode.addEventListener('toggle', () => {
      if (!mode.open) return;
      for (const other of modes) {
        if (other !== mode) other.open = false;
      }
      activeMode = mode;
      updatePreview();
    });
  }

  picker.hidden = false;
}
