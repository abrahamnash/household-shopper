#!/usr/bin/env python3
"""Put the built site online. Stops at the first problem, and never force-pushes.

The live address is served from a second repo, abrahamnash/abrahamnash.github.io, in its household-shopper folder.
Pushing to this repo alone changes nothing for visitors.

usage: python3 tools/publish.py "what changed" [--site PATH] [--dry-run]
"""
import argparse, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIVE = "https://abrahamnash.github.io/household-shopper/"


def git(where, *args):
    out = subprocess.run(["git", "-C", str(where), *args], capture_output=True, text=True)
    if out.returncode:
        sys.exit(f"Stopped. git {' '.join(args)} in {where.name}:\n{out.stderr.strip()}")
    return out.stdout.strip()


def ready(where):
    """On main, nothing unsaved, and nothing newer online."""
    if git(where, "branch", "--show-current") != "main":
        sys.exit(f"Stopped. {where.name} isn't on its main branch.")
    if git(where, "status", "--porcelain"):
        sys.exit(f"Stopped. {where.name} has unsaved changes. Commit them first.")
    git(where, "fetch", "origin", "main")
    if git(where, "rev-list", "HEAD..origin/main"):
        sys.exit(f"Stopped. Someone has updated {where.name}. Run: git -C {where} pull --ff-only")


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("message")
    ask.add_argument("--site", type=Path, default=ROOT.parent / "abrahamnash.github.io", help="your copy of abrahamnash/abrahamnash.github.io")
    ask.add_argument("--dry-run", action="store_true", help="check everything, but change and send nothing")
    args = ask.parse_args()
    site = args.site.resolve()
    if not (site / "household-shopper/index.html").exists():
        sys.exit(f"Stopped. No copy of the live site at {site}. Clone https://github.com/abrahamnash/abrahamnash.github.io there, or pass --site.")
    ready(ROOT), ready(site)
    for step in (["tools/build_web.py", "--check"], ["-m", "unittest", "discover", "-s", "tests"]):
        print("Checking:", " ".join(step), flush=True)
        if subprocess.run([sys.executable, *step], cwd=ROOT).returncode:
            sys.exit("Stopped. Nothing was published.")
    files = [p for p in (ROOT / "docs").rglob("*") if p.suffix == ".html" or p.parent.name == "photos"]
    if args.dry_run:
        print(f"All checks pass. This would publish {len(files)} files to {LIVE}")
        return
    git(ROOT, "push", "origin", "main")
    for p in files:
        to = site / "household-shopper" / p.relative_to(ROOT / "docs")
        to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, to)
    git(site, "add", "household-shopper")
    if not git(site, "status", "--porcelain"):
        print("The live site already has this version.")
        return
    git(site, "commit", "-m", f"LivLyfe: {args.message} ({git(ROOT, 'rev-parse', '--short', 'HEAD')})")
    git(site, "push", "origin", "main")
    print(f"Sent. Wait about two minutes, then open {LIVE} and check it before saying it's live.")


if __name__ == "__main__":
    main()
