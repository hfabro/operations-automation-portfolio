"""Derive a shadow-free editorial asset; preserve ray sampling and geometry."""
from pathlib import Path
import sys
if len(sys.argv)!=3:
    raise SystemExit('usage: remove_baked_shadow.py refined.cpp output.cpp')
s=Path(sys.argv[1]).read_text()
old='double a=.24;rgb=rgb+V{.018,.030,.034}*a;alpha+=a;'
assert s.count(old)==1, 'shadow contract mismatch'
Path(sys.argv[2]).write_text(s.replace(old,'double a=0.;rgb=rgb+V{.018,.030,.034}*a;alpha+=a;'))
