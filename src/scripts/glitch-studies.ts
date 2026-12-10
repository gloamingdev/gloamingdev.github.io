import '../styles/glitch-studies.css';
import { mountTileRelay } from './tile-relay';

export function startStudies() {
  const root = document.documentElement;
  const study = new URL(location.href).searchParams.get('glitch');
  const preview = !!study && ['channel', 'raster', 'tiles', 'relay'].includes(study);
  root.dataset.glitch = preview ? study : 'relay';
  if (root.dataset.glitch === 'relay') mountTileRelay();

  // The moving copies are decorative. The cover link, title and original art
  // retain their normal hit area throughout the studies.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('signal-visible', entry.isIntersecting);
  });
  for (const plate of document.querySelectorAll<HTMLElement>('.cover-print')) {
    if (root.dataset.glitch !== 'relay') {
      const layer = document.createElement('span');
      layer.className = 'signal-plate';
      layer.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) layer.append(document.createElement('i'));
      plate.append(layer);
    }
    observer.observe(plate);
  }
  for (const surface of document.querySelectorAll('.masthead, .workspace, .print-sheet, .install-section h2, .site-footer, .product-details h2')) {
    const edge = document.createElement('span');
    edge.className = 'signal-edge';
    edge.setAttribute('aria-hidden', 'true');
    surface.append(edge);
    observer.observe(surface);
  }

  function updatePlayback() {
    root.toggleAttribute('data-glitch-stopped', document.hidden);
  }
  document.addEventListener('visibilitychange', updatePlayback);
  updatePlayback();

  if (preview) {
    for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (link.origin !== location.origin || link.protocol !== location.protocol || link.hasAttribute('download') || link.getAttribute('href')?.startsWith('#')) continue;
      const url = new URL(link.href);
      url.searchParams.set('glitch', study);
      link.href = url.href;
    }
  }
}
