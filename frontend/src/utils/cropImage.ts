import type { Area } from 'react-easy-crop';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Create a new image file from the selected crop area.
 * Returns the original file if the crop cannot be made.
 */
export async function cropToFile(file: File, area?: Area | null): Promise<File> {
  if (!area) return file;
  if (!file.type.startsWith('image/')) return file;

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const width = Math.max(1, Math.round(area.width));
    const height = Math.max(1, Math.round(area.height));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) return file;

    const name = file.name.replace(/\.\w+$/, '') || 'image';
    return new File([blob], `${name}-cropped.jpg`, { type: 'image/jpeg' });
  } catch (err) {
    console.error('Crop failed, using original file', err);
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
