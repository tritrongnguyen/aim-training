// Gọi thử tool, resource, prompt. Mặc định qua stdio (client tự chạy server);
// đặt MCP_URL để gọi server HTTP đang chạy sẵn.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({ name: "smoke-test", version: "1.0.0" });
const url = process.env.MCP_URL;
await client.connect(
  url
    ? new StreamableHTTPClientTransport(new URL(url))
    : new StdioClientTransport({
        command: process.execPath,
        args: [fileURLToPath(new URL("./index.js", import.meta.url))],
      }),
);
console.log(`Transport: ${url ? `Streamable HTTP ${url}` : "stdio"}`);

async function show(label: string, promise: Promise<unknown>) {
  const result = await promise;
  console.log(`\n=== ${label}\n${JSON.stringify(result, null, 2)}`);
  return result as any;
}
const call = (name: string, args: Record<string, unknown>) =>
  show(`${name} ${JSON.stringify(args)}`, client.callTool({ name, arguments: args }));

try {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_issue_status", "search_issues"]);

  const found = await call("search_issues", { query: "đăng nhập" });
  assert.equal(JSON.parse(found.content[0].text).total, 2);
  assert.ok(!(await call("get_issue_status", { issue_id: "PROJ-123" })).isError);
  assert.ok((await call("get_issue_status", { issue_id: "NOPE-1" })).isError);
  assert.ok((await call("get_issue_status", { issue_id: "bad" })).isError);
  assert.ok((await call("get_issue_status", { issue_id: "WEB-7", extra: 1 })).isError);

  await show("resources", client.listResources());
  await show("resource templates", client.listResourceTemplates());
  await show("read issue://id/WEB-7", client.readResource({ uri: "issue://id/WEB-7" }));
  await assert.rejects(client.readResource({ uri: "issue://id/NOPE-1" }));

  await show("prompts", client.listPrompts());
  await show(
    "prompt summarize_issue",
    client.getPrompt({ name: "summarize_issue", arguments: { issue_id: "PROJ-123" } }),
  );
  console.log("\nTẤT CẢ KIỂM TRA ĐỀU ĐẠT");
} finally {
  await client.close();
}
