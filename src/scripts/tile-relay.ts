// Each cluster has a large piece, a narrow strip, and a small trailing chip.
// All coordinates refer to the visible print, so different crops stay registered.
const fragments = [
  { x: 13, y: 53, w: 22, h: 14, dx: 15, dy: -6, lag: 0 },
  { x: 16, y: 68, w: 20, h: 3, dx: 22, dy: -4, lag: .22 },
  { x: 36, y: 61, w: 5, h: 5, dx: 10, dy: 6, lag: .46 },
  { x: 61, y: 28, w: 18, h: 18, dx: -12, dy: 9, lag: 2.65 },
  { x: 80, y: 32, w: 4, h: 17, dx: -6, dy: 14, lag: 2.88 },
  { x: 64, y: 47, w: 8, h: 4, dx: -18, dy: 5, lag: 3.1 },
  { x: 44, y: 74, w: 23, h: 9, dx: 12, dy: 8, lag: 5.3 },
  { x: 48, y: 84, w: 12, h: 3, dx: 19, dy: 5, lag: 5.55 },
  { x: 38, y: 77, w: 5, h: 6, dx: 7, dy: 12, lag: 5.8 },
];

export function mountTileRelay() {
  for (const print of document.querySelectorAll('.cover-print')) {
    const mosaic = document.createElement('span');
    mosaic.className = 'relay-mosaic';
    mosaic.setAttribute('aria-hidden', 'true');
    for (const {x, y, w, h, dx, dy, lag} of fragments) {
      const piece = document.createElement('i');
      piece.style.setProperty('--cut', `${y}% ${100-x-w}% ${100-y-h}% ${x}%`);
      piece.style.setProperty('--dx', dx + 'px');
      piece.style.setProperty('--dy', dy + 'px');
      piece.style.setProperty('--lag', lag + 's');
      mosaic.append(piece);
    }
    print.append(mosaic);
  }

  // Two narrow printed traces in the outside margins. The same path carries a
  // fixed hairline and a moving tail and head, independently of the cover art.
  const ns = 'http://www.w3.org/2000/svg';
  for (const side of ['left', 'right']) {
    const rail = document.createElementNS(ns, 'svg');
    rail.setAttribute('class', 'relay-rail rail-' + side);
    rail.setAttribute('viewBox', '0 0 24 360');
    rail.setAttribute('preserveAspectRatio', 'none');
    rail.setAttribute('aria-hidden', 'true');
    rail.setAttribute('focusable', 'false');
    for (const layer of ['trace', 'tail', 'head']) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', 'M5 -2 V58 L16 69 V128 L9 135 V211 L20 222 V288 L8 300 V362');
      path.setAttribute('class', 'relay-' + layer);
      path.setAttribute('pathLength', '100');
      rail.append(path);
    }
    document.body.append(rail);
  }
}
