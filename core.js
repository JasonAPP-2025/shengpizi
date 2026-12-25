/* 生僻字速查表 · 检索核心（浏览器与 Node 测试共用） */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.SPZCore = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /** 去声调并统一 ü → v，例如 "lǚ" → "lv" */
  function toToneless(text) {
    return String(text == null ? "" : text)
      .toLowerCase()
      .replace(/[üǖǘǚǜ]/g, "v")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /** 无声调拼音的两种写法：ü 记作 v，以及按键盘习惯记作 u */
  function tonelessVariants(pinyin) {
    var a = toToneless(pinyin);
    var b = a.replace(/v/g, "u");
    return a === b ? [a] : [a, b];
  }

  /** 拼音首字母，例如 "xuān / sòng" → "xs" */
  function initials(pinyin) {
    return toToneless(pinyin)
      .split(/[^a-z]+/)
      .filter(Boolean)
      .map(function (s) { return s.charAt(0); })
      .join("");
  }

  /** 为每条记录预生成检索串 */
  function buildIndex(rows) {
    return rows.map(function (r) {
      var variants = tonelessVariants(r.pinyin);
      var hay = [r.word, r.pinyin, r.meaning, r.cat, initials(r.pinyin)]
        .concat(variants)
        .join("\n")
        .toLowerCase();
      return Object.assign({}, r, { _hay: hay });
    });
  }

  function parseTerms(query) {
    return String(query == null ? "" : query)
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  /** 关键字（空格分隔，AND） + 类别筛选 */
  function filterRows(indexed, options) {
    var opts = options || {};
    var terms = parseTerms(opts.query);
    var cat = opts.cat || "全部";
    return indexed.filter(function (r) {
      if (cat !== "全部" && r.cat !== cat) return false;
      return terms.every(function (t) { return r._hay.indexOf(t) !== -1; });
    });
  }

  /** 各类型在当前关键字下的条数（用于类别标签） */
  function countByCategory(indexed, query) {
    var terms = parseTerms(query);
    var counts = {};
    indexed.forEach(function (r) {
      var ok = terms.every(function (t) { return r._hay.indexOf(t) !== -1; });
      if (ok) counts[r.cat] = (counts[r.cat] || 0) + 1;
    });
    return counts;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /** 单字符折叠：ü 家族→v（u 版→u），去声调，长度与原字符一一对应 */
  function foldChars(text) {
    var src = String(text == null ? "" : text);
    var fv = "";
    var fu = "";
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      var base = ch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (base.length !== 1) base = ch.toLowerCase();
      if (/[üǖǘǚǜ]/.test(ch)) {
        fv += "v";
        fu += "u";
      } else {
        fv += base;
        fu += base;
      }
    }
    return { v: fv, u: fu };
  }

  /** 转义后在命中处包 <mark>（支持无声调拼音命中带声调文本） */
  function highlight(text, terms) {
    var src = String(text == null ? "" : text);
    var list = (terms || []).filter(Boolean);
    if (!list.length) return escapeHtml(src);

    var folded = foldChars(src);
    var ranges = [];
    list.forEach(function (term) {
      var t = String(term).toLowerCase();
      [folded.v, src.toLowerCase(), folded.u].forEach(function (hay) {
        var from = 0;
        var at;
        while ((at = hay.indexOf(t, from)) !== -1) {
          ranges.push([at, at + t.length]);
          from = at + Math.max(1, t.length);
        }
      });
    });
    if (!ranges.length) return escapeHtml(src);

    ranges.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) {
        if (r[1] > last[1]) last[1] = r[1];
      } else {
        merged.push([r[0], r[1]]);
      }
    });

    var out = "";
    var cursor = 0;
    merged.forEach(function (r) {
      out += escapeHtml(src.slice(cursor, r[0])) + "<mark>" + escapeHtml(src.slice(r[0], r[1])) + "</mark>";
      cursor = r[1];
    });
    return out + escapeHtml(src.slice(cursor));
  }

  return {
    toToneless: toToneless,
    tonelessVariants: tonelessVariants,
    initials: initials,
    buildIndex: buildIndex,
    parseTerms: parseTerms,
    filterRows: filterRows,
    countByCategory: countByCategory,
    escapeHtml: escapeHtml,
    highlight: highlight
  };
});
