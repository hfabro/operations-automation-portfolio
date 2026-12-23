"""Content-version the independently cached tour assets, using LF text hashes.
Run from any directory after changing the artwork or tour script/CSS.
"""
from pathlib import Path
from hashlib import sha256
import re
tour=Path(__file__).resolve().parents[3]/"walkthrough"
html=tour/"index.html"; script=tour/"walk.js"
ht=html.read_text(encoding="utf8")
js=script.read_text(encoding="utf8")
for asset in sorted((tour/"art").glob("*.webp")):
    rel="art/"+asset.name
    tag=rel+"?v="+sha256(asset.read_bytes()).hexdigest()[:16]
    pattern=re.escape(rel)+r"(?:\?v=[0-9a-f]+)?"
    ht=re.sub(pattern,tag,ht)
    js=re.sub(pattern,tag,js)
script.write_text(js,encoding="utf8",newline="\n")
for name in ("walk.css","walk.js"):
    body=(tour/name).read_text(encoding="utf8").encode("utf8")
    tag=name+"?v="+sha256(body).hexdigest()[:16]
    ht=re.sub(re.escape(name)+r"(?:\?v=[0-9a-f]+)?",tag,ht)
html.write_text(ht,encoding="utf8",newline="\n")
