const test = require("node:test");
const assert = require("node:assert/strict");
const { definitions, createStore } = require("./tools");
const { buildRequest, runAgent } = require("./agent");

const use = (id, name, input) => ({ type: "tool_use", id, name, input });
function fakeModel(...turns) {
  const requests = [];
  const call = async (body) => {
    requests.push(structuredClone(body));
    const content = turns.shift() ?? [{ type: "text", text: "xong" }];
    return { content, stop_reason: content.some((b) => b.type === "tool_use") ? "tool_use" : "end_turn" };
  };
  return { call, requests };
}

test("kết quả song song nằm trong một message, đúng id, lỗi có is_error", async () => {
  const model = fakeModel([
    use("t1", "get_issue_status", { issue_id: "WEB-7" }),
    use("t2", "get_issue_status", { issue_id: "NOPE-1" }),
    use("t3", "khong_co", {}),
  ]);
  const messages = await runAgent("hỏi", model.call);
  const results = messages[2];
  assert.equal(results.role, "user");
  assert.deepEqual(results.content.map((r) => r.tool_use_id), ["t1", "t2", "t3"]);
  assert.deepEqual(results.content.map((r) => Boolean(r.is_error)), [false, true, true]);
  assert.match(results.content[1].content, /search_issues/);
  assert.equal(model.requests[1].messages.length, 3);
});

test("request dùng tool_choice auto và mọi tool đều strict", () => {
  const body = buildRequest([]);
  assert.deepEqual(body.tool_choice, { type: "auto" });
  for (const t of body.tools) {
    assert.equal(t.strict, true);
    assert.equal(t.input_schema.additionalProperties, false);
    assert.deepEqual(t.input_schema.required, Object.keys(t.input_schema.properties));
  }
});

test("search phân trang, id đọc được", () => {
  const { handlers } = createStore();
  const all = [];
  let cursor = null;
  do {
    const page = handlers.search_issues({ query: null, status: null, cursor });
    assert.ok(page.results.length <= 2);
    all.push(...page.results.map((i) => i.issue_id));
    cursor = page.next_cursor;
  } while (cursor);
  assert.equal(all.length, 5);
  assert.match(all[0], /^[A-Z0-9]+-\d+$/);
});

test("ghi lại cùng idempotency_key không tạo bình luận thứ hai", () => {
  const { handlers, comments } = createStore();
  const input = { issue_id: "WEB-7", body: "Đã tái hiện được", idempotency_key: "key-0001" };
  handlers.add_issue_comment(input);
  assert.equal(handlers.add_issue_comment(input).duplicate, true);
  assert.equal(comments.length, 1);
  assert.throws(() => handlers.add_issue_comment({ ...input, body: "khác" }), /key mới/);
  assert.equal(definitions.filter((d) => d.input_schema.properties.idempotency_key).length, 1);
});
