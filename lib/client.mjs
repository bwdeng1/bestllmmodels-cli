import { DEFAULT_BASE_URL, isAxis } from "./format.mjs";

export async function fetchWall(axis, options = {}) {
  if (!isAxis(axis)) {
    throw new Error(`Unknown axis "${axis}". Run "bestllmmodels axes" to list valid axes.`);
  }
  const baseUrl = (options.baseUrl || process.env.BESTLLMMODELS_API_BASE || DEFAULT_BASE_URL).replace(/\/$/, "");
  const timeoutMs = options.timeoutMs ?? 15000;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const url = `${baseUrl}/api/walls/${encodeURIComponent(axis)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "bestllmmodels-cli/1.0.0",
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} while fetching ${url}`);
    }
    const data = await res.json();
    if (!data || !Array.isArray(data.cards)) {
      throw new Error(`Unexpected response shape from ${url}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}
