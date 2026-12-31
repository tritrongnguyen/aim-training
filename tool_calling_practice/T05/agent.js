// Vòng gọi tool theo Claude Messages API, không cần thư viện.
//   ANTHROPIC_API_KEY=... node tool_calling_practice/T05/agent.js "câu hỏi"
const { definitions, createStore } = require("./tools");

const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";

// tool_choice "auto": Sonnet 5.5 và Opus 5.5 trả lỗi 400 với "any" hoặc "tool".
const buildRequest = (messages) => ({
  model: MODEL, max_tokens: 4096, tools: definitions, tool_choice: { type: "auto" }, messages,
});

// Một tool_use cho đúng một tool_result cùng id; lỗi trả về với is_error.
function runTool(handlers, { id, name, input }) {
  try {
    if (!Object.hasOwn(handlers, name)) throw new Error(`Không có tool "${name}".`);
    return { type: "tool_result", tool_use_id: id, content: JSON.stringify(handlers[name](input)) };
  } catch (error) {
    return { type: "tool_result", tool_use_id: id, content: error.message, is_error: true };
  }
}

async function runAgent(question, callModel, { handlers } = createStore(), maxTurns = 5) {
  const messages = [{ role: "user", content: question }];
  for (let turn = 0; turn < maxTurns; turn++) {
    const reply = await callModel(buildRequest(messages));
    // Giữ nguyên toàn bộ content (kể cả thinking) khi gửi lại.
    messages.push({ role: "assistant", content: reply.content });
    const calls = reply.content.filter((b) => b.type === "tool_use");
    if (reply.stop_reason !== "tool_use" || !calls.length) return messages;
    // Mọi kết quả của các lời gọi song song nằm trong MỘT message kế tiếp.
    messages.push({ role: "user", content: calls.map((c) => runTool(handlers, c)) });
  }
  throw new Error(`Quá ${maxTurns} lượt gọi tool`);
}

async function callClaude(body) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "anthropic-version": "2023-06-01", "x-api-key": process.env.ANTHROPIC_API_KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`API ${res.status}: ${data.error?.message}`);
  return data;
}

module.exports = { buildRequest, runAgent };

if (require.main === module) {
  const question = process.argv[2];
  if (!question || !process.env.ANTHROPIC_API_KEY) {
    console.error('Cách dùng: ANTHROPIC_API_KEY=... node agent.js "câu hỏi"');
    process.exit(1);
  }
  runAgent(question, callClaude)
    .then((messages) => console.log(JSON.stringify(messages, (k, v) => (k === "signature" ? "…" : v), 2)))
    .catch((e) => { console.error(e.message); process.exitCode = 1; });
}
