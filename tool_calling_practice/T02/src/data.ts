// Dữ liệu giả. Thay bằng lời gọi Jira/GitHub thật khi cần.

export const STATUSES = ["To Do", "In Progress", "Done"] as const;
export type Status = (typeof STATUSES)[number];

export interface Issue {
  issue_id: string;
  title: string;
  description: string;
  status: Status;
  assignee: string | null;
}

export const ISSUES: readonly Issue[] = [
  {
    issue_id: "PROJ-123",
    title: "Đăng nhập bị timeout",
    description: "Người dùng bị timeout sau 30 giây khi đăng nhập vào giờ cao điểm.",
    status: "In Progress",
    assignee: "An",
  },
  {
    issue_id: "PROJ-124",
    title: "Thêm nút xuất CSV cho báo cáo",
    description: "Trang báo cáo cần xuất được dữ liệu ra file CSV.",
    status: "To Do",
    assignee: "Bình",
  },
  {
    issue_id: "WEB-7",
    title: "Giao diện đăng nhập vỡ trên mobile",
    description: "Nút đăng nhập bị che khi màn hình hẹp hơn 360px.",
    status: "To Do",
    assignee: null,
  },
  {
    issue_id: "API2-4501",
    title: "API /items trả 500 khi thiếu name",
    description: "Cần trả 400 kèm thông báo lỗi thay vì 500.",
    status: "Done",
    assignee: "Bình",
  },
];

export function findIssue(issueId: string): Issue | undefined {
  return ISSUES.find((issue) => issue.issue_id === issueId);
}

export function searchIssues(query?: string, status?: Status): Issue[] {
  const needle = query?.trim().toLowerCase();
  return ISSUES.filter(
    (issue) =>
      (!status || issue.status === status) &&
      (!needle ||
        `${issue.issue_id} ${issue.title} ${issue.description}`.toLowerCase().includes(needle)),
  );
}
