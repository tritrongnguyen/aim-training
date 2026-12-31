// Ba tool, mỗi tool một ý định của người dùng. Dữ liệu giả, chỉ nằm trong bộ nhớ.
const ISSUES = [
  { issue_id: "PROJ-123", title: "Đăng nhập bị timeout", status: "In Progress" },
  { issue_id: "PROJ-124", title: "Sai múi giờ trên báo cáo", status: "To Do" },
  { issue_id: "WEB-7", title: "Giao diện đăng nhập vỡ trên mobile", status: "To Do" },
  { issue_id: "WEB-9", title: "Nút đăng xuất không phản hồi", status: "Done" },
  { issue_id: "API2-4501", title: "Trả 500 khi body rỗng", status: "Done" },
];
const PAGE_SIZE = 2; // nhỏ để thấy phân trang
const STATUSES = ["To Do", "In Progress", "Done"];

// Schema cho strict tool use: mọi khóa đều required, tùy chọn thì cho phép null.
// Ràng buộc định dạng và độ dài kiểm trong code vì API không bảo đảm.
const tool = (name, description, properties) => ({
  name, description, strict: true,
  input_schema: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
});
const optional = (schema) => ({ anyOf: [schema, { type: "null" }] });
const issueId = { type: "string", description: "Mã issue, ví dụ PROJ-123." };

const definitions = [
  tool("search_issues", "Tìm issue theo từ khóa trong tiêu đề và/hoặc trạng thái. Dùng khi chưa biết mã. Trả tối đa 2 kết quả mỗi trang; còn nữa thì có next_cursor.", {
    query: optional({ type: "string" }),
    status: optional({ type: "string", enum: STATUSES }),
    cursor: optional({ type: "string", description: "next_cursor của trang trước." }),
  }),
  tool("get_issue_status", "Trạng thái của một issue đã biết mã.", { issue_id: issueId }),
  tool("add_issue_comment", "Thêm một bình luận vào issue. Chỉ dùng khi người dùng yêu cầu. Gọi lại cùng một yêu cầu thì giữ nguyên idempotency_key.", {
    issue_id: issueId,
    body: { type: "string" },
    idempotency_key: { type: "string", description: "Chuỗi duy nhất cho một bình luận muốn thêm, 8 ký tự trở lên." },
  }),
];

function createStore() {
  const comments = [];
  const seen = new Map(); // idempotency_key -> { payload, result }
  const find = (id) => {
    const issue = ISSUES.find((i) => i.issue_id === id);
    if (!issue) throw new Error(`Không tìm thấy issue "${id}". Dùng search_issues để tìm mã đúng.`);
    return issue;
  };
  const handlers = {
    search_issues({ query, status, cursor }) {
      const start = cursor == null ? 0 : Number(cursor);
      if (!Number.isInteger(start) || start < 0) throw new Error("cursor không hợp lệ. Bỏ cursor để lấy trang đầu.");
      const hits = ISSUES.filter((i) =>
        (!query || i.title.toLowerCase().includes(query.toLowerCase())) && (!status || i.status === status));
      const next = start + PAGE_SIZE;
      return { total: hits.length, results: hits.slice(start, next), next_cursor: next < hits.length ? String(next) : null };
    },
    get_issue_status({ issue_id }) {
      return { issue_id, status: find(issue_id).status };
    },
    add_issue_comment({ issue_id, body, idempotency_key }) {
      if (!idempotency_key || idempotency_key.length < 8) throw new Error("idempotency_key phải có ít nhất 8 ký tự.");
      if (!body?.trim()) throw new Error("body rỗng. Hỏi người dùng nội dung bình luận.");
      const payload = JSON.stringify([issue_id, body]);
      const before = seen.get(idempotency_key);
      if (before) {
        if (before.payload !== payload) throw new Error("idempotency_key đã dùng cho nội dung khác. Tạo key mới.");
        return { ...before.result, duplicate: true };
      }
      find(issue_id);
      comments.push({ issue_id, body });
      const result = { issue_id, comment_no: comments.length };
      seen.set(idempotency_key, { payload, result });
      return result;
    },
  };
  return { handlers, comments };
}

module.exports = { definitions, createStore };
