"""Reproduce optimized crops from the private original generated crew-briefing photo."""
from pathlib import Path
import hashlib, sys
from PIL import Image
source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == "7f9dde25703294d62b3b742a2943fdb0b275bfbcbbd81f882053eb15edb9e6da"
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with Image.open(source) as im:
    assert im.size == (1536, 1024)
    for name, box, size in [
        ("desktop", (0, 0, 1536, 960), (1200, 750)),
        ("phone", (0, 53, 1536, 975), (720, 432)),
    ]:
        path = out / f"crew-briefing-{name}.webp"
        im.convert("RGB").crop(box).resize(size, Image.Resampling.LANCZOS).save(path, "WEBP", quality=87, method=6)
        print(path, hashlib.sha256(path.read_bytes()).hexdigest())
