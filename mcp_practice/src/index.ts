import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { buildServer } from "./server.js";

serveStdio(buildServer);
// stdout dành cho giao thức MCP, log phải ghi ra stderr.
console.error("issue-server đang chạy (stdio)");
