// Định nghĩa và thực thi tool get_issue_status. Không phụ thuộc thư viện ngoài.
const declaration = require("./get_issue_status.tool.json");

// Dữ liệu giả; thay bằng lời gọi Jira/GitHub khi dùng thật.
const ISSUES = new Map([
  ["PROJ-123", { status: "In Progress", assignee: "An" }],
  ["WEB-7", { status: "To Do", assignee: null }],
  ["API2-4501", { status: "Done", assignee: "Bình" }],
]);

// Kiểm input theo parametersJsonSchema, chỉ với các từ khóa schema này dùng:
// type object/string, required, additionalProperties: false, pattern.
function validate(args, schema = declaration.parametersJsonSchema) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) return ["Tham số phải là một object."];
  const errors = [];
  for (const key of schema.required) {
    if (!(key in args)) errors.push(`Thiếu tham số bắt buộc "${key}".`);
  }
  for (const [key, value] of Object.entries(args)) {
    const rule = Object.hasOwn(schema.properties, key) ? schema.properties[key] : null;
    if (!rule) errors.push(`Không có tham số "${key}". Chỉ cho phép: ${Object.keys(schema.properties).join(", ")}.`);
    else if (typeof value !== rule.type) errors.push(`"${key}" phải là ${rule.type}.`);
    else if (rule.pattern && !new RegExp(rule.pattern).test(value)) {
      errors.push(`"${key}" = ${JSON.stringify(value)} không khớp mẫu ${rule.pattern}. ${rule.description}`);
    }
  }
  return errors;
}

const fail = (reason) => ({ is_error: true, reason });

function runTool(name, args) {
  if (name !== declaration.name) return fail(`Không có tool "${name}". Chỉ có ${declaration.name}.`);
  const errors = validate(args);
  if (errors.length) return fail(`${errors.join(" ")} Sửa tham số rồi gọi lại.`);
  const issue = ISSUES.get(args.issue_id);
  if (!issue) return fail(`Không tìm thấy issue "${args.issue_id}". Đừng đoán mã khác; hỏi người dùng xác nhận lại mã.`);
  return { is_error: false, result: { issue_id: args.issue_id, ...issue } };
}

module.exports = { declaration, validate, runTool };
