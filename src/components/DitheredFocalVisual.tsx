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

    const cols = Math.max(320, Math.min(960, size.width));
    const rows = Math.max(340, Math.min(960, size.height));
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

    const out = ctx.createImageData(cols, rows);
    const dst = out.data;

    const cBlue = [21, 101, 180];
    const cGreen = [104, 159, 56];

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const alpha = pixels[i + 3];

        if (alpha < 24) {
          dst[i] = 0;
          dst[i + 1] = 0;
          dst[i + 2] = 0;
          dst[i + 3] = 0;
          continue;
        }

        const rawLum = (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]) / 255;
        const lum = Math.min(1, Math.pow(rawLum, 0.74) * 1.26);
        const halftone = (Math.sin((x + y) * 1.15) * Math.cos((x - y) * 1.15) + 1) * 0.5;

        const isGreen = lum > 0.46 + (halftone - 0.5) * 0.14;
        const rgb = isGreen ? cGreen : cBlue;

        dst[i] = rgb[0];
        dst[i + 1] = rgb[1];
        dst[i + 2] = rgb[2];
        dst[i + 3] = alpha;
      }
    }

    ctx.clearRect(0, 0, cols, rows);
    ctx.putImageData(out, 0, 0);
  }, [size]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none relative h-full min-h-[460px] w-full select-none"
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
      <canvas ref={canvasRef} className="-mb-[1px] h-full w-full object-contain object-right-bottom"
        aria-label="Legacy MUN Society focal graphic"
      />
    </div>
  );
}