"""Reproduce optimized derivatives from the private original generated production photo."""
from pathlib import Path
import hashlib, sys
from PIL import Image
source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == "7e828719abd9f280c1f67e5929ce3a00b5be719fec2ae4081d5ebcf7c45077ae"
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with Image.open(source) as im:
    assert im.size == (1536,1024)
    for name, box, size in [
        ("desktop",(0,75,1536,958),(1200,690)),
        ("phone",(0,60,1536,982),(720,432)),
    ]:
        path=out/f"production-review-{name}.webp"
        im.convert("RGB").crop(box).resize(size,Image.Resampling.LANCZOS).save(path,"WEBP",quality=87,method=6)
        print(path,hashlib.sha256(path.read_bytes()).hexdigest())
