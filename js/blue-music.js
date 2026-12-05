// =========================================================
// Blue page music.
// 1. If you came from the runes while "New Intro" was playing, it carries
//    on from the exact spot (as if it never stopped) and finishes fading away.
// 2. Then "Kaer Morhen" fades in and loops.
// The speaker button (top-left) mutes / unmutes everything.
// =========================================================

const BlueMusic = (() => {
  const VOLUME = 0.5;          // Kaer Morhen volume, 0 = silent, 1 = full
  const FADE_IN_MS = 4000;     // how long Kaer Morhen takes to fade in

  const button = document.getElementById('sound-toggle');
  const theme = new Audio(MUSIC_FILES.kaerMorhen);
  theme.loop = true;
  theme.volume = 0;

  let muted = false;
  let themeStarted = false;
  let intro = null;            // { ctx, gain, source } while the intro is finishing

  function startTheme() {
    if (themeStarted) return;
    themeStarted = true;
    if (muted) return;
    theme.volume = 0;
    playWhenAllowed(theme, () => fadeAudio(theme, VOLUME, FADE_IN_MS));
  }

  // ---- 1. finish the intro's fade, if it was handed over ----
  // This uses the Web Audio engine: it can start the song at the exact
  // spot and change the volume perfectly smoothly.
  async function finishIntro(note) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const data = await fetch(MUSIC_FILES.intro).then((r) => r.arrayBuffer());
    const song = await ctx.decodeAudioData(data);

    // sound may be blocked: give up on the intro if it isn't allowed quickly
    await Promise.race([ctx.resume(), new Promise((ok) => setTimeout(ok, 300))]);
    if (ctx.state !== 'running') throw new Error('sound blocked');

    const now = Date.now();
    const p = (now - note.fadeStart) / INTRO_FADE_MS;          // how far the fade has got
    if (p >= 0.97) throw new Error('fade already finished');
    const offset = note.time + (now - note.savedAt) / 1000;     // where the song would be now
    const remaining = (1 - p) * INTRO_FADE_MS / 1000;           // seconds of fade left

    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    const source = ctx.createBufferSource();
    source.buffer = song;
    source.connect(gain);

    // the rest of the fade, as a smooth curve. It starts with a tiny
    // fade-in (0.12 s) from silence, so coming back in doesn't click.
    const t = ctx.currentTime + 0.02;
    const ramp = Math.min(0.12, remaining / 3);
    const pAfterRamp = p + (ramp * 1000) / INTRO_FADE_MS;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(note.volume * introFadeCurve(pAfterRamp), t + ramp);
    const curve = new Float32Array(64);
    for (let i = 0; i < curve.length; i++) {
      const q = pAfterRamp + (1 - pAfterRamp) * (i / (curve.length - 1));
      curve[i] = note.volume * introFadeCurve(q);
    }
    gain.gain.setValueCurveAtTime(curve, t + ramp, remaining - ramp);

    source.start(t, offset);
    source.stop(t + remaining + 0.05);
    const finish = () => {
      if (!intro) return;
      intro = null;
      ctx.close();
      startTheme();
    };
    source.onended = finish;
    // backup, in case the "ended" signal is late or never comes
    const backup = setTimeout(finish, (remaining + 0.25) * 1000);
    intro = { ctx, gain, source, backup, finish };
  }

  // fade the intro out quickly (mute / Back button)
  function silenceIntro(ms) {
    if (!intro) return;
    const { ctx, gain } = intro;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + ms / 1000);
    intro.source.stop(t + ms / 1000 + 0.02);
    clearTimeout(intro.backup);
    setTimeout(intro.finish, ms + 50);            // then Kaer Morhen starts (unless muted)
  }

  const note = JSON.parse(sessionStorage.getItem('introHandoff') || 'null');
  sessionStorage.removeItem('introHandoff');
  if (note) {
    finishIntro(note).catch(startTheme);   // anything goes wrong: skip straight to Kaer Morhen
  } else {
    startTheme();
  }

  // ---- mute button ----
  button.addEventListener('click', () => {
    muted = !muted;
    button.classList.toggle('is-muted', muted);
    button.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');

    if (muted) {
      silenceIntro(250);
      fadeAudio(theme, 0, 250, () => theme.pause());
    } else if (themeStarted) {
      theme.play().catch(() => {});
      fadeAudio(theme, VOLUME, 1200);
    }
  });

  // used by the Back button: fade out while the curtain comes down
  function fadeOut(ms) {
    muted = true;                  // so the intro ending doesn't start Kaer Morhen
    silenceIntro(ms);
    fadeAudio(theme, 0, ms);
  }

  return { fadeOut };
})();
