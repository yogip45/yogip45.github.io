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
  // Center Logo
  logoImage: HTMLImageElement | null;
  logoScale: number; // 0.12 - 0.24
  // Art Blend controls
  image: HTMLImageElement | null;
  imgZoom: number;
  imgOffsetX: number;
  imgOffsetY: number;
  imgRotate: number;
  brightness: number;
  contrast: number;
  highlights: number;
  saturation: number;
  bgOverlay: number;
  // Matrix styling
  dotScale: number;
  dotShape: DotShape;
  eyeShape: EyeShape;
  darkOpacity: number;
  lightOpacity: number;
  adaptiveTint: boolean;
}

export interface QrRenderResult {
  moduleCount: number;
  scanStatus: "optimal" | "warning" | "danger";
  scanMessage: string;
}

function isFinderPattern(row: number, col: number, count: number): boolean {
  if (row < 7 && col < 7) return true;
  if (row < 7 && col >= count - 7) return true;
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

  ctx.fillStyle = darkColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(startX + outerSize / 2, startY + outerSize / 2, outerSize / 2, 0, Math.PI * 2);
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

  ctx.fillStyle = lightColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(startX + outerSize / 2, startY + outerSize / 2, midSize / 2, 0, Math.PI * 2);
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

  ctx.fillStyle = darkColor;
  if (eyeShape === "circle") {
    ctx.beginPath();
    ctx.arc(startX + outerSize / 2, startY + outerSize / 2, innerSize / 2, 0, Math.PI * 2);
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

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function evaluateScanability(opts: QrRenderOptions): {
  scanStatus: "optimal" | "warning" | "danger";
  scanMessage: string;
} {
  if (opts.mode === "standard") {
    const fgLum = hexLuminance(opts.fgColor);
    const bgLum = hexLuminance(opts.bgColor);
    const diff = Math.abs(bgLum - fgLum);
    if (diff < 0.28 || fgLum > bgLum) {
      return {
        scanStatus: "danger",
        scanMessage: "LOW CONTRAST // INVERTED OR FAINT",
      };
    }
    return { scanStatus: "optimal", scanMessage: "OPTIMAL LOCK" };
  }

  // Art Blend risk evaluation
  if (opts.darkOpacity < 0.52 || opts.dotScale < 0.28) {
    return {
      scanStatus: "danger",
      scanMessage: "RISK SCAN FAIL // BOOST OPACITY/SCALE",
    };
  }
  if (
    opts.darkOpacity < 0.72 ||
    opts.dotScale < 0.34 ||
    opts.brightness > 138 ||
    opts.brightness < 65
  ) {
    return {
      scanStatus: "warning",
      scanMessage: "MODERATE CONTRAST // TEST SCAN",
    };
  }
  return { scanStatus: "optimal", scanMessage: "ECC-H LOCK READY" };
}

export function renderQrToCanvas(canvas: HTMLCanvasElement, opts: QrRenderOptions): QrRenderResult {
  const payload = opts.text.trim() || "https://yogip45.github.io";
  const qr = QRCode.create(payload, { errorCorrectionLevel: "H" });
  const moduleCount = qr.modules.size;
  const data = qr.modules.data;

  const size = opts.size;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return { moduleCount, scanStatus: "optimal", scanMessage: "ECC-H" };
  }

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

    const highlightBoost = opts.highlights * 0.45;
    const effectiveBrightness = Math.max(20, opts.brightness + highlightBoost);
    const effectiveContrast = Math.max(30, opts.contrast + Math.abs(opts.highlights) * 0.15);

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

  let sampledPixels: Uint8ClampedArray | null = null;
  if (opts.mode === "art" && opts.image && opts.adaptiveTint) {
    sampledPixels = ctx.getImageData(0, 0, size, size).data;
  }

  // Center Logo Safe Zone (skip modules directly behind the center emblem)
  const hasLogo = Boolean(opts.logoImage);
  const logoBoxSize = size * opts.logoScale;
  const logoHalf = logoBoxSize / 2 + cellSize * 0.45;
  const centerCoord = size / 2;

  // 2. Data Modules
  const effectiveScale = opts.mode === "art" ? opts.dotScale : Math.max(0.75, opts.dotScale);
  const dotDiameter = cellSize * effectiveScale;

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (isFinderPattern(row, col, moduleCount)) continue;

      const isDark = Boolean(data[row * moduleCount + col]);
      const cx = offset + (col + 0.5) * cellSize;
      const cy = offset + (row + 0.5) * cellSize;

      if (
        hasLogo &&
        Math.abs(cx - centerCoord) < logoHalf &&
        Math.abs(cy - centerCoord) < logoHalf
      ) {
        continue;
      }

      if (opts.mode === "art" && opts.image) {
        if (sampledPixels) {
          const px = Math.min(size - 1, Math.max(0, Math.floor(cx)));
          const py = Math.min(size - 1, Math.max(0, Math.floor(cy)));
          const idx = (py * size + px) * 4;
          const r = sampledPixels[idx];
          const g = sampledPixels[idx + 1];
          const b = sampledPixels[idx + 2];

          if (isDark) {
            ctx.fillStyle = `rgba(${Math.round(r * 0.22)}, ${Math.round(g * 0.22)}, ${Math.round(b * 0.22)}, ${opts.darkOpacity})`;
          } else {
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

  // 3. Finder Eyes
  const eyeDark = opts.mode === "art" && opts.image ? "#181413" : opts.fgColor;
  const eyeLight = opts.mode === "art" && opts.image ? "rgba(255, 252, 249, 0.92)" : opts.bgColor;

  drawFinderEye(ctx, offset, offset, cellSize, opts.eyeShape, eyeDark, eyeLight);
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

  // 4. Center Logo / Emblem Overlay
  if (opts.logoImage) {
    const pad = cellSize * 0.45;
    const badgeSize = logoBoxSize + pad * 2;
    const badgeX = centerCoord - badgeSize / 2;
    const badgeY = centerCoord - badgeSize / 2;

    ctx.save();
    ctx.fillStyle = opts.mode === "standard" ? opts.bgColor : "#faf6f2";
    drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, badgeSize * 0.22);
    ctx.fill();

    ctx.strokeStyle = opts.mode === "standard" ? opts.fgColor : "#d47633";
    ctx.lineWidth = Math.max(2, cellSize * 0.16);
    ctx.stroke();

    // Clip & draw logo image inside badge
    drawRoundedRect(
      ctx,
      centerCoord - logoBoxSize / 2,
      centerCoord - logoBoxSize / 2,
      logoBoxSize,
      logoBoxSize,
      logoBoxSize * 0.16,
    );
    ctx.clip();
    ctx.drawImage(
      opts.logoImage,
      centerCoord - logoBoxSize / 2,
      centerCoord - logoBoxSize / 2,
      logoBoxSize,
      logoBoxSize,
    );
    ctx.restore();
  }

  const status = evaluateScanability(opts);
  return { moduleCount, ...status };
}

// Pure Vector SVG Generator (Standard Mode)
export function generateQrSvg(opts: QrRenderOptions): string {
  const payload = opts.text.trim() || "https://yogip45.github.io";
  const qr = QRCode.create(payload, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const data = qr.modules.data;

  const margin = 2;
  const total = count + margin * 2;
  const scale = Math.max(0.75, opts.dotScale);
  const elements: string[] = [];

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (isFinderPattern(r, c, count)) continue;
      if (!data[r * count + c]) continue;

      const x = margin + c + (1 - scale) / 2;
      const y = margin + r + (1 - scale) / 2;
      const cx = margin + c + 0.5;
      const cy = margin + r + 0.5;

      if (opts.dotShape === "circle") {
        elements.push(
          `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${(scale / 2).toFixed(3)}" fill="${opts.fgColor}" />`,
        );
      } else if (opts.dotShape === "diamond") {
        const h = scale / 2;
        elements.push(
          `<polygon points="${cx},${cy - h} ${cx + h},${cy} ${cx},${cy + h} ${cx - h},${cy}" fill="${opts.fgColor}" />`,
        );
      } else {
        const rx = opts.dotShape === "rounded" ? (scale * 0.3).toFixed(3) : "0";
        elements.push(
          `<rect x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${scale.toFixed(3)}" height="${scale.toFixed(3)}" rx="${rx}" fill="${opts.fgColor}" />`,
        );
      }
    }
  }

  // 3 Finder Eyes in Vector
  const eyeCoords = [
    [margin, margin],
    [margin + count - 7, margin],
    [margin, margin + count - 7],
  ];

  for (const [ex, ey] of eyeCoords) {
    if (opts.eyeShape === "circle") {
      const ecx = ex + 3.5;
      const ecy = ey + 3.5;
      elements.push(`<circle cx="${ecx}" cy="${ecy}" r="3.5" fill="${opts.fgColor}" />`);
      elements.push(`<circle cx="${ecx}" cy="${ecy}" r="2.5" fill="${opts.bgColor}" />`);
      elements.push(`<circle cx="${ecx}" cy="${ecy}" r="1.5" fill="${opts.fgColor}" />`);
    } else {
      const r1 = opts.eyeShape === "rounded" ? "1.2" : "0";
      const r2 = opts.eyeShape === "rounded" ? "0.8" : "0";
      const r3 = opts.eyeShape === "rounded" ? "0.5" : "0";
      elements.push(
        `<rect x="${ex}" y="${ey}" width="7" height="7" rx="${r1}" fill="${opts.fgColor}" />`,
      );
      elements.push(
        `<rect x="${ex + 1}" y="${ey + 1}" width="5" height="5" rx="${r2}" fill="${opts.bgColor}" />`,
      );
      elements.push(
        `<rect x="${ex + 2}" y="${ey + 2}" width="3" height="3" rx="${r3}" fill="${opts.fgColor}" />`,
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1024" height="1024" shape-rendering="geometricPrecision">
  <rect width="${total}" height="${total}" fill="${opts.bgColor}" />
  ${elements.join("\n  ")}
</svg>`;
}
