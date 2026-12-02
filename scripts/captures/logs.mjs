// Prints the end of worker.log and keeps printing new lines as they're written,
// until Ctrl+C. Safe to run while the worker runs, over SSH too.
//
// Usage, from scripts/captures/:
//   npm run logs                     the last 50 lines, then new ones
//   npm run logs -- <text>           only lines with <text>, like a capture id or WARN
//   npm run logs -- <text> --all     the whole log rather than the last 50 lines
import fs from "fs";

import { LOG_FILE } from "./log.mjs";

const args = process.argv.slice(2);
const all = args.includes("--all");
const filter = args.find((a) => a !== "--all");
const LAST = 50;

if (!fs.existsSync(LOG_FILE)) {
  console.log(`No ${LOG_FILE} yet. Waiting for the first line…`);
}

// A line, and the indented stack lines after it, are one entry, kept or dropped together.
let keeping = true;
const show = (line) => {
  if (/^\s/.test(line)) {
    if (keeping) console.log(line);
    return;
  }
  keeping = !filter || line.includes(filter);
  if (keeping) console.log(line);
};

let offset = 0;
if (fs.existsSync(LOG_FILE)) {
  const lines = fs.readFileSync(LOG_FILE, "utf8").split(/\r?\n/);
  offset = fs.statSync(LOG_FILE).size;
  lines.pop();
  // Count entries, not lines, so a stack isn't cut in half.
  let shown = lines;
  if (!all) {
    const kept = [];
    let entries = 0;
    for (let i = lines.length - 1; i >= 0 && entries < LAST; i--) {
      kept.unshift(lines[i]);
      if (!/^\s/.test(lines[i]) && (!filter || lines[i].includes(filter))) entries++;
    }
    shown = kept;
  }
  for (const line of shown) show(line);
}

// New lines. When the log moves to worker.log.1, it starts again from the top of the new file.
let partial = "";
setInterval(() => {
  if (!fs.existsSync(LOG_FILE)) return;
  const size = fs.statSync(LOG_FILE).size;
  if (size < offset) offset = 0;
  if (size === offset) return;
  const fd = fs.openSync(LOG_FILE, "r");
  const buf = Buffer.alloc(size - offset);
  fs.readSync(fd, buf, 0, buf.length, offset);
  fs.closeSync(fd);
  offset = size;
  const lines = (partial + buf.toString("utf8")).split(/\r?\n/);
  partial = lines.pop();
  for (const line of lines) show(line);
}, 1000);
