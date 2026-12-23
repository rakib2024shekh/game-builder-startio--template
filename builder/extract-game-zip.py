#!/usr/bin/env python3
"""Safely validate and extract a game ZIP archive."""
from pathlib import Path, PurePosixPath
import stat
import sys
import zipfile

MAX_ENTRIES = 25_000
MAX_FILE_BYTES = 512 * 1024 * 1024
MAX_TOTAL_BYTES = 1024 * 1024 * 1024
MAX_COMPRESSION_RATIO = 500


def extract_game_zip(archive_path: str, destination: str) -> None:
    root = Path(destination).resolve()
    root.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(archive_path) as archive:
        entries = archive.infolist()
        if not entries:
            raise ValueError("The game ZIP is empty.")
        if len(entries) > MAX_ENTRIES:
            raise ValueError(f"The game ZIP contains too many entries ({len(entries)} > {MAX_ENTRIES}).")

        total_size = 0
        for item in entries:
            name = item.filename
            posix = PurePosixPath(name)
            if not name or posix.is_absolute() or "\\\\" in name or ".." in posix.parts:
                raise ValueError(f"Unsafe path found inside game ZIP: {name!r}")
            if posix.parts and ":" in posix.parts[0]:
                raise ValueError(f"Drive-qualified path found inside game ZIP: {name!r}")
            if item.flag_bits & 0x1:
                raise ValueError(f"Encrypted ZIP entries are not supported: {name!r}")

            mode = (item.external_attr >> 16) & 0xFFFF
            if stat.S_ISLNK(mode):
                raise ValueError(f"Symbolic links are not allowed inside game ZIP: {name!r}")

            if item.file_size > MAX_FILE_BYTES:
                raise ValueError(f"ZIP entry is too large: {name!r}")
            total_size += item.file_size
            if total_size > MAX_TOTAL_BYTES:
                raise ValueError("The uncompressed game ZIP exceeds the 1 GiB safety limit.")
            if item.file_size and item.compress_size == 0:
                raise ValueError(f"Invalid compressed size for ZIP entry: {name!r}")
            if item.compress_size and item.file_size / item.compress_size > MAX_COMPRESSION_RATIO:
                raise ValueError(f"Suspicious compression ratio for ZIP entry: {name!r}")

            target = (root / Path(*posix.parts)).resolve()
            if not target.is_relative_to(root):
                raise ValueError(f"ZIP entry escapes the extraction folder: {name!r}")

        archive.extractall(root)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: extract-game-zip.py GAME.zip DESTINATION")
    try:
        extract_game_zip(sys.argv[1], sys.argv[2])
    except (OSError, ValueError, zipfile.BadZipFile, RuntimeError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        raise SystemExit(1)
    print(f"Safely extracted game ZIP to {Path(sys.argv[2]).resolve()}")
