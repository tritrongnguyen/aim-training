#!/usr/bin/env node
// node agent.js "câu hỏi" [file-log]
// Cần GEMINI_API_KEY (biến môi trường hoặc promptings/.env). Node 18+.
const fs = require("fs");
const path = require("path");
const { declaration, runTool } = require("./tool");

function loadEnv() {
  const file = path.join(__dirname, "../../promptings/.env");
  const env = {};
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*["']?(.*?)["']?\s*$/);
      if (m) env[m[1]] = m[2];
    }
  }
  return { ...env, ...process.env };
}

async function main() {
  const [question, logFile] = process.argv.slice(2);
  if (!question) throw new Error('Cách dùng: node agent.js "câu hỏi" [file-log]');
  const env = loadEnv();
  if (!env.GEMINI_API_KEY) throw new Error("Thiếu GEMINI_API_KEY");
  const model = env.GEMINI_MODEL || "gemini-2.5-flash";

  const lines = [];
  const log = (label, value) => {
    const line = `[${label}] ${typeof value === "string" ? value : JSON.stringify(value)}`;
    lines.push(line);
    console.log(line);
  };
  log("time", new Date().toISOString());
  log("model", model);
  log("user", question);

  const contents = [{ role: "user", parts: [{ text: question }] }];
  try {
    for (let turn = 0; turn < 5; turn++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({ contents, tools: [{ functionDeclarations: [declaration] }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(`API ${res.status}: ${data.error?.message}`);
      const parts = data.candidates?.[0]?.content?.parts || [];
      const calls = parts.filter((p) => p.functionCall);
      if (!calls.length) {
        log("assistant", parts.map((p) => p.text || "").join("").trim());
        return;
      }
      // Gửi lại nguyên lượt của model, kèm thoughtSignature nếu có.
      contents.push({ role: "model", parts });
      const responses = calls.map(({ functionCall: { id, name, args = {} } }) => {
        log("tool_call", { name, args });
        const response = runTool(name, args);
        log("tool_result", response);
        return { functionResponse: { ...(id && { id }), name, response } };
      });
      contents.push({ role: "user", parts: responses });
    }
    throw new Error("Quá 5 lượt gọi tool");
  } finally {
    if (logFile) fs.writeFileSync(logFile, lines.join("\n") + "\n");
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
