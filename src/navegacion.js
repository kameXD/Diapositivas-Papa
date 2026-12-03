'use strict';

const slides = [...document.querySelectorAll('.slide')];
const frame = document.querySelector('#lienzo');
const viewer = document.querySelector('#visor');
const previous = document.querySelector('#anterior');
const next = document.querySelector('#siguiente');
const select = document.querySelector('#actual');
const fullscreen = document.querySelector('#pantalla');
const state = document.querySelector('#estado');
let current = 0;

function resize() {
  const scale = Math.max(0.01, Math.min((viewer.clientWidth - 32) / 1280, (viewer.clientHeight - 32) / 720));
  frame.style.setProperty('--escala', scale);
  frame.style.width = scale * 1280 + 'px';
  frame.style.height = scale * 720 + 'px';
}

function show(index, updateHash = true) {
  current = Math.min(slides.length - 1, Math.max(0, index));
  slides.forEach((slide, i) => { slide.hidden = i !== current; });
  previous.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  select.value = current;
  state.textContent = slides[current].getAttribute('aria-label');
  if (updateHash) history.replaceState(null, '', '#diapositiva-' + (current + 1));
}

function goToHash() {
  const selected = slides.findIndex(slide => '#' + slide.id === location.hash);
  show(selected < 0 ? 0 : selected, false);
}

slides.forEach((slide, index) => select.add(new Option(String(index + 1), index)));
previous.addEventListener('click', () => show(current - 1));
next.addEventListener('click', () => show(current + 1));
select.addEventListener('change', () => show(Number(select.value)));
window.addEventListener('hashchange', goToHash);

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('select, input, textarea')) return;
  const destinations = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: slides.length - 1 };
  if (!(event.key in destinations)) return;
  event.preventDefault();
  show(destinations[event.key]);
});

fullscreen.disabled = !document.fullscreenEnabled;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.querySelector('#presentacion').requestFullscreen();
  } catch {
    state.textContent = 'Pantalla completa no disponible.';
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
});

new ResizeObserver(resize).observe(viewer);
goToHash();
resize();
