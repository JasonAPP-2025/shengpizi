import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const Core = require("../core.js");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL("../data.js", import.meta.url), "utf8"), sandbox);
const DATA = sandbox.window.SPZ_DATA;
const IDX = Core.buildIndex(DATA);

let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed++;
    console.log("  ok  " + name);
  } catch (err) {
    console.error("FAIL  " + name + " -> " + err.message);
    process.exitCode = 1;
  }
}

check("数据共 121 条且序号连续", () => {
  assert.equal(DATA.length, 121);
  DATA.forEach((r, i) => assert.equal(r.no, i + 1));
});

check("类别分布 28/30/10/11/17/9/9/7", () => {
  const expect = {
    "二叠字·标准": 28, "二叠字·图示": 30, "三叠字": 10, "四叠字": 11,
    "歌词字词": 17, "易错读音": 9, "人名地名": 9, "趣味探源": 7
  };
  const got = {};
  DATA.forEach((r) => { got[r.cat] = (got[r.cat] || 0) + 1; });
  assert.deepEqual(got, expect);
});

check("类别筛选：二叠字·图示 → 30 条", () => {
  assert.equal(Core.filterRows(IDX, { cat: "二叠字·图示" }).length, 30);
});

check("关键字 biao 命中 猋 / 馬馬 / 犬犬", () => {
  const words = Core.filterRows(IDX, { query: "biao" }).map((r) => r.word);
  ["猋", "馬馬", "犬犬"].forEach((w) => assert.ok(words.includes(w), "缺少 " + w));
});

check("ü 支持 v 与 u 两种输入：lv / lu 均命中 吕", () => {
  assert.ok(Core.filterRows(IDX, { query: "lv" }).some((r) => r.word === "吕"));
  assert.ok(Core.filterRows(IDX, { query: "lu" }).some((r) => r.word === "吕"));
});

check("带声调拼音也可检索：shuǐ 命中 水沝淼㵘", () => {
  assert.ok(Core.filterRows(IDX, { query: "shuǐ" }).some((r) => r.word === "水沝淼㵘"));
});

check("拼音首字母：qqjl 命中 茕茕孑立", () => {
  assert.ok(Core.filterRows(IDX, { query: "qqjl" }).some((r) => r.word === "茕茕孑立"));
});

check("多关键字 AND：huo yan 命中 火炎焱燚", () => {
  assert.ok(Core.filterRows(IDX, { query: "huo yan" }).some((r) => r.word === "火炎焱燚"));
});

check("类别 + 关键字组合：四叠字 + yi", () => {
  const rows = Core.filterRows(IDX, { cat: "四叠字", query: "yi" });
  assert.ok(rows.length > 0);
  assert.ok(rows.every((r) => r.cat === "四叠字"));
  assert.ok(rows.some((r) => r.word === "燚"));
});

check("释义检索：搜“雷声”命中 䨻", () => {
  assert.ok(Core.filterRows(IDX, { query: "雷声" }).some((r) => r.word === "䨻"));
});

check("无结果返回空数组", () => {
  assert.equal(Core.filterRows(IDX, { query: "zzzzzz" }).length, 0);
});

check("类别计数随关键字收敛", () => {
  const counts = Core.countByCategory(IDX, "火");
  assert.ok(counts["四叠字"] >= 1);
  assert.ok(counts["三叠字"] >= 1);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  assert.equal(total, Core.filterRows(IDX, { query: "火" }).length);
});

check("高亮转义 HTML 并只包裹命中词", () => {
  const html = Core.highlight("<b>火</b>焰", ["火"]);
  assert.equal(html, "&lt;b&gt;<mark>火</mark>&lt;/b&gt;焰");
  assert.equal(Core.highlight("火焰", ["zzz"]), "火焰");
});

check("toToneless 处理 ü 声调", () => {
  assert.equal(Core.toToneless("lǚ"), "lv");
  assert.equal(Core.toToneless("nǚ"), "nv");
});

check("无声调关键字也能高亮带声调拼音", () => {
  assert.equal(Core.highlight("biāo", ["biao"]), "<mark>biāo</mark>");
  assert.equal(Core.highlight("lǚ", ["lv"]), "<mark>lǚ</mark>");
  assert.equal(Core.highlight("lǚ", ["lu"]), "<mark>lǚ</mark>");
  assert.equal(Core.highlight("huǒ yán yàn yì", ["huo"]), "<mark>huǒ</mark> yán yàn yì");
});

check("PWA 版本 v5、版本号显示与更新横幅", () => {
  const sw = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.ok(sw.includes("spz-cache-v5"));
  assert.ok(sw.includes("SKIP_WAITING") && !sw.includes("return self.skipWaiting();"));
  assert.ok(html.includes('id="updateBanner"') && html.includes("app.js?v=5"));
  assert.ok(html.includes('id="appVersion"') && html.includes("v5.2026.12.25"));
  assert.ok(!html.includes("数据来源"));
  assert.ok(html.includes("支持离线使用"));
  assert.ok(app.includes('VERSION = "5.2026.12.25"') && app.includes('"appVersion"'));
  assert.ok(app.includes("visibilitychange") && !app.includes("setInterval") && app.includes("SKIP_WAITING"));
});

console.log(passed + " 项通过" + (process.exitCode ? "，存在失败项" : ""));
