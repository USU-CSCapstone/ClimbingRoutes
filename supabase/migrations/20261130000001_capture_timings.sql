-- How long the team PC took with each capture, written by the worker (scripts/captures/worker.mjs) when it
-- finishes or fails one. Seconds per step, any of which can be missing if the capture stopped before it:
--   {"tries": 1, "download_s": 12, "realityscan_s": 241, "finish_s": 9, "total_s": 262}
-- Only the secret key writes it; the app's accounts can't update it (see the column grants in the schema).
alter table public.captures add column timings jsonb;

-- For example, the slowest RealityScan runs:
--   select id, photo_count, timings from public.captures
--   where timings ? 'realityscan_s' order by (timings->>'realityscan_s')::int desc limit 10;
