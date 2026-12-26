#!/usr/bin/env python3
"""Structural checks for an Apache JMeter .jmx test plan. Standard library only.

Prints a summary of thread groups, samplers, assertions, timers and listeners,
then a list of findings tagged [Major] or [Minor]. It only reads the file.
Usage: python3 check_jmx.py path/to/plan.jmx
"""
import re
import sys
import xml.etree.ElementTree as ET

SECRET_NAME = re.compile(r"pass(word)?|secret|token|api[_-]?key", re.I)
TIMER_TAGS = ("ConstantTimer", "UniformRandomTimer", "GaussianRandomTimer",
              "PoissonRandomTimer", "ConstantThroughputTimer", "SynchronizingTimer")


def pairs(hashtree):
    """Yield (element, its child hashTree or None) from a JMX hashTree."""
    children = list(hashtree)
    for i, el in enumerate(children):
        if el.tag == "hashTree":
            continue
        nxt = children[i + 1] if i + 1 < len(children) else None
        sub = nxt if nxt is not None and nxt.tag == "hashTree" else None
        yield el, sub


def walk_pairs(hashtree):
    """Yield (element, child hashTree or None) for every element at any depth."""
    for el, sub in pairs(hashtree):
        yield el, sub
        if sub is not None:
            yield from walk_pairs(sub)


def walk(hashtree):
    """Yield every test element below a hashTree, at any depth."""
    for el, _ in walk_pairs(hashtree):
        yield el


def prop(el, name):
    for child in el.iter():
        if child.get("name") == name:
            return (child.text or "").strip()
    return None


def main(path):
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError as exc:
        print(f"[Major] File is not well-formed XML: {exc}")
        return 1
    if root.tag != "jmeterTestPlan":
        print(f"[Major] Root element is <{root.tag}>, expected <jmeterTestPlan>")
        return 1

    top = root.find("hashTree")
    pair_list = list(walk_pairs(top)) if top is not None else []
    everything = [el for el, _ in pair_list]
    children_of = {id(el): sub for el, sub in pair_list}
    thread_groups, samplers, assertions, timers, listeners = [], [], [], [], []
    for el in everything:
        tag = el.tag
        if tag.endswith("ThreadGroup"):
            thread_groups.append(el)
        elif tag.endswith("Sampler") or tag.endswith("SamplerProxy"):
            samplers.append(el)
        elif tag == "ResponseAssertion" or tag.endswith("Assertion"):
            assertions.append(el)
        elif tag in TIMER_TAGS or tag.endswith("Timer"):
            timers.append(el)
        elif tag == "ResultCollector":
            listeners.append(el)

    findings = []
    print("== Summary ==")
    print(f"Thread groups: {len(thread_groups)}, samplers: {len(samplers)}, "
          f"assertions: {len(assertions)}, timers: {len(timers)}, listeners: {len(listeners)}")

    for tg in thread_groups:
        name = tg.get("testname", "ThreadGroup")
        threads = prop(tg, "ThreadGroup.num_threads")
        ramp = prop(tg, "ThreadGroup.ramp_time")
        loops = prop(tg, "LoopController.loops")
        scheduler = prop(tg, "ThreadGroup.scheduler") == "true"
        duration = prop(tg, "ThreadGroup.duration")
        print(f"- '{name}': threads={threads}, ramp_time={ramp}, loops={loops}, "
              f"scheduler={scheduler}, duration={duration}")
        if threads is not None and threads.isdigit() and int(threads) == 0:
            findings.append(("Major", f"'{name}' has 0 threads, so it runs nothing"))
        if ramp == "0":
            findings.append(("Minor", f"'{name}' has ramp_time 0, so all users start at once"))
        if loops == "-1" and not scheduler:
            findings.append(("Major", f"'{name}' loops forever (loops=-1) without a scheduler or duration"))
        if scheduler and not duration:
            findings.append(("Minor", f"'{name}' uses the scheduler but has no duration"))
        sub = children_of.get(id(tg))
        inside = list(walk(sub)) if sub is not None else []
        if not any(e.tag.endswith("Timer") for e in inside):
            findings.append(("Minor", f"'{name}' has no timer, so there is no think time between requests"))
        if not any(e.tag.endswith("Assertion") for e in inside):
            findings.append(("Major", f"'{name}' has no assertion, so failing responses still count as passes"))

    for s in samplers:
        sname = s.get("testname", s.tag)
        domain = prop(s, "HTTPSampler.domain")
        if domain and not domain.startswith("${"):
            findings.append(("Minor", f"'{sname}' hardcodes host '{domain}'; use a ${{host}} variable"))
    for el in everything:
        for child in el.iter():
            if child.tag == "stringProp" and child.get("name") and SECRET_NAME.search(child.get("name")):
                value = (child.text or "").strip()
                if value and not value.startswith("${"):
                    findings.append(("Major", f"'{el.get('testname', el.tag)}' stores a literal "
                                              f"value in '{child.get('name')}'; read it from a variable or file"))
    for ls in listeners:
        if ls.get("testname") in ("View Results Tree", "View Results in Table"):
            findings.append(("Minor", f"Listener '{ls.get('testname')}' is on; it slows heavy runs. Turn it off or use it only for debugging"))

    if not findings:
        print("\nNo structural findings.")
    else:
        print("\n== Findings ==")
        for sev, msg in findings:
            print(f"[{sev}] {msg}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
