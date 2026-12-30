"""Run with Python 3.14 and a trusted LibrePhotos checkout. No database required."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile


def worker(backend, root, layout, phase):
    sys.path.insert(0, backend)
    from api.metadata.takeout_zip import ImportConfig, import_takeout_zips

    dest = Path(root)
    parts = sorted(dest.glob("*.zip"))
    selected = {"first": parts[:1], "resume": parts, "replay": parts[1:],
                "second": parts[1:]}[phase]
    config = ImportConfig(dest_root=dest / "library", layout=layout,
                          state_file=dest / "state.json", force_replay=phase == "replay")
    summary, state = import_takeout_zips(selected, config)
    print(phase, "errors", summary.errors, "skipped", summary.zips_skipped,
          "added", summary.media_added, "dedup", summary.media_deduplicated,
          "associated", len(state.sidecars), "pending", len(state.pending_sidecars))
    assert not summary.errors


def snapshot(root):
    return {f: f.read_bytes() for f in root.rglob("*") if f.is_file()}


def check(backend, root, layout, mode):
    print(layout, mode, flush=True)
    originals = {}
    samples = Path(__file__).resolve().parents[1] / "docs" / "samples"
    for src in sorted(samples.glob("takeout-demo-*.zip")):
        name = src.name if mode == "original" else src.name.replace("demo", "20261229T000000Z")
        dst = root / name
        shutil.copyfile(src, dst)
        assert src.read_bytes() == dst.read_bytes()
        with zipfile.ZipFile(src) as archive:
            originals.update({n: archive.read(n) for n in archive.namelist()})

    phases = ["second", "first"] if mode == "reverse" else ["first", "resume", "replay"]
    for phase in phases:
        before = snapshot(root)
        subprocess.run([sys.executable, "-I", "-B", __file__, backend, root, layout, phase], check=True)
        if phase == "replay":
            assert snapshot(root) == before, "Replay changed state or files"

    state = json.loads((root / "state.json").read_text())
    paths = state["source_paths"]
    assert len(state["payloads"]) == 3 and len(paths) == 4
    for rec in paths.values():
        assert Path(rec["dest_path"]).read_bytes() == originals[rec["logical_path"]]
    records = {r["sidecar_path"]: Path(r["dest_path"]) for r in state["sidecars"].values()}
    print("distinct JSON destinations", len(set(records.values())))
    failures = []
    for path, raw in originals.items():
        if not path.endswith(".json"):
            continue
        if path not in records:
            failures.append((path, "unresolved"))
        elif records[path].read_bytes() != raw:
            failures.append((path, "read back " + json.loads(records[path].read_bytes())["description"]))
    print("sidecar differences", failures, flush=True)
    return not failures


if __name__ == "__main__":
    if len(sys.argv) == 5:
        worker(*sys.argv[1:])
    elif len(sys.argv) == 2:
        backend = Path(sys.argv[1]).resolve() / "apps" / "backend"
        results = []
        for layout in ("shard", "relative"):
            for mode in ("original", "timestamp", "reverse"):
                with tempfile.TemporaryDirectory() as directory:
                    results.append(check(backend, Path(directory), layout, mode))
        sys.exit(0 if all(results) else 1)
    else:
        sys.exit("Usage: python3.14 tools/check_librephotos.py /path/to/trusted/checkout")
