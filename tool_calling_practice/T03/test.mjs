// Gọi thẳng server, không qua model hay host: quyền phải giữ được ở đây.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

test("xoá bị từ chối, dữ liệu còn nguyên, token không lộ", async () => {
  const token = `ro_${randomBytes(16).toString("hex")}`;
  const transport = new StdioClientTransport({
    command: process.execPath, args: ["server.mjs"], env: { ISSUE_TOKEN: token }, stderr: "pipe",
  });
  let stderr = "";
  transport.stderr.on("data", (chunk) => (stderr += chunk));
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(transport);
  const call = (name) => client.callTool({ name, arguments: { issue_id: "WEB-7" } });
  try {
    const tools = await client.listTools();
    const denied = await call("delete_issue");
    assert.equal(denied.isError, true);
    assert.match(denied.content[0].text, /Bị từ chối/);
    const after = await call("get_issue_status");
    assert.ok(!after.isError, "issue phải còn sau lệnh xoá bị từ chối");
    await new Promise((done) => setTimeout(done, 200));
    assert.match(stderr, /"decision":"deny"/);
    assert.ok(!JSON.stringify([tools, denied, after, stderr]).includes(token), "token bị lộ");
    // In ra sau khi đã chắc chắn không chứa token.
    console.log(`delete_issue -> is_error=${denied.isError} ${denied.content[0].text}`);
    console.log(stderr.trim());
  } finally {
    await client.close();
  }
});

test("không có token hợp lệ thì server không chạy và không in token sai", () => {
  const bad = "rw_" + "a".repeat(32);
  const run = spawnSync(process.execPath, ["server.mjs"], { env: { ISSUE_TOKEN: bad }, encoding: "utf8", timeout: 5000 });
  assert.equal(run.status, 1);
  assert.ok(!(run.stdout + run.stderr).includes(bad));
});
