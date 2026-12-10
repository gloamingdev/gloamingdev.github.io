export function attachSyntaxNotes(section: HTMLElement) {
  const buttons = section.querySelectorAll<HTMLButtonElement>('[data-roles]');
  const tokens = () => section.querySelectorAll<HTMLElement>('#rust-sample [data-role]');
  let hovered: HTMLButtonElement | null = null;
  let focused: HTMLButtonElement | null = null;
  let pinned: HTMLButtonElement | null = null;
  let cues: Animation[] = [];

  function highlight() {
    const active = hovered ?? focused ?? pinned;
    const roles = active?.dataset.roles?.split(' ');
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === pinned));
      button.classList.toggle('is-inspected', button === active);
    }
    for (const token of tokens()) {
      token.classList.toggle('is-inspected', roles?.includes(token.dataset.role!) ?? false);
    }
  }

  function clear() {
    hovered = focused = pinned = null;
    for (const cue of cues) cue.cancel();
    cues = [];
    highlight();
  }

  for (const button of buttons) {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch' || button.disabled) return;
      hovered = button;
      highlight();
    });
    button.addEventListener('pointerleave', () => {
      hovered = null;
      highlight();
    });
    button.addEventListener('focus', () => {
      focused = button;
      highlight();
    });
    button.addEventListener('blur', () => {
      focused = null;
      highlight();
    });
    button.addEventListener('click', () => {
      if (pinned === button) clear();
      else {
        pinned = button;
        highlight();
      }
    });
  }
  section.addEventListener('keydown', event => {
    if (event.key === 'Escape') clear();
  });

  return {
    reset(available: boolean) {
      clear();
      const used = new Set(Array.from(tokens(), token => token.dataset.role));
      for (const button of buttons) {
        button.disabled = !available || !button.dataset.roles?.split(' ').some(role => used.has(role));
      }
    },
    cue(role: string) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (const token of tokens()) {
        if (token.dataset.role !== role) continue;
        cues.push(token.animate([
          { backgroundColor: 'transparent' },
          { backgroundColor: 'color-mix(in srgb, currentColor 25%, transparent)', offset: .22 },
          { backgroundColor: 'transparent' },
        ], { duration: 820, easing: 'ease-out' }));
      }
    },
  };
}
