// =========================================================
// Shared music helpers (used by the start page and the blue page).
// =========================================================

const MUSIC_FILES = {
  intro: encodeURI('sounds/New Intro Cinematic in The Witcher 3 Wild Hunt - Remastered.mp3'),
  kaerMorhen: encodeURI('sounds/Kaer Morhen - Marcin Przybylowicz.mp3'),
};

// How long the intro takes to fade away (milliseconds). Shared by both pages,
// because the fade starts on the start page and ends on the blue page.
const INTRO_FADE_MS = 2200;

// The shape of the intro's fade: p goes from 0 (start) to 1 (end), the result
// is how much of the volume is left. Squared, so it sounds even to the ear
// (a straight line seems to hang on and then drop off suddenly).
function introFadeCurve(p) {
  const left = 1 - Math.min(1, Math.max(0, p));
  return left * left;
}

// Smoothly change a sound's volume to "target" over "ms" milliseconds,
// then call onDone (if given). Starting a new fade cancels the old one.
function fadeAudio(audio, target, ms, onDone) {
  clearInterval(audio.fadeTimer);
  const start = audio.volume;
  const begin = performance.now();
  audio.fadeTimer = setInterval(() => {
    const t = Math.min(1, (performance.now() - begin) / Math.max(ms, 1));
    audio.volume = Math.min(1, Math.max(0, start + (target - start) * t));
    if (t >= 1) {
      clearInterval(audio.fadeTimer);
      if (onDone) onDone();
    }
  }, 20);
}

// Browsers block sound until you've clicked or pressed a key on the page.
// This tries to play right away; if that's blocked, it plays on your first
// click / key press instead.
function playWhenAllowed(audio, onStarted) {
  audio.play().then(onStarted).catch(() => {
    const events = ['pointerdown', 'keydown'];
    const retry = () => {
      events.forEach((e) => document.removeEventListener(e, retry));
      audio.play().then(onStarted).catch(() => {});
    };
    events.forEach((e) => document.addEventListener(e, retry));
  });
}
