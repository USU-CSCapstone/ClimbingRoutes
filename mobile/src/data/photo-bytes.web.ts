// A picked profile photo's bytes, ready to upload, on the web. Browsers have
// no crop step in their file picker, so the middle square is cut out here and
// shrunk to a size a profile picture needs.

/** Pixels along each side. Plenty for a picture shown about 100 across. */
const SIZE = 512;

export async function profilePhotoBytes(uri: string): Promise<{ bytes: ArrayBuffer; contentType: string }> {
  const image = new Image();
  image.src = uri;
  try {
    await image.decode();
  } catch {
    // HEIC, mostly: browsers other than Safari can't open it.
    throw new Error("That photo couldn't be opened here. Try a JPEG or PNG.");
  }
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const size = Math.min(SIZE, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error("This browser couldn't prepare the photo.");
  context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error("This browser couldn't prepare the photo.");
  return { bytes: await blob.arrayBuffer(), contentType: 'image/jpeg' };
}
