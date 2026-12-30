import { File, Paths } from 'expo-file-system';

// The picker returns a temporary URI. Keep an app-owned copy across launches.
export async function keepCover(uri: string) {
  const source = new File(uri);
  const file = new File(Paths.document, 'cover-' + Date.now() + source.extension);
  await source.copy(file);
  return file.uri;
}

export function removeCover(uri: string) {
  // Never delete the picker source. Only remove a copy we named and own.
  const name = uri.split('/').at(-1);
  if (!name || !/^cover-\d+(?:\.[a-z0-9]+)?$/i.test(name)) return;
  try {
    const file = new File(Paths.document, name);
    if (file.uri === uri && file.exists) file.delete();
  } catch {
    // A failed cleanup must not invalidate a newly saved cover.
  }
}
