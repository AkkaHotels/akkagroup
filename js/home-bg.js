/**
 * Anasayfa — Falcon tarzı parçacık ağı arka plan animasyonu
 */
(function () {
  if (!document.body.classList.contains("home-page")) return;

  const canvas = document.getElementById("home-bg-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BRAND = { r: 217, g: 1, b: 25 };
  const SLATE = { r: 100, g: 116, b: 139 };
  const INK = { r: 26, g: 31, b: 46 };

  let width = 0;
  let height = 0;
  let particles = [];
  let frameId = 0;
  let linkDistance = 150;

  function particleCount() {
    const area = width * height;
    return Math.min(90, Math.max(42, Math.floor(area / 14000)));
  }

  function createParticle() {
    const roll = Math.random();
    const color = roll > 0.72 ? BRAND : roll > 0.4 ? SLATE : INK;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      radius: Math.random() * 1.8 + 1.2,
      color,
      alpha: color === BRAND ? 0.28 : 0.14,
    };
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    linkDistance = width < 768 ? 110 : 150;
    particles = Array.from({ length: particleCount() }, createParticle);
  }

  function drawParticle(p) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${p.alpha})`;
    ctx.fill();
  }

  function drawLinks() {
    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > linkDistance) continue;

        const strength = 1 - dist / linkDistance;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(${SLATE.r}, ${SLATE.g}, ${SLATE.b}, ${0.1 * strength})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x <= 0 || p.x >= width) p.vx *= -1;
      if (p.y <= 0 || p.y >= height) p.vy *= -1;

      p.x = Math.max(0, Math.min(width, p.x));
      p.y = Math.max(0, Math.min(height, p.y));
    });

    drawLinks();
    particles.forEach(drawParticle);

    frameId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (prefersReduced || frameId) return;
    frameId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (!frameId) return;
    window.cancelAnimationFrame(frameId);
    frameId = 0;
  }

  resize();
  start();

  let resizeTimer;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
})();
