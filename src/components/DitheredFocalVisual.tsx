"use client";

import { useEffect, useRef, useState } from "react";

type Bounds = { x: number; y: number; w: number; h: number };

export function DitheredFocalVisual({ src = "/focal.png" }: { src?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const boundsRef = useRef<Bounds | null>(null);
  const [size, setSize] = useState({ width: 720, height: 760 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Intermediate resolution: crisp without becoming tiny photographic dust
    const scaleFactor = 1.25;
    const cols = Math.max(320, Math.min(1300, Math.round(size.width * scaleFactor)));
    const rows = Math.max(340, Math.min(1300, Math.round(size.height * scaleFactor)));
    canvas.width = cols;
    canvas.height = rows;

    const sw = img.naturalWidth;
    const sh = img.naturalHeight;

    if (!boundsRef.current) {
      const probe = document.createElement("canvas");
      probe.width = sw;
      probe.height = sh;
      const pctx = probe.getContext("2d");
      if (pctx) {
        pctx.drawImage(img, 0, 0);
        const data = pctx.getImageData(0, 0, sw, sh).data;
        let minX = sw;
        let minY = sh;
        let maxX = 0;
        let maxY = 0;

        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const a = data[(y * sw + x) * 4 + 3];
            if (a > 20) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX > minX && maxY > minY) {
          boundsRef.current = {
            x: minX,
            y: minY,
            w: maxX - minX + 1,
            h: maxY - minY + 1,
          };
        } else {
          boundsRef.current = { x: 0, y: 0, w: sw, h: sh };
        }
      }
    }

    const b = boundsRef.current ?? { x: 0, y: 0, w: sw, h: sh };

    // Fill almost the entire width and height of the expanded stage without clipping
    const padX = cols * 0.015;
    const padTop = rows * 0.015;
    const scale = Math.min((cols - padX) / b.w, (rows - padTop) / b.h);
    const dw = b.w * scale;
    const dh = b.h * scale;
    const dx = cols - dw;
    const dy = rows - dh + 2;

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = cols;
    tempCanvas.height = rows;
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) return;

    tempCtx.imageSmoothingEnabled = true;
    tempCtx.imageSmoothingQuality = "high";
    tempCtx.clearRect(0, 0, cols, rows);
    tempCtx.drawImage(img, b.x, b.y, b.w, b.h, dx, dy, dw, dh);
    const pixels = tempCtx.getImageData(0, 0, cols, rows).data;

    // Build luminance buffer with balanced contrast & light edge clarity
    const lumBuf = new Float32Array(cols * rows);
    for (let i = 0, p = 0; i < lumBuf.length; i++, p += 4) {
      if (pixels[p + 3] < 24) {
        lumBuf[i] = -1;
        continue;
      }
      const rawLum = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
      lumBuf[i] = Math.min(1, Math.max(0, Math.pow(rawLum, 0.85) * 1.12));
    }

    // Gentle sharpening (0.25 instead of 0.45) to keep forms crisp without harshness
    const workBuf = new Float32Array(lumBuf);
    const sharpenAmount = 0.25;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const idx = y * cols + x;
        const c = lumBuf[idx];
        if (c < 0) continue;
        const n = lumBuf[idx - cols] >= 0 ? lumBuf[idx - cols] : c;
        const s = lumBuf[idx + cols] >= 0 ? lumBuf[idx + cols] : c;
        const w = lumBuf[idx - 1] >= 0 ? lumBuf[idx - 1] : c;
        const e = lumBuf[idx + 1] >= 0 ? lumBuf[idx + 1] : c;
        const edge = c * 4 - (n + s + w + e);
        workBuf[idx] = Math.min(1, Math.max(0, c + edge * sharpenAmount));
      }
    }

    // Atkinson dithering: classic editorial print look—crisp edges, clean highlights/shadows, medium grain
    const out = ctx.createImageData(cols, rows);
    const dst = out.data;
    const cBlue = [21, 101, 180];
    const cGreen = [104, 159, 56];

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const p = idx * 4;
        const alpha = pixels[p + 3];

        if (alpha < 24 || workBuf[idx] < 0) {
          dst[p + 3] = 0;
          continue;
        }

        const oldVal = workBuf[idx];
        const newVal = oldVal >= 0.5 ? 1 : 0;
        const err = (oldVal - newVal) / 8; // Atkinson diffuses 6/8 (75%) of error

        const rgb = newVal === 1 ? cGreen : cBlue;
        dst[p] = rgb[0];
        dst[p + 1] = rgb[1];
        dst[p + 2] = rgb[2];
        dst[p + 3] = alpha;

        if (x + 1 < cols && workBuf[idx + 1] >= 0) workBuf[idx + 1] += err;
        if (x + 2 < cols && workBuf[idx + 2] >= 0) workBuf[idx + 2] += err;
        if (y + 1 < rows) {
          if (x - 1 >= 0 && workBuf[idx + cols - 1] >= 0) workBuf[idx + cols - 1] += err;
          if (workBuf[idx + cols] >= 0) workBuf[idx + cols] += err;
          if (x + 1 < cols && workBuf[idx + cols + 1] >= 0) workBuf[idx + cols + 1] += err;
        }
        if (y + 2 < rows && workBuf[idx + cols * 2] >= 0) {
          workBuf[idx + cols * 2] += err;
        }
      }
    }

    ctx.clearRect(0, 0, cols, rows);
    ctx.putImageData(out, 0, 0);
  }, [size]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none relative h-full min-h-[18rem] w-full select-none"
    >
      <img
        ref={imgRef}
        src={src}
        alt=""
        aria-hidden="true"
        className="hidden"
        onLoad={() => {
          boundsRef.current = null;
          const el = containerRef.current;
          if (el) {
            const rect = el.getBoundingClientRect();
            setSize({
              width: Math.max(320, Math.round(rect.width || 720)),
              height: Math.max(340, Math.round(rect.height || 760)),
            });
          }
        }}
      />
      <canvas
        ref={canvasRef}
        className="-mb-[1px] h-full w-full object-contain object-right-bottom"
        aria-label="Legacy MUN Society focal graphic"
      />
    </div>
  );
}
