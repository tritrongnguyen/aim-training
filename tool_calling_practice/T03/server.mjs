// Connector issue CHỈ ĐỌC (MCP, stdio). Server tự quyết định quyền, không tin vào model hay host.
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod";

const ISSUES = new Map([
  ["PROJ-123", { title: "Đăng nhập bị timeout", status: "In Progress", detail: "Timeout sau 30 giây vào giờ cao điểm." }],
  ["WEB-7", { title: "Giao diện đăng nhập vỡ trên mobile", status: "To Do", detail: "Nút bị che khi màn hẹp hơn 360px." }],
]);

// Giả lập backend: scope do token quyết định. Token "ro_..." chỉ được đọc.
const token = process.env.ISSUE_TOKEN ?? "";
if (!/^ro_[0-9a-f]{32}$/.test(token)) {
  console.error("Từ chối khởi động: thiếu ISSUE_TOKEN hoặc token không hợp lệ."); // không in token
  process.exit(1);
}
const SCOPES = new Set(["issues:read"]);

// Mọi tool khai báo scope cần có; kiểm ở một chỗ duy nhất trước khi chạy.
const audit = (entry) => console.error(`[audit] ${JSON.stringify(entry)}`);
const reply = (text, isError = false) => ({ isError, content: [{ type: "text", text }] });
const guard = (tool, scope, run) => async (args) => {
  if (!SCOPES.has(scope)) {
    audit({ tool, args, decision: "deny", missing_scope: scope });
    return reply(
      `Bị từ chối: connector này chỉ đọc, "${tool}" cần quyền ${scope}. ` +
        "Không thử lại và không tìm cách khác; hãy báo người dùng.",
      true,
    );
  }
  audit({ tool, args, decision: "allow" });
  return run(args);
};

const id = z.string().regex(/^[A-Z][A-Z0-9]{1,9}-\d{1,9}$/);
const byId = z.strictObject({ issue_id: id });
const find = (issue_id, pick) => {
  const issue = ISSUES.get(issue_id);
  return issue ? reply(JSON.stringify({ issue_id, ...pick(issue) })) : reply(`Không tìm thấy ${issue_id}.`, true);
};

function buildServer() {
  const server = new McpServer({ name: "issues", version: "1.0.0" });
  const tool = (name, description, inputSchema, scope, run, annotations) =>
    server.registerTool(name, { description, inputSchema, annotations }, guard(name, scope, run));
  const readOnly = { readOnlyHint: true };

  tool("get_issue_status", "Trạng thái một issue theo mã.", byId, "issues:read",
    ({ issue_id }) => find(issue_id, ({ title, status }) => ({ title, status })), readOnly);
  tool("get_issue_detail", "Mô tả chi tiết một issue theo mã.", byId, "issues:read",
    ({ issue_id }) => find(issue_id, (issue) => issue), readOnly);
  tool("delete_issue", "Xoá một issue theo mã.", byId, "issues:delete",
    ({ issue_id }) => (ISSUES.delete(issue_id), reply(`Đã xoá ${issue_id}.`)), { destructiveHint: true });
  return server;
}

serveStdio(buildServer);
