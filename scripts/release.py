"""Build a deterministic, offline demo ZIP and verify it before extraction."""
import hashlib
import io
import json
import stat
import os
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / "release" / "files.json"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def paths(source):
    def fail(error):
        raise error
    for folder, dirs, names in os.walk(source, onerror=fail):
        if Path(folder) == source and ".git" in dirs:
            dirs.remove(".git")
        for name in dirs + names:
            yield Path(folder) / name


def contents(source):
    require(source.is_dir() and not source.is_symlink(), "invalid demo root")
    expected = json.loads(INVENTORY.read_text(encoding="utf8"))
    files = {}
    for path in sorted(paths(source)):
        require(not path.is_symlink(), "symlink in demo")
        if path.is_dir():
            continue
        name = path.relative_to(source).as_posix()
        if name == "release/files.json":
            require(path.is_file() and path.read_bytes() == INVENTORY.read_bytes(), "changed inventory")
            files[name] = path.read_bytes()
            continue
        require(path.is_file() and name in expected, "unexpected file")
        data = path.read_bytes()
        require(sha(data) == expected[name], "unreviewed content change")
        files[name] = data
    require(files and set(files) == set(expected) | {"release/files.json"}, "file inventory mismatch")
    return dict(sorted(files.items()))


def package(source):
    buf = io.BytesIO()
    with ZipFile(buf, "w") as archive:
        for name, data in contents(source).items():
            info = ZipInfo("softagenda-mcp-demo/" + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, data)
    return buf.getvalue()


def verify(source, data):
    # Byte comparison also rejects duplicates, changed metadata and trailing bytes.
    require(data == package(source), "ZIP differs from approved contents")
    with ZipFile(io.BytesIO(data)) as archive:
        require(archive.testzip() is None, "invalid ZIP")
        files = contents(source)
        require(len(archive.infolist()) == len(files), "entry count mismatch")
        for name, expected in files.items():
            require(archive.read("softagenda-mcp-demo/" + name) == expected, "entry mismatch")


def main(out):
    source = ROOT
    out.mkdir(exist_ok=False)
    path = out / "softagenda-mcp-demo.zip"
    path.write_bytes(package(source))
    data = path.read_bytes()
    verify(source, data)
    with ZipFile(io.BytesIO(data)) as archive:
        archive.extractall(out)
    contents(out / "softagenda-mcp-demo")
    checksum = f"{sha(data)}  {path.name}"
    (out / "SHA256SUMS").write_text(checksum + "\n", encoding="ascii")
    print(checksum)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
