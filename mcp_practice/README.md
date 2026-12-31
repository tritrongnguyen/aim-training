# issue-server (MCP)

MCP server nhỏ bằng TypeScript để tìm kiếm issue. Dữ liệu giả nằm ở `src/data.ts`.

| Loại | Tên | Ai chủ động dùng |
|---|---|---|
| Tool | `search_issues`, `get_issue_status` | Model |
| Resource | `issue://all`, `issue://id/{issue_id}` | Ứng dụng / người dùng |
| Prompt | `summarize_issue`, `standup_report` | Người dùng |

## Chạy

    npm install
    npm test          # build + gọi thử toàn bộ
    npm run inspect   # mở MCP Inspector trên trình duyệt

## Gắn vào Claude Code

    npm run build
    claude mcp add issue-server -- node "$(pwd)/dist/index.js"

Trong Claude Code: hỏi "tìm issue về đăng nhập" (tool), gõ `@` để chọn resource,
gõ `/` để chọn prompt (`/mcp__issue-server__standup_report`).
