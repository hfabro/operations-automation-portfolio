"""Alternate editorial gallery camera; preserve original scene, lighting and default view."""
from pathlib import Path
import sys
if len(sys.argv) != 3:
    raise SystemExit('usage: gallery_views.py gallery.cpp views.cpp')
s=Path(sys.argv[1]).read_text()
old='V target={0,1.05,0},cam={10.5,10.8,17.8},f=unit(target-cam),right=unit(cross(f,{0,1,0})),up=cross(right,f);double scale=17.5;'
new='V target={0,1.05,0},cam={10.5,10.8,17.8};double scale=17.5;if(view==1){cam={-10.5,10.8,17.8};}V f=unit(target-cam),right=unit(cross(f,{0,1,0})),up=cross(right,f);'
if s.count(old)!=1: raise ValueError('Unexpected gallery camera contract')
s=s.replace(old,new,1)
s=s.replace('if(view<0||view>2)return 1;', 'if(view<0||view>1)return 1;',1)
Path(sys.argv[2]).write_text(s)
