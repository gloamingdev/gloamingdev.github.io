import { attachSpecimen } from './specimen';
import type { PaletteId } from './print-sheet';
import { moveCover } from './cover-transition';
import { attachSyntaxNotes } from './syntax-notes';

const section = document.querySelector<HTMLElement>('.workbench');
if (section) {
  const workspace = section.querySelector<HTMLElement>('.workspace')!;
  const choices = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-variant]'));
  const thumbs = section.querySelectorAll<HTMLImageElement>('[data-thumb]');
  const options = section.querySelector<HTMLElement>('.variant-options')!;
  const inspector = attachSyntaxNotes(section);
  const modes = section.querySelectorAll<HTMLButtonElement>('[data-mode]');
  const apps = section.querySelectorAll<HTMLButtonElement>('[data-app]');
  const notes = section.querySelectorAll<HTMLElement>('[data-note]');
  const screens = section.querySelectorAll<HTMLElement>('[data-screen]');
  const installs = section.querySelectorAll<HTMLAnchorElement>('[data-install]');
  const status = section.querySelector<HTMLElement>('[data-status]')!;
  const updateSpecimen = attachSpecimen(section, () => inspector.reset(app === 'neovim'));
  const returnLink = section.querySelector<HTMLAnchorElement>('.bench-print')!;
  let mode = 'dark';
  let app = 'neovim';

  function render(showCue = false) {
    const selected = new URL(location.href).searchParams.get('palette');
    const choice = choices.find(button => button.dataset.variant === selected) ?? choices[0];
    const variant = choice.dataset.variant!;
    const paletteChanged = workspace.dataset.palette?.replace(/-light$/, '') !== variant;
    inspector.reset(app === 'neovim');
    options.style.setProperty('--choice', String(choices.indexOf(choice)));
    for (const thumb of thumbs) thumb.hidden = thumb.dataset.thumb !== variant;
    workspace.dataset.palette = mode === 'light' ? variant + '-light' : variant;
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    for (const button of apps) button.setAttribute('aria-pressed', String(button.dataset.app === app));
    for (const note of notes) note.inert = note.dataset.note !== variant;
    for (const screen of screens) screen.hidden = screen.dataset.screen !== app;
    for (const link of installs) link.hidden = link.dataset.install !== app;
    if (showCue && paletteChanged && app === 'neovim') inspector.cue(choice.dataset.cue!);
    returnLink.href = '#cover-' + variant;
    returnLink.setAttribute('aria-label', 'Return to the ' + choice.textContent + ' cover');
    updateSpecimen(workspace.dataset.palette as PaletteId);
    status.textContent = choice.textContent + ' · ' + (mode === 'dark' ? 'Dark' : 'Light');
  }

  // Covers are ordinary deep links, including when opened in a new tab.
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-cover]')) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const thumbnail = Array.from(thumbs).find(thumb => thumb.dataset.thumb === link.dataset.cover)!;
      moveCover(link.querySelector('img')!, thumbnail, () => {
        history.pushState(null, '', link.href);
        render();
        section.focus({ preventScroll: true });
        section.scrollIntoView({ behavior: 'instant' });
      });
    });
  }

  returnLink.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const cover = document.querySelector<HTMLAnchorElement>(returnLink.hash);
    const thumb = Array.from(thumbs).find(image => !image.hidden);
    if (!cover || !thumb) return;
    event.preventDefault();
    moveCover(thumb, cover.querySelector('img')!, () => {
      history.pushState(null, '', returnLink.href);
      cover.focus({ preventScroll: true });
      cover.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  });

  section.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button?.matches('[data-variant], [data-mode], [data-app]')) return;
    if (button.dataset.variant) {
      const url = new URL(location.href);
      url.searchParams.set('palette', button.dataset.variant);
      history.replaceState(null, '', url);
    }
    if (button.dataset.mode) mode = button.dataset.mode;
    if (button.dataset.app) app = button.dataset.app;
    render(true);
  });
  window.addEventListener('popstate', () => render());
  render();
}
