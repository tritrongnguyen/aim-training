#!/usr/bin/env node
// Usage:
//   node promptings/p01/run.js          gọi Gemini cho mọi file trong inputs/, ghi outputs/, rồi kiểm tra
//   node promptings/p01/run.js --check  chỉ kiểm tra các file đã có trong outputs/ (không gọi API)
// <system_prompt>, <instructions>, <output_schema>, <examples> đi vào systemInstruction;
// <data> đi vào lượt user. Key đọc từ promptings/.env.

const fs = require("fs");
const path = require("path");

const DIR = __dirname;
const IN = path.join(DIR, "inputs");
const OUT = path.join(DIR, "outputs");
const schema = require("./schema.json");

function typeOf(v) {
  if (v === null) return "null";
  return Array.isArray(v) ? "array" : typeof v;
}

// Chỉ hỗ trợ các từ khóa JSON Schema mà schema.json dùng.
function validate(v, s, at = "$") {
  const errors = [];
  if (s.enum && !s.enum.includes(v)) errors.push(`${at}: giá trị ngoài enum`);
  if (s.type && ![].concat(s.type).includes(typeOf(v))) return [`${at}: sai kiểu ${typeOf(v)}`];
  if (s.maxLength && typeof v === "string" && [...v].length > s.maxLength) errors.push(`${at}: quá ${s.maxLength} ký tự`);
  if (s.items && Array.isArray(v)) v.forEach((x, i) => errors.push(...validate(x, s.items, `${at}[${i}]`)));
  if (s.properties && typeOf(v) === "object") {
    for (const k of s.required || []) if (!(k in v)) errors.push(`${at}: thiếu khóa ${k}`);
    for (const k of Object.keys(v)) {
      if (s.properties[k]) errors.push(...validate(v[k], s.properties[k], `${at}.${k}`));
      else if (s.additionalProperties === false) errors.push(`${at}: thừa khóa ${k}`);
    }
  }
  return errors;
}

// Ràng buộc liên trường (R3, R6, R8, R10) mà schema không diễn tả được.
function crossCheck(o, source) {
  const errors = [];
  for (const x of [...o.tieu_chi, ...o.diem_chua_ro]) {
    if (!x.trich_dan || !source.includes(x.trich_dan)) errors.push(`R3: trích dẫn không có trong input: ${x.trich_dan}`);
  }
  for (const t of o.tieu_chi) {
    if (o.diem_chua_ro.some((d) => d.trich_dan.includes(t.trich_dan))) errors.push(`R6: ${t.id} trích từ câu đang chưa rõ`);
  }
  o.tieu_chi.forEach((t, i) => {
    if (t.id !== `AC${i + 1}`) errors.push(`R8: id thứ ${i + 1} là ${t.id}`);
  });
  if (o.tinh_nang === null && (o.tieu_chi.length || o.diem_chua_ro.length)) errors.push("R10: tinh_nang null nhưng mảng không rỗng");
  return errors;
}

function check(text, source) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return ["R1: không phải JSON thuần"];
  }
  const errors = validate(obj, schema);
  return errors.length ? errors : crossCheck(obj, source);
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

async function generate(env, model, system, user) {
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
  if (!res.ok) throw new Error(`API ${res.status}: ${data.error?.message}`);
  return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const names = fs.readdirSync(IN).filter((f) => f.endsWith(".txt")).sort();
  if (!checkOnly) {
    const env = loadEnv();
    if (!env.GEMINI_API_KEY) throw new Error("Thiếu GEMINI_API_KEY trong promptings/.env");
    const model = env.GEMINI_MODEL || "gemini-2.5-flash";
    const prompt = fs.readFileSync(path.join(DIR, "prompt.xml"), "utf8");
    const at = prompt.indexOf("  <data>");
    const system = prompt.slice(0, at).replace("<prompt>", "").trim();
    const template = prompt.slice(at).replace("</prompt>", "").trim();
    fs.mkdirSync(OUT, { recursive: true });
    for (const name of names) {
      const requirement = fs.readFileSync(path.join(IN, name), "utf8").trim();
      const reply = await generate(env, model, system, template.replace("{{yeu_cau}}", () => escapeXml(requirement)));
      // Lưu nguyên văn, không sửa, để việc kiểm tra phản ánh đúng model.
      fs.writeFileSync(path.join(OUT, name.replace(".txt", ".json")), reply);
    }
    console.log(`Model: ${model}`);
  }
  let failed = 0;
  for (const name of names) {
    const file = path.join(OUT, name.replace(".txt", ".json"));
    const errors = fs.existsSync(file) ? check(fs.readFileSync(file, "utf8"), fs.readFileSync(path.join(IN, name), "utf8")) : ["chưa có output"];
    if (errors.length) failed++;
    console.log(`${errors.length ? "FAIL" : "PASS"} ${path.basename(file)} ${errors.join("; ")}`);
  }
  console.log(`${names.length - failed}/${names.length} đúng schema`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
