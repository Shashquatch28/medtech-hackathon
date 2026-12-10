"""Print quality-gate measurements over a folder, to tune dr/quality.py thresholds.

    python scripts/calibrate_quality.py ../data/aptos2019/train_images --limit 300
"""

import argparse
import sys
from collections import Counter
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dr.preprocess import decode_image  # noqa: E402
from dr.quality import assess, measure  # noqa: E402


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("folder", type=Path)
    p.add_argument("--limit", type=int, default=300)
    args = p.parse_args()

    paths = sorted(
        f for f in args.folder.iterdir() if f.suffix.lower() in {".png", ".jpg", ".jpeg", ".tif"}
    )
    if not paths:
        raise SystemExit(f"no images in {args.folder}")
    step = max(1, len(paths) // args.limit)
    rows, issues, rejected = [], Counter(), 0
    for path in paths[::step][: args.limit]:
        image = decode_image(path.read_bytes())
        rows.append(measure(image))
        result = assess(image)
        issues.update(result.issues)
        rejected += not result.gradable

    print(f"{len(rows)} images, {rejected} rejected ({rejected / len(rows):.1%}): {dict(issues)}")
    print(f"{'metric':<12}{'p1':>10}{'p5':>10}{'p50':>10}{'p95':>10}{'p99':>10}")
    for key in rows[0]:
        values = np.percentile([r[key] for r in rows], [1, 5, 50, 95, 99])
        print(f"{key:<12}" + "".join(f"{v:>10.2f}" for v in values))


if __name__ == "__main__":
    main()
