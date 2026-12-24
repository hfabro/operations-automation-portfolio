"""Reproduce responsive fleet artwork from the private original generated master."""
from pathlib import Path
import hashlib, sys
from PIL import Image
source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == "d3100b3256db1ce4c40363e99119874379570ca696ca28983b0fb5f3bcc7acf9"
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with Image.open(source) as im:
    assert im.size == (1536,1024)
    for name, box, size in [
        ("desktop",(0,85,1536,968),(1200,690)),
        ("phone",(0,70,1536,992),(720,432)),
    ]:
        path=out/f"fleet-staging-{name}.webp"
        im.convert("RGB").crop(box).resize(size,Image.Resampling.LANCZOS).save(path,"WEBP",quality=87,method=6)
        print(path,hashlib.sha256(path.read_bytes()).hexdigest())
