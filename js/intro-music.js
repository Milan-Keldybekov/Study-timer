// =========================================================
// Start page music: "New Intro" plays the first time you open the site.
// Pressing the runes starts fading it away. The page then changes, and
// music can't keep playing across a page change — so we leave a note with
// where the song was and when the fade began, and js/blue-music.js
// carries on from exactly there.
// =========================================================

const IntroMusic = (() => {
  const VOLUME = 0.7;          // 0 = silent, 1 = full

  const music = new Audio(MUSIC_FILES.intro);
  music.volume = VOLUME;
  let fadeStart = 0;           // when the fade began (clock time, ms)
  let fadeTimer = null;

  // only the first time the site is opened (until the tab is closed)
  if (sessionStorage.getItem('introPlayed') !== '1') {
    playWhenAllowed(music, () => sessionStorage.setItem('introPlayed', '1'));
  }

  // runes pressed: start fading away (follows the same curve as the blue page)
  function fadeOut() {
    if (music.paused) return;
    fadeStart = Date.now();
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      const p = (Date.now() - fadeStart) / INTRO_FADE_MS;
      music.volume = VOLUME * introFadeCurve(p);
      if (p >= 1) { clearInterval(fadeTimer); music.pause(); }
    }, 20);
  }

  // right before switching pages: leave the note, then dip to silence
  // over a split second, so the song doesn't get cut off with a "pop"
  function handOff() {
    if (music.paused || music.ended || !fadeStart) return;
    sessionStorage.setItem('introHandoff', JSON.stringify({
      time: music.currentTime,   // where the song is (seconds)
      savedAt: Date.now(),       // ...at this moment
      fadeStart,
      volume: VOLUME,
    }));
    clearInterval(fadeTimer);
    fadeAudio(music, 0, 70, () => music.pause());
  }

  return { fadeOut, handOff };
})();
