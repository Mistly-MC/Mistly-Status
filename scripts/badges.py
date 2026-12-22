"""Writes badges/<slug>.json (shields.io endpoint format) from the last check of each service.

badges/status.json sums them all up. The other repositories' READMEs show these badges.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATES = {
    "up": ("operational", "2ea44f"),
    "degraded": ("degraded", "dbab09"),
    "down": ("down", "d73a49"),
}
UNKNOWN = ("unknown", "8b949e")


def services(config):
    """(name, slug) of each service, in the order of .upptimerc.yml."""
    return re.findall(r"^  - name: (.+)\n    slug: (\S+)$", config, re.MULTILINE)


def state(slug):
    """Last known state of a service: up, degraded, down, or None before its first check."""
    try:
        history = (ROOT / "history" / f"{slug}.yml").read_text(encoding="utf-8")
    except FileNotFoundError:
        return None
    found = re.search(r"^(?:- )?status: (\w+)", history, re.MULTILINE)
    return found.group(1) if found else None


def overall(states):
    if not states or None in states:
        return UNKNOWN
    down = states.count("down")
    if down == len(states):
        return "major outage", STATES["down"][1]
    if down:
        return f"{down} service{'s' if down > 1 else ''} down", STATES["down"][1]
    if "degraded" in states:
        return "degraded performance", STATES["degraded"][1]
    return "all systems operational", STATES["up"][1]


def write(slug, label, message, color):
    badge = {"schemaVersion": 1, "label": label, "message": message, "color": color}
    path = ROOT / "badges" / f"{slug}.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(badge, indent=2) + "\n", encoding="utf-8", newline="\n")


def main():
    found = services((ROOT / ".upptimerc.yml").read_text(encoding="utf-8"))
    if not found:
        raise SystemExit("No service found in .upptimerc.yml")
    states = []
    for name, slug in found:
        current = state(slug)
        states.append(current)
        write(slug, name, *STATES.get(current, UNKNOWN))
    write("status", "status", *overall(states))


if __name__ == "__main__":
    main()
