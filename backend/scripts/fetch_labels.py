"""Download public US prescribing information PDFs and add them to the library.

    python scripts/fetch_labels.py                  # every label below
    python scripts/fetch_labels.py eliquis camzyos  # some of them
    python scripts/fetch_labels.py --no-ingest      # download only

These are the public PDFs linked from each product's website. They are saved in the
application's data folder, under labels/. Labels are revised often: run this again before a demo.
"""
import sys
import time
import urllib.request
from pathlib import Path

BACKEND_DIRECTORY = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIRECTORY))
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles default to cp1252

from app import config  # noqa: E402

LABEL_ADDRESSES = {
    "eliquis": "https://packageinserts.bms.com/pi/pi_eliquis.pdf",
    "opdivo": "https://packageinserts.bms.com/pi/pi_opdivo.pdf",
    "camzyos": "https://packageinserts.bms.com/pi/pi_camzyos.pdf",
    "cobenfy": "https://packageinserts.bms.com/pi/pi_cobenfy.pdf",
    "sotyktu": "https://packageinserts.bms.com/pi/pi_sotyktu.pdf",
    "zeposia": "https://packageinserts.bms.com/pi/pi_zeposia.pdf",
    "baraclude": "https://packageinserts.bms.com/pi/pi_baraclude.pdf",
    "hydrea": "https://packageinserts.bms.com/pi/pi_hydrea.pdf",
    "reblozyl": "https://packageinserts.bms.com/pi/pi_reblozyl.pdf",
    "sprycel": "https://packageinserts.bms.com/pi/pi_sprycel.pdf",
    "droxia": "https://packageinserts.bms.com/pi/pi_droxia.pdf",
}
# Inside the data folder, wherever that is: backend/data on a laptop, the mounted disk on
# the server, where the code's own folder is read-only.
DOWNLOAD_DIRECTORY = config.DATA_DIRECTORY / "labels"
PDF_SIGNATURE = b"%PDF"
BYTES_PER_MEGABYTE = 1_048_576
SECONDS_BEFORE_GIVING_UP = 60


def download(name: str, address: str) -> Path | None:
    """Save one label and return its path, or None with a printed reason."""
    request = urllib.request.Request(address, headers={"User-Agent": "Mozilla/5.0 (label-demo)"})
    try:
        with urllib.request.urlopen(request, timeout=SECONDS_BEFORE_GIVING_UP) as response:
            data = response.read()
    except OSError as error:
        print(f"  {name}: download failed ({error})")
        return None
    if not data.startswith(PDF_SIGNATURE):
        print(f"  {name}: the server did not return a PDF, skipped")
        return None
    target = DOWNLOAD_DIRECTORY / f"pi_{name}.pdf"
    target.write_bytes(data)
    print(f"  {name}: {len(data) / BYTES_PER_MEGABYTE:.1f} MB -> {target}")
    return target


def add_to_library(paths: list[Path]) -> None:
    from app import library
    from app.store import connection

    connection.create_tables()
    print("Indexing")
    for path in paths:
        started = time.time()
        label = library.add_label(path, path.name)
        note = "" if label["structured"] else "  [no section structure detected]"
        print(f"  {label['brand']} ({label['generic'] or '?'}): {label['pages']} pages, "
              f"{label['chunk_count']} passages, revised {label['revised'] or '?'} "
              f"in {time.time() - started:.0f}s{note}")
    print("Done. The API reads the new labels before its next answer.")


def main() -> None:
    names = [argument.lower() for argument in sys.argv[1:] if not argument.startswith("--")]
    unknown = [name for name in names if name not in LABEL_ADDRESSES]
    if unknown:
        sys.exit(f"Unknown product(s): {', '.join(unknown)}. Choose from: {', '.join(LABEL_ADDRESSES)}")
    DOWNLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)
    print("Downloading labels")
    downloaded = [download(name, LABEL_ADDRESSES[name]) for name in (names or LABEL_ADDRESSES)]
    paths = [path for path in downloaded if path]
    if paths and "--no-ingest" not in sys.argv:
        add_to_library(paths)


if __name__ == "__main__":
    main()
