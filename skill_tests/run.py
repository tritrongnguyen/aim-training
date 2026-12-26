#!/usr/bin/env python3
"""Small test runner for the java-code-review skill. Standard library only.

1. Trigger: does the skill activate for prompts that should / should not use it?
2. Review:  baseline (no skill, run outside the repo) vs with_skill (run in the repo)
            on a Java file with a known bug and on a clean Java file.

Usage:
  python3 skill_tests/run.py --dry-run
  python3 skill_tests/run.py --runs 1          # quick check
  python3 skill_tests/run.py --runs 3          # before sharing
  python3 skill_tests/run.py --skip-review     # trigger only
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

SKILL = "java-code-review"
TESTS_ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = TESTS_ROOT.parent
CASES = TESTS_ROOT / "cases"
RESULTS = TESTS_ROOT / "results"   # git-ignored

# ---------- Claude CLI wrapper ----------

def parse_stream(lines):
    """Return (text, skill_calls, cost_usd, error) from stream-json lines."""
    text, skill_calls, cost, error = "", [], None, None
    for raw in lines:
        try:
            event = json.loads(raw)
        except (json.JSONDecodeError, ValueError):
            continue
        if event.get("type") == "assistant":
            for block in event.get("message", {}).get("content", []):
                if block.get("type") == "tool_use" and block.get("name") == "Skill":
                    skill_calls.append((block.get("input") or {}).get("skill"))
        elif event.get("type") == "result":
            text = event.get("result") or text
            cost = event.get("total_cost_usd", cost)
            if event.get("is_error"):
                error = str(event.get("result") or "error")[:300]
    return text, skill_calls, cost, error


def run_claude(prompt, cwd, budget, timeout_s=300):
    cmd = ["claude", "-p", prompt, "--output-format", "stream-json",
           "--verbose", "--max-budget-usd", str(budget)]
    start = time.monotonic()
    try:
        proc = subprocess.run(cmd, cwd=str(cwd), capture_output=True,
                              text=True, timeout=timeout_s)
    except subprocess.TimeoutExpired:
        return {"text": "", "skills": [], "cost": None, "error": "timeout"}
    text, skills, cost, error = parse_stream(proc.stdout.splitlines())
    if proc.returncode != 0 and not text and error is None:
        error = (proc.stderr.strip() or f"exit {proc.returncode}")[:300]
    return {"text": text, "skills": skills, "cost": cost, "error": error,
            "duration_s": round(time.monotonic() - start, 1)}

# ---------- Grading ----------

# Severity marker: [Critical], **Critical**, or a heading mentioning it.
# Case-insensitive so a baseline "### 1. ... (critical)" counts too.
_HIGH = re.compile(r"\[(critical|major)\]|\*\*(critical|major)\*\*|^\s*#{1,6}.*\b(critical|major)\b", re.I)


def count_high(text):
    return sum(1 for line in text.splitlines() if _HIGH.search(line))


def grade_review(text, spec):
    checks = []
    for pat in spec.get("must_match", []):
        checks.append((f"mentions /{pat}/", re.search(pat, text, re.I) is not None))
    high = count_high(text)
    if "min_high" in spec:
        checks.append((f"high-severity findings >= {spec['min_high']} (got {high})",
                       high >= spec["min_high"]))
    if "max_high" in spec:
        checks.append((f"high-severity findings <= {spec['max_high']} (got {high})",
                       high <= spec["max_high"]))
    passed = bool(text.strip()) and all(ok for _, ok in checks)
    return passed, checks

# ---------- Main ----------

def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--runs", type=int, default=1, help="repeats per case")
    ap.add_argument("--budget", type=float, default=0.5, help="max USD per call")
    ap.add_argument("--skip-trigger", action="store_true")
    ap.add_argument("--skip-review", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    triggers = json.loads((CASES / "trigger_cases.json").read_text(encoding="utf-8"))
    expect = json.loads((CASES / "review" / "expectations.json").read_text(encoding="utf-8"))
    n_trig = 0 if args.skip_trigger else len(triggers) * args.runs
    n_rev = 0 if args.skip_review else len(expect) * 2 * args.runs
    if args.dry_run:
        print(f"Plan: {n_trig} trigger calls + {n_rev} review calls "
              f"(budget cap {args.budget} USD each)")
        return

    report = {"trigger": [], "review": []}

    if not args.skip_trigger:
        print("== Trigger ==")
        for case in triggers:
            for k in range(args.runs):
                r = run_claude(case["prompt"], PROJECT_ROOT, args.budget)
                fired = SKILL in r["skills"]
                ok = fired == case["should_trigger"]
                report["trigger"].append({"id": case["id"], "run": k + 1,
                                          "should": case["should_trigger"],
                                          "fired": fired, "ok": ok, "error": r["error"]})
                tag = "ERROR" if r["error"] else ("OK" if ok else "WRONG")
                print(f"  {case['id']} run {k + 1}: should={case['should_trigger']} "
                      f"fired={fired} -> {tag}")

    if not args.skip_review:
        print("== Review: baseline vs with_skill ==")
        for name, spec in expect.items():
            code = (CASES / "review" / name).read_text(encoding="utf-8")
            prompt = ("Please review this Java file before it is merged. "
                      f"Report the problems you find.\n\nFile: {name}\n\n```java\n{code}\n```\n")
            for config in ("baseline", "with_skill"):
                for k in range(args.runs):
                    if config == "baseline":
                        with tempfile.TemporaryDirectory(prefix="skill_test_") as tmp:
                            r = run_claude(prompt, tmp, args.budget)
                    else:
                        r = run_claude(prompt, PROJECT_ROOT, args.budget)
                    passed, checks = grade_review(r["text"], spec) if not r["error"] else (False, [])
                    used = SKILL in r["skills"]
                    contaminated = config == "baseline" and used
                    report["review"].append({"fixture": name, "config": config, "run": k + 1,
                                             "passed": passed, "skill_used": used,
                                             "contaminated": contaminated,
                                             "checks": checks, "text": r["text"],
                                             "error": r["error"], "cost": r["cost"]})
                    tag = "ERROR" if r["error"] else ("PASS" if passed else "FAIL")
                    extra = " (skill used)" if used else ""
                    extra += " (CONTAMINATED: skill used in baseline)" if contaminated else ""
                    print(f"  {name} | {config} | run {k + 1}: {tag}{extra}")

    print_summary(report)
    RESULTS.mkdir(exist_ok=True)
    out = RESULTS / f"last_run_{time.strftime('%Y%m%d-%H%M%S')}.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved: {out}")


def print_summary(report):
    print("\n== Summary ==")
    t = [r for r in report["trigger"] if not r["error"]]
    if t:
        ok = sum(r["ok"] for r in t)
        print(f"Trigger: {ok}/{len(t)} correct")
        for r in t:
            if not r["ok"]:
                print(f"  wrong: {r['id']} run {r['run']} (should={r['should']}, fired={r['fired']})")
    rv = [r for r in report["review"] if not r["error"]]
    for config in ("baseline", "with_skill"):
        rs = [r for r in rv if r["config"] == config and not r["contaminated"]]
        if rs:
            print(f"Review {config}: {sum(r['passed'] for r in rs)}/{len(rs)} passed")
    errors = sum(1 for k in ("trigger", "review") for r in report[k] if r["error"])
    if errors:
        print(f"Errors: {errors} (see saved JSON)")


if __name__ == "__main__":
    sys.exit(main())
