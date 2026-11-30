// Shows what the worker is doing, from the status.json it keeps, and whether it
// looks stuck. Safe to run while the worker runs, over SSH too.
//
// Usage, from scripts/captures/:  npm run status
import fs from "fs";

import { REALITYSCAN_TIMEOUT_MS, STATUS_FILE } from "./lib.mjs";
import { duration } from "./log.mjs";

/** An idle worker checks every minute, so a check this old means it's stuck. */
const STUCK_MS = 5 * 60 * 1000;
/** No step should take longer than a RealityScan run, which the worker stops at its timeout. */
const STEP_STUCK_MS = REALITYSCAN_TIMEOUT_MS + STUCK_MS;

if (!fs.existsSync(STATUS_FILE)) {
  console.log(`No ${STATUS_FILE}: the worker hasn't run on this PC since status.json was added.`);
  process.exit(1);
}
const s = JSON.parse(fs.readFileSync(STATUS_FILE, "utf8"));
const ago = (iso) => (iso ? `${duration(Date.now() - Date.parse(iso))} ago` : "never");
const alive = s.state !== "stopped" && isRunning(s.pid);

if (!alive) {
  const when = s.stoppedAt ? `, ${ago(s.stoppedAt)}` : ", without saying so (killed, or the PC restarted)";
  console.log(`Worker: NOT RUNNING (process ${s.pid} stopped${when})`);
} else if (s.state === "working") {
  const step = s.step ? `, ${s.step} for ${ago(s.stepStartedAt).replace(" ago", "")}` : "";
  console.log(`Worker: working on ${s.capture}${step}`);
} else if (s.state === "error") {
  console.log(`Worker: failing since ${ago(s.lastError.since)} (${s.lastError.checks} check${s.lastError.checks === 1 ? "" : "s"}): ${s.lastError.message}`);
} else {
  console.log(`Worker: ${s.state}`);
}
const since = (iso) => Date.now() - Date.parse(iso);
let stuck = null;
if (alive && s.state === "working") {
  if (s.stepStartedAt && since(s.stepStartedAt) > STEP_STUCK_MS) {
    stuck = `${s.step} has run for ${duration(since(s.stepStartedAt))}, past the RealityScan timeout of ${duration(REALITYSCAN_TIMEOUT_MS)}.`;
  }
} else if (alive) {
  // Before its first check, the worker counts from when it started.
  const last = s.lastCheckAt ?? s.startedAt;
  if (since(last) > STUCK_MS) {
    stuck = s.lastCheckAt
      ? `it hasn't checked for captures in ${duration(since(last))}.`
      : `it started ${duration(since(last))} ago and hasn't checked for captures yet.`;
  }
}
if (stuck) console.log(`  LOOKS STUCK: ${stuck} Restart it, and look at the end of the log.`);
console.log(`  Process ${s.pid}, started ${ago(s.startedAt)}, last checked ${ago(s.lastCheckAt)}`);

if (s.lastCapture) {
  const c = s.lastCapture;
  const t = Object.entries(c.timings ?? {})
    .filter(([k]) => k.endsWith("_s"))
    .map(([k, v]) => `${k.replace("_s", "")} ${duration(v * 1000)}`);
  console.log(`  Last capture: ${c.id} ${c.result} ${ago(c.at)}${t.length ? ` (${t.join(", ")})` : ""}`);
}
console.log(`\nThe log: npm run logs`);
if (!alive || stuck) process.exitCode = 1;

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
