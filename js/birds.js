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
        switchAt: random(0.8, 2.5),                      // seconds until flap/glide changes
        bobPhase: random(0, Math.PI * 2),
        alpha: 0.9 - distance * 0.35,                    // far birds fade into the haze
      });
    }
  }

  // ---- Draw one bird, seen from below with wings spread (the classic "M" shape) ----
  // b.size is the wingspan. The wing tips beat up and down.
  function drawBird(b) {
    const s = b.size;
    // +1 = wings up, -1 = wings down. When gliding they stay slightly raised.
    const lift = b.gliding ? 0.3 : Math.sin(b.flapPhase);

    ctx.save();
    ctx.translate(b.x, b.y + Math.sin(b.bobPhase) * 2 * scale);
    ctx.scale(b.dir, 1);                       // mirror the bird when it flies left
    ctx.fillStyle = `rgba(28, 30, 40, ${b.alpha})`;

    // wings: each one is a curved, tapering shape from the shoulder to the tip
    for (const side of [-1, 1]) {
      const tipX = side * s * 0.5;
      const tipY = -lift * s * 0.32 + s * 0.04;
      const elbowX = side * s * 0.2;
      const elbowY = -lift * s * 0.16 - s * 0.07;
      ctx.beginPath();
      ctx.moveTo(side * s * 0.03, -s * 0.03);                       // shoulder (top)
      ctx.quadraticCurveTo(elbowX, elbowY - s * 0.03, tipX, tipY);  // top edge to the tip
      ctx.quadraticCurveTo(elbowX, elbowY + s * 0.09, side * s * 0.03, s * 0.05); // bottom edge back
      ctx.closePath();
      ctx.fill();
    }

    // body: a short slim shape, head pointing the way it flies, small tail behind
    ctx.beginPath();
    ctx.ellipse(s * 0.02, 0, s * 0.11, s * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.13, -s * 0.01, s * 0.035, 0, Math.PI * 2);        // head
    ctx.fill();
    ctx.beginPath();                                                 // tail
    ctx.moveTo(-s * 0.07, 0);
    ctx.lineTo(-s * 0.18, -s * 0.04);
    ctx.lineTo(-s * 0.18, s * 0.05);
    ctx.closePath();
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
      if (!b.gliding) b.flapPhase += b.flapRate * dt;

      drawBird(b);
    }
    // forget birds that have flown off the far side of the screen
    birds = birds.filter((b) => (b.dir > 0 ? b.x < width + 150 : b.x > -150));

    requestAnimationFrame(frame);
  }

  nextGroupAt = performance.now() / 1000 + FIRST_GROUP_AFTER;
  requestAnimationFrame(frame);
})();
