export const DEFAULT_BASE_URL = "https://bestllmmodels.com";

export const AXES = [
  {
    id: "text",
    path: "/llm-leaderboard",
    en: "Text LLM overall (Arena Elo)",
    zh: "文本大模型综合榜（Arena Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "agent",
    path: "/",
    en: "Coding & tool-use Agent (Arena IPS %)",
    zh: "Agent 任务榜（Arena IPS 胜率 %）",
    scoreKind: "ips",
    hasTokens: true,
  },
  {
    id: "coding",
    path: "/best-llm-for-coding",
    en: "Coding LLM leaderboard (Arena Elo)",
    zh: "编程模型榜（Arena Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "open",
    path: "/best-open-source-llm",
    en: "Open-weight LLMs (Arena Text Elo)",
    zh: "开源权重模型榜（Arena Text Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "chinese",
    path: "/best-chinese-llm",
    en: "Chinese AI models (Arena Text Elo)",
    zh: "国产大模型专榜（Arena Text Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "claude",
    path: "/best-claude-models",
    en: "Anthropic Claude models (Arena Text Elo)",
    zh: "Claude 全系专榜（Arena Text Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "local-coding",
    path: "/best-local-llm-for-coding",
    en: "Open-weight coding models (Arena Coding Elo)",
    zh: "开源/本地编程模型榜（Arena Coding Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "writing",
    path: "/best-llm-for-writing",
    en: "Creative writing LLMs (Arena Elo)",
    zh: "创意写作模型榜（Arena Elo）",
    scoreKind: "elo",
    hasTokens: true,
  },
  {
    id: "image",
    path: "/best-llm-for-image-generation",
    en: "Text-to-image models (Arena Elo)",
    zh: "文生图模型榜（Arena Elo）",
    scoreKind: "elo",
    hasTokens: false,
  },
  {
    id: "video",
    path: "/best-image-to-video-model",
    en: "Image-to-video models (Arena Elo)",
    zh: "图生视频模型榜（Arena Elo）",
    scoreKind: "elo",
    hasTokens: false,
  },
];

export const AXIS_MAP = Object.fromEntries(AXES.map((a) => [a.id, a]));

export function isAxis(value) {
  return Object.prototype.hasOwnProperty.call(AXIS_MAP, value);
}

export function ipsToPercent(rating) {
  if (typeof rating !== "number" || !Number.isFinite(rating)) return null;
  return Math.abs(rating) <= 1 ? rating * 100 : rating;
}

export function formatScore(rating, scoreKind = "elo") {
  if (typeof rating !== "number" || !Number.isFinite(rating)) return "—";
  if (scoreKind === "ips") {
    const pct = ipsToPercent(rating);
    return `${pct.toFixed(2)}%`;
  }
  return rating.toFixed(1);
}

export function formatContext(tokens) {
  if (typeof tokens !== "number" || !Number.isFinite(tokens) || tokens <= 0) return "—";
  if (tokens >= 1_000_000) {
    const m = Math.round((tokens / 1_000_000) * 10) / 10;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K`;
  return String(tokens);
}

export function formatPrice(cost) {
  if (typeof cost !== "number" || !Number.isFinite(cost) || cost <= 0) return "—";
  if (cost < 0.1) return `$${Number(cost.toPrecision(3))}`;
  return `$${cost.toFixed(2)}`;
}

export function formatPricePair(inputCost, outputCost) {
  const i = formatPrice(inputCost);
  const o = formatPrice(outputCost);
  if (i === "—" && o === "—") return "—";
  return `${i} / ${o}`;
}

export function padCell(text, width, align = "left") {
  const s = String(text ?? "");
  const diff = width - s.length;
  if (diff <= 0) return s;
  return align === "right" ? " ".repeat(diff) + s : s + " ".repeat(diff);
}

export function renderTable(headers, rows, aligns = []) {
  const widths = headers.map((h, idx) =>
    Math.max(h.length, ...rows.map((r) => String(r[idx] ?? "").length)),
  );
  const headerLine = headers.map((h, i) => padCell(h, widths[i], aligns[i])).join("  ");
  const sepLine = widths.map((w) => "-".repeat(w)).join("  ");
  const body = rows.map((r) =>
    r.map((cell, i) => padCell(cell, widths[i], aligns[i])).join("  "),
  );
  return [headerLine, sepLine, ...body].join("\n");
}

export function cardName(card) {
  return card.displayName || card.arenaName || "Unknown";
}

export function formatWallOutput(payload, options = {}) {
  const { limit = 10, openOnly = false, zh = false, baseUrl = DEFAULT_BASE_URL } = options;
  const meta = AXIS_MAP[payload.axis] || AXIS_MAP.text;
  let cards = Array.isArray(payload.cards) ? payload.cards : [];
  if (openOnly) {
    cards = cards.filter((c) => Boolean(c.open));
  }
  const shown = cards.slice(0, limit);
  const title = zh ? `Best LLM Models — ${meta.zh}` : `Best LLM Models — ${meta.en}`;
  const sub = zh
    ? `快照日期：${payload.snapshotDate || "—"} ｜ 展示前 ${shown.length} / 共 ${cards.length} 个模型${openOnly ? "（仅开源权重）" : ""}`
    : `Snapshot: ${payload.snapshotDate || "—"} | Showing ${shown.length} of ${cards.length} models${openOnly ? " (open-weight only)" : ""}`;

  const scoreLabel = meta.scoreKind === "ips" ? (zh ? "IPS" : "IPS") : "Elo";
  const voteLabel = meta.scoreKind === "ips" ? (zh ? "会话" : "Sessions") : (zh ? "票数" : "Votes");

  let table;
  if (meta.hasTokens) {
    const headers = zh
      ? ["#", "模型", "厂商", scoreLabel, voteLabel, "上下文", "输入/输出($/1M)", "开源"]
      : ["#", "Model", "Vendor", scoreLabel, voteLabel, "Context", "In/Out ($/1M)", "Open"];
    const aligns = ["right", "left", "left", "right", "right", "right", "right", "left"];
    const rows = shown.map((c, idx) => [
      String(c.rank ?? idx + 1),
      cardName(c),
      c.organization || "—",
      formatScore(c.rating, meta.scoreKind),
      c.voteCount ? String(c.voteCount) : "—",
      formatContext(c.context),
      formatPricePair(c.inputCost, c.outputCost),
      c.open ? (zh ? "是" : "Yes") : (zh ? "否" : "No"),
    ]);
    table = renderTable(headers, rows, aligns);
  } else {
    const headers = zh
      ? ["#", "模型", "厂商", scoreLabel, voteLabel, "开源"]
      : ["#", "Model", "Vendor", scoreLabel, voteLabel, "Open"];
    const aligns = ["right", "left", "left", "right", "right", "left"];
    const rows = shown.map((c, idx) => [
      String(c.rank ?? idx + 1),
      cardName(c),
      c.organization || "—",
      formatScore(c.rating, meta.scoreKind),
      c.voteCount ? String(c.voteCount) : "—",
      c.open ? (zh ? "是" : "Yes") : (zh ? "否" : "No"),
    ]);
    table = renderTable(headers, rows, aligns);
  }

  const pageUrl = `${baseUrl.replace(/\/$/, "")}${zh ? `/zh-hans${meta.path === "/" ? "" : meta.path}` : meta.path}`;
  const footer = zh ? `完整交互榜单：${pageUrl}` : `Full interactive leaderboard: ${pageUrl}`;
  return [title, "=".repeat(Math.min(title.length + 6, 72)), sub, "", table, "", footer].join("\n");
}

export function matchCard(cards, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q || !Array.isArray(cards)) return null;
  const exact = cards.find(
    (c) =>
      cardName(c).toLowerCase() === q ||
      String(c.arenaName || "").toLowerCase() === q ||
      String(c.modelId || "").toLowerCase() === q,
  );
  if (exact) return exact;
  return (
    cards.find((c) => {
      const hay = `${cardName(c)} ${c.arenaName || ""} ${c.modelId || ""} ${c.organization || ""}`.toLowerCase();
      return hay.includes(q);
    }) || null
  );
}

export function searchCards(cards, query, limit = 15) {
  const q = String(query || "").trim().toLowerCase();
  if (!q || !Array.isArray(cards)) return [];
  return cards
    .filter((c) => {
      const hay = `${cardName(c)} ${c.arenaName || ""} ${c.modelId || ""} ${c.organization || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .slice(0, limit);
}

export function formatCompareOutput(queryA, queryB, walls, options = {}) {
  const { zh = false, baseUrl = DEFAULT_BASE_URL } = options;
  const specs = [
    { key: "text", labelEn: "Text Overall (Elo)", labelZh: "文本综合 (Elo)", kind: "elo" },
    { key: "coding", labelEn: "Coding (Elo)", labelZh: "编程 (Elo)", kind: "elo" },
    { key: "agent", labelEn: "Agent (IPS %)", labelZh: "Agent (IPS %)", kind: "ips" },
  ];

  const matched = {};
  for (const s of specs) {
    const cards = walls[s.key]?.cards || [];
    matched[s.key] = {
      a: matchCard(cards, queryA),
      b: matchCard(cards, queryB),
    };
  }

  const pickMeta = (side) => matched.text[side] || matched.coding[side] || matched.agent[side];
  const cardA = pickMeta("a");
  const cardB = pickMeta("b");
  const nameA = cardA ? cardName(cardA) : `${queryA} (${zh ? "未找到" : "not found"})`;
  const nameB = cardB ? cardName(cardB) : `${queryB} (${zh ? "未找到" : "not found"})`;
  const snapshotDate = walls.text?.snapshotDate || walls.coding?.snapshotDate || walls.agent?.snapshotDate || "—";

  const rows = specs.map((s) => {
    const a = matched[s.key].a;
    const b = matched[s.key].b;
    const cellA = a ? `#${a.rank} · ${formatScore(a.rating, s.kind)}` : "—";
    const cellB = b ? `#${b.rank} · ${formatScore(b.rating, s.kind)}` : "—";
    let delta = "—";
    if (a && b && typeof a.rating === "number" && typeof b.rating === "number") {
      if (s.kind === "ips") {
        const d = ipsToPercent(a.rating) - ipsToPercent(b.rating);
        const sign = d > 0 ? "+" : "";
        delta = `${sign}${d.toFixed(2)} pts`;
      } else {
        const d = a.rating - b.rating;
        const sign = d > 0 ? "+" : "";
        delta = `${sign}${d.toFixed(1)}`;
      }
    }
    return [zh ? s.labelZh : s.labelEn, cellA, cellB, delta];
  });

  rows.push([
    zh ? "上下文窗口" : "Context window",
    cardA ? formatContext(cardA.context) : "—",
    cardB ? formatContext(cardB.context) : "—",
    "—",
  ]);
  rows.push([
    zh ? "API 价格 (输入/输出 $/1M)" : "API Price (In/Out $/1M)",
    cardA ? formatPricePair(cardA.inputCost, cardA.outputCost) : "—",
    cardB ? formatPricePair(cardB.inputCost, cardB.outputCost) : "—",
    "—",
  ]);
  rows.push([
    zh ? "权重类型" : "Weights",
    cardA ? (cardA.open ? (zh ? "开源" : "Open") : (zh ? "闭源" : "Closed")) : "—",
    cardB ? (cardB.open ? (zh ? "开源" : "Open") : (zh ? "闭源" : "Closed")) : "—",
    "—",
  ]);

  const title = zh
    ? `模型对比：${nameA} vs ${nameB}`
    : `Model Comparison: ${nameA} vs ${nameB}`;
  const headers = zh
    ? ["维度", nameA, nameB, "差值 (A-B)"]
    : ["Metric", nameA, nameB, "Delta (A-B)"];
  const table = renderTable(headers, rows, ["left", "right", "right", "right"]);
  const compareUrl = `${baseUrl.replace(/\/$/, "")}${zh ? "/zh-hans/compare" : "/compare"}`;
  const sub = zh ? `Arena 快照：${snapshotDate}` : `Arena snapshot: ${snapshotDate}`;
  const footer = zh ? `交互式对比页：${compareUrl}` : `Interactive compare tool: ${compareUrl}`;
  return [title, "=".repeat(Math.min(title.length + 4, 72)), sub, "", table, "", footer].join("\n");
}

export function formatAxesOutput(options = {}) {
  const { zh = false, baseUrl = DEFAULT_BASE_URL } = options;
  const cleanBase = baseUrl.replace(/\/$/, "");
  const headers = zh ? ["榜单轴", "说明", "网页地址"] : ["Axis", "Description", "Web URL"];
  const rows = AXES.map((a) => [
    a.id,
    zh ? a.zh : a.en,
    `${cleanBase}${zh ? `/zh-hans${a.path === "/" ? "" : a.path}` : a.path}`,
  ]);
  return renderTable(headers, rows, ["left", "left", "left"]);
}
