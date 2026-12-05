// =========================================================
// Drag the sword out of its sheath
// =========================================================

const stage = document.getElementById('stage');
const grip = document.getElementById('grip');
const swordBack = document.querySelector('.sword--back');

// Numbers measured from the sword image (in image pixels)
const SWORD_IMAGE_WIDTH = 2406; // full width of sword-horizontal.png
const BLADE_LENGTH = 1854;      // from the tip to the crossguard
const TIP_GAP = 30;             // how far past the sheath the tip ends up

let progress = 0;        // 0 = sheathed, 1 = fully drawn
let dragging = false;
let startX = 0;          // mouse x when the drag started
let startProgress = 0;   // progress when the drag started

// How many screen pixels the sword can travel (changes with window size)
function maxPull() {
  const pxPerImagePixel = swordBack.offsetWidth / SWORD_IMAGE_WIDTH;
  return (BLADE_LENGTH + TIP_GAP) * pxPerImagePixel;
}

// Push the current progress into CSS
function render() {
  stage.style.setProperty('--pull', progress * maxPull() + 'px');
  stage.style.setProperty('--progress', progress);
  stage.classList.toggle('is-drawn', progress >= 0.999);
}

// ---- Rune flare: runes blaze up, then calm back to normal ----
const runesGlow = document.getElementById('runes-glow');
let flaredThisDrag = false;

function flareRunes() {
  runesGlow.classList.remove('is-flaring');
  void runesGlow.offsetWidth;              // forces the browser to notice the removal,
  runesGlow.classList.add('is-flaring');   // so the animation restarts from the beginning
}

grip.addEventListener('pointerdown', (event) => {
  dragging = true;
  flaredThisDrag = false;
  startX = event.clientX;
  startProgress = progress;
  grip.setPointerCapture(event.pointerId); // keep receiving moves even off the grip
  stage.classList.add('is-dragging', 'has-dragged');
});

grip.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const movedPx = event.clientX - startX;
  progress = startProgress + movedPx / maxPull();
  progress = Math.min(1, Math.max(0, progress)); // keep between 0 and 1

  // the moment the sword moves out (even a tiny bit), flare the runes once
  if (!flaredThisDrag && progress > startProgress) {
    flaredThisDrag = true;
    flareRunes();
  }
  render();
});

function stopDragging() {
  dragging = false;
  stage.classList.remove('is-dragging');
}
grip.addEventListener('pointerup', stopDragging);
grip.addEventListener('pointercancel', stopDragging);

// ---- Rune buttons ----
// Put whatever each button should do inside these functions.
document.getElementById('runes-purple').addEventListener('click', () => {
  console.log('Purple runes pressed');
});

document.getElementById('runes-blue').addEventListener('click', () => {
  console.log('Blue runes pressed');
});

// Keep the sword in the right place when the window is resized
window.addEventListener('resize', render);

render();
