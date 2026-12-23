// The opening: LED dots light up in the dark and gather into the figure's face. About 2.4 s,
// skippable by any click or key, and only on the first visit of a session.
export function runIntro() {
  const root = document.documentElement;
  if (!root.classList.contains('preload')) return;
  const figure = document.querySelector<HTMLImageElement>('.figure img');
  const canvas = document.querySelector<HTMLCanvasElement>('.intro-dots');
  const end = () => {
    root.classList.remove('preload');
    removeEventListener('pointerdown', end);
    removeEventListener('keydown', end);
  };
  addEventListener('pointerdown', end);
  addEventListener('keydown', end);
  if (!figure || !canvas) return end();

  figure.decode().then(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return end();
    const w = (canvas.width = innerWidth);
    const h = (canvas.height = innerHeight);

    // Sample the head of the figure still: those pixels are where the dots come to rest.
    const sample = document.createElement('canvas');
    sample.width = 90;
    sample.height = 94;
    const s = sample.getContext('2d', { willReadFrequently: true })!;
    s.drawImage(figure, 0, 0, 90, 94);
    const px = s.getImageData(0, 0, 90, 94).data;
    const box = figure.getBoundingClientRect();
    const dots: { x: number; y: number; sx: number; sy: number; light: number; delay: number }[] = [];
    for (let row = 4; row < 33; row++) {
      for (let col = 31; col < 59; col++) {
        const i = (row * 90 + col) * 4;
        if (px[i + 3] < 120) continue;
        const lum = (px[i] + px[i + 1] + px[i + 2]) / 765;
        const eye = row >= 16 && row <= 19 && ((col >= 37 && col <= 41) || (col >= 45 && col <= 50));
        dots.push({
          x: box.left + ((col + 0.5) / 90) * box.width,
          y: box.top + ((row + 0.5) / 94) * box.height,
          sx: Math.random() * w,
          sy: Math.random() * h,
          light: eye ? 1 : 0.1 + lum * 0.65,
          delay: Math.random() * 0.55,
        });
      }
    }

    const started = performance.now();
    const size = Math.max(1.2, box.width / 260);
    const draw = (now: number) => {
      if (!root.classList.contains('preload') || !canvas.isConnected) return end();
      const t = (now - started) / 1000;
      ctx.clearRect(0, 0, w, h);
      const gather = Math.min(1, Math.max(0, (t - 0.7) / 1.0));
      const ease = 1 - Math.pow(1 - gather, 3);
      for (const d of dots) {
        const on = Math.min(1, Math.max(0, (t - d.delay) / 0.25));
        ctx.globalAlpha = on * (0.55 * (1 - ease) + d.light * ease);
        ctx.fillStyle = '#edebe6';
        ctx.beginPath();
        ctx.arc(d.sx + (d.x - d.sx) * ease, d.sy + (d.y - d.sy) * ease, size, 0, 7);
        ctx.fill();
      }
      if (t < 2.4) requestAnimationFrame(draw);
      else end();
    };
    requestAnimationFrame(draw);
  }).catch(end);
  setTimeout(end, 2900);
}
