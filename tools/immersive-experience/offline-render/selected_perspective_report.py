"""Verify selected original vessel view at final quality; no runtime or mechanical claims."""
from pathlib import Path
from PIL import Image
import sys,hashlib,json
e,b=map(Path,sys.argv[1:3]);revision=sys.argv[3]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=e/"skid-vessel-perspective.webp"
assert p.stat().st_size<=150000
with Image.open(p) as im:
    im.load();assert im.mode=="RGBA" and im.size==(1000,760)
    a=im.getchannel("A");assert a.getextrema()==(0,255)
    mask=a.point(lambda x:255 if x>=128 else 0);box=mask.getbbox();assert box
    margin=min(box[0],box[1],1000-box[2],760-box[3])
    assert margin>=20 and box[2]-box[0]>=800 and box[3]-box[1]>=600,(margin,box)
    coverage=mask.histogram()[255]/(1000*760)
    assert coverage>=.40,(coverage,box)
assert sha(b/"frame.pam")==sha(b/"repeat.pam")
assert sha(p)==sha(b/"repeat.webp")
report=dict(revision=revision,view=2,resolution=[1000,760],samples_per_pixel=64,bytes=p.stat().st_size,sha256=sha(p),alpha128_box=box,alpha_coverage=coverage,edge_margin=margin,source_sha256=sha(b/"perspective.cpp"),pam_sha256=sha(b/"frame.pam"),same_runner_full_resolution_pam_repeat=True,same_runner_encoded_repeat=True,scope="original illustrative skid, no mechanical validation",creative_acceptance="homepage browser comparison pending")
(e/"report.json").write_text(json.dumps(report,indent=2)+"\n");print(json.dumps(report))
