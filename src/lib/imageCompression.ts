export const MAX_COMPRESSED_BYTES = 20 * 1024; // 20 KB

export interface CompressionResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  mimeType: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode compressed image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to encode compressed image.'));
    reader.readAsDataURL(blob);
  });
}

async function detectPreferredMimeType(): Promise<string> {
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 1;
  probeCanvas.height = 1;
  const webpProbe = await canvasToBlob(probeCanvas, 'image/webp', 0.5);
  return webpProbe && webpProbe.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
}

/**
 * Compresses any canvas or image source so the encoded file size is <= maxBytes (default 20 KB).
 */
export async function compressDrawableToTargetSize(
  source: HTMLImageElement | HTMLCanvasElement,
  originalBytes: number,
  maxBytes: number = MAX_COMPRESSED_BYTES
): Promise<CompressionResult> {
  const sourceW = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const sourceH = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image compression is not supported in this browser.');
  }

  const mimeType = await detectPreferredMimeType();
  const maxDimensions = [960, 800, 640, 520, 420, 340, 280, 220, 160];
  let bestBlob: Blob | null = null;
  let bestWidth = sourceW;
  let bestHeight = sourceH;

  for (const maxDim of maxDimensions) {
    const scale = Math.min(1, maxDim / Math.max(sourceW, sourceH));
    const targetW = Math.max(1, Math.round(sourceW * scale));
    const targetH = Math.max(1, Math.round(sourceH * scale));

    canvas.width = targetW;
    canvas.height = targetH;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(source, 0, 0, targetW, targetH);

    let low = 0.12;
    let high = 0.86;
    let localBest: Blob | null = null;

    const minBlob = await canvasToBlob(canvas, mimeType, low);
    if (!minBlob) continue;

    if (minBlob.size > maxBytes) {
      bestBlob = minBlob;
      bestWidth = targetW;
      bestHeight = targetH;
      continue;
    }

    localBest = minBlob;
    for (let step = 0; step < 6; step++) {
      const mid = (low + high) / 2;
      const candidate = await canvasToBlob(canvas, mimeType, mid);
      if (!candidate) break;
      if (candidate.size <= maxBytes) {
        localBest = candidate;
        low = mid;
      } else {
        high = mid;
      }
    }

    bestBlob = localBest;
    bestWidth = targetW;
    bestHeight = targetH;
    break;
  }

  if (bestBlob && bestBlob.size > maxBytes) {
    let w = Math.max(64, Math.round(bestWidth * 0.7));
    let h = Math.max(64, Math.round(bestHeight * 0.7));
    for (let i = 0; i < 4 && bestBlob.size > maxBytes; i++) {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
      const fallbackBlob = await canvasToBlob(canvas, mimeType, 0.1);
      if (fallbackBlob) {
        bestBlob = fallbackBlob;
        bestWidth = w;
        bestHeight = h;
      }
      w = Math.max(48, Math.round(w * 0.75));
      h = Math.max(48, Math.round(h * 0.75));
    }
  }

  if (!bestBlob) {
    throw new Error('Could not compress the selected image.');
  }

  const dataUrl = await blobToDataUrl(bestBlob);

  return {
    dataUrl,
    originalBytes,
    compressedBytes: bestBlob.size,
    width: bestWidth,
    height: bestHeight,
    mimeType,
  };
}

export async function compressImageToTargetSize(
  file: File,
  maxBytes: number = MAX_COMPRESSED_BYTES
): Promise<CompressionResult> {
  const img = await loadImage(file);
  return compressDrawableToTargetSize(img, file.size, maxBytes);
}
