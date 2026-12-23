#!/usr/bin/env python3
"""Regression tests for safe game ZIP extraction."""
from pathlib import Path
import stat
import tempfile
import zipfile
import importlib.util

module_path = Path(__file__).with_name("extract-game-zip.py")
spec = importlib.util.spec_from_file_location("extract_game_zip", module_path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
extract_game_zip = module.extract_game_zip


def make_zip(path: Path, entries):
    with zipfile.ZipFile(path, "w") as archive:
        for name, data, mode in entries:
            info = zipfile.ZipInfo(name)
            if mode is not None:
                info.create_system = 3
                info.external_attr = mode << 16
            archive.writestr(info, data)


def main():
    with tempfile.TemporaryDirectory() as temp:
        base = Path(temp)
        good = base / "good.zip"
        make_zip(good, [
            ("index.html", "<html>ok</html>", None),
            ("assets/game.js", "console.log('ok')", None),
        ])
        out = base / "good-out"
        extract_game_zip(str(good), str(out))
        assert (out / "index.html").read_text() == "<html>ok</html>"
        assert (out / "assets/game.js").exists()

        traversal = base / "traversal.zip"
        make_zip(traversal, [("../escape.txt", "bad", None)])
        try:
            extract_game_zip(str(traversal), str(base / "bad-out"))
            raise AssertionError("path traversal archive should be rejected")
        except ValueError as error:
            assert "Unsafe path" in str(error)

        symlink = base / "symlink.zip"
        make_zip(symlink, [("outside-link", "/tmp", stat.S_IFLNK | 0o777)])
        try:
            extract_game_zip(str(symlink), str(base / "symlink-out"))
            raise AssertionError("symlink archive should be rejected")
        except ValueError as error:
            assert "Symbolic links" in str(error)

    print("PASS: safe ZIP extraction, path traversal rejection and symlink rejection.")


if __name__ == "__main__":
    main()
