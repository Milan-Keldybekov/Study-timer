// =========================================================
// Blue page music: "Kaer Morhen" fades in when the page opens and loops.
// The speaker button (top-left) mutes / unmutes it.
// =========================================================

const BlueMusic = (() => {
  const VOLUME = 0.5;          // 0 = silent, 1 = full
  const FADE_IN_MS = 4000;     // how long it takes to fade in

  const button = document.getElementById('sound-toggle');
  const theme = new Audio(MUSIC_FILES.kaerMorhen);
  theme.loop = true;
  theme.volume = 0;

  let muted = false;

  playWhenAllowed(theme, () => {
    if (!muted) fadeAudio(theme, VOLUME, FADE_IN_MS);
  });

  // ---- mute button ----
  button.addEventListener('click', () => {
    muted = !muted;
    button.classList.toggle('is-muted', muted);
    button.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');

    if (muted) {
      fadeAudio(theme, 0, 250, () => theme.pause());
    } else {
      theme.play().catch(() => {});
      fadeAudio(theme, VOLUME, 1200);
    }
  });

  // used by the Back button: fade out while the curtain comes down
  function fadeOut(ms) {
    fadeAudio(theme, 0, ms);
  }

  return { fadeOut };
})();
