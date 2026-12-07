// A picked profile photo's bytes, ready to upload. iOS and Android: the
// phone's picker has already cropped it square and compressed it, so the file
// is read as it is. On the web, photo-bytes.web.ts crops and shrinks it instead.
import { File } from 'expo-file-system';

export async function profilePhotoBytes(uri: string, mimeType: string | undefined): Promise<{ bytes: ArrayBuffer; contentType: string }> {
  return { bytes: await new File(uri).arrayBuffer(), contentType: mimeType ?? 'image/jpeg' };
}
