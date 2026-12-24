"""Reproduce optimized derivatives from the private original generated coordination photo."""
from pathlib import Path
import hashlib, sys
from PIL import Image
source=Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest()=="89496abf3503233cc7467d85b022a3f89587906f05202e5db69767af7d1d50e9"
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
with Image.open(source) as im:
    assert im.size==(1536,1024)
    for name,box,size in [
        ("desktop",(0,0,1536,883),(1200,690)),
        ("phone",(0,0,1536,922),(720,432)),
    ]:
        path=out/f"facilities-desk-{name}.webp"
        im.convert("RGB").crop(box).resize(size,Image.Resampling.LANCZOS).save(path,"WEBP",quality=87,method=6)
        print(path,hashlib.sha256(path.read_bytes()).hexdigest())
