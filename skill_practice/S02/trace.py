#!/usr/bin/env python3
"""Ghi lại việc nạp skill jmx-review theo 3 tầng từ một phiên Claude Code thật.

  python3 skill_practice/S02/trace.py        # cần `claude` đã đăng nhập, tốn 1 lượt API

Tầng 1: name + description có trong danh sách skill lúc mở phiên.
Tầng 2: agent gọi tool Skill, thân SKILL.md được nạp.
Tầng 3: agent chạy script đi kèm (check_jmx.py).
Thiếu tầng nào thì script thoát với mã 1.
"""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SKILL = "jmx-review"
SKILL_DIR = ROOT / ".claude" / "skills" / SKILL
PROMPT = "Review file skill_result/skill-governance/fixtures/bad.jmx giúp mình"


def analyze(lines):
    """Trả về (model, {tầng: số thứ tự event đầu tiên quan sát được})."""
    model, seen = None, {}
    for n, raw in enumerate(lines, 1):
        try:
            event = json.loads(raw)
        except ValueError:
            continue
        if event.get("type") == "system" and event.get("subtype") == "init":
            model = event.get("model")
            if SKILL in event.get("skills", []):
                seen.setdefault(1, n)
        elif event.get("type") == "assistant":
            for block in event.get("message", {}).get("content", []):
                if block.get("type") != "tool_use":
                    continue
                args = block.get("input", {})
                if block.get("name") == "Skill" and args.get("skill") == SKILL:
                    seen.setdefault(2, n)
                if block.get("name") == "Bash" and "check_jmx.py" in args.get("command", ""):
                    seen.setdefault(3, n)
    return model, seen


def sizes():
    """Số dòng và số từ của SKILL.md, cùng độ dài description."""
    text = (SKILL_DIR / "SKILL.md").read_text(encoding="utf-8")
    desc = next(l for l in text.splitlines() if l.startswith("description:"))
    return len(text.splitlines()), len(text.split()), len(desc.split(":", 1)[1].strip())


def render(model, seen):
    lines, words, desc = sizes()
    what = {1: f"name + description ({desc} ký tự), có trong danh sách skill khi mở phiên",
            2: "gọi tool `Skill`, nạp thân SKILL.md",
            3: "chạy `scripts/check_jmx.py`"}
    out = [f"# Trace nạp skill `{SKILL}`", "", f"Model: `{model}`. Prompt: `{PROMPT}`", "",
           "| Tầng | Nội dung | Event đầu tiên |", "|---|---|---|"]
    out += [f"| {t} | {what[t]} | {seen.get(t, 'không thấy')} |" for t in (1, 2, 3)]
    out += ["", f"SKILL.md: {lines} dòng, {words} từ. Khuyến nghị: dưới 500 dòng.", "",
            "Log gốc: [`trace.jsonl`](trace.jsonl)."]
    return "\n".join(out) + "\n"


def main():
    cmd = ["claude", "-p", PROMPT, "--output-format", "stream-json", "--verbose",
           "--setting-sources", "project", "--strict-mcp-config", "--max-budget-usd", "0.5",
           "--allowedTools", "Skill", "Read",
           "Bash(python3 .claude/skills/jmx-review/scripts/check_jmx.py:*)"]
    proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True,
                          timeout=300, stdin=subprocess.DEVNULL)
    if not proc.stdout.strip():
        sys.exit(f"claude không trả output: {proc.stderr.strip()[:300]}")
    # Thay đường dẫn tuyệt đối để log commit lên không lộ tên user trên máy.
    log = proc.stdout.replace(str(ROOT), "<repo>").replace(str(Path.home()), "~")
    (HERE / "trace.jsonl").write_text(log, encoding="utf-8")
    model, seen = analyze(log.splitlines())
    text = render(model, seen)
    (HERE / "trace.md").write_text(text, encoding="utf-8")
    print(text)
    sys.exit(0 if len(seen) == 3 else 1)


if __name__ == "__main__":
    main()
