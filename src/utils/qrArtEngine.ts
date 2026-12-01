import QRCode from "qrcode";

export type QrMode = "standard" | "art";
export type DotShape = "circle" | "rounded" | "square" | "diamond";
export type EyeShape = "square" | "rounded" | "circle";

export interface QrRenderOptions {
  text: string;
  mode: QrMode;
  size: number;
  // Standard colors
  fgColor: string;
  bgColor: string;
  // Art Blend controls
  image: HTMLImageElement | null;
  imgZoom: number; // 0.5 - 2.5
  imgOffsetX: number; // -100 to 100 (%)
  imgOffsetY: number; // -100 to 100 (%)
  imgRotate: number; // -180 to 180 (deg)
  brightness: number; // 50 - 150 (%)
  contrast: number; // 50 - 150 (%)
  highlights: number; // -50 to 50
  saturation: number; // 0 - 200 (%)
  bgOverlay: number; // 0 - 60 (% dark/light tint)
  // Matrix styling
  dotScale: number; // 0.25 - 0.95
  dotShape: DotShape;
  eyeShape: EyeShape;
  darkOpacity: number; // 0.4 - 1.0
  lightOpacity: number; // 0.2 - 1.0
  adaptiveTint: boolean; // Blend dot colors subtly with underlying image pixels
}

function isFinderPattern(row: number, col: number, count: number): boolean {
  // Top-left 7x7
  if (row < 7 && col < 7) return true;
  // Top-right 7x7
  if (row < 7 && col >= count - 7) return true;
  // Bottom-left 7x7
  if (row >= count - 7 && col < 7) return true;
  return false;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawModule(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  shape: DotShape,
) {
  const half = size / 2;
  ctx.beginPath();
  if (shape === "circle") {
    ctx.arc(cx, cy, half, 0, Math.PI * 2);
  } else if (shape === "rounded") {
    drawRoundedRect(ctx, cx - half, cy - half, size, size, size * 0.3);
  } else if (shape === "diamond") {
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half, cy);
    ctx.lineTo(cx, cy + half);
    ctx.lineTo(cx - half, cy);
    ctx.closePath();
  } else {
    ctx.rect(cx - half, cy - half, size, size);
  }
  ctx.fill();
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  cellSize: number,
  eyeShape: EyeShape,
  darkColor: string,
  lightColor: string,
) {
  const outerSize = cellSize * 7;
  const midSize = cellSize * 5;
  const innerSize = cellSize * 3;

  // Quiet backing plate for reliable camera lock
  ctx.fillStyle = lightColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(
      startX + outerSize / 2,
      startY + outerSize / 2,
      outerSize / 2 + cellSize * 0.25,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  } else {
    const pad = cellSize * 0.2;
    drawRoundedRect(
      ctx,
      startX - pad,
      startY - pad,
      outerSize + pad * 2,
      outerSize + pad * 2,
      eyeShape === "rounded" ? cellSize * 1.4 : 0,
    );
    ctx.fill();
  }

  // Outer 7x7 ring
  ctx.fillStyle = darkColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(
      startX + outerSize / 2,
      startY + outerSize / 2,
      outerSize / 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  } else {
    drawRoundedRect(
      ctx,
      startX,
      startY,
      outerSize,
      outerSize,
      eyeShape === "rounded" ? cellSize * 1.2 : 0,
    );
    ctx.fill();
  }

  // Middle 5x5 cutout
  ctx.fillStyle = lightColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(
      startX + outerSize / 2,
      startY + outerSize / 2,
      midSize / 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  } else {
    drawRoundedRect(
      ctx,
      startX + cellSize,
      startY + cellSize,
      midSize,
      midSize,
      eyeShape === "rounded" ? cellSize * 0.8 : 0,
    );
    ctx.fill();
  }

  // Inner 3x3 core
  ctx.fillStyle = darkColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(
      startX + outerSize / 2,
      startY + outerSize / 2,
      innerSize / 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  } else {
    drawRoundedRect(
      ctx,
      startX + cellSize * 2,
      startY + cellSize * 2,
      innerSize,
      innerSize,
      eyeShape === "rounded" ? cellSize * 0.5 : 0,
    );
    ctx.fill();
  }
}

export function renderQrToCanvas(
  canvas: HTMLCanvasElement,
  opts: QrRenderOptions,
): { moduleCount: number } {
  const payload = opts.text.trim() || "https://yogip45.github.io";
  const qr = QRCode.create(payload, { errorCorrectionLevel: "H" });
  const moduleCount = qr.modules.size;
  const data = qr.modules.data;

  const size = opts.size;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { moduleCount };

  const marginModules = 2;
  const totalModules = moduleCount + marginModules * 2;
  const cellSize = size / totalModules;
  const offset = marginModules * cellSize;

  ctx.clearRect(0, 0, size, size);

  // 1. Background Layer
  if (opts.mode === "art" && opts.image) {
    ctx.save();
    ctx.fillStyle = "#181413";
    ctx.fillRect(0, 0, size, size);

    // Apply CSS-like tone filters + highlight curve approximation
    const highlightBoost = opts.highlights * 0.45;
    const effectiveBrightness = Math.max(20, opts.brightness + highlightBoost);
    const effectiveContrast = Math.max(
      30,
      opts.contrast + Math.abs(opts.highlights) * 0.15,
    );

    ctx.filter = `brightness(${effectiveBrightness}%) contrast(${effectiveContrast}%) saturate(${opts.saturation}%)`;

    const img = opts.image;
    const baseScale = Math.max(size / img.width, size / img.height);
    const drawW = img.width * baseScale * opts.imgZoom;
    const drawH = img.height * baseScale * opts.imgZoom;

    const shiftX = (opts.imgOffsetX / 100) * (size * 0.5);
    const shiftY = (opts.imgOffsetY / 100) * (size * 0.5);

    ctx.translate(size / 2 + shiftX, size / 2 + shiftY);
    ctx.rotate((opts.imgRotate * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Optional subtle contrast overlay for busy photos
    if (opts.bgOverlay !== 0) {
      ctx.fillStyle =
        opts.bgOverlay > 0
          ? `rgba(255, 255, 255, ${opts.bgOverlay / 100})`
          : `rgba(18, 14, 13, ${Math.abs(opts.bgOverlay) / 100})`;
      ctx.fillRect(0, 0, size, size);
    }
  } else {
    ctx.fillStyle = opts.bgColor;
    ctx.fillRect(0, 0, size, size);
  }

  // Sample underlying image pixels if adaptive tint is active
  let sampledPixels: Uint8ClampedArray | null = null;
  if (opts.mode === "art" && opts.image && opts.adaptiveTint) {
    sampledPixels = ctx.getImageData(0, 0, size, size).data;
  }

  // 2. Render Data Modules
  const effectiveScale =
    opts.mode === "art" ? opts.dotScale : Math.max(0.75, opts.dotScale);
  const dotDiameter = cellSize * effectiveScale;

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (isFinderPattern(row, col, moduleCount)) continue;

      const isDark = Boolean(data[row * moduleCount + col]);
      const cx = offset + (col + 0.5) * cellSize;
      const cy = offset + (row + 0.5) * cellSize;

      if (opts.mode === "art" && opts.image) {
        if (sampledPixels) {
          const px = Math.min(size - 1, Math.max(0, Math.floor(cx)));
          const py = Math.min(size - 1, Math.max(0, Math.floor(cy)));
          const idx = (py * size + px) * 4;
          const r = sampledPixels[idx];
          const g = sampledPixels[idx + 1];
          const b = sampledPixels[idx + 2];

          if (isDark) {
            // Deepen sampled color for high luminance contrast while preserving hue
            ctx.fillStyle = `rgba(${Math.round(r * 0.22)}, ${Math.round(g * 0.22)}, ${Math.round(b * 0.22)}, ${opts.darkOpacity})`;
          } else {
            // Brighten sampled color for light modules
            ctx.fillStyle = `rgba(${Math.min(255, Math.round(r * 0.35 + 175))}, ${Math.min(255, Math.round(g * 0.35 + 175))}, ${Math.min(255, Math.round(b * 0.35 + 175))}, ${opts.lightOpacity})`;
          }
        } else {
          ctx.fillStyle = isDark
            ? `rgba(18, 14, 13, ${opts.darkOpacity})`
            : `rgba(255, 252, 249, ${opts.lightOpacity})`;
        }
        drawModule(ctx, cx, cy, dotDiameter, opts.dotShape);
      } else {
        if (!isDark) continue;
        ctx.fillStyle = opts.fgColor;
        drawModule(ctx, cx, cy, dotDiameter, opts.dotShape);
      }
    }
  }

  // 3. Render 3 Finder Eyes (High-Contrast Anchor Points)
  const eyeDark = opts.mode === "art" && opts.image ? "#181413" : opts.fgColor;
  const eyeLight =
    opts.mode === "art" && opts.image
      ? "rgba(255, 252, 249, 0.92)"
      : opts.bgColor;

  drawFinderEye(
    ctx,
    offset,
    offset,
    cellSize,
    opts.eyeShape,
    eyeDark,
    eyeLight,
  );
  drawFinderEye(
    ctx,
    offset + (moduleCount - 7) * cellSize,
    offset,
    cellSize,
    opts.eyeShape,
    eyeDark,
    eyeLight,
  );
  drawFinderEye(
    ctx,
    offset,
    offset + (moduleCount - 7) * cellSize,
    cellSize,
    opts.eyeShape,
    eyeDark,
    eyeLight,
  );

  return { moduleCount };
}
