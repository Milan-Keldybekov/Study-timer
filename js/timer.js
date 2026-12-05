// =========================================================
// Study timer: Pomodoro / Short Break / Long Break.
// Press START to count down, press again to pause.
// When the time is up, a 5-second alarm plays (made with code,
// no sound file needed) and the timer resets.
// =========================================================

(() => {
  // ---- Settings (in minutes) ----
  const MODES = {
    pomodoro: 25,
    short: 5,
    long: 15,
  };
  const ALARM_SECONDS = 5;

  const timer = document.getElementById('timer');
  const display = document.getElementById('timer-display');
  const startButton = document.getElementById('timer-start');
  const tabs = document.querySelectorAll('.timer__tab');
  const pageTitle = document.title;

  let mode = 'pomodoro';
  let remaining = MODES[mode] * 60;   // seconds left
  let endTime = 0;                    // when the countdown reaches 0 (ms)
  let ticking = null;                 // the running interval, or null when paused

  // ---- Show the time as MM:SS ----
  function show() {
    const secs = Math.max(0, Math.ceil(remaining));
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    display.textContent = `${m}:${s}`;
    // also show it in the browser tab while running
    document.title = ticking ? `${m}:${s} — ${pageTitle}` : pageTitle;
  }

  function start() {
    unlockSound();
    stopAlarm();
    endTime = Date.now() + remaining * 1000;
    ticking = setInterval(tick, 200);
    startButton.textContent = 'PAUSE';
    startButton.classList.add('is-running');
    show();
  }

  function pause() {
    clearInterval(ticking);
    ticking = null;
    startButton.textContent = 'START';
    startButton.classList.remove('is-running');
    show();
  }

  function tick() {
    // measured from the clock, so it stays correct even if the tab is in the background
    remaining = (endTime - Date.now()) / 1000;
    if (remaining <= 0) {
      pause();
      playAlarm();
      remaining = MODES[mode] * 60;   // ready for the next round
    }
    show();
  }

  function setMode(newMode) {
    pause();
    stopAlarm();
    mode = newMode;
    remaining = MODES[mode] * 60;
    timer.dataset.mode = mode;        // the CSS changes the colours by mode
    tabs.forEach((tab) => tab.classList.toggle('is-active', tab.dataset.mode === mode));
    show();
  }

  startButton.addEventListener('click', () => {
    if (alarmPlaying) { stopAlarm(); return; }   // first press just silences the alarm
    ticking ? pause() : start();
  });
  tabs.forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));

  // =========================================================
  // Alarm sound, built from simple tones with the Web Audio API.
  // Browsers only allow sound after the user clicks something,
  // so the audio is switched on when START is pressed.
  // =========================================================
  let audio = null;
  let alarmGain = null;
  let alarmPlaying = false;
  let alarmTimeout = null;

  function unlockSound() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  }

  // one bell-like "ding": a main tone plus a quieter higher overtone, fading out
  function ding(when, freq, out) {
    for (const [mult, vol] of [[1, 0.5], [2.76, 0.12], [5.4, 0.05]]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(vol, when + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.9 / mult + 0.3);
      osc.connect(gain).connect(out);
      osc.start(when);
      osc.stop(when + 1.3);
    }
  }

  function playAlarm() {
    if (!audio) return;
    alarmPlaying = true;
    alarmGain = audio.createGain();
    alarmGain.gain.value = 0.6;
    alarmGain.connect(audio.destination);

    // a rising three-note chime, once every second, for ALARM_SECONDS seconds
    const t0 = audio.currentTime + 0.05;
    for (let i = 0; i < ALARM_SECONDS; i++) {
      const t = t0 + i;
      ding(t, 784, alarmGain);          // G
      ding(t + 0.18, 988, alarmGain);   // B
      ding(t + 0.36, 1175, alarmGain);  // D
    }
    timer.classList.add('is-ringing');
    startButton.textContent = 'STOP';
    alarmTimeout = setTimeout(stopAlarm, (ALARM_SECONDS + 0.8) * 1000);
  }

  function stopAlarm() {
    if (!alarmPlaying) return;
    alarmPlaying = false;
    clearTimeout(alarmTimeout);
    // fade out quickly instead of cutting off with a click
    alarmGain.gain.setTargetAtTime(0, audio.currentTime, 0.05);
    const old = alarmGain;
    setTimeout(() => old.disconnect(), 400);
    timer.classList.remove('is-ringing');
    startButton.textContent = 'START';
  }

  show();
})();
