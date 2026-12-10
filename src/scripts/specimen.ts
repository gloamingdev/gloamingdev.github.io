import { drawCode, makeSnippet, sample } from './snippet';
import { attachPrintSheet, paletteLabel, type PaletteId } from './print-sheet';

export function attachSpecimen(section: HTMLElement, onSnippetChange: () => void) {
  const workspace = section.querySelector<HTMLElement>('.workspace')!;
  const currentPane = workspace.querySelector<HTMLElement>('.current-sample')!;
  const pinnedPane = workspace.querySelector<HTMLElement>('.pinned-sample')!;
  const currentCode = currentPane.querySelector('code')!;
  const pinnedCode = pinnedPane.querySelector('code')!;
  const compare = workspace.querySelector<HTMLButtonElement>('[data-compare]')!;
  const flip = workspace.querySelector<HTMLButtonElement>('[data-flip]')!;
  const compareBar = workspace.querySelector<HTMLElement>('.compare-bar')!;
  const comparisonLabel = workspace.querySelector<HTMLElement>('[data-comparison-label]')!;
  const currentLabel = workspace.querySelector<HTMLElement>('[data-current-label]')!;
  const pinnedLabel = workspace.querySelector<HTMLElement>('[data-pinned-label]')!;
  const form = workspace.querySelector<HTMLFormElement>('#snippet-form')!;
  const source = form.querySelector('textarea')!;
  const language = form.querySelector('select')!;
  const error = form.querySelector<HTMLElement>('[role=alert]')!;
  const edit = workspace.querySelector<HTMLButtonElement>('[data-edit]')!;
  const file = workspace.querySelector<HTMLElement>('[data-file]')!;
  const updatePrint = attachPrintSheet(section);
  let id: PaletteId = 'dawn';
  let pinned: PaletteId | undefined;
  let showPinned = false;
  let snippet = sample;

  function showComparison() {
    workspace.classList.toggle('is-comparing', !!pinned);
    workspace.classList.toggle('show-pinned', showPinned);
    pinnedPane.hidden = compareBar.hidden = currentLabel.hidden = !pinned;
    compare.setAttribute('aria-pressed', String(!!pinned));
    compare.textContent = pinned ? 'End comparison' : 'Compare palettes';
    if (!pinned) return;
    pinnedPane.dataset.palette = pinned;
    pinnedLabel.textContent = 'Pinned · ' + paletteLabel(pinned);
    currentLabel.textContent = 'Current · ' + paletteLabel(id);
    comparisonLabel.textContent = showPinned ? pinnedLabel.textContent : currentLabel.textContent;
    flip.textContent = showPinned ? 'Show current' : 'Show pinned';
  }
  compare.addEventListener('click', () => {
    showPinned = false;
    if (pinned) { pinned = undefined; showComparison(); return; }
    pinned = id;
    drawCode(pinnedCode, snippet.lines);
    const variants = [...section.querySelectorAll<HTMLButtonElement>('[data-variant]')];
    const i = variants.findIndex(button => button.dataset.variant === id.split('-')[0]);
    variants[(i + 1) % variants.length].click();
  });
  flip.addEventListener('click', () => {
    showPinned = !showPinned;
    showComparison();
  });
  // Keep the same source column in both panes, including when the phone view flips.
  const currentScroll = currentCode.parentElement!;
  const pinnedScroll = pinnedCode.parentElement!;
  for (const [from, to] of [[currentScroll, pinnedScroll], [pinnedScroll, currentScroll]]) {
    from.addEventListener('scroll', () => {
      if (pinned && from.clientWidth && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft;
    }, { passive: true });
  }

  function openEditor() {
    section.querySelector<HTMLButtonElement>('[data-app="neovim"]')!.click();
    source.value = snippet.source;
    language.value = snippet.language;
    error.hidden = true;
    form.hidden = false;
    edit.setAttribute('aria-expanded', 'true');
    source.focus();
  }
  function closeEditor() {
    form.hidden = true;
    edit.setAttribute('aria-expanded', 'false');
    edit.focus({ preventScroll: true });
  }
  function apply(next: typeof sample) {
    snippet = next;
    drawCode(currentCode, next.lines);
    if (pinned) drawCode(pinnedCode, next.lines);
    file.textContent = next.filename;
    onSnippetChange();
    closeEditor();
    void updatePrint(id, snippet);
  }
  edit.addEventListener('click', () => form.hidden ? openEditor() : closeEditor());
  section.querySelector('[data-edit-print]')!.addEventListener('click', openEditor);
  form.querySelector('[data-cancel]')!.addEventListener('click', closeEditor);
  form.querySelector('[data-reset]')!.addEventListener('click', () => apply(sample));
  form.addEventListener('submit', event => {
    event.preventDefault();
    try { apply(makeSnippet(source.value, language.value)); }
    catch (reason) {
      error.textContent = reason instanceof Error ? reason.message : 'Choose a shorter snippet.';
      error.hidden = false;
      source.focus();
    }
  });
  return (next: PaletteId) => {
    if (id !== next) showPinned = false;
    id = next;
    showComparison();
    void updatePrint(id, snippet);
  };
}
