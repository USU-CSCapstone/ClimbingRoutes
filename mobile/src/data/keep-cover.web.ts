// Store a banner-sized JPEG so a phone photo fits in browser storage.
export async function keepCover(uri: string) {
  const image = new Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, 1440 / image.naturalWidth, 1050 / image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not load this photo.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function removeCover(_uri: string) {
  // The JPEG is part of the preference itself.
}
