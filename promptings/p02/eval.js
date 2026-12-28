#!/usr/bin/env node
// node promptings/p02/eval.js               chạy các lượt còn thiếu rồi chấm
// node promptings/p02/eval.js --score-only  chỉ chấm các file trong results/raw/
// Xóa một file trong results/raw/ để chạy lại lượt đó. Key đọc từ promptings/.env.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DIR = __dirname;
const RAW = path.join(DIR, "results", "raw");
const VERSIONS = ["v1", "v2", "v3", "v4"];
const RUNS = 2;
const GAP_MS = 4500; // gói miễn phí cho 15 lượt mỗi phút
const schema = require("./schema.json");
const holdout = require("./holdout.json");

const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8");
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 12);
const rawFile = (v, id, r) => path.join(RAW, `${v}_${id}_r${r}.txt`);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function typeOf(v) {
  if (v === null) return "null";
  return Array.isArray(v) ? "array" : typeof v;
}

// Chỉ hỗ trợ các từ khóa JSON Schema mà schema.json dùng.
function validate(v, s) {
  if (s.enum) return s.enum.includes(v);
  if (s.type && ![].concat(s.type).includes(typeOf(v))) return false;
  if (s.items && Array.isArray(v)) return v.every((x) => validate(x, s.items));
  if (s.properties) {
    return (s.required || []).every((k) => k in v) && Object.keys(v).every((k) => s.properties[k] && validate(v[k], s.properties[k]));
  }
  return true;
}

// Bốn tiêu chí chấm; một lượt "đạt" khi đúng cả bốn.
function score(text, item) {
  const fail = { dinh_dang: false, trich_dan: false, tieu_chi: false, chua_ro: false };
  // Nội dung được chấm sau khi bỏ khối ```; riêng định dạng chấm trên văn bản gốc.
  const fenced = text.trim().startsWith("```");
  let o;
  try {
    o = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return fail;
  }
  if (!validate(o, schema)) return fail;
  const all = [...o.tieu_chi, ...o.diem_chua_ro];
  const counts = {};
  for (const t of o.tieu_chi) counts[t.loai] = (counts[t.loai] || 0) + 1;
  const keys = item.gold.chua_ro;
  const sorted = (x) => JSON.stringify(Object.entries(x).sort());
  return {
    // JSON thuần, đúng schema, đúng thứ tự khóa
    dinh_dang: !fenced && Object.keys(o).join() === "tinh_nang,diem_chua_ro,tieu_chi",
    trich_dan: all.every((x) => x.trich_dan && item.yeu_cau.includes(x.trich_dan)) && o.tieu_chi.every((t, i) => t.id === `AC${i + 1}`),
    tieu_chi: (o.tinh_nang !== null) === item.gold.co_yeu_cau && sorted(counts) === sorted(item.gold.loai),
    chua_ro:
      keys.every((k) => o.diem_chua_ro.some((d) => d.trich_dan.includes(k))) &&
      o.diem_chua_ro.every((d) => keys.some((k) => d.trich_dan.includes(k))) &&
      !o.tieu_chi.some((t) => keys.some((k) => t.trich_dan.includes(k))),
  };
}

function loadEnv() {
  const file = path.join(DIR, "..", ".env");
  const env = {};
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*["']?(.*?)["']?\s*$/);
      if (m) env[m[1]] = m[2];
    }
  }
  return { ...env, ...process.env };
}

const escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function generate(env, model, prompt, requirement) {
  const at = prompt.indexOf("  <data>");
  const system = prompt.slice(0, at).replace("<prompt>", "").trim();
  const user = prompt.slice(at).replace("</prompt>", "").trim().replace("{{yeu_cau}}", () => escapeXml(requirement));
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 4096 },
      }),
    });
    const data = await res.json();
    if (res.ok) return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
    if (![429, 503].includes(res.status) || attempt === 3) throw new Error(`API ${res.status}: ${data.error?.message}`);
    await sleep(30000);
  }
}

async function run() {
  const env = loadEnv();
  if (!env.GEMINI_API_KEY) throw new Error("Thiếu GEMINI_API_KEY trong promptings/.env");
  const model = env.GEMINI_MODEL || "gemini-2.5-flash";
  // Xen kẽ v1 và v2 để nếu dừng giữa chừng, hai bên vẫn có số lượt gần bằng nhau.
  for (let r = 1; r <= RUNS; r++) {
    for (const item of holdout) {
      for (const v of VERSIONS) {
        if (fs.existsSync(rawFile(v, item.id, r))) continue;
        const reply = await generate(env, model, read(`prompt_${v}.xml`), item.yeu_cau);
        fs.writeFileSync(rawFile(v, item.id, r), reply);
        await sleep(GAP_MS);
      }
    }
  }
  fs.writeFileSync(
    path.join(DIR, "results", "run_info.json"),
    JSON.stringify({ model, temperature: 0, holdout: sha(read("holdout.json")), ...Object.fromEntries(VERSIONS.map((v) => [v, sha(read(`prompt_${v}.xml`))])) }, null, 2) + "\n",
  );
}

function report() {
  const rows = [];
  for (const item of holdout) {
    for (const v of VERSIONS) {
      for (let r = 1; r <= RUNS; r++) {
        if (!fs.existsSync(rawFile(v, item.id, r))) continue;
        const s = score(fs.readFileSync(rawFile(v, item.id, r), "utf8"), item);
        rows.push({ version: v, id: item.id, run: r, ...s, dat: Object.values(s).every(Boolean) });
      }
    }
  }
  const tally = (list, key) => `${list.filter((x) => x[key]).length}/${list.length}`;
  const of = (v, id) => rows.filter((x) => x.version === v && (!id || x.id === id));
  const metrics = [
    ["Đúng định dạng", "dinh_dang"],
    ["Trích dẫn và id đúng (bỏ khối ```)", "trich_dan"],
    ["Đúng số tiêu chí theo loại (bỏ khối ```)", "tieu_chi"],
    ["Đúng câu chưa rõ (bỏ khối ```)", "chua_ro"],
    ["**Đạt cả bốn**", "dat"],
  ];
  const head = `| ${VERSIONS.join(" | ")} |`;
  const line = `|${"---|".repeat(VERSIONS.length)}`;
  const table = [
    "# So sánh 4 phiên bản prompt trên holdout",
    "",
    "| Phiên bản | Chỉ dẫn | Ví dụ |",
    "|---|---|---|",
    "| v1 | 1 câu | 0 |",
    "| v2 | 1 câu | 5 |",
    "| v3 | R1–R10 kèm lý do | 0 |",
    "| v4 | R1–R10 kèm lý do | 5 |",
    "",
    `| Tiêu chí ${head}`,
    `|---${line}`,
    ...metrics.map(([name, key]) => `| ${name} | ${VERSIONS.map((v) => tally(of(v), key)).join(" | ")} |`),
    "",
    "## Theo từng case (số lượt đạt cả bốn)",
    "",
    `| Case | Nhóm ${head}`,
    `|---|---${line}`,
    ...holdout.map((h) => `| ${h.id} | ${h.nhom} | ${VERSIONS.map((v) => tally(of(v, h.id), "dat")).join(" | ")} |`),
    "",
  ].join("\n");
  const planned = holdout.length * RUNS * VERSIONS.length;
  const note =
    rows.length < planned
      ? `\n> **Lưu ý cho người chấm:** mới có ${rows.length}/${planned} lượt. Lần chạy bị dừng sớm vì giới hạn gói miễn phí của Gemini API, nên số lượt giữa các phiên bản không bằng nhau; so theo tỷ lệ và xem bảng từng case.\n`
      : "";
  fs.writeFileSync(path.join(DIR, "results", "comparison.md"), table + note);
  fs.writeFileSync(path.join(DIR, "results", "scores.json"), JSON.stringify(rows, null, 2) + "\n");
  console.log(table + note);
}

async function main() {
  fs.mkdirSync(RAW, { recursive: true });
  try {
    if (!process.argv.includes("--score-only")) await run();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
  report();
}

main();
