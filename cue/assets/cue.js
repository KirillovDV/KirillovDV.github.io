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

const modes = document.querySelectorAll('.mode');
const preview = document.querySelector('.tablet img');
for (const mode of modes) {
  mode.addEventListener('toggle', () => {
    if (!mode.open) return;
    for (const other of modes) {
      if (other !== mode) other.open = false;
    }
    preview.src = mode.dataset.image;
    preview.alt = mode.dataset.alt;
  });
}

const dialog = document.querySelector('#demo');
if (dialog && dialog.showModal) setupReader(dialog);

function setupReader(dialog) {
  const find = selector => dialog.querySelector(selector);
  const launch = document.querySelector('#demo-open');
  const viewport = find('.viewport');
  const lines = find('.lines');
  const play = find('#play');
  const position = find('#position');
  const elapsed = find('#elapsed');
  const remaining = find('#remaining');
  const speed = find('#speed');
  const writer = find('.writer');
  const field = find('#script');
  const edit = find('#edit');
  const mirror = find('#mirror');
  const reset = find('#reset');

  let script = field.value;
  let words = 0;
  let progress = 0;
  let active = -1;
  let frame;
  let lastTime;
  let playing = false;
  let rows = [];

  // Measure only when the text or viewport changes. No script is sent or stored.
  const measure = document.createElement('canvas').getContext('2d');
  function layout() {
    if (!dialog.open || !writer.hidden || !lines.clientWidth) return;
    const style = getComputedStyle(lines);
    measure.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    if ('letterSpacing' in measure) measure.letterSpacing = style.letterSpacing;
    const width = lines.clientWidth - 2;
    const fits = text => measure.measureText(text).width <= width;
    rows = [];
    words = 0;
    const append = text => {
      const el = document.createElement('div');
      el.textContent = text;
      rows.push({ el, start: words });
      words += text.split(' ').length;
    };
    for (const paragraph of script.trim().split(/\n+/)) {
      let row = '';
      for (let word of paragraph.trim().split(/\s+/)) {
        if (!word) continue;
        if (row && !fits(row + ' ' + word)) {
          append(row);
          row = '';
        }
        if (!fits(word)) {
          let part = '';
          for (const char of word) {
            if (part && !fits(part + char)) {
              append(part);
              part = '';
            }
            part += char;
          }
          word = part;
        }
        row = row ? row + ' ' + word : word;
      }
      if (row) append(row);
    }
    lines.replaceChildren(...rows.map(row => row.el));
    active = -1;
    draw();
  }

  function clock(seconds) {
    const two = n => String(Math.floor(n)).padStart(2, '0');
    return two(seconds / 60) + ':' + two(seconds % 60);
  }

  function draw() {
    const duration = words * 60 / Number(speed.value);
    const index = rows.findLastIndex(row => row.start <= progress * words);
    if (index !== active) {
      active = index;
      rows.forEach(({el}, i) => { el.className = i === active ? 'active' : i < active ? 'past' : ''; });
      lines.style.transform = 'translateY(' + (-1.35 * active) + 'em)';
    }
    const thumb = Math.round(progress * 1000);
    if (position.valueAsNumber !== thumb) position.value = thumb;
    const current = clock(duration * progress);
    const left = '−' + clock(Math.ceil(duration * (1 - progress)));
    if (current !== elapsed.textContent || left !== remaining.textContent) {
      elapsed.textContent = current;
      remaining.textContent = left;
      position.setAttribute('aria-valuetext', current + ' / ' + clock(duration));
    }
  }
  function tick(now) {
    progress = Math.min(1, progress + (now - lastTime) * Number(speed.value) / (60000 * words));
    lastTime = now;
    draw();
    if (progress >= 1) setPlaying(false);
    else frame = requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    cancelAnimationFrame(frame);
    playing = on;
    if (on) {
      if (progress === 1) {
        progress = 0;
        draw();
      }
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
    lines.classList.toggle('running', on);
    play.dataset.playing = String(on);
    play.querySelector('span').textContent = on ? play.dataset.pause :
      progress === 1 ? play.dataset.replay : play.dataset.play;
  }
  function writing(open) {
    setPlaying(false);
    writer.hidden = !open;
    edit.hidden = mirror.hidden = viewport.hidden = find('.transport').hidden = open;
    if (open) {
      field.value = script;
      writer.querySelector('[type=submit]').disabled = false;
      field.focus();
    } else {
      layout();
      play.focus();
    }
  }

  launch.hidden = false;
  launch.addEventListener('click', () => {
    dialog.showModal();
    writing(false);
    setPlaying(true);
  });
  play.addEventListener('click', () => setPlaying(!playing));
  reset.addEventListener('click', () => {
    progress = 0;
    setPlaying(false);
    draw();
  });
  position.addEventListener('input', () => {
    progress = position.valueAsNumber / 1000;
    setPlaying(false);
    draw();
  });
  speed.addEventListener('change', draw);
  mirror.addEventListener('click', () => {
    const flipped = viewport.classList.toggle('flipped');
    mirror.setAttribute('aria-pressed', String(flipped));
  });
  edit.addEventListener('click', () => writing(true));
  field.addEventListener('input', () => {
    writer.querySelector('[type=submit]').disabled = !field.value.trim();
  });
  writer.addEventListener('submit', event => {
    event.preventDefault();
    if (!field.value.trim()) return;
    script = field.value.trim();
    progress = 0;
    writing(false);
    setPlaying(true);
  });
  find('#cancel').addEventListener('click', () => writing(false));
  find('#close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    setPlaying(false);
    progress = 0;
    launch.focus({preventScroll: true});
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) setPlaying(false);
  });
  new ResizeObserver(layout).observe(viewport);
  document.fonts.ready.then(layout);
}
