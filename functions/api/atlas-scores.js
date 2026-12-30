// Daily leaderboard for Atlas Play. Uses the same D1 database and secret as feedback.js.
//   GET  /api/atlas-scores?day=2026-12-27[&points=512]  → the day's board, plus the rank of that score
//   GET  …?day=2026-12-27&span=week[&points=3200]     → totals for that day's week, Monday to Sunday
//   POST /api/atlas-scores {day, player, name, scores, marks}  → saves a player's first score, returns the board
//
// A name is either three numbers that the page turns into words ("4.11.42" is Brisk Heron 42), or
// three initials. No other text from a player is stored or shown. Scores are worked out in the player's browser: this checks that a
// score is possible, not that it was earned.
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const PLAYER = /^[a-z0-9-]{16,64}$/;
const MARKS = /^[fpm]{10}$/;
const MAX_BODY_BYTES = 2_048;
const HOUR = 3_600_000;
const BOARD_SIZE = 10;
const KEEP_DAYS = 30;
// Generous, so a whole class behind one connection can play.
const MAX_PER_NETWORK = 60;
export const NAME_LIMITS = { first: 40, second: 40 };
// Initials that are rude, hateful or often used as taunts, in English or French. It cannot catch everything: entries can
// be removed in the D1 Console (CLOUDFLARE_SETUP.md, step 7).
const BLOCKED_INITIALS = new Set(
  `ANL ANU ARS ASS AZZ BCH BIT BJS BTC CLT CNT COC COK CON COQ CUL CUM CUN CUZ DCK DIC DIE DIK DIX DYK FAG FAP FCK FFS
   FGT FKN FKU FQU FTG FUC FUK FUQ FUX GAY GOK GTF HOE HOR HTL JAP JEW JIZ JZZ KIK KKK KOC KOK KOX KUM KUN KYS LSD MFK MUF
   NAZ NGA NGR NIG NIQ NTM PAK PDS PED PIS PNS POO PRN PUS PUT RAP RPE SEX SHT SLT SOB SPC SPK STD SUC SUK TIT TRD TWT VAG
   WNK WOP WTF XXX`.split(/\s+/),
);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

/** The Monday of a day's week. The page uses the same rule (lib/posts.ts). */
export function weekStart(day) {
  const time = Date.parse(`${day}T00:00:00Z`);
  return dateAt(time - ((new Date(time).getUTCDay() + 6) % 7) * 24 * HOUR);
}
const dateAt = (time) => new Date(time).toISOString().slice(0, 10);
/** "ok", "blocked" for refused initials, or "invalid". */
export function checkName(name) {
  if (typeof name !== "string") return "invalid";
  if (/^[A-Z]{3}$/.test(name)) return BLOCKED_INITIALS.has(name) ? "blocked" : "ok";
  const words = name.match(/^(0|[1-9]\d?)\.(0|[1-9]\d?)\.[1-9]\d$/);
  return words && Number(words[1]) < NAME_LIMITS.first && Number(words[2]) < NAME_LIMITS.second ? "ok" : "invalid";
}
const whole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

async function keyFor(secret, material) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(material));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Total for a daily trail, or null when the answers could not come from the game's scoring rules
 * (medium: up to 150 an answer, at least 60 for a right one with every hint used, plus 10 for each correct answer before it, up to 50). */
export function trailTotal(scores, marks) {
  if (!Array.isArray(scores) || scores.length !== 10 || typeof marks !== "string" || !MARKS.test(marks)) return null;
  let streak = 0;
  let total = 0;
  for (let i = 0; i < 10; i++) {
    const bonus = Math.min(streak, 5) * 10;
    const [min, max] = marks[i] === "f" ? [60 + bonus, 150 + bonus] : marks[i] === "p" ? [0, 149] : [0, 0];
    if (!whole(scores[i], min, max)) return null;
    streak = marks[i] === "f" ? streak + 1 : 0;
    total += scores[i];
  }
  return total;
}

async function rankOf(db, day, points) {
  const row = await db
    .prepare("SELECT COUNT(*) AS above FROM atlas_scores WHERE day = ? AND points > ?")
    .bind(day, points)
    .first();
  return row.above + 1;
}

async function board(db, day) {
  const [count, rows] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS total FROM atlas_scores WHERE day = ?").bind(day).first(),
    db
      .prepare(
        `SELECT points, marks, name FROM atlas_scores
         WHERE day = ? ORDER BY points DESC, submitted_at, id LIMIT ?`,
      )
      .bind(day, BOARD_SIZE)
      .all(),
  ]);
  const list = rows.results;
  return {
    day,
    total: count.total,
    top: list.map((row) => ({
      rank: list.findIndex((other) => other.points === row.points) + 1,
      name: row.name,
      points: row.points,
      marks: row.marks,
    })),
  };
}

/** One row per player for the week. Rows posted before weekly keys existed count as one-day entries. */
const WEEK_ROWS = `SELECT SUM(points) AS points, COUNT(*) AS days, name, MAX(day) AS latest
  FROM atlas_scores WHERE day BETWEEN ? AND ? GROUP BY COALESCE(week_key, player_key)`;

async function weekBoard(db, day, points) {
  const monday = weekStart(day);
  const range = [monday, dateAt(Date.parse(`${monday}T00:00:00Z`) + 6 * 24 * HOUR)];
  const [count, rows, above] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS total FROM (${WEEK_ROWS})`).bind(...range).first(),
    db.prepare(`${WEEK_ROWS} ORDER BY points DESC, days, latest, name LIMIT ?`).bind(...range, BOARD_SIZE).all(),
    points === null ? null : db.prepare(`SELECT COUNT(*) AS above FROM (${WEEK_ROWS}) WHERE points > ?`).bind(...range, points).first(),
  ]);
  const list = rows.results;
  const result = {
    week: monday,
    total: count.total,
    top: list.map((row) => ({
      rank: list.findIndex((other) => other.points === row.points) + 1,
      name: row.name,
      points: row.points,
      days: row.days,
    })),
  };
  if (above) result.rank = above.above + 1;
  return result;
}

async function handleGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const day = params.get("day") || "";
  if (!DAY.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return json({ error: "Invalid day." }, 400);
  const span = params.get("span");
  if (span !== null && span !== "week") return json({ error: "Invalid span." }, 400);
  const points = params.get("points");
  if (points !== null && !/^\d{1,5}$/.test(points)) return json({ error: "Invalid points." }, 400);
  if (span) return json(await weekBoard(env.FEEDBACK_DB, day, points === null ? null : Number(points)));
  const result = await board(env.FEEDBACK_DB, day);
  if (points !== null) result.rank = await rankOf(env.FEEDBACK_DB, day, Number(points));
  return json(result);
}

async function handlePost({ request, env }) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return json({ error: "Invalid request origin." }, 403);
  }
  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
    return json({ error: "Expected JSON." }, 415);
  }
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) {
    return json({ error: "Score is too large." }, 413);
  }

  let payload;
  try {
    const body = await request.text();
    if (body.length > MAX_BODY_BYTES) return json({ error: "Score is too large." }, 413);
    payload = JSON.parse(body);
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  if (!payload || typeof payload !== "object") return json({ error: "Invalid score." }, 400);

  const { day, player, name, scores, marks } = payload;
  // Trails follow the player's local date, which can be up to 14 hours from UTC.
  const now = Date.now();
  if (typeof day !== "string" || !DAY.test(day) || day < dateAt(now - 14 * HOUR) || day > dateAt(now + 14 * HOUR)) {
    return json({ error: "That trail is closed." }, 400);
  }
  const points = trailTotal(scores, marks);
  const named = checkName(name);
  if (named === "blocked") return json({ error: "Those initials aren’t available. Please choose others." }, 422);
  if (points === null || named !== "ok" || typeof player !== "string" || !PLAYER.test(player)) {
    return json({ error: "Invalid score." }, 400);
  }

  // The player and network keys change every day. The week key changes every Monday, so a player's days can be added up
  // within one week but not linked to another. None of them is ever sent to a browser.
  const db = env.FEEDBACK_DB;
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const [playerKey, networkKey, weekKey] = await Promise.all([
    keyFor(env.FEEDBACK_HASH_KEY, `atlas-player\n${day}\n${player}`),
    keyFor(env.FEEDBACK_HASH_KEY, `atlas-network\n${day}\n${ip}`),
    keyFor(env.FEEDBACK_HASH_KEY, `atlas-week\n${weekStart(day)}\n${player}`),
  ]);
  const own = () =>
    db
      .prepare("SELECT points, name FROM atlas_scores WHERE day = ? AND player_key = ?")
      .bind(day, playerKey)
      .first();

  let entry = await own();
  if (!entry) {
    const network = await db
      .prepare("SELECT COUNT(*) AS used FROM atlas_scores WHERE day = ? AND network_key = ?")
      .bind(day, networkKey)
      .first();
    if (network.used >= MAX_PER_NETWORK) return json({ error: "Too many scores from this connection today." }, 429);
    await db
      .prepare(
        `INSERT INTO atlas_scores (day, points, marks, name, player_key, network_key, week_key)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(day, player_key) DO NOTHING`,
      )
      .bind(day, points, marks, name, playerKey, networkKey, weekKey)
      .run();
    await db.prepare("DELETE FROM atlas_scores WHERE day < ?").bind(dateAt(now - KEEP_DAYS * 24 * HOUR)).run();
    entry = await own();
  }
  const result = await board(db, day);
  result.rank = await rankOf(db, day, entry.points);
  result.you = { name: entry.name, points: entry.points };
  return json(result);
}

export async function onRequest(context) {
  const { method } = context.request;
  if (method !== "GET" && method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!context.env.FEEDBACK_DB || !context.env.FEEDBACK_HASH_KEY) {
    return json({ error: "The leaderboard is not configured." }, 503);
  }
  try {
    return await (method === "GET" ? handleGet(context) : handlePost(context));
  } catch (err) {
    console.error("atlas leaderboard failed", err);
    return json({ error: "The leaderboard is unavailable." }, 503);
  }
}
