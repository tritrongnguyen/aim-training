// Gọi Gemini API với tool "get_issue_status" (tra trạng thái issue).
//
// Chạy:
//   GEMINI_API_KEY=xxx node gemini_issue_status.js "Issue PROJ-123 đang ở trạng thái nào?"
//
// Yêu cầu: Node.js 18+ (dùng fetch có sẵn), không cần thêm thư viện.

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_URL = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const MAX_TOOL_TURNS = 5;

// ---------------------------------------------------------------------------
// 1. Khai báo tool (schema gửi cho model, nằm trong file JSON riêng)
// ---------------------------------------------------------------------------
const GET_ISSUE_STATUS_DECLARATION = require("./get_issue_status.schema.json");

// ---------------------------------------------------------------------------
// 2. Validate input theo schema (chạy trước khi thực thi tool)
// ---------------------------------------------------------------------------
const ISSUE_ID_PATTERN = /^[A-Z][A-Z0-9]{1,9}-\d{1,9}$/;

function validateGetIssueStatusArgs(args) {
  const errors = [];

  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    return { ok: false, errors: ["Tham số phải là một object JSON."] };
  }

  const allowedKeys = new Set(["issue_id"]);
  for (const key of Object.keys(args)) {
    if (!allowedKeys.has(key)) {
      errors.push(`Tham số không hợp lệ: "${key}". Chỉ cho phép: issue_id.`);
    }
  }

  if (!("issue_id" in args)) {
    errors.push('Thiếu tham số bắt buộc "issue_id".');
  } else if (typeof args.issue_id !== "string") {
    errors.push('"issue_id" phải là chuỗi (string).');
  } else if (!ISSUE_ID_PATTERN.test(args.issue_id)) {
    errors.push(
      `"issue_id" = "${args.issue_id}" sai định dạng. ` +
        "Định dạng đúng: chữ hoa, theo sau là dấu gạch ngang và số, ví dụ PROJ-123."
    );
  }

  return errors.length === 0
    ? { ok: true, errors: [] }
    : { ok: false, errors };
}

// ---------------------------------------------------------------------------
// 3. Thực thi tool (ở đây là dữ liệu giả; thay bằng gọi Jira/GitHub... thật)
// ---------------------------------------------------------------------------
const FAKE_ISSUE_DB = new Map([
  ["PROJ-123", { status: "In Progress", assignee: "An" }],
  ["WEB-7", { status: "To Do", assignee: null }],
  ["API2-4501", { status: "Done", assignee: "Bình" }],
]);

async function fetchIssueStatus(issueId) {
  // Thay phần này bằng lời gọi API thật. Trả về null nếu không tìm thấy.
  const issue = FAKE_ISSUE_DB.get(issueId);
  return issue ? { issue_id: issueId, ...issue } : null;
}

// Hàm chung: luôn trả về object có is_error để model đọc được lý do.
async function runGetIssueStatus(args) {
  const validation = validateGetIssueStatusArgs(args);
  if (!validation.ok) {
    return {
      is_error: true,
      reason:
        "Tham số không hợp lệ: " +
        validation.errors.join(" ") +
        " Hãy sửa tham số theo đúng schema rồi gọi lại.",
    };
  }

  try {
    const issue = await fetchIssueStatus(args.issue_id);
    if (!issue) {
      return {
        is_error: true,
        reason:
          `Không tìm thấy issue "${args.issue_id}". ` +
          "Kiểm tra lại mã issue hoặc hỏi người dùng để xác nhận mã đúng.",
      };
    }
    return { is_error: false, result: issue };
  } catch (err) {
    return {
      is_error: true,
      reason:
        "Hệ thống tra cứu issue đang lỗi tạm thời (" +
        (err && err.message ? err.message : "lỗi không xác định") +
        "). Có thể thử lại sau hoặc báo người dùng.",
    };
  }
}

const TOOL_HANDLERS = {
  get_issue_status: runGetIssueStatus,
};

// ---------------------------------------------------------------------------
// 4. Gọi Gemini API và vòng lặp xử lý function call
// ---------------------------------------------------------------------------
async function callGemini(contents, apiKey) {
  const res = await fetch(GEMINI_URL(GEMINI_MODEL), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents,
      tools: [{ functionDeclarations: [GET_ISSUE_STATUS_DECLARATION] }],
      toolConfig: { functionCallingConfig: { mode: "AUTO" } },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || res.statusText;
    throw new Error(`Gemini API lỗi ${res.status}: ${msg}`);
  }
  return data;
}

/**
 * Hỏi Gemini một câu, cho phép model gọi tool "get_issue_status".
 * Trả về câu trả lời cuối cùng dạng text.
 */
async function askWithIssueStatusTool(userText, apiKey = process.env.GEMINI_API_KEY) {
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY trong biến môi trường.");
  }

  const contents = [{ role: "user", parts: [{ text: userText }] }];

  for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
    const data = await callGemini(contents, apiKey);
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];

    const functionCalls = parts.filter((p) => p.functionCall);
    if (functionCalls.length === 0) {
      const text = parts.map((p) => p.text ?? "").join("").trim();
      if (!text) {
        throw new Error(
          `Model không trả về nội dung. finishReason=${candidate?.finishReason ?? "?"}`
        );
      }
      return text;
    }

    // Giữ nguyên lượt model (kèm functionCall) để model thấy ngữ cảnh.
    contents.push({ role: "model", parts });

    const responseParts = [];
    for (const { functionCall } of functionCalls) {
      const handler = TOOL_HANDLERS[functionCall.name];
      const response = handler
        ? await handler(functionCall.args ?? {})
        : {
            is_error: true,
            reason: `Tool "${functionCall.name}" không tồn tại. Chỉ được dùng: get_issue_status.`,
          };

      console.log(`[tool] ${functionCall.name}(${JSON.stringify(functionCall.args)}) ->`, response);

      responseParts.push({
        functionResponse: { name: functionCall.name, response },
      });
    }
    contents.push({ role: "user", parts: responseParts });
  }

  throw new Error(`Vượt quá ${MAX_TOOL_TURNS} lượt gọi tool.`);
}

module.exports = {
  GET_ISSUE_STATUS_DECLARATION,
  validateGetIssueStatusArgs,
  runGetIssueStatus,
  askWithIssueStatusTool,
};

// Chạy trực tiếp: node gemini_issue_status.js "câu hỏi"
if (require.main === module) {
  const question =
    process.argv.slice(2).join(" ") || "Issue PROJ-123 đang ở trạng thái nào?";
  askWithIssueStatusTool(question)
    .then((answer) => console.log("\nTrả lời:", answer))
    .catch((err) => {
      console.error("Lỗi:", err.message);
      process.exitCode = 1;
    });
}
