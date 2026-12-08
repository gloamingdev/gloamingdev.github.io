const section = document.querySelector<HTMLElement>('.workbench');
if (section) {
  const workspace = section.querySelector<HTMLElement>('.workspace')!;
  const choices = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-variant]'));
  const modes = section.querySelectorAll<HTMLButtonElement>('[data-mode]');
  const apps = section.querySelectorAll<HTMLButtonElement>('[data-app]');
  const notes = section.querySelectorAll<HTMLElement>('[data-note]');
  const screens = section.querySelectorAll<HTMLElement>('[data-screen]');
  const installs = section.querySelectorAll<HTMLAnchorElement>('[data-install]');
  const status = section.querySelector<HTMLElement>('[data-status]')!;
  let mode = 'dark';
  let app = 'neovim';

  function render() {
    const selected = new URL(location.href).searchParams.get('palette');
    const choice = choices.find(button => button.dataset.variant === selected) ?? choices[0];
    const variant = choice.dataset.variant!;
    workspace.dataset.palette = mode === 'light' ? variant + '-light' : variant;
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    for (const button of apps) button.setAttribute('aria-pressed', String(button.dataset.app === app));
    for (const note of notes) note.hidden = note.dataset.note !== variant;
    for (const screen of screens) screen.hidden = screen.dataset.screen !== app;
    for (const link of installs) link.hidden = link.dataset.install !== app;
    status.textContent = choice.textContent + ' · ' + (mode === 'dark' ? 'Dark' : 'Light');
  }

  // Covers are ordinary deep links, including when opened in a new tab.
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-cover]')) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState(null, '', link.href);
      render();
      section.focus({ preventScroll: true });
      section.scrollIntoView();
    });
  }

  section.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button) return;
    if (button.dataset.variant) {
      const url = new URL(location.href);
      url.searchParams.set('palette', button.dataset.variant);
      history.replaceState(null, '', url);
    }
    if (button.dataset.mode) mode = button.dataset.mode;
    if (button.dataset.app) app = button.dataset.app;
    render();
  });
  window.addEventListener('popstate', render);
  render();
}
