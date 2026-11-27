import fs from "node:fs/promises";
import path from "node:path";

const BASE = process.env.API_BASE || "http://127.0.0.1:6688";
const OUT = path.join(process.cwd(), "public", "data");

// 24 个榜单（与 DailyHot 默认列表一致）
const TYPES = [
  "bilibili",
  "weibo",
  "douyin",
  "zhihu",
  "36kr",
  "baidu",
  "sspai",
  "ithome",
  "thepaper",
  "toutiao",
  "tieba",
  "juejin",
  "qq-news",
  "douban-movie",
  "genshin",
  "starrail",
  "lol",
  "netease-news",
  "weread",
  "douban-group",
  "ngabbs",
  "hellogithub",
  "jianshu",
  "zhihu-daily",
];

async function get(type) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(`${BASE}/${type}?cache=false`, { signal: ctrl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const json = await res.json();
    if (json.code !== 200) throw new Error("code " + json.code);
    if (!Array.isArray(json.data) || json.data.length === 0) throw new Error("empty data");
    return json;
  } finally {
    clearTimeout(timer);
  }
}

await fs.mkdir(OUT, { recursive: true });

const ok = [];
const failed = [];

for (const type of TYPES) {
  try {
    const json = await get(type);
    json.updateTime = json.updateTime || Date.now();
    await fs.writeFile(path.join(OUT, `${type}.json`), JSON.stringify(json));
    ok.push(type);
    console.log(`ok   ${type} (${json.data.length})`);
  } catch (err) {
    failed.push(`${type}: ${err.message}`);
    console.log(`fail ${type}: ${err.message}`);
  }
}

await fs.writeFile(
  path.join(OUT, "meta.json"),
  JSON.stringify(
    {
      updatedAt: new Date().toISOString(),
      total: TYPES.length,
      ok,
      failed,
    },
    null,
    2
  )
);

console.log(`\n完成：成功 ${ok.length} / ${TYPES.length}，失败 ${failed.length}`);
