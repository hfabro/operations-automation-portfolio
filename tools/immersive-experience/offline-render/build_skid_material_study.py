"""Derive isolated visual finish/detail variants from selected skid recipe.
Fictional illustrative geometry, not a plant model or calibrated PBR engine.
"""
from pathlib import Path
import sys, subprocess

if len(sys.argv)!=3:
    raise SystemExit("usage: build_skid_material_study.py offline-render-dir output-dir")
root,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
def run(name,*args):
    subprocess.run([sys.executable,str(root/name),*map(str,args)],check=True)
run("refine_skid.py",root/"build_skid.py",root/"render.cpp",out/"refined.cpp")
run("remove_baked_shadow.py",out/"refined.cpp",out/"clean.cpp")
run("studio_materials.py",out/"clean.cpp",out/"baseline.cpp")
s=(out/"baseline.cpp").read_text()
def once(old,new):
    global s
    if s.count(old)!=1: raise ValueError("source contract mismatch: "+old[:100])
    s=s.replace(old,new,1)
# Finish-only variant. Preserve selected camera, geometry, sample sequence and alpha.
# Anisotropic lobe approximates directional brushed reflections; not calibrated.
once("brushed={{.66,.69,.71},.24,.96,.09}, satin={{.39,.43,.46},.36,.90,.06}",
     "brushed={{.72,.74,.76},.23,.96,.095}, satin={{.45,.48,.51},.32,.91,.055}")
once("V env=V{.095,.115,.135}*(1-u)+V{.55,.61,.66}*u;",
     "V env=V{.105,.12,.14}*(1-u)+V{.62,.66,.70}*u;")
once("double strip1=exp(-pow((d.x+.50)/.17,2)-pow((d.y-.38)/.75,2));",
     "double strip1=exp(-pow((d.x+.50)/.135,2)-pow((d.y-.38)/.75,2));")
once("return env+V{2.5,2.42,2.30}*strip1+V{1.4,1.62,1.85}*strip2+V{1.55,1.55,1.52}*overhead;",
     """double rim=exp(-pow((d.x+.79)/.065,2)-pow((d.y-.18)/.53,2));
 double lower=exp(-pow((d.x-.24)/.45,2)-pow((d.y+.39)/.16,2));
 return env+V{2.75,2.65,2.54}*strip1+V{1.5,1.68,1.86}*strip2+V{1.45,1.45,1.42}*overhead+V{.85,.93,1.03}*rim+V{.22,.24,.26}*lower;""")
once("V al=m.color*(1+.42*m.grain*grain),f0=V{.04,.04,.04}*(1-m.metal)+al*m.metal;",
     """V al=m.color*(1+.55*m.grain*grain),f0=V{.04,.04,.04}*(1-m.metal)+al*m.metal;
 V tangent=unit(cross(abs(n.y)<.98?V{0,1,0}:V{1,0,0},n)),bitangent=cross(n,tangent);""")
once("double denom=nh*nh*(a2-1)+1,D=a2/(PI*denom*denom),G=smith(nl,k)*smith(nv,k);",
     """double denom=nh*nh*(a2-1)+1,D=a2/(PI*denom*denom),G=smith(nl,k)*smith(nv,k);
  if(m.metal>.8){
   double ax=a*1.50,ay=a*.80,tx=dot(hv,tangent)/ax,ty=dot(hv,bitangent)/ay;
   double anis=tx*tx+ty*ty+nh*nh;
   D=1/(PI*ax*ay*max(1e-10,anis*anis));
  }""")
(out/"finish.cpp").write_text(s)
# Separate restrained geometry-detail variant at identical camera and materials.
# Illustrative shoulder lines, panel trim and plinth detailing; no dimensional claims.
once("for(double y:{1.05,2.44}){cyl({x,y,z},1,.494,.024,satin);cyl({x,y+.025,z},1,.49,.011,steel);}",
     """for(double y:{1.05,2.44}){cyl({x,y,z},1,.494,.024,satin);cyl({x,y+.025,z},1,.49,.011,steel);}
 for(double y:{.915,2.585}){cyl({x,y,z},1,.485,.008,satin);cyl({x,y+.011,z},1,.483,.006,brushed);}""")
once("box({1.91,1.64,.285},{.545,.57,.033},satin);",
     """box({1.91,1.64,.285},{.545,.57,.033},satin);
 for(double x:{1.38,2.44})box({x,1.64,.324},{.012,.558,.008},brushed);
 for(double y:{1.087,2.193})box({1.91,y,.324},{.518,.012,.008},brushed);
 for(double x:{1.42,2.40})for(double y:{1.13,2.15})cyl({x,y,.326},2,.018,.010,satin);""")
once("box({0,.255,0},{2.66,.035,.98},satin);",
     """box({0,.255,0},{2.66,.035,.98},satin);
 for(double z:{-.95,.95})box({0,.296,z},{2.62,.009,.017},brushed);
 for(double x:{-2.59,2.59})box({x,.296,0},{.017,.009,.93},brushed);""")
(out/"detail.cpp").write_text(s)
