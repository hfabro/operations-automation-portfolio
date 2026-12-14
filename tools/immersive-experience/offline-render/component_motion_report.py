"""Verify encoded study frames and compose a compact contact sheet."""
from pathlib import Path
from PIL import Image, ImageDraw
import hashlib, json, sys

root=Path(sys.argv[1])
revision=sys.argv[2]
frames=[f"motion-{i:02d}.webp" for i in range(9)]
comparisons=["baseline-00.webp","baseline-08.webp"]
records=[]
for name in frames+comparisons:
    p=root/name
    raw=p.read_bytes()
    with Image.open(p) as im:
        im.load()
        assert im.mode=="RGBA" and im.size==(900,470), (name,im.mode,im.size)
        alpha=im.getchannel("A")
        assert alpha.getextrema()==(0,255),name
        box=alpha.point(lambda a:255 if a>=128 else 0).getbbox()
        assert box and min(box[0],box[1],900-box[2],470-box[3])>=4,(name,box)
        assert (box[2]-box[0])/900>=.42 and (box[3]-box[1])/470>=.30,(name,box)
        records.append({"file":name,"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest(),"alpha128_box":box})
assert len({r["sha256"] for r in records[:9]})==9,"Motion states not distinct"
assert all(records[i]["sha256"]!=records[j]["sha256"] for i,j in [(0,9),(8,10)]),"Finish variant not distinct"
payload=sum(r["bytes"] for r in records[:9])
# Study budget, not an accepted web delivery budget.
assert payload<=600000, payload
sheet=Image.new("RGB",(1350,810),"#F7FAFC")
draw=ImageDraw.Draw(sheet)
for i,name in enumerate(frames):
    x=(i%3)*450;y=(i//3)*270
    draw.rectangle((x+8,y+8,x+442,y+260),fill="#E4EEF5")
    with Image.open(root/name) as im:
        im.thumbnail((430,224))
        sheet.paste(im,(x+(450-im.width)//2,y+16),im)
    draw.text((x+16,y+244),f"Visual state {i+1:02d} / 09",fill="#152B42")
sheet.save(root/"motion-contact-sheet.jpg",quality=88,optimize=True)
compare=Image.new("RGB",(1350,550),"#F7FAFC")
d=ImageDraw.Draw(compare)
for row,idx in enumerate([0,8]):
    for col,name in enumerate([comparisons[row],frames[idx]]):
        x=col*675;y=row*275
        d.rectangle((x+8,y+8,x+667,y+267),fill="#E4EEF5")
        with Image.open(root/name) as im:
            im.thumbnail((650,236));compare.paste(im,(x+(675-im.width)//2,y+16),im)
        d.text((x+16,y+247),("Prior finish" if col==0 else "Refined finish")+f" / state {idx+1:02d}",fill="#152B42")
compare.save(root/"finish-comparison.jpg",quality=88,optimize=True)
report={"revision":revision,"scope":"illustrative offline study; no physical simulation or release acceptance","frames":records,"preview_payload_bytes":payload,"checks":{"nine_distinct_states":True,"transparent_unclipped_bounds":True,"finish_variant_distinct":True,"low_resolution_determinism":"verified by workflow cmp before report","visual_review":"pending"}}
(root/"report.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps({"frames":len(records),"preview_payload_bytes":payload,"revision":revision}))
