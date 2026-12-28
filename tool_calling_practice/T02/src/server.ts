import {
  McpServer,
  ResourceNotFoundError,
  ResourceTemplate,
  completable,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import { ISSUES, STATUSES, findIssue, searchIssues } from "./data.js";

// Hàm chứ không phải hằng số: completable() gắn thuộc tính lên schema, và HTTP
// dựng server mới cho mỗi request, nên dùng chung một schema sẽ lỗi ở lần thứ hai.
const issueIdSchema = () => z
  .string()
  .regex(
    /^[A-Z][A-Z0-9]{1,9}-\d{1,9}$/,
    "issue_id sai định dạng: chữ hoa, dấu gạch ngang và số, ví dụ PROJ-123.",
  )
  .describe("Mã issue, ví dụ: PROJ-123, WEB-7, API2-4501.");

const json = (value: unknown) => JSON.stringify(value, null, 2);

const completeIssueId = (value: string) =>
  ISSUES.map((i) => i.issue_id).filter((id) => id.startsWith(value.toUpperCase()));

export function buildServer(): McpServer {
  const server = new McpServer({ name: "issue-server", version: "1.0.0" });

  // ---- Tools: model tự quyết định gọi ------------------------------------

  server.registerTool(
    "search_issues",
    {
      title: "Tìm kiếm issue",
      description:
        "Tìm issue theo từ khóa (trong mã, tiêu đề, mô tả) và/hoặc trạng thái. " +
        "Dùng khi chưa biết mã issue. Bỏ trống cả hai để liệt kê tất cả.",
      inputSchema: z.strictObject({
        query: z.string().max(100).optional().describe("Từ khóa, ví dụ: đăng nhập"),
        status: z.enum(STATUSES).optional().describe("Lọc theo trạng thái"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ query, status }) => {
      const results = searchIssues(query, status).map(({ description, ...rest }) => rest);
      return { content: [{ type: "text", text: json({ total: results.length, results }) }] };
    },
  );

  server.registerTool(
    "get_issue_status",
    {
      title: "Tra trạng thái issue",
      description:
        "Tra cứu trạng thái hiện tại của một issue (To Do, In Progress, Done) theo mã issue. " +
        "Chỉ dùng khi đã biết mã issue; nếu chưa biết, dùng search_issues. Không dùng để tạo hay sửa issue.",
      inputSchema: z.strictObject({ issue_id: issueIdSchema() }),
      annotations: { readOnlyHint: true },
    },
    async ({ issue_id }) => {
      const issue = findIssue(issue_id);
      if (!issue) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Không tìm thấy issue "${issue_id}". Dùng search_issues để tìm mã đúng, hoặc hỏi lại người dùng.`,
            },
          ],
        };
      }
      const { status, assignee } = issue;
      return { content: [{ type: "text", text: json({ issue_id, status, assignee }) }] };
    },
  );

  // ---- Resources: dữ liệu để người dùng/ứng dụng đính kèm vào ngữ cảnh ----

  server.registerResource(
    "all-issues",
    "issue://all",
    { title: "Danh sách issue", description: "Toàn bộ issue", mimeType: "application/json" },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: json(ISSUES) }],
    }),
  );

  server.registerResource(
    "issue",
    new ResourceTemplate("issue://id/{issue_id}", {
      list: async () => ({
        resources: ISSUES.map((i) => ({
          uri: `issue://id/${i.issue_id}`,
          name: `${i.issue_id}: ${i.title}`,
        })),
      }),
      complete: { issue_id: completeIssueId },
    }),
    { title: "Chi tiết issue", description: "Chi tiết một issue theo mã", mimeType: "application/json" },
    async (uri, { issue_id }) => {
      const issue = findIssue(String(issue_id));
      if (!issue) throw new ResourceNotFoundError(uri.href);
      return { contents: [{ uri: uri.href, mimeType: "application/json", text: json(issue) }] };
    },
  );

  // ---- Prompts: mẫu câu lệnh do người dùng chủ động chọn -------------------

  server.registerPrompt(
    "summarize_issue",
    {
      title: "Tóm tắt issue",
      description: "Tóm tắt một issue và đề xuất bước tiếp theo",
      argsSchema: z.object({ issue_id: completable(issueIdSchema(), completeIssueId) }),
    },
    ({ issue_id }) => {
      const issue = findIssue(issue_id);
      if (!issue) throw new Error(`Không tìm thấy issue "${issue_id}".`);
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Tóm tắt issue sau trong 2-3 câu và đề xuất bước tiếp theo:\n\n${json(issue)}`,
            },
          },
        ],
      };
    },
  );

  server.registerPrompt(
    "standup_report",
    {
      title: "Báo cáo standup",
      description: "Viết báo cáo standup từ danh sách issue hiện tại",
    },
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              "Viết báo cáo standup ngắn, nhóm theo trạng thái, và nêu rõ issue chưa có người nhận:\n\n" +
              json(ISSUES),
          },
        },
      ],
    }),
  );

  return server;
}
