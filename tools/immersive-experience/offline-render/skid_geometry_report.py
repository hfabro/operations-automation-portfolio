"""Verify matched full-subject and intentional close-up studies; selection requires actual visual review."""
from pathlib import Path
from PIL import Image,ImageDraw
import hashlib,json,sys
e=Path(sys.argv[1]);revision=sys.argv[2]
names=["baseline","geometry","geometry-finish","baseline-detail","geometry-finish-detail"]
records=[];sheet=Image.new("RGB",(1500,1000),"#F7FAFC");d=ImageDraw.Draw(sheet)
for i,name in enumerate(names):
    p=e/(name+".webp");b=p.read_bytes()
    with Image.open(p) as im:
        im.load();assert im.mode=="RGBA" and im.size==(1000,760)
        a=im.getchannel("A");assert a.getextrema()==(0,255)
        mask=a.point(lambda x:255 if x>=128 else 0);box=mask.getbbox();assert box
        margin=min(box[0],box[1],1000-box[2],760-box[3]);coverage=mask.histogram()[255]/(1000*760)
        if i<3:
            assert margin>=15 and box[2]-box[0]>=800 and box[3]-box[1]>=600,(name,box)
            assert coverage>=.40,(name,coverage)
        else: assert margin==0,(name,box)
        assert len(b)<=175000,(name,len(b))
        records.append(dict(file=p.name,sha256=hashlib.sha256(b).hexdigest(),bytes=len(b),alpha128_box=box,alpha_coverage=coverage,edge_margin=margin,view=2 if i<3 else 3))
        x=(i%3)*500;y=(i//3)*500
        d.rectangle((x+8,y+8,x+492,y+459),fill="#E4EEF5")
        im.thumbnail((484,451));sheet.paste(im,(x+(500-im.width)//2,y+(467-im.height)//2),im)
        d.text((x+12,y+477),name,fill="#152B42")
assert len({r["sha256"] for r in records})==len(names)
for r in records[1:3]:
    assert max(abs(a-b) for a,b in zip(r["alpha128_box"],records[0]["alpha128_box"]))<=8,(r,records[0])
sheet.save(e/"geometry-comparison.jpg",quality=91,optimize=True)
(e/"report.json").write_text(json.dumps(dict(revision=revision,resolution=[1000,760],samples_per_pixel=32,frames=records,repeat="workflow compares low-resolution PAM bytes for geometry and finish",scope="original illustration only; same selected view and sample settings; no calibrated material or mechanical geometry claim",creative_acceptance="pending"),indent=2)+"\n")
print(json.dumps(records))
