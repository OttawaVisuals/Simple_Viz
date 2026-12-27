-- Weekly totals for the Atlas Play leaderboard. Holds a one-way key made from the player's random number and the week's
-- Monday, so a player's days can be added up within one week but not linked to another week. Earlier rows stay NULL and
-- count as one-day entries. Run this before publishing the matching functions/api/atlas-scores.js.
ALTER TABLE atlas_scores ADD COLUMN week_key TEXT;
