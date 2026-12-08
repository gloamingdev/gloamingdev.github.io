import { startInkBands } from './ink-bands';

const scenes = document.querySelectorAll(
  '.collection-intro, .cover, .bench-heading, .workspace, .install-section h2, .install-links li, .product-details, .site-footer',
);
const exposure = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('motion-in-view', entry.isIntersecting);
  }
}, { threshold: .08 });
for (const scene of scenes) exposure.observe(scene);

startInkBands();
