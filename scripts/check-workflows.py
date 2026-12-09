"""Fail when a GitHub Actions workflow file is not valid YAML or repeats a key.

GitHub refuses such a file without running a single job: on 2026-12-09 a duplicate `env` key in
dexcompare-ebay-import.yml (#523) made two runs fail and stopped the scheduled eBay imports until #524.
Run: python3 -I scripts/check-workflows.py
"""
import glob
import sys

import yaml


class StrictLoader(yaml.SafeLoader):
    pass


def strict_mapping(loader, node, deep=False):
    seen = set()
    for key_node, _ in node.value:
        key = loader.construct_object(key_node, deep=deep)
        if key in seen:
            raise ValueError(f"duplicate key {key!r} on line {key_node.start_mark.line + 1}")
        seen.add(key)
    return yaml.SafeLoader.construct_mapping(loader, node, deep)


StrictLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, strict_mapping)

bad = 0
files = sorted(glob.glob(".github/workflows/*.yml") + glob.glob(".github/workflows/*.yaml"))
for path in files:
    try:
        with open(path, encoding="utf-8") as fh:
            doc = yaml.load(fh, Loader=StrictLoader)
        if not isinstance(doc, dict) or "jobs" not in doc:
            raise ValueError("no jobs: block")
    except Exception as exc:  # noqa: BLE001
        bad += 1
        print(f"::error file={path}::{exc}")
print(f"{len(files)} workflow files checked, {bad} invalid.")
sys.exit(1 if bad else 0)
