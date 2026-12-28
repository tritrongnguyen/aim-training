# T02 — MCP server tìm kiếm issue

TypeScript, dữ liệu giả ở [`src/data.ts`](src/data.ts). Khái niệm: [`CONCEPTS.md`](CONCEPTS.md).

| File | Nội dung |
|---|---|
| [`src/server.ts`](src/server.ts) | 2 tool, 2 resource, 2 prompt |
| [`src/index.ts`](src/index.ts) | Chạy qua stdio |
| [`src/http.ts`](src/http.ts) | Chạy qua Streamable HTTP |
| [`src/smoke-test.ts`](src/smoke-test.ts) | Client kiểm tra cả hai đường |

## Chạy

Trong thư mục này:

```bash
npm ci
npm test                 # build, rồi gọi thử qua stdio
npm run start:http       # http://127.0.0.1:3000/mcp
MCP_URL=http://127.0.0.1:3000/mcp node dist/smoke-test.js   # ở terminal khác
claude mcp add issue-server -- node "$(pwd)/dist/index.js"  # gắn vào Claude Code
```

## Bằng chứng client gọi được server

Ảnh chụp MCP Inspector (chạy trong trình duyệt ẩn, điều khiển bằng script):

**Gọi tool qua stdio**
![tool qua stdio](evidence/01_tool_stdio.png)

**Tool trả lỗi**
![tool trả lỗi](evidence/02_tool_error.png)

**Gọi tool qua Streamable HTTP** (bảng bên phải có tab Network thay cho Console)
![tool qua HTTP](evidence/03_tool_http.png)

**Đọc resource**
![resource](evidence/04_resources.png)

**Lấy prompt**
![prompt](evidence/05_prompts.png)

Log: [Claude Code làm host](evidence/claude_code_host.log), [test stdio](evidence/test_stdio.log), [test HTTP](evidence/test_http.log).
