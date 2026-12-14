"""Matched original equipment geometry and finish study. No engineering dimensions or operational readings."""
from pathlib import Path
import subprocess,sys

if len(sys.argv)!=3: raise SystemExit("usage: build_skid_geometry_study.py recipe-dir output-dir")
root,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(root/"build_skid_perspective_study.py"),str(root),str(out)],check=True)
s=(out/"perspective.cpp").read_text()
def once(text,old,new):
    if text.count(old)!=1: raise ValueError("unexpected geometry source: "+old[:100])
    return text.replace(old,new,1)
# Union of original analytic primitives, bounded by the same box envelope.
# The rounded surface is a geometric approximation of a fabricated housing,
# not a mechanical design. No changes to the plant model or equipment function.
geometry=once(s,"void vessel(double x,double z){",r"""void roundedBox(V c,V h,double radius,Mat m){
 V core=h-V{radius,radius,radius};
 for(int a=0;a<3;a++){
  V half=core;half[a]=h[a];box(c,half,m);
  int b=(a+1)%3,k=(a+2)%3;
  for(double j:{-1.,1.})for(double z:{-1.,1.}){
   V q=c;q[b]+=j*core[b];q[k]+=z*core[k];cyl(q,a,radius,core[a],m);
  }
 }
 for(double x:{-1.,1.})for(double y:{-1.,1.})for(double z:{-1.,1.})
  ball(c+V{x*core.x,y*core.y,z*core.z},radius,m);
}
void vessel(double x,double z){""")
for old,new in [
 ("box({0,.12,0},{2.75,.115,1.06},dark);","roundedBox({0,.12,0},{2.75,.115,1.06},.048,dark);"),
 ("box({0,.255,0},{2.66,.035,.98},satin);","roundedBox({0,.255,0},{2.66,.035,.98},.022,satin);"),
 ("box({1.91,.67,-.15},{.54,.38,.45},blue);","roundedBox({1.91,.67,-.15},{.54,.38,.45},.055,blue);"),
 ("box({1.91,1.64,-.15},{.57,.60,.42},blue);","roundedBox({1.91,1.64,-.15},{.57,.60,.42},.065,blue);"),
 ("box({1.91,1.64,.285},{.545,.57,.033},satin);","roundedBox({1.91,1.64,.285},{.545,.57,.033},.027,satin);"),
 ("box({1.91,1.87,.327},{.35,.19,.012},dark);","roundedBox({1.91,1.87,.327},{.35,.19,.012},.009,dark);"),
 ("box({1.91,1.87,.342},{.31,.15,.003},blue);","roundedBox({1.91,1.87,.342},{.31,.15,.003},.002,blue);"),
 ("box({x,1.82,z+.482},{.18,.105,.012},satin);","roundedBox({x,1.82,z+.482},{.18,.105,.012},.009,satin);"),
 ("for(double y:{1.05,2.44}){","for(double y:{.88,2.62})cyl({x,y,z},1,.483,.006,satin);\n for(double y:{1.05,2.44}){"),
 ("cyl({x,y+.35,z},1,.17,.025,orange);\n for(int i=0;i<4;i++){double a=i*PI/2;ball({x+.14*cos(a),y+.35,z+.14*sin(a)},.037,orange);}",
  "cyl({x,y+.35,z},1,.057,.026,orange);\n cyl({x,y+.35,z},0,.022,.142,orange);cyl({x,y+.35,z},2,.022,.142,orange);\n for(int i=0;i<48;i++){double a=i*2*PI/48;ball({x+.145*cos(a),y+.35,z+.145*sin(a)},.027,orange);}"),
 ("cyl({x,y,z+.052},2,.114,.009,dark);","cyl({x,y,z+.052},2,.128,.010,satin);cyl({x,y,z+.064},2,.114,.009,dark);"),
 ("cyl({x,y,z+.064},2,.105,.005,label);","cyl({x,y,z+.076},2,.105,.005,label);"),
 ("z+.071},.008,dark);","z+.083},.008,dark);"),
]:
    geometry=once(geometry,old,new)
(out/"geometry.cpp").write_text(geometry)
# Finish study: same detailed geometry, camera and lights. A contrasting light
# enclosure door, cobalt-toned enamel body, and polished metal are artistic roles.
# They are not measured coatings, material specifications, or live status colors.
finish=once(geometry,"blue={{.025,.14,.20},.39,.23,.06}","blue={{.037,.095,.30},.28,.16,.035}")
finish=once(finish,"// Overlapping ellipsoids","const Mat ceramic={{.72,.77,.80},.32,.06,.02};\n// Overlapping ellipsoids")
finish=once(finish,"{.545,.57,.033},.027,satin);","{.545,.57,.033},.027,ceramic);")
finish=once(finish,"brushed={{.66,.69,.71},.24,.96,.09}","brushed={{.72,.74,.76},.19,.97,.095}")
finish=once(finish,"satin={{.39,.43,.46},.36,.90,.06}","satin={{.45,.48,.51},.30,.91,.065}")
(out/"finish.cpp").write_text(finish)
