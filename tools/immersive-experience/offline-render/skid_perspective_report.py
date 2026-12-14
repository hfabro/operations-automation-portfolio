"""Verify original illustration study; compare views with identical render settings."""
from pathlib import Path
from PIL import Image,ImageDraw
import sys,json,hashlib
root=Path(sys.argv[1]);revision=sys.argv[2]
names=["orthographic","front-perspective","vessel-perspective","editorial-detail"]
sheet=Image.new("RGB",(1200,950),"#F7FAFC");d=ImageDraw.Draw(sheet)
records=[]
for i,name in enumerate(names):
    p=root/(name+".webp");b=p.read_bytes()
    with Image.open(p) as im:
        im.load();assert im.mode=="RGBA" and im.size==(1000,760)
        a=im.getchannel("A");assert a.getextrema()==(0,255)
        mask=a.point(lambda x:255 if x>=128 else 0);box=mask.getbbox();assert box
        margin=min(box[0],box[1],1000-box[2],760-box[3])
        coverage=mask.histogram()[255]/(1000*760)
        if i<3:
            assert margin>=4,(name,box)
            assert box[2]-box[0]>=600 and box[3]-box[1]>=380,(name,box)
        else:
            assert margin==0,(name,"expected intentional editorial crop",box)
        assert len(b)<=150000,(name,len(b))
        records.append(dict(file=p.name,sha256=hashlib.sha256(b).hexdigest(),bytes=len(b),alpha128_box=box,alpha_coverage=coverage,edge_margin=margin,usage="full subject" if i<3 else "intentional crop; not a hero replacement"))
        x=(i%2)*600;y=(i//2)*475
        d.rectangle((x+8,y+8,x+592,y+444),fill="#E4EEF5")
        im.thumbnail((570,433));sheet.paste(im,(x+(600-im.width)//2,y+10),im)
        d.text((x+12,y+452),name,fill="#152B42")
assert len({r["sha256"] for r in records})==4
sheet.save(root/"perspective-comparison.jpg",quality=90,optimize=True)
(root/"report.json").write_text(json.dumps(dict(revision=revision,resolution=[1000,760],samples_per_pixel=32,frames=records,scope="same original geometry, materials, lighting; different camera only",repeat="workflow compares low resolution perspective PAM bytes",creative_acceptance="pending"),indent=2)+"\n")
print(json.dumps(records))
