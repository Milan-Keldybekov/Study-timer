// =========================================================
// Animated background: floating ash and glowing embers
// (recreates the look of the reference video, in code)
// =========================================================

const canvas = document.getElementById('ash-canvas');
const ctx = canvas.getContext('2d');

// ---- Settings you can play with ----
const PARTICLES_PER_MEGAPIXEL = 90; // how many particles (scaled to screen size)
const EMBER_CHANCE = 0.14;          // share of particles that are orange embers
const SPEED = 1;                    // 1 = normal, 0.5 = calmer, 2 = wilder

let width = 0;
let height = 0;
let particles = [];

// ---------------------------------------------------------
// Pre-drawn soft dots ("sprites"). Drawing a ready-made image
// is much faster than drawing a blurry circle every frame.
// ---------------------------------------------------------
function makeSprite(innerColor, outerColor) {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const g = sprite.getContext('2d');
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, innerColor);
  gradient.addColorStop(0.35, innerColor);
  gradient.addColorStop(1, outerColor);
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);
  return sprite;
}

const ashSprite = makeSprite('rgba(205, 210, 215, 1)', 'rgba(205, 210, 215, 0)');
const ashBlurSprite = makeSprite('rgba(150, 155, 165, 0.5)', 'rgba(150, 155, 165, 0)');
const emberSprite = makeSprite('rgba(255, 150, 110, 1)', 'rgba(255, 70, 30, 0)');

function random(min, max) {
  return min + Math.random() * (max - min);
}

// ---------------------------------------------------------
// One particle
// ---------------------------------------------------------
function createParticle(startAnywhereInLife) {
  const isEmber = Math.random() < EMBER_CHANCE;
  // depth: 0 = far away (small, slow), 1 = close to camera (big, blurry, fast)
  const depth = Math.pow(Math.random(), 2.2);
  const isBlurry = !isEmber && depth > 0.75;

  const life = random(2.5, 7);
  return {
    x: random(0, width),
    y: random(0, height),
    isEmber,
    sprite: isEmber ? emberSprite : (isBlurry ? ashBlurSprite : ashSprite),
    size: isBlurry ? random(14, 30) : random(2, 5) + depth * 6,
    maxAlpha: isEmber ? random(0.55, 1) : (isBlurry ? random(0.15, 0.35) : random(0.25, 0.7)),
    speed: (random(50, 140) + depth * 160) * (isEmber ? 1.3 : 1),
    direction: random(0, Math.PI * 2),
    wobble: random(0.6, 1.8),          // how quickly it changes direction
    phase: random(0, 1000),
    age: startAnywhereInLife ? random(0, life) : 0,
    life,
  };
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const count = Math.round((width * height) / 1e6 * PARTICLES_PER_MEGAPIXEL);
  while (particles.length < count) particles.push(createParticle(true));
  particles.length = count;
}

// ---------------------------------------------------------
// Animation loop
// ---------------------------------------------------------
let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05); // seconds since last frame
  lastTime = now;
  const t = now / 1000;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const dpr = canvas.width / width;

  for (let i = 0; i < particles.length; i++) {
    let p = particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      p = particles[i] = createParticle(false);
    }

    // swirling air: the direction slowly drifts, with a slight pull upwards
    p.direction += Math.sin(t * p.wobble + p.phase) * 1.6 * dt;
    let vx = Math.cos(p.direction) * p.speed * SPEED;
    let vy = Math.sin(p.direction) * p.speed * SPEED - 25 * SPEED;
    p.x += vx * dt;
    p.y += vy * dt;

    // wrap around the screen edges
    if (p.x < -40) p.x = width + 40;
    if (p.x > width + 40) p.x = -40;
    if (p.y < -40) p.y = height + 40;
    if (p.y > height + 40) p.y = -40;

    // fade in at birth, fade out at the end of life
    const lifeT = p.age / p.life;
    const fade = Math.sin(Math.PI * lifeT);
    // embers flicker
    const flicker = p.isEmber ? 0.75 + 0.25 * Math.sin(t * 14 + p.phase) : 1;
    ctx.globalAlpha = p.maxAlpha * fade * flicker;

    // motion blur: stretch the dot along the direction it moves
    const speedNow = Math.hypot(vx, vy);
    const stretch = 1 + speedNow / 90;
    const angle = Math.atan2(vy, vx);

    ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
    ctx.rotate(angle);
    const len = p.size * stretch;
    ctx.drawImage(p.sprite, -len / 2, -p.size / 2, len, p.size);
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
