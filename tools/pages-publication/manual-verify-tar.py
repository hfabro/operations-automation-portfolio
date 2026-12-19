"""Inspect the actual re-downloaded same-run Pages archive; never extract it."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import sys
import tarfile


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def verify(manifest_path, download_dir):
    manifest = json.loads(Path(manifest_path).read_text())
    entries = {entry["path"]: entry for entry in manifest["files"]}
    expected_dirs = {str(parent) for name in entries for parent in PurePosixPath(name).parents}
    hidden = {".nojekyll", ".well-known/security.txt"}
    # The Node release gate validates the exact profile before invoking this verifier.
    rows = manifest["files"]
    require(manifest["version"] == 1 and len(rows) == len(entries) == manifest["fileCount"]
            and sum(name.endswith(".html") for name in entries) == manifest["htmlPages"]
            and hidden <= entries.keys(), "Unexpected manifest inventory")
    download = Path(download_dir)
    files = [p for p in download.rglob("*") if p.is_file()]
    require(len(files) == 1 and files[0].name == "artifact.tar" and not files[0].is_symlink(),
            "Expected exactly one downloaded artifact.tar")
    archive = files[0]
    seen, dirs = set(), set()
    with tarfile.open(archive, "r:") as payload:
        for item in payload:
            path = item.name.removeprefix("./")
            require(path == "." or (path and "\\" not in path
                    and all(part not in ("", ".", "..") for part in path.split("/"))), "Unsafe archive path")
            if item.isdir():
                require(path in expected_dirs and path not in dirs and item.mode == 0o755,
                        "Unexpected directory or mode: " + path)
                dirs.add(path)
                continue
            require(item.isfile() and item.mode == 0o644 and path in entries and path not in seen,
                    "Unexpected, duplicate, or nonregular payload entry: " + path)
            expected = entries[path]
            require(item.size == expected["bytes"] and sha(payload.extractfile(item).read()) == expected["sha256"],
                    "Byte mismatch: " + path)
            seen.add(path)
    require(seen == entries.keys() and dirs == expected_dirs, "Archive inventory incomplete")
    excluded = set(manifest["omittedToolHtml"])
    require(len(excluded) == len(manifest["omittedToolHtml"])
            and all(path.startswith("tools/") and path.endswith(".html") for path in excluded)
            and not (seen & excluded), "Author/test exclusions not satisfied")
    require(not any(p.startswith(("tools/", ".git/", ".github/")) or p == "manifest.json" for p in seen),
            "Non-visitor material in Pages payload")
    return {"result": "pass", "archiveTarSha256": sha(archive.read_bytes()),
            "revision": manifest["revision"], "payloadSha256": manifest["payloadSha256"],
            "regularFiles": len(seen), "directories": len(dirs), "hiddenFilesVerified": sorted(hidden),
            "authorTestPagesExcluded": len(excluded), "fileMode": "0644", "directoryMode": "0755"}


if __name__ == "__main__":
    print(json.dumps(verify(*sys.argv[1:]), sort_keys=True))
