import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs, run } from "../bin/bestllmmodels.mjs";
import {
  formatCompareOutput,
  formatContext,
  formatPrice,
  formatScore,
  formatWallOutput,
  searchCards,
} from "../lib/format.mjs";

const FIXTURE_TEXT = {
  axis: "text",
  category: "overall",
  openOnly: false,
  snapshotDate: "2026-11-22",
  count: 3,
  cards: [
    {
      rank: 1,
      displayName: "Gemini 4 Neon (High)",
      arenaName: "gemini-4-neon-high",
      organization: "Google",
      rating: 1512.4,
      voteCount: 9200,
      context: 1000000,
      inputCost: 2.0,
      outputCost: 12.0,
      open: false,
    },
    {
      rank: 2,
      displayName: "Claude Opus 5.5",
      arenaName: "claude-opus-5-5",
      organization: "Anthropic",
      rating: 1507.1,
      voteCount: 8400,
      context: 200000,
      inputCost: 5.0,
      outputCost: 25.0,
      open: false,
    },
    {
      rank: 3,
      displayName: "DeepSeek V4.1",
      arenaName: "deepseek-v4.1",
      organization: "DeepSeek",
      rating: 1475.0,
      voteCount: 6100,
      context: 128000,
      inputCost: 0.28,
      outputCost: 0.42,
      open: true,
    },
  ],
};

const FIXTURE_AGENT = {
  axis: "agent",
  category: "agent",
  openOnly: false,
  snapshotDate: "2026-11-22",
  count: 2,
  cards: [
    {
      rank: 1,
      displayName: "Claude Opus 5.5",
      arenaName: "claude-opus-5-5",
      organization: "Anthropic",
      rating: 0.1912,
      voteCount: 510,
      context: 200000,
      inputCost: 5.0,
      outputCost: 25.0,
      open: false,
    },
    {
      rank: 2,
      displayName: "Gemini 4 Neon (High)",
      arenaName: "gemini-4-neon-high",
      organization: "Google",
      rating: 0.1829,
      voteCount: 490,
      context: 1048576,
      inputCost: 2.0,
      outputCost: 12.0,
      open: false,
    },
  ],
};

const FIXTURE_VIDEO = {
  axis: "video",
  category: "image_to_video",
  openOnly: false,
  snapshotDate: "2026-11-22",
  count: 1,
  cards: [
    {
      rank: 1,
      displayName: "Veo 3.5",
      arenaName: "veo-3.5",
      organization: "Google",
      rating: 1380.2,
      voteCount: 3200,
      open: false,
    },
  ],
};

test("format helpers handle IPS, Elo, context, and pricing accurately", () => {
  assert.equal(formatScore(1512.44, "elo"), "1512.4");
  assert.equal(formatScore(0.27441, "ips"), "27.44%");
  assert.equal(formatContext(1_048_576), "1M");
  assert.equal(formatContext(200_000), "200K");
  assert.equal(formatPrice(0.066), "$0.066");
  assert.equal(formatPrice(1.2), "$1.20");
  assert.equal(formatPrice(0), "—");
});

test("video wall omits text token price and context columns", () => {
  const out = formatWallOutput(FIXTURE_VIDEO, { limit: 5 });
  assert.match(out, /Veo 3\.5/);
  assert.doesNotMatch(out, /In\/Out/);
  assert.doesNotMatch(out, /Context/);
});

test("agent wall renders IPS percentages and Sessions column", () => {
  const out = formatWallOutput(FIXTURE_AGENT, { limit: 5 });
  assert.match(out, /19\.12%/);
  assert.match(out, /Sessions/);
});

test("open filter and search work across cards", () => {
  const out = formatWallOutput(FIXTURE_TEXT, { limit: 5, openOnly: true });
  assert.match(out, /DeepSeek V4\.1/);
  assert.doesNotMatch(out, /Claude Opus 5\.5/);
  assert.equal(searchCards(FIXTURE_TEXT.cards, "opus").length, 1);
});

test("compare output computes text Elo and agent IPS deltas", () => {
  const out = formatCompareOutput("Gemini 4 Neon", "Claude Opus 5.5", {
    text: FIXTURE_TEXT,
    coding: FIXTURE_TEXT,
    agent: FIXTURE_AGENT,
  });
  assert.match(out, /\+5\.3/);
  assert.match(out, /-0\.83 pts/);
  assert.match(out, /https:\/\/bestllmmodels\.com\/compare/);
});

test("CLI run handles top, search, compare, axes, --zh, and --json", async () => {
  const mockFetch = async (axis) => {
    if (axis === "agent") return FIXTURE_AGENT;
    if (axis === "video") return FIXTURE_VIDEO;
    return FIXTURE_TEXT;
  };
  const lines = [];
  await run(["top", "text", "--limit", "2"], { fetchWall: mockFetch, out: (s) => lines.push(s) });
  assert.match(lines[0], /Gemini 4 Neon/);
  assert.doesNotMatch(lines[0], /DeepSeek/);

  const jsonLines = [];
  await run(["search", "claude", "--json"], { fetchWall: mockFetch, out: (s) => jsonLines.push(s) });
  const parsed = JSON.parse(jsonLines[0]);
  assert.equal(parsed.count, 1);
  assert.equal(parsed.cards[0].displayName, "Claude Opus 5.5");

  const zhAxes = [];
  await run(["axes", "--zh"], { fetchWall: mockFetch, out: (s) => zhAxes.push(s) });
  assert.match(zhAxes[0], /国产大模型专榜/);

  assert.throws(() => parseArgs(["--limit", "0"]), /between 1 and 200/);
});
