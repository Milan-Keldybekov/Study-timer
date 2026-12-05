// =========================================================
// Sparks: hot metal sparks drawn on a full-screen canvas.
// Other scripts call  Sparks.emit(x, y, count)  and  Sparks.burst(x, y)
// =========================================================

const Sparks = (() => {
  const canvas = document.getElementById('sparks-canvas');
  const ctx = canvas.getContext('2d');
  let sparks = [];
  let glows = [];          // short bright flashes of light (at the sheath opening)
  let running = false;
  let last = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  // Throw `count` sparks out of point (x, y).
  // They spray to the right (out of the sheath opening), fanning up and down.
  function emit(x, y, count, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = random(-1.3, 1.3);               // radians around "to the right"
      const speed = random(250, 900) * power;
      sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - random(0, 150),
        life: random(0.25, 0.7),
        age: 0,
        width: random(1, 2.4),
      });
    }
    start();
  }

  // Big burst + a flash of light: the moment the sword locks into the sheath
  function burst(x, y, size) {
    emit(x, y, 25, 1.2);
    glows.push({ x, y, radius: size, age: 0, life: 0.35 });
    start();
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';     // overlapping sparks add up to white-hot

    // flashes of light
    glows = glows.filter((g) => (g.age += dt) < g.life);
    for (const g of glows) {
      const k = 1 - g.age / g.life;
      const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.radius);
      grad.addColorStop(0, `rgba(255, 240, 210, ${0.9 * k})`);
      grad.addColorStop(0.3, `rgba(255, 170, 80, ${0.45 * k})`);
      grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(g.x - g.radius, g.y - g.radius, g.radius * 2, g.radius * 2);
    }

    // sparks
    sparks = sparks.filter((s) => (s.age += dt) < s.life);
    for (const s of sparks) {
      s.vy += 1400 * dt;                 // gravity
      s.vx *= 1 - 1.8 * dt;              // air drag
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const t = s.age / s.life;          // 0 = new, 1 = about to vanish
      // colour cools from white-yellow to orange to dark red
      const g = Math.round(235 - 150 * t);
      const b = Math.round(180 - 170 * t);
      ctx.strokeStyle = `rgba(255, ${g}, ${b}, ${1 - t})`;
      ctx.lineWidth = s.width * (1 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025);   // streak behind it
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'source-over';
    if (sparks.length || glows.length) {
      requestAnimationFrame(frame);
    } else {
      running = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  return { emit, burst };
})();
