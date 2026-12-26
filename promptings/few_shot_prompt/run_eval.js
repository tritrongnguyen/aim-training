#!/usr/bin/env node
// Compare two few-shot prompt versions on a fixed holdout set.
//
//   node promptings/few_shot_prompt/run_eval.js [--runs 2]
//
// For each holdout task and each version (v1 = p02 order, v2 = p02_updated order):
//   1. render the template with the holdout task via promptings/call.js
//   2. extract the Java code from the reply
//   3. grade it with rule-based checks, including a real javac compile
// Writes raw replies to results/raw/, scores to results/scores.json,
// and a comparison table to results/comparison.md.
//
// The holdout set and the grader are never changed between versions.

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const HERE = __dirname;
const CALL = path.join(HERE, "..", "call.js");
const HOLDOUT = path.join(HERE, "holdout.json");
const RESULTS = path.join(HERE, "results");
const RAW = path.join(RESULTS, "raw");
const VERSIONS = {
  v1: path.join(HERE, "v1_template.txt"),
  v2: path.join(HERE, "v2_template.txt"),
};
const MAX_TOKENS = 8192;
const GAP_MS = 8000;
const RETRY_MS = 30000;

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i === -1 ? dflt : process.argv[i + 1];
}

function callModel(template, tacVu) {
  const args = [CALL, template, "--var", `tac_vu=${tacVu}`, "--max-tokens", String(MAX_TOKENS)];
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return { ok: true, text: execFileSync("node", args, {
        encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 240000,
      }) };
    } catch (e) {
      const msg = (e.stderr || e.message || "").toString().trim();
      if (attempt === 2) return { ok: false, text: msg };
      console.error(`  call failed, retrying in 30s: ${msg.slice(0, 120)}`);
      sleep(RETRY_MS);
    }
  }
}

// Pull Java code out of the reply: all ```java blocks, or the whole reply if none.
function extractJava(reply) {
  const blocks = [...reply.matchAll(/```java\s*([\s\S]*?)```/g)].map((m) => m[1]);
  if (blocks.length === 0) return reply;
  return blocks.join("\n");
}

// Merge code into one compilable file: hoist imports, drop package lines,
// and drop "public" on top-level types so several classes can share one file.
function toSingleFile(code) {
  const imports = new Set();
  const body = [];
  for (const line of code.split("\n")) {
    if (/^\s*package\s/.test(line)) continue;
    if (/^\s*import\s/.test(line)) { imports.add(line.trim()); continue; }
    body.push(line.replace(/^public\s+((final|abstract)\s+)?(class|interface|enum|record)\b/, (m) => m.replace(/^public\s+/, "")));
  }
  return [...imports].join("\n") + "\n" + body.join("\n");
}

function compiles(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fewshot-"));
  const file = path.join(dir, "Eval.java");
  fs.writeFileSync(file, source, "utf8");
  try {
    execFileSync("javac", ["-d", dir, file], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
    return { ok: true, error: "" };
  } catch (e) {
    return { ok: false, error: (e.stderr || e.message || "").toString().split("\n").slice(0, 6).join("\n") };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function grade(reply, requiredNames) {
  const code = extractJava(reply);
  const source = toSingleFile(code);
  const comp = compiles(source);
  const checks = {
    compiles: comp.ok,
    names_all: requiredNames.every((n) => new RegExp(`\\b${n}\\b`).test(code)),
    illegal_argument: /IllegalArgumentException/.test(code),
    javadoc: (code.match(/\/\*\*/g) || []).length >= 3 && /@param/.test(code) && /@return/.test(code),
    main_method: /static\s+void\s+main\s*\(/.test(code),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  return { checks, score: passed / Object.keys(checks).length, compile_error: comp.error };
}

function main() {
  const runs = Number(arg("--runs", 2));
  const holdout = JSON.parse(fs.readFileSync(HOLDOUT, "utf8"));
  const holdoutHash = crypto.createHash("sha256").update(fs.readFileSync(HOLDOUT)).digest("hex");
  fs.mkdirSync(RAW, { recursive: true });

  const rows = [];
  for (const item of holdout) {
    for (const [ver, template] of Object.entries(VERSIONS)) {
      for (let r = 1; r <= runs; r++) {
        const tag = `${ver}_${item.id}_r${r}`;
        console.error(`→ ${tag}`);
        const res = callModel(template, item.tac_vu);
        if (!res.ok) {
          rows.push({ version: ver, item: item.id, run: r, error: res.text });
        } else {
          fs.writeFileSync(path.join(RAW, `${tag}.txt`), res.text, "utf8");
          rows.push({ version: ver, item: item.id, run: r, ...grade(res.text, item.ten_bat_buoc) });
        }
        sleep(GAP_MS);
      }
    }
  }
  fs.writeFileSync(path.join(RESULTS, "scores.json"), JSON.stringify(rows, null, 2), "utf8");

  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const scoresFor = (ver, id) => rows.filter((x) => x.version === ver && (!id || x.item === id) && !x.error).map((x) => x.score);
  const compRate = (ver, id) => {
    const xs = rows.filter((x) => x.version === ver && (!id || x.item === id) && !x.error);
    return xs.length ? `${xs.filter((x) => x.checks.compiles).length}/${xs.length}` : "-";
  };
  const pct = (x) => (Number.isNaN(x) ? "-" : `${(x * 100).toFixed(0)}%`);

  const lines = [
    "# So sánh few-shot prompt: v1 (p02) và v2 (p02_updated)",
    "",
    `Holdout: \`holdout.json\`, SHA-256 \`${holdoutHash}\`. Không đổi giữa hai phiên bản.`,
    `Số lần chạy mỗi ca: ${runs}. Model và khóa lấy từ \`.env\` qua \`call.js\`.`,
    "",
    "| Ca | v1 điểm TB | v2 điểm TB | v1 biên dịch được | v2 biên dịch được |",
    "|----|-----------|-----------|------------------|------------------|",
    ...holdout.map((it) => `| ${it.id} | ${pct(mean(scoresFor("v1", it.id)))} | ${pct(mean(scoresFor("v2", it.id)))} | ${compRate("v1", it.id)} | ${compRate("v2", it.id)} |`),
    `| **Tổng** | **${pct(mean(scoresFor("v1")))}** | **${pct(mean(scoresFor("v2")))}** | **${compRate("v1")}** | **${compRate("v2")}** |`,
    "",
    "Điểm = số kiểm tra đạt / 5. Năm kiểm tra: biên dịch bằng javac, đủ tên class/interface/factory, có IllegalArgumentException, có Javadoc (@param, @return), có method main.",
    "",
    "Lưu ý: holdout chỉ có 6 ca và mỗi ca chạy vài lần, nên chênh lệch nhỏ có thể do ngẫu nhiên. Kiểm tra bằng javac và tên class là kiểm tra tự động, không đánh giá chất lượng thiết kế.",
  ];
  fs.writeFileSync(path.join(RESULTS, "comparison.md"), lines.join("\n") + "\n", "utf8");
  console.log(lines.join("\n"));
}

main();
