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

// =========================================================
// Rune buttons: slam the sword back in (with sparks),
// flash the screen white, then open the new page.
// =========================================================
const flash = document.getElementById('flash');
let busy = false;        // true while the sheathe → flash → new page sequence runs

// Where the sheath opening is on screen, and how thick the blade is there
function sheathMouth() {
  const r = stage.getBoundingClientRect();           // the stage is a point at the opening
  const pxPerImagePixel = swordBack.offsetWidth / SWORD_IMAGE_WIDTH;
  return { x: r.left, y: r.top, bladeHalf: 45 * pxPerImagePixel };
}

function sheatheAndOpen(url) {
  if (busy) return;
  busy = true;
  stage.classList.add('is-busy');                     // no more dragging / clicking

  const from = progress;
  const duration = 80 + 140 * from;                   // ms: fully drawn ≈ 0.22 s
  const startTime = performance.now();
  IntroMusic.fadeOut();                               // the intro music starts fading away (js/intro-music.js)

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = t * t;                              // starts slow, slams in fast
    progress = from * (1 - eased);
    render();

    // sparks fly out of the opening while the blade scrapes in
    const m = sheathMouth();
    if (Math.random() < 0.6) {                        // just a few sparks per frame
      Sparks.emit(m.x, m.y + (Math.random() * 2 - 1) * m.bladeHalf, 1, 0.6 + t);
    }

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      // fully in: big burst of sparks, then the flashbang
      Sparks.burst(m.x, m.y, m.bladeHalf * 6);
      setTimeout(() => flashAndGo(url), 90);
    }
  }
  requestAnimationFrame(step);
}

function flashAndGo(url) {
  flash.classList.add('is-flashing');                 // snaps to white (see CSS)
  // Leave a one-time note for the next page: "arrive with a flashbang".
  // The new page plays the white fade only if this note exists, then deletes it,
  // so reloading that page later does NOT flash again.
  sessionStorage.setItem('flashbang', '1');
  // just before switching, hand the music over: the blue page finishes the fade
  // (js/blue-music.js). It dips to silence for a split second so it doesn't "pop".
  setTimeout(() => IntroMusic.handOff(), 170);
  // once the screen is fully white, switch pages
  setTimeout(() => {
    window.location.href = url;
  }, 260);
}

document.getElementById('runes-blue').addEventListener('click', () => {
  sheatheAndOpen('blue.html');
});

// If you come back with the browser's Back button, the browser may show the
// page exactly as you left it (all white). Reset it so it's usable again.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    busy = false;
    stage.classList.remove('is-busy');
    flash.classList.remove('is-flashing');
  }
});

// Keep the sword in the right place when the window is resized
window.addEventListener('resize', render);

render();
