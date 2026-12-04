import './scroll-pixels';
import './bridge-lantern';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = document.querySelectorAll('.theme-chapter, .install-section');
if (scenes.length && !reduceMotion.matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio < 0.18) continue;
      entry.target.classList.add('has-entered');
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.18 });

  scenes.forEach((scene) => reveal.observe(scene));
}
