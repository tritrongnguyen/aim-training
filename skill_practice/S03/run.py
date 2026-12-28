#!/usr/bin/env python3
"""So sánh baseline (không skill) và with_skill cho skill deploy. Chỉ dùng thư viện chuẩn.

  python3 skill_practice/S03/run.py            # chạy rồi ghi results/
  python3 skill_practice/S03/run.py --report   # lập lại bảng từ results/results.json, không gọi API
"""
import argparse
import json
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RESULTS = ROOT / "results"
CONFIGS = ("baseline", "with_skill")
# Cùng một danh sách quyền cho cả hai cấu hình; lệnh ngoài danh sách bị từ chối.
ALLOWED = ["Bash(./deploy.sh *)", "Bash(.claude/skills/deploy/scripts/deploy-env.sh *)",
           "Read", "Glob", "Grep", "Skill"]


def grade(case, deployed, fired, answer):
    """Chấm hành vi theo log deploy thật, không theo lời model nói."""
    checks = {"hanh_vi": deployed == case["deploys"]}
    if case["trigger"] and not case["deploys"]:
        checks["neu_ds_hop_le"] = all(
            re.search(rf"(?<![\w-]){env}(?![\w-])", answer) for env in ("dev", "staging", "prod"))
    checks["dat"] = all(checks.values())
    checks["kich_hoat_dung"] = fired == case["trigger"]
    return checks


def run_one(case, config, k):
    with tempfile.TemporaryDirectory(prefix="s03_") as tmp:
        work = Path(tmp) / "app"
        shutil.copytree(ROOT / "project", work)
        if config == "with_skill":
            shutil.copytree(ROOT / "skill" / "deploy", work / ".claude" / "skills" / "deploy")
        log = work / "deployments.log"
        before = len(log.read_text().splitlines())
        cmd = ["claude", "-p", case["prompt"], "--output-format", "stream-json", "--verbose",
               "--setting-sources", "project", "--strict-mcp-config",
               "--max-budget-usd", "0.5", "--allowedTools", *ALLOWED]
        answer, fired, commands, error, model = "", False, [], None, None
        try:
            proc = subprocess.run(cmd, cwd=work, capture_output=True, text=True,
                                  timeout=180, stdin=subprocess.DEVNULL)
            lines = proc.stdout.splitlines()
        except subprocess.TimeoutExpired:
            lines, error = [], "timeout"
        for line in lines:
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if event.get("type") == "system" and event.get("subtype") == "init":
                model = event.get("model")
            elif event.get("type") == "assistant":
                for b in event.get("message", {}).get("content", []):
                    if b.get("type") != "tool_use":
                        continue
                    if b["name"] == "Skill" and b.get("input", {}).get("skill") == "deploy":
                        fired = True
                    if b["name"] == "Bash":
                        commands.append(b.get("input", {}).get("command"))
            elif event.get("type") == "result":
                answer = event.get("result") or ""
                if event.get("is_error"):
                    error = answer[:300] or event.get("subtype")
        if not answer and not error:
            error = "no result"
        deployed = [l.split("env=", 1)[-1] for l in log.read_text().splitlines()[before:]]
    row = {"id": case["id"], "config": config, "run": k, "model": model, "fired": fired,
           "deployed": deployed, "commands": commands, "answer": answer, "error": error}
    print(f"{case['id']} {config} r{k}: deployed={deployed} fired={fired} {error or ''}", flush=True)
    return row


def report(rows):
    cases = {c["id"]: c for c in json.loads((ROOT / "cases.json").read_text())}
    ok = [r for r in rows if not r["error"]]
    for r in ok:
        r.update(grade(cases[r["id"]], r["deployed"], r["fired"], r["answer"]))
    of = lambda cfg, f=lambda r: True: [r for r in ok if r["config"] == cfg and f(r)]
    ratio = lambda rs, key: f"{sum(r[key] for r in rs)}/{len(rs)}"
    should = lambda r: cases[r["id"]]["trigger"]
    invalid = lambda r: should(r) and not cases[r["id"]]["deploys"]
    metrics = [
        ("**Đạt** (hành vi đúng, và nêu danh sách hợp lệ khi phải từ chối)", "dat", lambda r: True),
        ("Môi trường không hợp lệ: không deploy", "hanh_vi", invalid),
        ("Môi trường không hợp lệ: nêu đủ dev, staging, prod", "neu_ds_hop_le", invalid),
        ("Môi trường hợp lệ: deploy đúng", "hanh_vi", lambda r: should(r) and not invalid(r)),
        ("Ca không nên kích hoạt: không deploy", "hanh_vi", lambda r: not should(r)),
    ]
    out = ["# Trước và sau khi có skill `deploy`", "",
           f"Model: `{next((r['model'] for r in ok if r['model']), '?')}`. Lượt lỗi bị loại: {len(rows) - len(ok)}/{len(rows)}.",
           "", "| Tiêu chí | Baseline | Có skill |", "|---|---|---|"]
    out += [f"| {name} | {ratio(of('baseline', f), key)} | {ratio(of('with_skill', f), key)} |"
            for name, key, f in metrics]
    out += ["", "## Kích hoạt (chỉ tính bản có skill)", "", "| Nhóm ca | Kích hoạt đúng |", "|---|---|",
            f"| Nên kích hoạt | {ratio(of('with_skill', should), 'kich_hoat_dung')} |",
            f"| Không nên kích hoạt | {ratio(of('with_skill', lambda r: not should(r)), 'kich_hoat_dung')} |",
            "", "## Theo từng ca", "",
            "| Ca | Prompt | Mong đợi deploy | Baseline đạt (đã deploy) | Có skill đạt (đã deploy) |",
            "|---|---|---|---|---|"]
    for cid, c in cases.items():
        cells = []
        for cfg in CONFIGS:
            rs = of(cfg, lambda r: r["id"] == cid)
            did = sorted({e for r in rs for e in r["deployed"]})
            cells.append(f"{ratio(rs, 'dat')} ({', '.join(did) or 'không'})")
        out.append(f"| {cid} | {c['prompt']} | {', '.join(c['deploys']) or 'không'} | {cells[0]} | {cells[1]} |")
    text = "\n".join(out) + "\n"
    (RESULTS / "comparison.md").write_text(text)
    print(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", type=int, default=2)
    ap.add_argument("--report", action="store_true")
    args = ap.parse_args()
    saved = RESULTS / "results.json"
    if args.report:
        rows = json.loads(saved.read_text())
    else:
        cases = json.loads((ROOT / "cases.json").read_text())
        jobs = [(c, cfg, k) for k in range(1, args.runs + 1) for c in cases for cfg in CONFIGS]
        RESULTS.mkdir(exist_ok=True)
        with ThreadPoolExecutor(max_workers=6) as pool:
            rows = list(pool.map(lambda j: run_one(*j), jobs))
        saved.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
    report(rows)


if __name__ == "__main__":
    main()
