const test = require("node:test");
const assert = require("node:assert");
const { runTool } = require("./tool");

test("mã đúng trả về trạng thái", () => {
  assert.deepStrictEqual(runTool("get_issue_status", { issue_id: "PROJ-123" }), {
    is_error: false,
    result: { issue_id: "PROJ-123", status: "In Progress", assignee: "An" },
  });
});

test("input sai schema trả is_error kèm lý do", () => {
  const bad = [null, [], {}, { issue_id: 123 }, { issue_id: "proj_123" }, { issue_id: "PROJ-123\n" },
    { issue_id: "PROJ-123", extra: 1 }, { issue_id: "PROJ-123", toString: "x" }];
  for (const args of bad) {
    const out = runTool("get_issue_status", args);
    assert.strictEqual(out.is_error, true, JSON.stringify(args));
    assert.ok(out.reason.length > 10);
  }
});

test("không tìm thấy issue và sai tên tool đều là is_error", () => {
  assert.match(runTool("get_issue_status", { issue_id: "PROJ-999" }).reason, /Không tìm thấy/);
  assert.strictEqual(runTool("delete_issue", {}).is_error, true);
});
