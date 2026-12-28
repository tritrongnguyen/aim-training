// Cùng server, nhưng phục vụ qua Streamable HTTP tại http://127.0.0.1:3000/mcp
import { createServer } from "node:http";
import { Readable } from "node:stream";
import {
  createMcpHandler,
  localhostAllowedHostnames,
  validateHostHeader,
  validateOriginHeader,
} from "@modelcontextprotocol/server";
import { buildServer } from "./server.js";

const PORT = Number(process.env.PORT) || 3000;
const handler = createMcpHandler(buildServer, { onerror: (error) => console.error(error) });
const allowed = localhostAllowedHostnames();

createServer(async (req, res) => {
  try {
    // Chặn DNS rebinding: trang web lạ không được gọi server chạy trên máy này.
    if (!validateHostHeader(req.headers.host, allowed).ok || !validateOriginHeader(req.headers.origin, allowed).ok) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
    if (url.pathname !== "/mcp") {
      res.writeHead(404).end("Not found");
      return;
    }
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }
    const abort = new AbortController();
    res.on("close", () => abort.abort());
    const hasBody = req.method !== "GET" && req.method !== "HEAD";
    const response = await handler.fetch(
      new Request(url, {
        method: req.method,
        headers,
        signal: abort.signal,
        ...(hasBody && { body: Readable.toWeb(req) as ReadableStream, duplex: "half" }),
      }),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body as any).on("error", () => res.destroy()).pipe(res);
    else res.end();
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
  // Chỉ nghe trên loopback: bản này không có xác thực.
}).listen(PORT, "127.0.0.1", () => console.error(`issue-server: http://127.0.0.1:${PORT}/mcp`));
