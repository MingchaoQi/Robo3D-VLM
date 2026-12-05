"""Restore the Core v2 evaluator layout from the published Parquet files."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

import pyarrow.parquet as pq


def restore(root, output, group):
    target = output / group
    if target.exists():
        raise FileExistsError(f"Choose an output directory without {target}")
    output.mkdir(exist_ok=True, parents=True)
    metadata = root / "metadata" / group
    expected = json.loads((metadata / "checksums.json").read_text())
    with tempfile.TemporaryDirectory(dir=output) as temp:
        tmp = Path(temp) / group
        tmp.mkdir()
        written = set()

        def save(name, content):
            if name not in expected or Path(name).is_absolute() or ".." in Path(name).parts:
                raise ValueError(f"Unexpected file: {name}")
            if hashlib.sha256(content).hexdigest() != expected[name]:
                raise ValueError(f"SHA-256 mismatch: {name}")
            dst = tmp / name
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(content)
            written.add(name)

        for split in ("dev", "test"):
            inputs, gold = [], []
            for file in sorted((root / "parquet" / group).glob(f"{split}-*.parquet")):
                for batch in pq.ParquetFile(file).iter_batches(batch_size=4):
                    for row in batch.to_pylist():
                        q, g = json.loads(row["input_json"]), json.loads(row["gold_json"])
                        if row["id"] != q["id"] or g["id"] != q["id"]:
                            raise ValueError(f"ID mismatch: {row['id']}")
                        inputs.append(row["input_json"] + "\n")
                        gold.append(row["gold_json"] + "\n")
                        save(q["image"], row["image"]["bytes"])
                        save(q["pointcloud"], row["pointcloud_npz"])
                        save(g["judge"], row["judge_json"].encode())
                        geom = json.loads(row["judge_json"]).get("geometry")
                        if geom:
                            save(geom, row["judge_geometry_npz"])
            save(f"{split}_inputs.jsonl", "".join(inputs).encode())
            save(f"{split}_gold.jsonl", "".join(gold).encode())
            print(group, split, len(inputs), flush=True)
        save("manifest.json", (metadata / "manifest.json").read_bytes())
        if written != set(expected):
            raise ValueError("Incomplete restore; verify the downloaded shards.")
        shutil.copyfile(metadata / "checksums.json", tmp / "checksums.json")
        tmp.rename(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--group", choices=["point", "trace", "both"], default="both")
    parser.add_argument("--output", type=Path, default=Path("data/core_v2"))
    parser.add_argument("--source", type=Path, default=Path(__file__).resolve().parent,
                        help="Directory containing the downloaded metadata/ and parquet/ folders")
    args = parser.parse_args()
    for group in (["point", "trace"] if args.group == "both" else [args.group]):
        restore(args.source, args.output, group)
