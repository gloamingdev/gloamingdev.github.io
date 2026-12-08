// Snapshot the print before navigation and its thumbnail after the scroll. The
// browser interpolates between their viewport positions, even across the jump.
export function openCover(link: HTMLAnchorElement, thumbnail: HTMLElement, navigate: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    navigate();
    return;
  }

  const print = link.querySelector<HTMLElement>('.cover-print img')!;
  const travel = matchMedia('(min-width: 761px)').matches;
  if (travel) print.style.viewTransitionName = 'opening-print';
  document.documentElement.classList.add('opening-cover');

  const transition = document.startViewTransition(() => {
    print.style.removeProperty('view-transition-name');
    navigate();
    if (travel) thumbnail.style.viewTransitionName = 'opening-print';
  });
  transition.finished.finally(() => {
    print.style.removeProperty('view-transition-name');
    thumbnail.style.removeProperty('view-transition-name');
    document.documentElement.classList.remove('opening-cover');
  });
}
