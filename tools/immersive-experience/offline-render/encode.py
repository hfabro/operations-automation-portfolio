from pathlib import Path
import sys
from PIL import Image
src=Path(sys.argv[1] if len(sys.argv)>1 else 'pump.pam')
dst=Path(sys.argv[2] if len(sys.argv)>2 else 'pump.webp')
header,raw=src.read_bytes().split(b'ENDHDR\n',1)
fields=dict(line.split(maxsplit=1) for line in header.decode().splitlines()[1:])
assert fields['DEPTH']=='4' and fields['MAXVAL']=='255' and fields['TUPLTYPE']=='RGB_ALPHA'
w,h=int(fields['WIDTH']),int(fields['HEIGHT'])
assert len(raw)==w*h*4
im=Image.frombytes('RGBA',(w,h),raw)
im.save(dst,quality=91,method=6)
with Image.open(dst) as check:
    assert check.size==(w,h) and check.mode=='RGBA' and check.getchannel('A').getextrema()==(0,255)
print(f'{w}x{h}: {dst.stat().st_size} bytes')
