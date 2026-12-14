"""Read-only inspection of the exact fetched C6 release integration.
No employer comparison inputs, credentials, external captures or publishing.
"""
import hashlib, json, posixpath, struct, subprocess, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, __version__ as pillow_version

root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
base='69b8a3d91b2cbf42d1f8aaeaa98f5aa7811bcef5'
head='cedf5e989e9d283f5a9ee0be16d1d64cbbddb3a4'
def git(*args):
    return subprocess.check_output(['git','-C',str(root),*args])
def show(ref,path):
    return git('show',ref+':'+path)
def names(ref):
    return git('ls-tree','-r','--name-only',ref).decode().splitlines()
changed=git('diff','--name-only',base,head).decode().splitlines()
assert len(changed)==136,len(changed)
assert not git('diff','--name-only','--diff-filter=D',base,head).strip()
expected=['assets/showcase/component-assembled.webp','assets/showcase/component-exploded.webp','assets/showcase/industrial-gallery.webp','assets/showcase/industrial-gallery-alt.webp','assets/showcase/skid-studio.webp','assets/showcase/skid-vessel-perspective.webp']+['assets/showcase/component-motion/motion-%02d.webp'%i for i in range(9)]
images=sorted(p for p in changed if p.endswith('.webp'))
assert images==sorted(expected),images
assert not any(Path(p).suffix.lower() in {'.zip','.pem','.pfx','.key','.pbix','.xlsx','.csv','.env','.db','.sqlite','.pdf'} for p in changed)
assets=[]
for path in images:
    data=(root/path).read_bytes()
    assert data==show(head,path),path
    assert data[:4]==b'RIFF' and data[8:12]==b'WEBP' and struct.unpack_from('<I',data,4)[0]+8==len(data),path
    off=12
    chunks=[]
    while off<len(data):
        assert off+8<=len(data),path
        tag=data[off:off+4].decode('ascii')
        size=struct.unpack_from('<I',data,off+4)[0]
        end=off+8+size+(size%2)
        assert end<=len(data),path
        chunks.append(tag)
        off=end
    assert off==len(data),path
    assert set(chunks)<={'VP8X','ALPH','VP8 ','VP8L'},(path,chunks)
    with Image.open(root/path) as im:
        im.load()
        assert im.format=='WEBP' and im.mode=='RGBA' and getattr(im,'n_frames',1)==1,path
        assert im.getchannel('A').getextrema()==(0,255),path
        assert not any(k in im.info for k in ('exif','xmp','icc_profile')),path
        dims=list(im.size)
    assets.append({'path':path,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'dimensions':dims,'chunks':chunks})
assert sum(a['bytes'] for a in assets)==749388
# Test the complete HTML reference set, not only a representative route.
# Canonical generated-source consistency is separately checked by accepted CI.
class Refs(HTMLParser):
    def __init__(self,path):
        super().__init__();self.path=path;self.refs=[]
    def handle_starttag(self,tag,attrs):
        d=dict(attrs); value=d.get('href') if tag=='link' else d.get('src') if tag=='script' else None
        if not value:return
        u=urlsplit(value)
        if u.scheme or u.netloc:return
        if u.path.startswith('/operations-automation-portfolio/'):
            target=u.path[len('/operations-automation-portfolio/'):]
        elif u.path.startswith('/'):
            return
        else:
            target=posixpath.normpath(posixpath.join(posixpath.dirname(self.path),u.path))
        self.refs.append((target,u.query))
existing=set(names(base))
targets=sorted(p for p in changed if p in existing and p.endswith(('.js','.css')) and not p.startswith('tools/'))
assert targets==['assets/demo-workspace.css','styles.css','work/repair-or-replace/capital.js'],targets
def refs(ref):
    results={t:set() for t in targets}
    for path in names(ref):
        if not path.endswith('.html') or path.startswith('tools/'):continue
        parser=Refs(path);parser.feed(show(ref,path).decode('utf-8'))
        for target,q in parser.refs:
            if target in results:results[target].add(q)
    return results
old,new=refs(base),refs(head)
cache=[]
for target in targets:
    assert old[target] and new[target] and not (old[target]&new[target]),(target,old[target],new[target])
    cache.append({'path':target,'baselineQueries':sorted(old[target]),'candidateQueries':sorted(new[target])})
report={'scope':'exact release diff asset metadata and local HTML references; not a full secret, external cache or independent provenance audit','revision':head,'candidate':'455f1bc65cf304ecc8623ca0af5f80f7b1e5f955','baseline':base,'pillow':pillow_version,'changedPaths':len(changed),'newImageBytes':sum(a['bytes'] for a in assets),'images':assets,'cache':cache,'passed':True}
out.mkdir(parents=True,exist_ok=True)
(out/'assets-and-cache.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS',len(images),'decoded original WebPs;',len(cache),'existing changed runtime resource query sets separated;',len(changed),'changed paths')
