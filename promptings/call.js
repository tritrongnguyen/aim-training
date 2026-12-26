#!/usr/bin/env node
// Usage:
//   node promptings/call.js <prompt-file.txt|prompt-file.xml> [--model <model-id>] [--max-tokens <n>]
//
// Reads GEMINI_API_KEY from promptings/.env (or the environment),
// sends the prompt file content to the Gemini API (Google AI), and prints the reply.
// Uses only Node built-ins (Node 18+ for global fetch) — no npm install needed.

const fs = require("fs");
const path = require("path");

const SCRIPT_DIR = __dirname;
const ENV_FILE = path.join(SCRIPT_DIR, ".env");
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_MAX_TOKENS = 4096;
const ALLOWED_EXT = [".txt", ".xml"];

// Minimal .env parser: KEY=VALUE per line, supports # comments and optional quotes.
function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const result = {};
  for (const rawLine of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim().replace(/^export\s+/, "");
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function parseArgs(argv) {
  const args = { file: null, model: null, maxTokens: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--model") args.model = argv[++i];
    else if (a === "--max-tokens") args.maxTokens = Number(argv[++i]);
    else if (a === "-h" || a === "--help") args.help = true;
    else if (!args.file) args.file = a;
    else throw new Error(`Unexpected argument: ${a}`);
  }
  return args;
}

function resolvePromptFile(input) {
  // Try the path as given (relative to cwd), then inside promptings/.
  const candidates = [path.resolve(process.cwd(), input), path.resolve(SCRIPT_DIR, input)];
  const found = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!found) throw new Error(`Prompt file not found: ${input}`);
  const ext = path.extname(found).toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) {
    throw new Error(`Unsupported file type "${ext}". Use one of: ${ALLOWED_EXT.join(", ")}`);
  }
  return found;
}

async function callGemini({ apiKey, model, maxTokens, prompt }) {
  const url = `${API_BASE}/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: maxTokens },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || res.statusText;
    throw new Error(`API error ${res.status}: ${msg}`);
  }

  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts || [])
    .map((part) => part.text || "")
    .join("");
  if (!text) {
    const reason = candidate?.finishReason || data.promptFeedback?.blockReason || "unknown";
    throw new Error(`No text in response (finishReason: ${reason})`);
  }
  return text;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.file) {
    console.log("Usage: node promptings/call.js <prompt-file.txt|prompt-file.xml> [--model <id>] [--max-tokens <n>]");
    process.exit(args.help ? 0 : 1);
  }

  const env = { ...loadEnvFile(ENV_FILE), ...process.env };
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(`GEMINI_API_KEY not set. Add it to ${ENV_FILE}`);
  }

  const promptPath = resolvePromptFile(args.file);
  const prompt = fs.readFileSync(promptPath, "utf8");
  if (!prompt.trim()) throw new Error(`Prompt file is empty: ${promptPath}`);

  const model = args.model || env.GEMINI_MODEL || DEFAULT_MODEL;
  const maxTokens = args.maxTokens || Number(env.GEMINI_MAX_TOKENS) || DEFAULT_MAX_TOKENS;

  console.error(`→ Sending ${path.basename(promptPath)} to ${model}...`);
  const reply = await callGemini({ apiKey, model, maxTokens, prompt });
  console.log(reply);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
