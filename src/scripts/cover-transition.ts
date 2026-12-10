// Snapshot the print before navigation and its thumbnail after the scroll. The
// browser interpolates between their viewport positions, even across the jump.
export function moveCover(from: HTMLElement, to: HTMLElement, navigate: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    navigate();
    return;
  }

  const travel = matchMedia('(min-width: 761px)').matches;
  if (travel) from.style.viewTransitionName = 'opening-print';
  document.documentElement.classList.add('opening-cover');

  const transition = document.startViewTransition(() => {
    from.style.removeProperty('view-transition-name');
    navigate();
    if (travel) to.style.viewTransitionName = 'opening-print';
  });
  transition.finished.finally(() => {
    from.style.removeProperty('view-transition-name');
    to.style.removeProperty('view-transition-name');
    document.documentElement.classList.remove('opening-cover');
  });
}
