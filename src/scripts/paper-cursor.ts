import '../styles/paper-cursor.css';

export function startPaperCursor(preview: boolean) {
  const root = document.documentElement;
  const toolbar = document.querySelector<HTMLElement>('.cursor-tools')!;
  const follow = toolbar.querySelector<HTMLInputElement>('[data-follow-ink]')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-pointer: fine)');
  root.classList.add('cursor-proof');
  toolbar.hidden = !preview;

  const covers = document.querySelectorAll<HTMLElement>('.cover');
  for (const cover of covers) {
    const print = cover.querySelector<HTMLElement>('.cover-print')!;
    const marks = document.createElement('span');
    marks.className = 'register-marks';
    marks.setAttribute('aria-hidden', 'true');
    print.append(marks);

    cover.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') cover.classList.add('proof-hover');
    });
    cover.addEventListener('pointermove', event => {
      if (!follow.checked || reduce.matches || event.pointerType === 'touch') return;
      const rect = print.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      print.style.setProperty('--shift-x', (4 * x - 2).toFixed(2) + 'px');
      print.style.setProperty('--shift-y', (4 * y - 2).toFixed(2) + 'px');
    });
    const release = () => {
      cover.classList.remove('proof-hover');
      print.style.removeProperty('--shift-x');
      print.style.removeProperty('--shift-y');
    };
    cover.addEventListener('pointerleave', release);
    cover.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
  }

  function setFollow() {
    follow.disabled = reduce.matches || !finePointer.matches;
    root.classList.toggle('follow-ink', follow.checked && !follow.disabled);
  }
  follow.addEventListener('change', setFollow);
  reduce.addEventListener('change', setFollow);
  finePointer.addEventListener('change', setFollow);
  setFollow();

  if (!preview) return;

  // Carry the experiment through the ordinary cover and product links.
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    if (link.origin !== location.origin || link.getAttribute('href')?.startsWith('#')) continue;
    const url = new URL(link.href);
    url.searchParams.set('cursor', 'proof');
    link.href = url.href;
  }
}
