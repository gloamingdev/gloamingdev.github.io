const clamp = (value: number) => Math.min(1, Math.max(0, value));
const fadeWidth = 0.24;
const subdivisions = 2;
const sparkleLight = [252, 246, 228];
const sparkleDark = [13, 16, 15];
const sparklePeriod = 1250;
const sparkleFrameInterval = 1000 / 30;

function cellNoise(row: number, column: number) {
  return ((row * 83 + column * 59 + row * column * 13) % 100) / 100;
}

function nextSeed(state: number) {
  return (Math.imul(1664525, state) + 1013904223) >>> 0;
}

function tintPixel({ data }: ImageData, offset: number, tint: number[]) {
  for (let channel = 0; channel < 3; channel++) {
    data[offset + channel] = 0.75 * data[offset + channel] + 0.25 * tint[channel];
  }
}

function preparePixels(
  grid: CanvasRenderingContext2D,
  backdrop: CanvasRenderingContext2D,
  output: HTMLCanvasElement,
  image: HTMLImageElement,
  artwork: HTMLElement,
) {
  const frame = artwork.getBoundingClientRect();
  const imageBox = image.getBoundingClientRect();
  const cellSize = frame.width < 520 ? 4 : 5;
  const columns = Math.ceil(frame.width / cellSize);
  const rows = Math.ceil(frame.height / cellSize);
  if (!columns || !rows || !image.naturalWidth) return;

  // Match the responsive image's crop, including its fixed scale.
  const scale = Math.max(imageBox.width / image.naturalWidth, imageBox.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const [x, y] = getComputedStyle(image).objectPosition.split(' ').map(Number.parseFloat);
  const left = imageBox.left - frame.left + (imageBox.width - width) * x / 100;
  const top = imageBox.top - frame.top + (imageBox.height - height) * y / 100;

  function drawArtwork(context: CanvasRenderingContext2D) {
    context.setTransform(context.canvas.width / frame.width, 0, 0, context.canvas.height / frame.height, 0, 0);
    context.drawImage(image, left, top, width, height);
  }

  function sample(sampleWidth: number, sampleHeight: number) {
    grid.canvas.width = sampleWidth;
    grid.canvas.height = sampleHeight;
    drawArtwork(grid);
    return grid.getImageData(0, 0, sampleWidth, sampleHeight);
  }

  const blocks = sample(columns, rows);
  const detail = sample(columns * subdivisions, rows * subdivisions);
  const pixels = grid.createImageData(detail.width, detail.height);

  // Bound the compositing work on large displays while keeping the grid in CSS pixels.
  const outputScale = Math.min(1, Math.sqrt(1920 * 1080 / (frame.width * frame.height)));
  output.width = Math.ceil(frame.width * outputScale);
  output.height = Math.ceil(frame.height * outputScale);
  // A smaller sample also softens the backdrop in browsers without canvas filters.
  const canBlur = 'filter' in backdrop;
  const sampleScale = canBlur ? 1 : 0.25;
  backdrop.canvas.width = Math.ceil(output.width * sampleScale);
  backdrop.canvas.height = Math.ceil(output.height * sampleScale);
  drawArtwork(backdrop);
  if (canBlur) {
    backdrop.filter = `blur(${2.6 * outputScale}px)`;
    drawArtwork(backdrop);
  }

  const thresholds = new Float32Array(columns * rows);
  const strengths = new Float32Array(columns * rows);
  const sparkleOffsets = new Float32Array(columns * rows);
  let sparkleSeed = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      const across = column / columns;
      const down = row / rows;
      const noise = cellNoise(row, column);
      strengths[index] = 255 * (0.45 + 0.55 * Math.max(across, down));
      sparkleSeed = nextSeed(sparkleSeed);
      sparkleOffsets[index] = sparkleSeed / 0x100000000;

      if (noise > 0.82) {
        const tint = noise > 0.93 ? [232, 198, 137] : [23, 29, 20];
        tintPixel(blocks, index * 4, tint);
        for (let subRow = 0; subRow < subdivisions; subRow++) {
          const offset = ((row * subdivisions + subRow) * detail.width + column * subdivisions) * 4;
          for (let subColumn = 0; subColumn < subdivisions; subColumn++) {
            tintPixel(detail, offset + subColumn * 4, tint);
          }
        }
      }
    }
  }

  return { blocks, detail, pixels, thresholds, strengths, sparkleOffsets, outputScale };
}

type PixelField = NonNullable<ReturnType<typeof preparePixels>>;

function shuffleThresholds(thresholds: Float32Array, seed: number) {
  // Reserve enough of the scroll for the last pixels to finish fading in.
  const lastIndex = thresholds.length - 1;
  const spacing = (1 - fadeWidth) / Math.max(1, lastIndex);
  for (let index = 0; index <= lastIndex; index++) {
    thresholds[index] = index * spacing;
  }

  // Seed the shuffle so resampling the same grid reproduces the reveal order.
  let state = seed;
  for (let index = lastIndex; index > 0; index--) {
    state = nextSeed(state);
    const swapIndex = Math.floor(state / 0x100000000 * (index + 1));
    const threshold = thresholds[index];
    thresholds[index] = thresholds[swapIndex];
    thresholds[swapIndex] = threshold;
  }
}

function renderBlocks(
  { blocks, detail, pixels, thresholds, strengths, sparkleOffsets }: PixelField,
  progress: number,
  sparkleCycle: number,
) {
  const phase = progress ** 0.82;

  for (let row = 0; row < blocks.height; row++) {
    for (let column = 0; column < blocks.width; column++) {
      const index = row * blocks.width + column;
      const blend = clamp((phase - thresholds[index]) / fadeWidth);
      const alpha = blend * (2 - blend) * strengths[index];

      // Short, staggered peaks keep the light and dark glints sparse.
      const cycle = sparkleCycle + sparkleOffsets[index];
      const wave = 1 - 4 * Math.abs(cycle - Math.floor(cycle) - 0.5);
      const squared = wave * wave;
      const sparkleWeight = 0.92 * Math.abs(wave) * squared * squared;
      const tint = wave >= 0 ? sparkleLight : sparkleDark;
      const artworkWeight = 1 - sparkleWeight;
      const detailWeight = (1 - progress) * artworkWeight;
      const blockWeight = progress * artworkWeight;
      const red = blocks.data[index * 4] * blockWeight + tint[0] * sparkleWeight;
      const green = blocks.data[index * 4 + 1] * blockWeight + tint[1] * sparkleWeight;
      const blue = blocks.data[index * 4 + 2] * blockWeight + tint[2] * sparkleWeight;

      // Keep the reveal mask in place while the finer cells merge into their parent color.
      for (let subRow = 0; subRow < subdivisions; subRow++) {
        let offset = ((row * subdivisions + subRow) * pixels.width + column * subdivisions) * 4;
        for (let subColumn = 0; subColumn < subdivisions; subColumn++, offset += 4) {
          pixels.data[offset] = red + detail.data[offset] * detailWeight;
          pixels.data[offset + 1] = green + detail.data[offset + 1] * detailWeight;
          pixels.data[offset + 2] = blue + detail.data[offset + 2] * detailWeight;
          pixels.data[offset + 3] = alpha;
        }
      }
    }
  }
}

function drawPixelGrid(context: CanvasRenderingContext2D, grid: HTMLCanvasElement, outputScale: number) {
  context.save();
  if ('filter' in context) {
    context.imageSmoothingEnabled = false;
    context.filter = `blur(${0.52 * outputScale}px)`;
  }
  context.drawImage(grid, 0, 0, context.canvas.width, context.canvas.height);
  context.restore();
}

function drawBlurMask(
  context: CanvasRenderingContext2D,
  grid: HTMLCanvasElement,
  backdrop: HTMLCanvasElement,
  outputScale: number,
) {
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  context.save();
  context.drawImage(backdrop, 0, 0, width, height);

  // The pixel alpha reveals the blurred artwork only where the mosaic is active.
  context.globalCompositeOperation = 'destination-in';
  drawPixelGrid(context, grid, outputScale);
  context.restore();
}

function attachScrollPixels(
  journey: HTMLElement,
  artwork: HTMLElement,
  image: HTMLImageElement,
  context: CanvasRenderingContext2D,
  blurMask: CanvasRenderingContext2D,
) {
  const grid = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const backdrop = document.createElement('canvas').getContext('2d');
  if (!grid || !backdrop) return;
  const pixelGrid = grid;
  const blurredArt = backdrop;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scroller = document.scrollingElement ?? document.documentElement;
  let field: ReturnType<typeof preparePixels>;
  let revealSeed: number | undefined;
  let lastProgress = -1;
  let frame: number | undefined;
  let nextSparkleFrame = 0;

  function paint(now: number) {
    frame = undefined;
    if (!field || reduceMotion.matches || document.hidden) return;

    const range = scroller.scrollHeight - scroller.clientHeight;
    const progress = range > 0 ? clamp(scroller.scrollTop / range) : 0;
    if (progress === 0) {
      revealSeed = undefined;
      if (lastProgress !== 0) {
        for (const layer of [context, blurMask]) layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
      }
      lastProgress = 0;
      return;
    }

    if (revealSeed === undefined) {
      revealSeed = Math.floor(Math.random() * 0x100000000);
      shuffleThresholds(field.thresholds, revealSeed);
      lastProgress = -1;
    }
    const progressChanged = progress !== lastProgress;
    if (progressChanged || now + 1 >= nextSparkleFrame) {
      renderBlocks(field, progress, now / sparklePeriod);
      pixelGrid.putImageData(field.pixels, 0, 0);
      if (progressChanged) drawBlurMask(blurMask, pixelGrid.canvas, blurredArt.canvas, field.outputScale);

      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
      drawPixelGrid(context, pixelGrid.canvas, field.outputScale);
      lastProgress = progress;
      nextSparkleFrame = now + sparkleFrameInterval;
    }
    schedulePaint();
  }

  function schedulePaint() {
    if (frame !== undefined || reduceMotion.matches || document.hidden) return;
    frame = requestAnimationFrame(paint);
  }

  function stopPaint() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }

  function refreshArtwork() {
    if (reduceMotion.matches) return;
    field = preparePixels(pixelGrid, blurredArt, context.canvas, image, artwork);
    if (!field) return;
    blurMask.canvas.width = context.canvas.width;
    blurMask.canvas.height = context.canvas.height;
    if (revealSeed !== undefined) shuffleThresholds(field.thresholds, revealSeed);
    lastProgress = -1;
    schedulePaint();
  }

  window.addEventListener('scroll', () => {
    if (scroller.scrollTop <= 0) revealSeed = undefined;
    schedulePaint();
  }, { passive: true });
  window.addEventListener('pageshow', schedulePaint);
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) stopPaint();
    else refreshArtwork();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPaint();
    else schedulePaint();
  });
  image.addEventListener('load', refreshArtwork);
  new ResizeObserver(refreshArtwork).observe(artwork);
  new ResizeObserver(schedulePaint).observe(journey);
}

const journey = document.querySelector<HTMLElement>('.journey');
const artwork = journey?.querySelector<HTMLElement>('.journey-art');
const image = artwork?.querySelector('img');
const context = artwork?.querySelector<HTMLCanvasElement>('.journey-art__pixels')?.getContext('2d');
const blurMask = artwork?.querySelector<HTMLCanvasElement>('.journey-art__pixel-blur')?.getContext('2d');

if (journey && artwork && image && context && blurMask) attachScrollPixels(journey, artwork, image, context, blurMask);
