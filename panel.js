const hud = document.getElementById('panel');
const toggle = document.getElementById('toggle');
const fold = document.getElementById('fold');
const body = document.getElementById('body');
const stages = ['Naskah', 'Suara', 'Subtitle', 'Render'];
let done = 0;
let timer = null;

function draw() {
  document.querySelector('progress').value = done;
  document.getElementById('status').textContent = done + ' dari 4 tahap';
  document.getElementById('phase').textContent = done === stages.length
    ? 'Selesai' : timer ? stages[done] : done ? 'Dijeda' : 'Siap';
  toggle.textContent = timer ? 'Jeda' : done ? 'Lanjut' : 'Mulai';
  toggle.disabled = done === stages.length;
}
function stop() {
  clearInterval(timer);
  timer = null;
}
toggle.onclick = () => {
  if (timer) stop();
  else timer = setInterval(() => {
    done++;
    if (done === stages.length) stop();
    draw();
  }, 1500);
  draw();
};
document.getElementById('reset').onclick = () => {
  stop();
  done = 0;
  draw();
};
fold.onclick = () => {
  body.hidden = !body.hidden;
  fold.textContent = body.hidden ? 'Buka' : 'Ciutkan';
  fold.setAttribute('aria-expanded', String(!body.hidden));
  hud.style.top = Math.min(hud.offsetTop, Math.max(0, innerHeight - hud.offsetHeight)) + 'px';
};

// Draggable HUD functionality
const header = document.getElementById('handle');
let isDragging = false, startX, startY, initialLeft, initialTop;

header.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = hud.getBoundingClientRect();
    initialLeft = rect.left;
    initialTop = rect.top;
    hud.style.right = 'auto';
    hud.style.left = initialLeft + 'px';
    hud.style.top = initialTop + 'px';
});

document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    hud.style.left = `${Math.max(0, Math.min(innerWidth - hud.offsetWidth, initialLeft + dx))}px`;
    hud.style.top = `${Math.max(0, Math.min(innerHeight - hud.offsetHeight, initialTop + dy))}px`;
});

document.addEventListener('mouseup', () => {
    isDragging = false;
});
