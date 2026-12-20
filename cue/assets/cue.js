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
  const arrows = stage.querySelectorAll('.gallery-arrow');
  const caption = document.querySelector('.gallery-caption');
  const dots = document.querySelector('.gallery-dots');
  const modes = [...document.querySelectorAll('.mode')];
  let activeMode = modes.find(mode => mode.open) || modes[0];
  let device = stage.dataset.device;

  const labels = modes.map(mode => mode.querySelector('summary').textContent.trim());
  const slideButtons = labels.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-controls', 'feature-preview');
    button.addEventListener('click', () => showSlide(index));
    dots.append(button);
    return button;
  });

  function updatePreview() {
    preview.src = activeMode.dataset[device];
    preview.alt = activeMode.dataset.alt;
    preview.width = device === 'ipad' ? 1440 : 864;
    preview.height = device === 'ipad' ? 993 : 1878;
    stage.dataset.device = device;
    const selected = modes.indexOf(activeMode);
    caption.textContent = labels[selected];
    slideButtons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected));
    });
  }

  function showSlide(index) {
    activeMode = modes[(index + modes.length) % modes.length];
    for (const mode of modes) mode.open = mode === activeMode;
    updatePreview();
  }

  function step(amount) {
    showSlide(modes.indexOf(activeMode) + amount);
  }

  for (const arrow of arrows) {
    arrow.addEventListener('click', () => step(arrow.dataset.slide === 'next' ? 1 : -1));
    arrow.hidden = false;
  }

  let touchStart;
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !preview.contains(event.target)) return;
    touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointerup', event => {
    if (touchStart?.id !== event.pointerId) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = undefined;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { touchStart = undefined; });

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
  caption.hidden = false;
  dots.hidden = false;
  updatePreview();
}
