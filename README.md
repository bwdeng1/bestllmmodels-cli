# bestllmmodels-cli

Zero-dependency command-line tool to inspect daily **Arena LLM leaderboards**, compare models side-by-side across Text, Coding, and Agent tracks, and check `models.dev` context length and API pricing — powered by [Best LLM Models](https://bestllmmodels.com).

- **No API keys or login**: Reads public daily snapshots from `https://bestllmmodels.com/api/walls/{axis}`.
- **Zero npm dependencies**: Pure Node.js (`>= 18`) ESM.
- **10 tracks supported**: `agent`, `text`, `coding`, `open`, `chinese`, `claude`, `local-coding`, `writing`, `image`, and `video`.
- **Scriptable & bilingual**: Includes `--json` for shell scripts/CI and `--zh` for Simplified Chinese output.

## Quick Start

```bash
git clone https://github.com/bwdeng1/bestllmmodels-cli.git
cd bestllmmodels-cli

# Top 10 Text LLMs (Arena Elo)
node bin/bestllmmodels.mjs

# Top 5 Agent models (Arena IPS %)
node bin/bestllmmodels.mjs top agent --limit 5

# Open-weight coding models or Chinese AI models
node bin/bestllmmodels.mjs top local-coding --limit 10
node bin/bestllmmodels.mjs top chinese --zh

# Side-by-side comparison across Text, Coding, and Agent tracks
node bin/bestllmmodels.mjs compare "Gemini 4 Neon" "Claude Opus 5.5"

# Search across any track or output JSON
node bin/bestllmmodels.mjs search "claude" --axis agent
node bin/bestllmmodels.mjs top coding --open --json
```

Or link globally from your local clone:

```bash
npm link
bestllmmodels top coding --limit 10
```

### One-line `curl` alternative (no clone required)

```bash
curl -s https://bestllmmodels.com/api/walls/agent | jq '.cards[:5] | map({rank, model: .displayName, ipsPct: ((.rating * 10000 | round) / 100), inputCost, outputCost})'
```

## Example Output

### Agent Leaderboard (`bestllmmodels top agent --limit 5`)

```text
Best LLM Models — Coding & tool-use Agent (Arena IPS %)
=============================================================
Snapshot: 2026-11-22 | Showing 5 of 69 models

#  Model                    Vendor        IPS  Sessions  Context   In/Out ($/1M)  Open
-  -----------------------  ---------  ------  --------  -------  --------------  ----
1  Claude Fable 5.2 (Max)   anthropic  27.44%     12418       1M  $8.00 / $40.00  No
2  Claude Opus 5.5 (Max)    anthropic  19.12%     15162       1M  $4.00 / $20.00  No
3  Gemini 4 Neon (High)     google     18.29%      5666       1M  $3.00 / $15.00  No
4  Gemini 4 Carbon (High)   google     16.13%     63893       1M  $2.00 / $10.00  No
5  Claude Sonnet 5.5 (Max)  anthropic  15.21%      8956       1M  $2.00 / $10.00  No

Full interactive leaderboard: https://bestllmmodels.com/
```

### Model Comparison (`bestllmmodels compare "Gemini 4 Neon" "Claude Opus 5.5"`)

```text
Model Comparison: Gemini 4 Neon (High) vs Claude Opus 5.5 (High)
====================================================================
Arena snapshot: 2026-11-22

Metric                   Gemini 4 Neon (High)  Claude Opus 5.5 (High)  Delta (A-B)
-----------------------  --------------------  ----------------------  -----------
Text Overall (Elo)                #3 · 1512.2             #5 · 1507.0         +5.2
Coding (Elo)                      #2 · 1558.3             #9 · 1547.1        +11.3
Agent (IPS %)                     #3 · 18.29%             #2 · 19.12%    -0.83 pts
Context window                             1M                      1M            —
API Price (In/Out $/1M)        $3.00 / $15.00          $4.00 / $20.00            —
Weights                                Closed                  Closed            —

Interactive compare tool: https://bestllmmodels.com/compare
```

## Web Leaderboards, Comparisons & Public Endpoints

- [Best LLM Models (Agent Leaderboard)](https://bestllmmodels.com/) — Daily coding & tool-use Agent IPS leaderboard (EN / [简体中文](https://bestllmmodels.com/zh-hans))
- [Text LLM Leaderboard](https://bestllmmodels.com/llm-leaderboard) — Overall Arena Elo rankings with confidence intervals and ranking notes
- [Interactive Model Compare Tool](https://bestllmmodels.com/compare) — Head-to-head comparisons including [GPT-6 Astra vs GPT-6.1 Sol](https://bestllmmodels.com/compare/gpt-6-astra-vs-gpt-6-1-sol), [Claude Opus 5.5 vs Fable 5.1](https://bestllmmodels.com/compare/claude-opus-5-5-vs-claude-fable-5-1), and [Gemini 4 Neon vs Claude Opus 5.5](https://bestllmmodels.com/compare/gemini-4-neon-vs-claude-opus-5-5)
- [Best Coding LLMs](https://bestllmmodels.com/best-llm-for-coding) & [Best Local / Open-Weight Coding LLMs](https://bestllmmodels.com/best-local-llm-for-coding)
- [Best Open-Source LLMs](https://bestllmmodels.com/best-open-source-llm), [Best Chinese AI Models](https://bestllmmodels.com/best-chinese-llm), and [Best Claude Models](https://bestllmmodels.com/best-claude-models)
- [Newest AI Models](https://bestllmmodels.com/new-models) & Curated Model Profiles (e.g. [GLM-5.4 Benchmarks & Specs](https://bestllmmodels.com/models/glm-5-4))
- [Best LLMs for Research](https://bestllmmodels.com/best-llm-for-research), [Text-to-Image](https://bestllmmodels.com/best-llm-for-image-generation), and [Image-to-Video](https://bestllmmodels.com/best-image-to-video-model)
- Public read-only JSON API: `GET https://bestllmmodels.com/api/walls/{axis}` (`agent`, `text`, `coding`, `open`, `chinese`, `claude`, `local-coding`, `writing`, `image`, `video`)

## Development & Tests

```bash
npm test
```

## Data Sources & Disclaimer

Ranking data is sourced from public Arena leaderboards and `models.dev` catalog metadata, refreshed daily on [bestllmmodels.com](https://bestllmmodels.com/methodology). `bestllmmodels-cli` is an independent open-source CLI and is not affiliated with any model provider.

## License

MIT
