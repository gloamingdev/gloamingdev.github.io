import palette from '../data/palette.json';
import type { Snippet } from './snippet';

export type PaletteId = keyof typeof palette.variants;

export function paletteLabel(id: PaletteId) {
  const [variant, light] = id.split('-');
  return variant[0].toUpperCase() + variant.slice(1) + (light ? ' Light' : ' Dark');
}

const mono = '"IBM Plex Mono", monospace';
const serif = '"Instrument Serif", Georgia, serif';
type Ink = { fg?: string; italic?: boolean; bold?: boolean; underline?: boolean };

function compose(canvas: HTMLCanvasElement, art: HTMLImageElement, id: PaletteId, snippet: Snippet) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser could not draw the print.');
  const { ui, syntax } = palette.variants[id];
  const w = canvas.width, h = canvas.height, seam = 790, foot = 930, inset = 60;
  ctx.fillStyle = '#f3eddf';
  ctx.fillRect(0, 0, w, h);
  const scale = Math.max(seam / art.naturalWidth, foot / art.naturalHeight);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, seam, foot);
  ctx.clip();
  ctx.drawImage(art, (seam - art.naturalWidth * scale) / 2, 0, art.naturalWidth * scale, art.naturalHeight * scale);
  const name = paletteLabel(id).split(' ')[0];
  ctx.fillStyle = name === 'Entropy' ? '#f4dfff' : name === 'Rainbow' ? '#182e32' : '#362116';
  ctx.font = '150px ' + serif;
  ctx.fillText(name, 35, 143);
  ctx.restore();

  ctx.fillStyle = ui.bg;
  ctx.fillRect(seam, 0, w - seam, foot);
  ctx.fillStyle = ui.fg_dim;
  ctx.font = '25px ' + mono;
  ctx.fillText(snippet.filename, seam + inset, 68);
  ctx.fillStyle = ui.fg_ui;
  ctx.fillRect(seam + inset, 96, w - seam - 2 * inset, 1);

  const lines = snippet.lines.map(line => line.map(token => ({
    text: token.text.replaceAll('\t', '    '),
    ink: token.role ? syntax[token.role] as Ink : {},
  })));
  function font(ink: Ink, size: number) {
    return `${ink.italic ? 'italic ' : ''}${ink.bold ? '600' : '400'} ${size}px ${mono}`;
  }
  // Measure the actual glyphs, including fallback fonts in pasted snippets.
  const maxWidth = Math.max(1, ...lines.map(line => line.reduce((width, token) => {
    ctx.font = font(token.ink, 40);
    return width + ctx.measureText(token.text).width;
  }, 0)));
  const available = w - seam - 2 * inset;
  const size = Math.min(40, Math.floor(40 * available / maxWidth), Math.floor((foot - 180) / (1.54 * lines.length)));
  const leading = size * 1.54;
  let y = (foot + 96 - leading * lines.length) / 2 + size;
  for (const line of lines) {
    let x = seam + inset;
    for (const {text, ink} of line) {
      ctx.font = font(ink, size);
      ctx.fillStyle = ink.fg ?? ui.fg;
      ctx.fillText(text, x, y);
      const width = ctx.measureText(text).width;
      if (ink.underline) ctx.fillRect(x, y + 3, width, 1);
      x += width;
    }
    y += leading;
  }

  ctx.fillStyle = '#27232b';
  ctx.font = '82px ' + serif;
  ctx.fillText('gloaming', 38, h - 48);
  const swatches = [syntax.keyword.fg, syntax.variable.fg, syntax.fun.fg, syntax.operator.fg, syntax.enum.fg];
  swatches.forEach((ink, i) => {
    ctx.fillStyle = ink;
    ctx.fillRect(seam + inset + i * 40, foot + 66, 40, 18);
  });
  ctx.font = '34px ' + serif;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#27232b';
  ctx.fillText('Gloaming / ' + paletteLabel(id), w - inset, h - 58);
  ctx.textAlign = 'left';
}

export function attachPrintSheet(section: HTMLElement) {
  const canvas = section.querySelector<HTMLCanvasElement>('.print-sheet canvas')!;
  const pull = section.querySelector<HTMLButtonElement>('[data-pull]')!;
  const download = section.querySelector<HTMLAnchorElement>('[data-download]')!;
  const status = section.querySelector<HTMLElement>('[data-print-status]')!;
  let currentId: PaletteId;
  let currentSnippet: Snippet;
  let revision = 0;
  let objectUrl: string | undefined;
  const fonts = Promise.all([
    document.fonts.load('150px ' + serif), document.fonts.load('40px ' + mono),
    document.fonts.load('600 40px ' + mono), document.fonts.load('italic 40px ' + mono),
  ]);

  pull.addEventListener('click', () => {
    const requested = revision;
    pull.disabled = true;
    canvas.toBlob(blob => {
      if (revision !== requested) return;
      pull.disabled = false;
      if (!blob) { status.textContent = 'Couldn’t create the PNG. Try pulling the print again.'; return; }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      download.href = objectUrl;
      download.download = 'gloaming-' + currentId + '-print.png';
      download.hidden = false;
      status.textContent = paletteLabel(currentId) + ' · 1920 × 1080 PNG';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        canvas.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
      download.focus({ preventScroll: true });
    }, 'image/png');
  });

  return async (id: PaletteId, snippet: Snippet) => {
    if (currentId === id && currentSnippet === snippet) return;
    const requested = ++revision;
    currentId = id;
    currentSnippet = snippet;
    pull.disabled = true;
    download.hidden = true;
    download.removeAttribute('href');
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = undefined; }
    status.textContent = '';
    const art = section.querySelector<HTMLImageElement>(`[data-thumb="${id.split('-')[0]}"]`)!;
    try {
      await Promise.all([fonts, art.decode()]);
      if (revision !== requested) return;
      compose(canvas, art, id, snippet);
      canvas.setAttribute('aria-label', `${paletteLabel(id)} poster with the cover illustration and ${snippet.filename}`);
      pull.disabled = false;
    } catch {
      if (revision === requested) status.textContent = 'The print artwork could not load. Reload the page to try again.';
    }
  };
}
