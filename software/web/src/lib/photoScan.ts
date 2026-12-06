import { CapacitorHttp } from '@capacitor/core';

import { isNativeApp } from './mobile';
import { energyUnits } from '../routes/guest/forecast';

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_JPEG_BYTES = 650_000;

async function compressedJpeg(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.size > MAX_FILE_BYTES) {
    throw new Error('Choose an image smaller than 12 MB.');
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This photo could not be opened.'));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
  if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 50_000_000) {
    throw new Error('This photo is too large. Try a closer photo of the display.');
  }
  for (const edge of [1600, 1200, 900]) {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) break;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.72, 0.58]) {
      const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (jpeg && jpeg.size <= MAX_JPEG_BYTES) return jpeg;
    }
  }
  throw new Error('This photo is too large. Try a closer photo of the display.');
}

async function base64Jpeg(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('This photo could not be opened.'));
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] || '');
    reader.readAsDataURL(blob);
  });
}

function validSuggestion(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !('balance_kwh' in data)) throw new Error('Photo scan returned no usable reading.');
  const value = (data as { balance_kwh: unknown }).balance_kwh;
  if (value === null) return null;
  if (typeof value !== 'string' && typeof value !== 'number') throw new Error('Photo scan returned no usable reading.');
  const reading = String(value);
  try { energyUnits(reading); } catch { throw new Error('Photo scan returned no usable reading.'); }
  return reading;
}

export async function scanMeterPhoto(file: File): Promise<string | null> {
  const image_base64 = await base64Jpeg(await compressedJpeg(file));
  let data: unknown;
  if (isNativeApp()) {
    const base = import.meta.env.VITE_MONITOR_API_BASE_URL;
    if (!base) throw new Error('Photo scanning is not configured. Enter the balance manually.');
    try {
      const response = await CapacitorHttp.post({
        url: `${base}/api/photo-balance`,
        headers: { 'Content-Type': 'application/json' },
        data: { image_base64 },
      });
      if (response.status !== 200) throw new Error();
      data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    } catch {
      throw new Error('Photo scan needs an Internet connection and an available service. Enter the balance manually.');
    }
  } else {
    let response: Response;
    try {
      response = await fetch('/api/photo-balance', {
        method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64 }),
      });
    } catch {
      throw new Error('Photo scan needs an Internet connection. Enter the balance manually.');
    }
    if (!response.ok) throw new Error('Photo scan is unavailable. Enter the balance manually or try again.');
    try { data = await response.json(); } catch { throw new Error('Photo scan returned no usable reading.'); }
  }
  return validSuggestion(data);
}
