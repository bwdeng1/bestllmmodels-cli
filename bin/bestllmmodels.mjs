#!/usr/bin/env node
import { fetchWall } from "../lib/client.mjs";
import {
  AXES,
  DEFAULT_BASE_URL,
  formatAxesOutput,
  formatCompareOutput,
  formatWallOutput,
  isAxis,
  searchCards,
} from "../lib/format.mjs";

const VERSION = "1.0.0";

function printHelp() {
  console.log(`bestllmmodels-cli v${VERSION} — Daily Arena LLM leaderboards in your terminal

Usage:
  bestllmmodels [top] [axis] [options]
  bestllmmodels search <query> [--axis <axis>] [options]
  bestllmmodels compare <modelA> <modelB> [options]
  bestllmmodels axes [--zh] [--json]

Axes:
  ${AXES.map((a) => a.id).join(", ")}

Options:
  --limit <n>       Number of rows to show (default: 10)
  --axis <axis>     Axis for search (default: text)
  --open            Filter to open-weight models only
  --zh              Output labels in Simplified Chinese
  --json            Output raw JSON
  --base-url <url>  Override API base URL (default: ${DEFAULT_BASE_URL})
  -v, --version     Show CLI version
  -h, --help        Show this help message

Examples:
  bestllmmodels
  bestllmmodels top coding --limit 15
  bestllmmodels top chinese --zh
  bestllmmodels search "claude" --axis agent
  bestllmmodels compare "Gemini 4 Neon" "Claude Opus 5.5"

Web: https://bestllmmodels.com | Compare: https://bestllmmodels.com/compare`);
}

export function parseArgs(argv) {
  const positionals = [];
  const opts = {
    limit: 10,
    axis: null,
    open: false,
    zh: false,
    json: false,
    help: false,
    version: false,
    baseUrl: process.env.BESTLLMMODELS_API_BASE || DEFAULT_BASE_URL,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "-v" || arg === "--version") {
      opts.version = true;
    } else if (arg === "--open") {
      opts.open = true;
    } else if (arg === "--zh") {
      opts.zh = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--limit") {
      const next = Number(argv[++i]);
      if (!Number.isInteger(next) || next < 1 || next > 200) {
        throw new Error("--limit must be an integer between 1 and 200");
      }
      opts.limit = next;
    } else if (arg === "--axis") {
      opts.axis = argv[++i];
    } else if (arg === "--base-url") {
      opts.baseUrl = argv[++i];
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, opts };
}

export async function run(argv, deps = {}) {
  const { positionals, opts } = parseArgs(argv);
  const fetchWallFn = deps.fetchWall || fetchWall;
  const out = deps.out || ((s) => console.log(s));

  if (opts.help) {
    printHelp();
    return 0;
  }
  if (opts.version) {
    out(VERSION);
    return 0;
  }

  const cmd = positionals[0] || "top";

  if (cmd === "axes") {
    if (opts.json) {
      out(JSON.stringify(AXES, null, 2));
    } else {
      out(formatAxesOutput({ zh: opts.zh, baseUrl: opts.baseUrl }));
    }
    return 0;
  }

  if (cmd === "search") {
    const query = positionals.slice(1).join(" ").trim();
    if (!query) {
      throw new Error('Missing search query. Example: bestllmmodels search "claude"');
    }
    const axis = opts.axis || "text";
    const payload = await fetchWallFn(axis, { baseUrl: opts.baseUrl });
    const hits = searchCards(payload.cards, query, opts.limit);
    if (opts.json) {
      out(JSON.stringify({ axis, snapshotDate: payload.snapshotDate, query, count: hits.length, cards: hits }, null, 2));
    } else if (hits.length === 0) {
      out(opts.zh ? `在 ${axis} 榜中未找到匹配 "${query}" 的模型。` : `No models matching "${query}" on the ${axis} leaderboard.`);
    } else {
      out(
        formatWallOutput(
          { ...payload, cards: hits },
          { limit: opts.limit, openOnly: opts.open, zh: opts.zh, baseUrl: opts.baseUrl },
        ),
      );
    }
    return 0;
  }

  if (cmd === "compare") {
    const modelA = positionals[1];
    const modelB = positionals[2];
    if (!modelA || !modelB) {
      throw new Error('Usage: bestllmmodels compare "<modelA>" "<modelB>"');
    }
    const [text, coding, agent] = await Promise.all([
      fetchWallFn("text", { baseUrl: opts.baseUrl }),
      fetchWallFn("coding", { baseUrl: opts.baseUrl }),
      fetchWallFn("agent", { baseUrl: opts.baseUrl }),
    ]);
    const walls = { text, coding, agent };
    if (opts.json) {
      out(JSON.stringify({ queryA: modelA, queryB: modelB, snapshotDate: text.snapshotDate, walls: {
        text: text.cards.filter((c) => [modelA, modelB].some((q) => (c.displayName || c.arenaName || "").toLowerCase().includes(q.toLowerCase()))).slice(0, 10),
        coding: coding.cards.filter((c) => [modelA, modelB].some((q) => (c.displayName || c.arenaName || "").toLowerCase().includes(q.toLowerCase()))).slice(0, 10),
        agent: agent.cards.filter((c) => [modelA, modelB].some((q) => (c.displayName || c.arenaName || "").toLowerCase().includes(q.toLowerCase()))).slice(0, 10),
      } }, null, 2));
    } else {
      out(formatCompareOutput(modelA, modelB, walls, { zh: opts.zh, baseUrl: opts.baseUrl }));
    }
    return 0;
  }

  let axis = opts.axis || "text";
  if (cmd === "top") {
    if (positionals[1]) axis = positionals[1];
  } else if (isAxis(cmd)) {
    axis = cmd;
  } else {
    throw new Error(`Unknown command or axis "${cmd}". Run "bestllmmodels --help" for usage.`);
  }

  const payload = await fetchWallFn(axis, { baseUrl: opts.baseUrl });
  if (opts.json) {
    const cards = opts.open ? payload.cards.filter((c) => Boolean(c.open)) : payload.cards;
    out(JSON.stringify({ ...payload, count: cards.length, cards: cards.slice(0, opts.limit) }, null, 2));
  } else {
    out(formatWallOutput(payload, { limit: opts.limit, openOnly: opts.open, zh: opts.zh, baseUrl: opts.baseUrl }));
  }
  return 0;
}

const isDirectRun = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isDirectRun) {
  run(process.argv.slice(2)).catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
