type Point = { x: number; y: number };

function attachBridgeLantern(bridge: HTMLElement, lantern: HTMLElement) {
  const canLight = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let target: Point | undefined;
  let x = 0;
  let y = 0;
  let frame: number | undefined;
  let previousTime: number | undefined;

  function place() {
    // The journey artwork is pinned to the viewport while the bridge is in view.
    lantern.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function follow(now: number) {
    frame = undefined;
    if (!target) return;

    const elapsed = now - (previousTime ?? now - 16);
    const ease = 1 - Math.exp(-elapsed / 70);
    x += (target.x - x) * ease;
    y += (target.y - y) * ease;

    if (Math.hypot(target.x - x, target.y - y) > 0.5) {
      previousTime = now;
      frame = requestAnimationFrame(follow);
    } else {
      x = target.x;
      y = target.y;
      previousTime = undefined;
    }

    place();
  }

  function dim() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = previousTime = undefined;
    target = undefined;
    lantern.classList.remove('is-lit');
  }

  function track(event: PointerEvent) {
    if (!canLight.matches || event.pointerType === 'touch') {
      dim();
      return;
    }

    if (!target) {
      x = event.clientX;
      y = event.clientY;
      place();
      lantern.classList.add('is-lit');
    }

    target = { x: event.clientX, y: event.clientY };
    if (frame === undefined && (x !== target.x || y !== target.y)) frame = requestAnimationFrame(follow);
  }

  bridge.addEventListener('pointerenter', track);
  bridge.addEventListener('pointermove', track);
  bridge.addEventListener('pointerleave', dim);
  bridge.addEventListener('pointercancel', dim);
  window.addEventListener('blur', dim);
  window.addEventListener('scroll', () => {
    if (target && !bridge.contains(document.elementFromPoint(target.x, target.y))) dim();
  }, { passive: true });
  canLight.addEventListener('change', dim);
}

const bridge = document.querySelector<HTMLElement>('.bridge');
const lantern = document.querySelector<HTMLElement>('.journey-art__lantern');
if (bridge && lantern) attachBridgeLantern(bridge, lantern);
