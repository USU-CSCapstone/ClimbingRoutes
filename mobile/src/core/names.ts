// Names as the app shows and sorts them.

/**
 * OpenBeta files some names under their main word, like "Betagraph, The". They're shown the way
 * they're said: "The Betagraph".
 */
export function displayName(name: string): string {
  const filed = /^(.+),\s*the$/i.exec(name.trim());
  return filed ? `The ${filed[1].trim()}` : name;
}

/** Orders names the way a guidebook's index does, with a leading "The" left out. */
export function compareNames(a: string, b: string): number {
  return indexed(a).localeCompare(indexed(b));
}

function indexed(name: string): string {
  return name.replace(/^the\s+/i, '');
}
