"""Check study image integrity and create private-to-study original comparison sheet."""
from pathlib import Path
from PIL import Image, ImageDraw
import sys, hashlib, json
root=Path(sys.argv[1]);revision=sys.argv[2]
names=["baseline","finish","detail"]
records=[]
sheet=Image.new("RGB",(1500,460),"#F7FAFC")
draw=ImageDraw.Draw(sheet)
for i,name in enumerate(names):
    p=root/(name+".webp");data=p.read_bytes()
    with Image.open(p) as im:
        im.load()
        assert im.mode=="RGBA" and im.size==(1000,760),(name,im.mode,im.size)
        a=im.getchannel("A");assert a.getextrema()==(0,255)
        box=a.point(lambda x:255 if x>=128 else 0).getbbox()
        assert box and min(box[0],box[1],1000-box[2],760-box[3])>=4,(name,box)
        assert (box[2]-box[0])>=600 and (box[3]-box[1])>=380,(name,box)
        assert len(data)<=150000,(name,len(data))
        x=i*500;draw.rectangle((x+8,8,x+492,412),fill="#E4EEF5")
        im.thumbnail((478,390));sheet.paste(im,(x+(500-im.width)//2,16),im)
        draw.text((x+12,430),["Prior recipe / matched samples","Refined finish / same geometry","Refined finish + detail"][i],fill="#152B42")
        records.append({"file":p.name,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"alpha128_box":box})
assert len({r["sha256"] for r in records})==3
# A framing comparison, not an exact silhouette assertion: shading changes RNG consumption.
for r in records[1:]:
    assert max(abs(a-b) for a,b in zip(records[0]["alpha128_box"],r["alpha128_box"]))<=12,(r["file"],r["alpha128_box"])
sheet.save(root/"material-comparison.jpg",quality=90,optimize=True)
(root/"report.json").write_text(json.dumps({"revision":revision,"scope":"original fictional illustration; matched camera and sample count; not calibrated material/geometry","resolution":[1000,760],"samplesPerPixel":32,"frames":records,"checks":{"distinctEncodedImages":True,"transparentBounds":True,"matchedFraming":True,"lowResolutionRepeat":"byte comparison in workflow","creativeAcceptance":"pending"}},indent=2)+"\n")
print(json.dumps(records))
