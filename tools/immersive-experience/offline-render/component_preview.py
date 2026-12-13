"""Check transparent output bounds and produce a compact visual study, not site assets."""
from pathlib import Path
from PIL import Image, ImageDraw
import hashlib, json, sys

out=Path(sys.argv[1])
report=[]
canvas=Image.new("RGB",(1148,1220),"#F7FAFC")
draw=ImageDraw.Draw(canvas)
for i,name in enumerate(("Assembled","Exploded")):
    p=out/f"component-{i}.webp"
    im=Image.open(p).convert("RGBA")
    assert im.size==(1100,680 if i==0 else 460)
    alpha=im.getchannel("A")
    assert alpha.getextrema()==(0,255)
    box=alpha.point(lambda x:255 if x>=128 else 0).getbbox()
    assert box and box[0]>4 and box[1]>4 and box[2]<im.width-4 and box[3]<im.height-4, box
    assert (box[3]-box[1])/im.height>=.62, box
    report.append(dict(view=name,dimensions=im.size,alphaBounds=box,alphaHeightFraction=(box[3]-box[1])/im.height,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
    bg=Image.new("RGBA",im.size,"#E4EEF5")
    bg.alpha_composite(im)
    y=26+i*710
    draw.text((24,y-18),name+" | original fictional geometry | offline study",fill="#152B42")
    canvas.paste(bg.convert("RGB"),(24,y))
canvas.save(out/"comparison.jpg",quality=92,optimize=True)
(out/"report.json").write_text(json.dumps(report,indent=2)+"\n")
