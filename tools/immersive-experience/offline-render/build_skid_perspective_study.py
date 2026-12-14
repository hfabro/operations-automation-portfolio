"""Original skid camera study. Illustration only; no process or dimensional authority."""
from pathlib import Path
import subprocess, sys

if len(sys.argv)!=3: raise SystemExit("usage: build_skid_perspective_study.py recipe-dir output-dir")
root,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def run(name,*args):
    subprocess.run([sys.executable,str(root/name),*map(str,args)],check=True)
run("refine_skid.py",root/"build_skid.py",root/"render.cpp",out/"refined.cpp")
run("remove_baked_shadow.py",out/"refined.cpp",out/"clean.cpp")
run("studio_materials.py",out/"clean.cpp",out/"studio.cpp")
s=(out/"studio.cpp").read_text()
def once(src,old,new):
    if src.count(old)!=1: raise ValueError("unexpected camera source: "+old[:80])
    return src.replace(old,new,1)
# Keep selected geometry, finish, lighting and alpha semantics. New perspective rays
# intersect the same view plane at the target distance, avoiding arbitrary FOV units.
old="V target={0,1.70,0},cam={7.8,5.1,10.5},f=unit(target-cam),right=unit(cross(f,{0,1,0})),up=cross(right,f);double scale=6.9;"
src=once(s,old,"""V target={0,1.70,0},cam={7.8,5.1,10.5};double scale=6.9;
if(view==1){target={0,1.66,0};cam={4.4,3.6,11.4};scale=6.9;}
if(view==2){target={0,1.72,0};cam={-6.2,3.8,10.8};scale=6.9;}
if(view==3){target={-.72,2.10,-.12};cam={-4.6,3.5,8.6};scale=3.6;}
V f=unit(target-cam),right=unit(cross(f,{0,1,0})),up=cross(right,f);""")
src=once(src,"if(view<0||view>2)return 1;","if(view<0||view>3)return 1;")
src=once(src,"Ray ray={cam+right*u+up*v,f};","Ray ray=view==0?Ray{cam+right*u+up*v,f}:Ray{cam,unit(target-cam+right*u+up*v)};")
(out/"perspective.cpp").write_text(src)
