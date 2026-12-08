const inks = ['#eab75b', '#6bd5b9', '#b39ade'];

export function startInkBands() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const anchors = document.querySelectorAll('.covers, .workbench, .install-section, .product-details');
  const bands = Array.from(anchors, (anchor, index) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'ink-band';
    canvas.setAttribute('aria-hidden', 'true');
    anchor.append(canvas);
    return { canvas, ctx: canvas.getContext('2d'), index, visible: false, width: 0, height: 0 };
  });

  let frame = 0;
  let lastPaint = -Infinity;
  function schedule() {
    if (!frame && !document.hidden && bands.some(band => band.visible)) {
      frame = requestAnimationFrame(paint);
    }
  }

  function paint(now: number) {
    frame = 0;
    if (document.hidden) return;
    const still = reducedMotion.matches;
    if (!still && now - lastPaint < 32) {
      schedule();
      return;
    }
    lastPaint = now;
    for (const {canvas, ctx, visible, index, width, height} of bands) {
      if (!ctx || !visible || !width || !height) continue;
      ctx.clearRect(0, 0, width, height);
      const phase = index * .86 + (still ? 0 : now * .00065 + canvas.getBoundingClientRect().top * .0018);
      // Three ink plates line up, then spread out as the roller passes.
      for (let i = 0; i < inks.length; i++) {
        ctx.strokeStyle = inks[i];
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let x = 0; x < width; x += 5) {
          const wave = (1 + Math.sin(x / 104 - phase * 1.7)) / 2;
          const y = height * (.42 + (i - 1) * wave * .24);
          ctx.moveTo(x, y + 2);
          ctx.lineTo(x + 2 + wave * 1.7, y - 2 - wave * 3);
        }
        ctx.stroke();
      }
    }
    if (!still) schedule();
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const band = bands.find(item => item.canvas === entry.target)!;
      band.visible = entry.isIntersecting;
    }
    schedule();
  });
  const size = new ResizeObserver(entries => {
    const density = Math.min(devicePixelRatio, 2);
    for (const entry of entries) {
      const band = bands.find(item => item.canvas === entry.target)!;
      const {width, height} = entry.contentRect;
      band.width = width;
      band.height = height;
      band.canvas.width = Math.round(width * density);
      band.canvas.height = Math.round(height * density);
      band.ctx?.setTransform(density, 0, 0, density, 0, 0);
    }
    schedule();
  });
  for (const { canvas } of bands) {
    visibility.observe(canvas);
    size.observe(canvas);
  }
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', schedule);
}
