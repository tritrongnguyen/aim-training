#!/usr/bin/env node
// Usage:
//   node promptings/call.js <prompt-file.txt|prompt-file.xml> [--var name=value ...] [--model <id>] [--max-tokens <n>]
//
// Template variables:
//   A prompt may contain placeholders like {{ten_khach}}. Pass values with --var.
//   - Strict: if a placeholder has no matching --var, the call stops with an error.
//   - Escaped: values from --var are escaped (& < >) so they cannot close or open XML tags.
//     Text written in the template itself is not escaped.
//
// Logging:
//   Each call appends one JSON line to promptings/logs/calls.jsonl with the template id,
//   its version (git commit that last changed it, "-dirty" if modified), and SHA-256 hashes
//   of the raw template and the rendered prompt. The prompt text and the key are not logged.
//
// Reads GEMINI_API_KEY from promptings/.env (or the environment) and sends the prompt to the Gemini API.
// Uses only Node built-ins (Node 18+ for global fetch) — no npm install needed.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const SCRIPT_DIR = __dirname;
const REPO_DIR = path.resolve(SCRIPT_DIR, "..");
const ENV_FILE = path.join(SCRIPT_DIR, ".env");
const LOG_DIR = path.join(SCRIPT_DIR, "logs");
const LOG_FILE = path.join(LOG_DIR, "calls.jsonl");
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_MAX_TOKENS = 4096;
const ALLOWED_EXT = [".txt", ".xml"];
const PLACEHOLDER = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;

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
  const args = { file: null, model: null, maxTokens: null, vars: {}, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--model") args.model = argv[++i];
    else if (a === "--max-tokens") args.maxTokens = Number(argv[++i]);
    else if (a === "--var") {
      const pair = argv[++i] || "";
      const eq = pair.indexOf("=");
      if (eq <= 0) throw new Error(`--var must look like name=value, got: ${pair}`);
      args.vars[pair.slice(0, eq).trim()] = pair.slice(eq + 1);
    }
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

// Escape user-supplied values so they cannot break XML-style tags in the prompt.
function escapeValue(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Strict rendering: every {{name}} must have a value, otherwise throw.
function render(template, vars) {
  const names = [...new Set([...template.matchAll(PLACEHOLDER)].map((m) => m[1]))];
  const missing = names.filter((n) => !(n in vars));
  if (missing.length) {
    throw new Error(`Missing template variable(s): ${missing.join(", ")}. Pass them with --var name=value`);
  }
  const rendered = template.replace(PLACEHOLDER, (_, name) => escapeValue(vars[name]));
  const unused = Object.keys(vars).filter((n) => !names.includes(n));
  return { rendered, names, unused };
}

function sha256(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

// Version = last git commit that touched the template; "-dirty" if it has uncommitted changes.
function templateVersion(file) {
  try {
    const rel = path.relative(REPO_DIR, file);
    const commit = execFileSync("git", ["log", "-1", "--format=%h", "--", rel], {
      cwd: REPO_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const dirty = execFileSync("git", ["status", "--porcelain", "--", rel], {
      cwd: REPO_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (!commit) return "uncommitted";
    return dirty ? `${commit}-dirty` : commit;
  } catch {
    return "unknown";
  }
}

function writeLog(entry) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + "\n", "utf8");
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
    console.log("Usage: node promptings/call.js <prompt-file.txt|prompt-file.xml> [--var name=value ...] [--model <id>] [--max-tokens <n>]");
    process.exit(args.help ? 0 : 1);
  }

  const promptPath = resolvePromptFile(args.file);
  const templateId = path.basename(promptPath);
  const started = Date.now();
  const log = {
    ts: new Date().toISOString(),
    template: templateId,
    version: templateVersion(promptPath),
    template_sha256: null,
    rendered_sha256: null,
    vars: Object.keys(args.vars),
    model: null,
    status: "error",
    error: null,
    duration_ms: null,
    reply_chars: null,
  };

  try {
    const template = fs.readFileSync(promptPath, "utf8");
    if (!template.trim()) throw new Error(`Prompt file is empty: ${promptPath}`);
    log.template_sha256 = sha256(template);

    const { rendered, unused } = render(template, args.vars);
    log.rendered_sha256 = sha256(rendered);
    if (unused.length) console.error(`Warning: unused --var: ${unused.join(", ")}`);

    const env = { ...loadEnvFile(ENV_FILE), ...process.env };
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) throw new Error(`GEMINI_API_KEY not set. Add it to ${ENV_FILE}`);

    const model = args.model || env.GEMINI_MODEL || DEFAULT_MODEL;
    const maxTokens = args.maxTokens || Number(env.GEMINI_MAX_TOKENS) || DEFAULT_MAX_TOKENS;
    log.model = model;

    console.error(`→ Sending ${templateId} (version ${log.version}) to ${model}...`);
    const reply = await callGemini({ apiKey, model, maxTokens, prompt: rendered });
    log.status = "ok";
    log.reply_chars = reply.length;
    console.log(reply);
  } catch (err) {
    log.error = err.message;
    throw err;
  } finally {
    log.duration_ms = Date.now() - started;
    writeLog(log);
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
