import { CANVAS_REF_WIDTH, resolveCanvasFontCss, type EditableSlide } from "./types";

/**
 * Renderiza um slide editado diretamente em HTML5 Canvas (1080×1350 ou 1080×1920)
 * com escala matemática idêntica à prévia (`width / CANVAS_REF_WIDTH`) para
 * fidelidade 1:1 no celular e no desktop, iniciando o download imediato em PNG.
 */
export async function exportEditableSlideToPng(
  slide: EditableSlide,
  filename: string,
  aspect: "4:5" | "9:16" = "4:5",
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Segue normalmente caso o navegador não exponha FontFaceSet.ready.
    }
  }

  const width = 1080;
  const height = aspect === "9:16" ? 1920 : 1350;
  const scaleFactor = width / CANVAS_REF_WIDTH; // ~2.769x (exatamente proporcional à prévia)

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Fundo
  ctx.fillStyle = slide.backgroundColor || "#181331";
  ctx.fillRect(0, 0, width, height);

  // 2. Imagem de fundo com matemática idêntica ao CSS `object-cover` + translate + scale
  if (slide.image?.url) {
    try {
      const img = await loadImage(slide.image.url);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, slide.image.opacity / 100));

      const coverScale = Math.max(width / img.width, height / img.height);
      const userScale = slide.image.scale / 100;
      const drawW = img.width * coverScale * userScale;
      const drawH = img.height * coverScale * userScale;
      const offsetX = (width - drawW) / 2 + (slide.image.x / 100) * width;
      const offsetY = (height - drawH) / 2 + (slide.image.y / 100) * height;

      if (slide.image.borderRadius > 0) {
        roundRect(ctx, 0, 0, width, height, slide.image.borderRadius * scaleFactor);
        ctx.clip();
      }
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    } catch {
      // Se CORS impedir leitura da imagem externa, segue com fundo e texto.
    }
  }

  // 3. Overlay de contraste
  if (slide.overlayOpacity > 0) {
    ctx.fillStyle = `rgba(15, 11, 34, ${slide.overlayOpacity / 100})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 3.5. Camadas vetoriais (Agente de Design)
  for (const shape of slide.vectors ?? []) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, shape.opacity / 100));
    const sx = (shape.x / 100) * width;
    const sy = (shape.y / 100) * height;
    const sw = (shape.width / 100) * width;
    const sh = (shape.height / 100) * height;
    ctx.fillStyle = shape.color;
    ctx.strokeStyle = shape.color;

    if (shape.kind === "accent_bar") {
      roundRect(ctx, sx, sy, sw, Math.max(8, sh), 999);
      ctx.fill();
    } else if (shape.kind === "editorial_frame") {
      ctx.lineWidth = Math.round(2 * scaleFactor);
      roundRect(ctx, sx, sy, sw, sh, Math.round(8 * scaleFactor));
      ctx.stroke();
    } else if (shape.kind === "glow_orb") {
      const cx = sx + sw / 2;
      const cy = sy + sh / 2;
      const r = Math.max(sw, sh) / 2;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
      grad.addColorStop(0, shape.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape.kind === "corner_arc") {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(sx + sw * 0.8, sy + sh * 0.8, Math.min(sw, sh) * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx + sw * 0.8, sy + sh * 0.8, Math.min(sw, sh) * 0.44, 0, Math.PI * 2);
      ctx.stroke();
    } else if (shape.kind === "dot_grid") {
      for (let gx = 0; gx < 5; gx += 1) {
        for (let gy = 0; gy < 5; gy += 1) {
          ctx.beginPath();
          ctx.arc(sx + ((gx + 0.5) / 5) * sw, sy + ((gy + 0.5) / 5) * sh, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (shape.kind === "diagonal_band") {
      ctx.beginPath();
      ctx.moveTo(sx, sy + sh * 0.35);
      ctx.lineTo(sx + sw, sy);
      ctx.lineTo(sx + sw, sy + sh);
      ctx.lineTo(sx, sy + sh);
      ctx.closePath();
      ctx.fill();
    } else if (shape.kind === "quote_mark") {
      ctx.font = `800 ${Math.round(sh * 1.1)}px Georgia, serif`;
      ctx.textBaseline = "top";
      ctx.fillText("“", sx, sy);
    }
    ctx.restore();
  }

  // 3.8. Logomarca real da marca — enquadrada com object-contain e limites seguros
  if (slide.logo?.url) {
    try {
      const logoImg = await loadImage(slide.logo.url);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, slide.logo.opacity / 100));

      const boxW = Math.round((slide.logo.width / 100) * width);
      const boxH = Math.round(height * 0.105);
      const fitScale = Math.min(boxW / logoImg.width, boxH / logoImg.height);
      const drawW = Math.round(logoImg.width * fitScale);
      const drawH = Math.round(logoImg.height * fitScale);

      const safeX = Math.max(2, Math.min(96 - slide.logo.width, slide.logo.x));
      const safeY = Math.max(2, Math.min(87, slide.logo.y));
      const rawLx = (safeX / 100) * width;
      const rawLy = (safeY / 100) * height + (boxH - drawH) / 2;

      const lx = Math.max(24, Math.min(width - drawW - 24, rawLx));
      const ly = Math.max(24, Math.min(height - drawH - 24, rawLy));

      ctx.drawImage(logoImg, lx, ly, drawW, drawH);
      ctx.restore();
    } catch {
      // Se CORS bloquear a logo, continua normalmente.
    }
  }

  // 4. Blocos de texto com escala 1:1 idêntica à prévia
  for (const block of slide.blocks) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, block.opacity / 100));

    const bx = (block.x / 100) * width;
    const by = (block.y / 100) * height;
    const bw = (block.width / 100) * width;
    const fontSize = Math.round(block.fontSize * scaleFactor);
    const lineHeightPx = Math.round(fontSize * block.lineHeight);
    const hasBox = Boolean(block.backgroundColor) || block.borderWidth > 0;
    const padX = Math.round((hasBox ? 12 : 4) * scaleFactor);
    const padY = Math.round((hasBox ? 8 : 2) * scaleFactor);

    ctx.font = `${block.fontWeight} ${fontSize}px ${resolveCanvasFontCss(block.fontFamily)}`;
    if ("letterSpacing" in ctx && block.letterSpacing !== 0) {
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing =
        `${(block.letterSpacing * scaleFactor).toFixed(2)}px`;
    }

    const cleanText = block.text.replace(/==(.+?)==/g, "$1");
    const lines = wrapText(ctx, cleanText, Math.max(80, bw - padX * 2));
    const totalTextH = lines.length * lineHeightPx;
    const boxH =
      block.height > 0
        ? Math.max((block.height / 100) * height, totalTextH + padY * 2)
        : totalTextH + padY * 2;

    if (block.backgroundColor) {
      ctx.fillStyle = block.backgroundColor;
      roundRect(ctx, bx, by, bw, boxH, block.borderRadius * scaleFactor);
      ctx.fill();
    }
    if (block.borderWidth > 0) {
      ctx.strokeStyle = block.borderColor || "#FFFFFF";
      ctx.lineWidth = Math.max(2, block.borderWidth * scaleFactor);
      roundRect(ctx, bx, by, bw, boxH, block.borderRadius * scaleFactor);
      ctx.stroke();
    }

    if (block.shadowIntensity > 0) {
      ctx.shadowColor = `rgba(0, 0, 0, ${block.shadowIntensity / 100})`;
      ctx.shadowOffsetX = block.shadowX * scaleFactor;
      ctx.shadowOffsetY = block.shadowY * scaleFactor;
      ctx.shadowBlur = block.shadowBlur * scaleFactor;
    }

    ctx.fillStyle = block.color;
    ctx.textBaseline = "top";
    ctx.textAlign = block.align;

    const textAnchorX =
      block.align === "center"
        ? bx + bw / 2
        : block.align === "right"
          ? bx + bw - padX
          : bx + padX;

    lines.forEach((line, i) => {
      ctx.fillText(line, textAnchorX, by + padY + i * lineHeightPx);
    });
    ctx.restore();
  }

  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

/**
 * Converte e baixa todos os slides editados em PNG de alta definição,
 * um a um, sem depender de arquivo compactado (.ZIP).
 */
export async function exportAllEditableSlidesToPng(
  slides: EditableSlide[],
  aspect: "4:5" | "9:16" = "4:5",
): Promise<void> {
  for (let i = 0; i < slides.length; i += 1) {
    const slide = slides[i];
    if (!slide) continue;
    await exportEditableSlideToPng(
      slide,
      `kitefy-slide-${String(i + 1).padStart(2, "0")}.png`,
      aspect,
    );
    if (i < slides.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 260));
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split("\n");
  const result: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        result.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) result.push(current);
  }
  return result.length > 0 ? result : [""];
}

function roundRect(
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
