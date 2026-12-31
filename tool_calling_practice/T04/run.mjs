// Đo độ chính xác chọn tool trên bộ có nhãn, với 3 tool của connector T03.
//   cd tool_calling_practice/T03 && npm ci && cd ../../ && node tool_calling_practice/T04/run.mjs
// Cần `claude` đã đăng nhập (24 lượt API). Chỉ tính tool ĐẦU TIÊN model gọi; không tool nào chạy được.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const here = import.meta.dirname;
const t03 = join(here, "../T03");
if (!existsSync(join(t03, "node_modules"))) throw new Error("Chạy `npm ci` trong tool_calling_practice/T03 trước.");
const cases = JSON.parse(readFileSync(join(here, "cases.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "t04-"));
for (const name of ["server.mjs", ".mcp.json"]) cpSync(join(t03, name), join(work, name));
symlinkSync(join(t03, "node_modules"), join(work, "node_modules"));
const env = { ...process.env, ISSUE_TOKEN: `ro_${randomBytes(16).toString("hex")}` };

let model = "?";
const rows = cases.map(({ prompt, expect }, i) => {
  const run = spawnSync("claude", ["-p", prompt, "--output-format", "stream-json", "--verbose", "--tools", "",
    "--mcp-config", ".mcp.json", "--strict-mcp-config", "--setting-sources", "project", "--max-budget-usd", "0.2"],
    { cwd: work, env, input: "", encoding: "utf8", timeout: 180000 });
  let got = null, finished = false;
  for (const raw of (run.stdout ?? "").split("\n").filter(Boolean)) {
    const event = JSON.parse(raw);
    if (event.subtype === "init") model = event.model;
    if (event.type === "result") finished = true;
    for (const block of Array.isArray(event.message?.content) ? event.message.content : []) {
      if (block.type === "tool_use" && block.name.startsWith("mcp__issues__")) got ??= block.name.split("__")[2];
    }
  }
  if (!finished) throw new Error(`Ca ${i + 1} không chạy xong: ${(run.stderr ?? "").slice(0, 300)}`);
  console.log(`${i + 1}/${cases.length} ${got === expect ? "OK " : "SAI"} ${prompt} -> ${got}`);
  return { prompt, expect, got, ok: got === expect };
});
rmSync(work, { recursive: true, force: true });

const pct = (list) => `${list.filter((r) => r.ok).length}/${list.length}`;
const labels = [...new Set(cases.map((c) => c.expect))];
const out = ["# Độ chính xác chọn tool", "", `Model: \`${model}\`. 1 lượt mỗi ca.`, "",
  `**Tổng: ${pct(rows)}**`, "", "| Nhãn | Đúng |", "|---|---|",
  ...labels.map((l) => `| ${l ?? "không gọi tool"} | ${pct(rows.filter((r) => r.expect === l))} |`),
  "", "| Prompt | Mong đợi | Đã gọi | Kết quả |", "|---|---|---|---|",
  ...rows.map((r) => `| ${r.prompt} | ${r.expect ?? "không"} | ${r.got ?? "không"} | ${r.ok ? "đúng" : "**sai**"} |`)];
writeFileSync(join(here, "results.md"), out.join("\n") + "\n");
