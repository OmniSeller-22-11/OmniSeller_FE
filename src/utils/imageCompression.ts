const MAX_DIMENSION = 1920;
const OUTPUT_QUALITY = 0.85;
const PASSTHROUGH_TYPES = ['image/gif'];

export interface PreparedImage {
  blob: Blob;
  fileName: string;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, OUTPUT_QUALITY));
}

function baseName(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return (dot > 0 ? fileName.slice(0, dot) : fileName).replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 60) || 'anh';
}

export async function prepareImageForUpload(file: File): Promise<PreparedImage> {
  if (PASSTHROUGH_TYPES.includes(file.type)) return { blob: file, fileName: file.name };
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) return { blob: file, fileName: file.name };
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = await canvasToBlob(canvas, 'image/webp');
  if (webp && webp.type === 'image/webp' && webp.size < file.size) {
    return { blob: webp, fileName: `${baseName(file.name)}.webp` };
  }
  const jpeg = await canvasToBlob(canvas, 'image/jpeg');
  if (jpeg && jpeg.size < file.size) return { blob: jpeg, fileName: `${baseName(file.name)}.jpg` };
  return { blob: file, fileName: file.name };
}
