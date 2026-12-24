"""Private reproducible derivatives of the recorded original generated photo."""
from pathlib import Path
import hashlib, sys
from PIL import Image
source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == "8731caab27b0a323359b1008b67a8b8a9a388ba83326610b79247fae452509ac"
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with Image.open(source) as im:
    assert im.size == (1536, 1024)
    for name, box, size in [
        ("desktop", (0, 300, 1536, 876), (1200, 450)),
        ("phone", (244, 205, 1396, 893), (720, 430)),
    ]:
        path = out / f"capital-review-{name}.webp"
        im.convert("RGB").crop(box).resize(size, Image.Resampling.LANCZOS).save(path, "WEBP", quality=88, method=6)
        print(path, hashlib.sha256(path.read_bytes()).hexdigest())
