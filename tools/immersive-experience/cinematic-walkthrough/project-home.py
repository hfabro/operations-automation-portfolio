"""Project the canonical illustrated tour and retained Home evidence into Home."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[3]
d=Path(__file__).resolve().parent
tour=(root/"walkthrough/index.html").read_text(encoding="utf8")
home=root/"index.html"
s=home.read_text(encoding="utf8")
evidence=d/"home-evidence.inc"
if not evidence.exists():
    raise FileNotFoundError("Canonical Home evidence file is required")
e=evidence.read_text(encoding="utf8")
def part(a,b):return e[e.index(a):e.index(b)].strip()
sample=part('<section class="sample container"','<div class="container concise">')
nav=part('<nav class="on-page"','<section id="review-paths"')
review=part('<section id="review-paths"','<section id="connected-bi"')
bi=part('<section id="connected-bi"','<section id="operating-model"')
model=part('<section id="operating-model"','<section id="results"')
model=model.rsplit("</div>",1)[0].strip()
contact=part('<section id="results"','<section class="component-explorer"')
component=e[e.index('<section class="component-explorer"'):].strip()
s=re.sub(r'<a class="showcase-link" href="walkthrough/">.*?</a>','',s)
s=re.sub(r'<!-- BEGIN FACTORY TOUR -->.*?<!-- END FACTORY TOUR -->\n?','',s,flags=re.S)
if '<section class="sample container" id="selected-work"' in s:
    s=s[:s.index('<section class="sample container" id="selected-work"')]+s[s.index("</main>"):]
s=re.sub(r'  <link rel="stylesheet" href="walkthrough/walk.css[^"]*">\n  <script src="walkthrough/walk.js[^"]*" defer></script>\n','',s)
assets=re.findall(r'(?:href|src)="(walk\.(?:css|js)\?v=[a-f0-9]+)"',tour)
assert len(assets)==2
s=s.replace("</head>",f'  <link rel="stylesheet" href="walkthrough/{assets[0]}">\n  <script src="walkthrough/{assets[1]}" defer></script>\n</head>',1)
story=tour.split('<main id="story" tabindex="-1">',1)[1].split("</main>",1)[0].strip()
story=story.replace('<h1 ','<h2 ').replace('</h1>','</h2>').replace('href="../','href="').replace('src="art/','src="walkthrough/art/')
story=story.replace('alt="" width="1672"','alt="" loading="lazy" decoding="async" width="1672"')
# Home already gives Work, Resume, and Play their primary entry points.
story,n=re.subn(r'(?m)^ +<p class="actions"><a class="primary" href="enterprise/living-plant/">Play Aster Works Living Plant</a></p>\n','',story,count=1)
assert n==1
story,n=re.subn(r'<a href="resume/">Résumé .*?</a>','',story,count=1)
assert n==1

for ident in re.findall(r'id="([^"]+)"',story):
    story=story.replace(f'id="{ident}"',f'id="tour-{ident}"').replace(f'href="#{ident}"',f'href="#tour-{ident}"').replace(f'aria-labelledby="{ident}"',f'aria-labelledby="tour-{ident}"')
def insert(before,label,fragment):
    global story
    marker=f'<a class="advance" href="#tour-{before}">'
    assert marker in story
    story=story.replace(marker,f'<details class="tour-evidence"><summary>{label}</summary>{fragment}</details>\n   '+marker,1)
insert("receiving","Explore selected professional work",sample)
insert("utilities","Try the working demos",'<div class="container concise">'+review+'</div>')
insert("quality","Inspect the component and maintenance evidence",component)
insert("next","Explore business intelligence and operating methods",'<div class="container concise">'+bi+'\n'+model+'</div>')
entry='''<!-- BEGIN FACTORY TOUR -->
<section id="factory-tour" class="home-factory-tour" aria-labelledby="factory-tour-title">
 <div class="tour-entry"><div><h2 id="factory-tour-title">Explore the factory tour</h2><p>Walk through manufacturing operations, from material flow and production to reliability, quality and executive decisions.</p></div><nav class="tour-links" aria-label="Factory tour options"><a href="walkthrough/">Full-screen view ↗</a></nav>'''+nav+'</div>\n'
s=s.replace("</main>",entry+story+'\n'+contact+'\n</section>\n<!-- END FACTORY TOUR -->\n</main>',1)
home.write_text(s,encoding="utf8",newline="\n")


