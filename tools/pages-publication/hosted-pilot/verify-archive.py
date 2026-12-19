"""Verify one validation archive against its exact manifest without extracting it."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import sys
import tarfile


def require(condition, error):
    if not condition:
        raise ValueError(error)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def verify(manifest_path, archive_path, kind):
    require(kind in ("staged", "rollback"), "Unknown archive kind")
    manifest = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    rows = manifest["files"]
    expected = {row["path"]: row for row in rows}
    count, pages, excluded = (371, 59, 20) if kind == "staged" else (367, 58, 19)
    omit = set(manifest["omittedToolHtml"])
    require(len(rows) == len(expected) == manifest["fileCount"] == count, "Wrong archive inventory")
    require(sum(name.endswith(".html") for name in expected) == pages == manifest["htmlPages"], "Wrong page count")
    require(len(omit) == excluded and not (omit & expected.keys()), "Wrong exclusion set")
    hidden = {".nojekyll", ".well-known/security.txt"}
    require(hidden <= expected.keys(), "Missing hidden file")
    require(all(not p.startswith(("tools/", ".git/", ".github/")) and p != "manifest.json"
                for p in expected), "Non-visitor record in archive inventory")
    require(("enterprise/production-pilot/index.html" in expected) == (kind == "staged"), "Unexpected pilot route")
    expected_dirs = {str(parent) for name in expected for parent in PurePosixPath(name).parents}
    seen, dirs = set(), set()
    archive = Path(archive_path)
    with tarfile.open(archive, "r:") as payload:
        for item in payload:
            name = item.name.removeprefix("./")
            if item.isdir():
                require(name in expected_dirs and name not in dirs and item.mode == 0o755,
                        f"Unexpected directory or mode: {name}")
                dirs.add(name)
            else:
                require(item.isfile() and name in expected and name not in seen and item.mode == 0o644,
                        f"Unexpected file or mode: {name}")
                row = expected[name]
                require(item.size == row["bytes"] and sha(payload.extractfile(item).read()) == row["sha256"],
                        f"Archive byte mismatch: {name}")
                seen.add(name)
    require(seen == expected.keys() and dirs == expected_dirs, "Incomplete archive")
    return {"kind": kind, "revision": manifest["revision"], "payloadSha256": manifest["payloadSha256"],
            "archiveSha256": sha(archive.read_bytes()), "files": len(seen), "pages": pages,
            "excludedAuthorHtml": excluded, "hiddenFiles": sorted(hidden)}


if __name__ == "__main__":
    print(json.dumps(verify(*sys.argv[1:]), sort_keys=True))
