import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { Vibrant } from 'node-vibrant/node';
import sharp from 'sharp';

export interface PaletteResult {
  color: string;
  foregroundColor: string;
}

export const DEFAULT_PALETTE: PaletteResult = {
  color: 'var(--color-foreground)',
  foregroundColor: 'var(--color-background)',
};

const REMOTE_IMAGE_TIMEOUT_MS = 4000;

const publicDir = path.resolve(process.cwd(), 'public');

const palettes = new Map<string, Promise<PaletteResult>>();

const isRemote = (src: string): boolean => /^https?:\/\//i.test(src);

const fetchRemoteImage = async (src: string): Promise<Buffer> => {
  const response = await fetch(src, { signal: AbortSignal.timeout(REMOTE_IMAGE_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${src}: ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
};

const loadImage = (src: string): Promise<Buffer> => {
  if (isRemote(src)) {
    return fetchRemoteImage(src);
  }
  if (src.startsWith('/')) {
    return readFile(path.join(publicDir, src));
  }
  return Promise.reject(new Error(`Unsupported image source: ${src}`));
};

const extractPalette = async (src: string): Promise<PaletteResult> => {
  try {
    const png = await sharp(await loadImage(src))
      .png()
      .toBuffer();
    const { Vibrant: swatch } = await Vibrant.from(png).getPalette();
    return swatch ? { color: swatch.hex, foregroundColor: swatch.bodyTextColor } : DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
};

export const getImagePalette = (src: string): Promise<PaletteResult> => {
  const cached = palettes.get(src);
  if (cached) {
    return cached;
  }
  const palette = extractPalette(src);
  palettes.set(src, palette);
  return palette;
};
