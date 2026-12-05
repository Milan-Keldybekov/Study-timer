// =========================================================
// Birds: every now and then a group of 1, 2 or 3 birds flies
// across the sky. Each bird is drawn from scratch (body + two
// flapping wings) on a transparent canvas over the background.
// =========================================================

(() => {
  const canvas = document.getElementById('birds');
  const ctx = canvas.getContext('2d');

  // ---- Settings ----
  const MIN_WAIT = 5;          // seconds between groups (random between MIN and MAX)
  const MAX_WAIT = 14;
  const FIRST_GROUP_AFTER = 2; // seconds after the page opens

  let width = 0, height = 0, scale = 1;
  let birds = [];
  let nextGroupAt = 0;
  let last = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = width / 1920;                     // birds scale with the screen
  }
  window.addEventListener('resize', resize);
  resize();

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  // ---- Spawn a group of 1–3 birds flying across ----
  function spawnGroup() {
    const count = 1 + Math.floor(Math.random() * 3);     // 1, 2 or 3
    const goingRight = Math.random() < 0.5;
    const dir = goingRight ? 1 : -1;
    const altitude = random(0.08, 0.38) * height;        // somewhere in the sky
    const distance = random(0, 1);                       // 0 = close, 1 = far away
    const size = (34 - distance * 16) * scale;           // wingspan in px (close birds bigger)
    const speed = (150 - distance * 70) * scale;         // px per second
    const startX = goingRight ? -60 : width + 60;

    for (let i = 0; i < count; i++) {
      birds.push({
        x: startX - dir * i * random(35, 80) * scale,    // loose formation behind the leader
        y: altitude + random(-30, 30) * scale,
        dir,
        size: size * random(0.85, 1.15),
        speed: speed * random(0.92, 1.08),
        climb: random(-8, 8) * scale,                    // slight rise or fall, px/s
        flapPhase: random(0, Math.PI * 2),
        flapRate: random(9, 12),                         // wing beats (radians per second)
        gliding: false,
        flapAmount: 1,                                   // 1 = full wing beats, 0 = wings still (gliding)
        switchAt: random(0.8, 2.5),                      // seconds until flap/glide changes
        bobPhase: random(0, Math.PI * 2),
        alpha: 0.9 - distance * 0.35,                    // far birds fade into the haze
      });
    }
  }

  // ---- Draw one bird, seen from the side/below with wings spread ----
  // b.size is the wingspan. Each wing has two parts, like a real bird:
  // the inner "arm" (shoulder to wrist) and the outer "hand" (wrist to tip).
  // The hand moves a little later than the arm, which makes the beat look
  // soft and bendy instead of stiff.
  function drawBird(b) {
    const s = b.size;
    const f = b.flapAmount;                    // 1 = flapping, 0 = gliding
    const ph = b.flapPhase;

    // wing angles in radians (positive = up). Gliding pose: arms slightly up,
    // tips slightly down — the classic gull shape.
    const arm = 0.2 * (1 - f) + 0.55 * Math.sin(ph) * f;
    const hand = arm - 0.4 * (1 - f) + 0.5 * Math.sin(ph - 1.1) * f;

    ctx.save();
    ctx.translate(b.x, b.y + Math.sin(b.bobPhase) * 2 * scale);
    ctx.scale(b.dir, 1);                       // mirror the bird when it flies left
    ctx.fillStyle = `rgba(28, 30, 40, ${b.alpha})`;

    const armLength = s * 0.22;
    const handLength = s * 0.29;

    for (const side of [-1, 1]) {
      const shoulderX = side * s * 0.03;
      const wristX = shoulderX + side * armLength * Math.cos(arm);
      const wristY = -armLength * Math.sin(arm);
      const tipX = wristX + side * handLength * Math.cos(hand);
      const tipY = wristY - handLength * Math.sin(hand);

      // the wing is thick at the shoulder and tapers to a point at the tip
      const shoulderThick = s * 0.06;
      const wristThick = s * 0.05;
      ctx.beginPath();
      ctx.moveTo(shoulderX, -shoulderThick / 2);                                // top edge
      ctx.quadraticCurveTo(wristX, wristY - wristThick / 2, tipX, tipY);
      ctx.quadraticCurveTo(wristX, wristY + wristThick / 2, shoulderX, shoulderThick / 2); // bottom edge
      ctx.closePath();
      ctx.fill();
    }

    // body: small and slim, with the head pointing the way it flies
    ctx.beginPath();
    ctx.ellipse(0, s * 0.005, s * 0.1, s * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.1, -s * 0.005, s * 0.028, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ---- Animation loop ----
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000;

    if (t >= nextGroupAt) {
      spawnGroup();
      nextGroupAt = t + random(MIN_WAIT, MAX_WAIT);
    }

    ctx.clearRect(0, 0, width, height);
    for (const b of birds) {
      b.x += b.dir * b.speed * dt;
      b.y += b.climb * dt;
      b.bobPhase += dt * 2.2;

      // switch between flapping and gliding now and then
      b.switchAt -= dt;
      if (b.switchAt <= 0) {
        b.gliding = !b.gliding;
        b.switchAt = b.gliding ? random(0.5, 1.4) : random(1, 2.8);
      }
      // ease the wing beat in and out instead of switching it on/off at once
      const target = b.gliding ? 0 : 1;
      b.flapAmount += (target - b.flapAmount) * Math.min(1, dt * 3);
      b.flapPhase += b.flapRate * dt * (0.4 + 0.6 * b.flapAmount);

      drawBird(b);
    }
    // forget birds that have flown off the far side of the screen
    birds = birds.filter((b) => (b.dir > 0 ? b.x < width + 150 : b.x > -150));

    requestAnimationFrame(frame);
  }

  nextGroupAt = performance.now() / 1000 + FIRST_GROUP_AFTER;
  requestAnimationFrame(frame);
})();
