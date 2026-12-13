"""C2 original conceptual filter element; not manufacturing/maintenance geometry.
Derive from the pinned existing CPU renderer and studio shading recipe. No external assets.
"""
from pathlib import Path
import subprocess
import sys

if len(sys.argv) != 3:
    raise SystemExit("usage: build_component.py offline-render-dir output.cpp")
root, out = map(Path, sys.argv[1:])
s = (root / "render.cpp").read_text()

def once(old, new):
    global s
    if s.count(old) != 1:
        raise ValueError("source contract mismatch: " + old[:80])
    s = s.replace(old, new, 1)

once("Mat m;Bounds b;}; vector<Shape> shapes;", "Mat m;Bounds b;double inner=0,r0=0,r1=0;}; vector<Shape> shapes;")
once("struct Hit{", r"""// Bounded axial annular frustum, including actual through-bore and inward-facing wall.
void annulus(double x0,double x1,double y,double z,double r0,double r1,double inner,Mat m){
 if(!(x1>x0&&r0>inner&&r1>inner&&inner>=0))throw runtime_error("invalid annular profile");
 double r=max(r0,r1);V c={(x0+x1)/2,y,z},h={(x1-x0)/2,r,r};
 shapes.push_back({4,0,c,h,m,{c-h,c+h},inner,r0,r1});
}
struct Hit{""")
once("}else if(s.type==2){", r"""}else if(s.type==4){
 // Local X axis. Outer surface is a linear radial profile; inner wall is cylindrical.
 double k=(s.r1-s.r0)/(2*s.h.x),r=(s.r0+s.r1)/2+k*o.x,dr=k*d.x;
 auto lateral=[&](double R,double D,double slope,bool inside){
  double A=d.y*d.y+d.z*d.z-D*D,B=o.y*d.y+o.z*d.z-R*D,C=o.y*o.y+o.z*o.z-R*R;
  auto root=[&](double v){
   V p=o+d*v;if(abs(p.x)>s.h.x+1e-10)return;
   double rad=sqrt(p.y*p.y+p.z*p.z);if(rad<1e-10)return;
   V normal=unit({-slope,p.y/rad,p.z/rad});accept(v,inside?normal*-1:normal);
  };
  if(abs(A)<1e-12){if(abs(B)>1e-12)root(-C/(2*B));}
  else{double disc=B*B-A*C;if(disc>=0){double q=sqrt(disc);root((-B-q)/A);root((-B+q)/A);}}
 };
 lateral(r,dr,k,false);
 if(s.inner>0)lateral(s.inner,0,0,true);
 if(abs(d.x)>1e-12)for(double sign:{-1.,1.}){
  double v=(sign*s.h.x-o.x)/d.x;V p=o+d*v;
  double rr=p.y*p.y+p.z*p.z,outer=sign<0?s.r0:s.r1;
  if(rr>=s.inner*s.inner&&rr<=outer*outer)accept(v,{sign,0,0});
 }
 }else if(s.type==2){""")
start=s.index("void scene(){")
end=s.index("V sky(",start)
s=s[:start]+r"""// Independently fictional axial assembly. Unitless geometry for illustration only.
const Mat brushed={{.32,.37,.40},.19,.88,.11}, satin={{.16,.21,.24},.31,.73,.07};
const Mat cobalt={{.018,.075,.55},.26,.48,.018}, graphite={{.028,.047,.073},.38,.35,.025};
const Mat media={{.58,.66,.70},.51,.30,.12}, gasket={{.022,.03,.036},.62,.02,.025};
const Mat jade={{.012,.35,.21},.38,.18,.02};
void verify_annulus(){
 annulus(-1,1,0,0,1,1,.5,brushed);
 auto check=[&](Ray ray,double expected,V normal){
  Hit h;intersect(ray,0,h);
  if(expected<0){if(h.s>=0)throw runtime_error("bore should transmit axial ray");}
  else if(h.s!=0||abs(h.t-expected)>1e-8||dot(h.n,normal)<.99999)throw runtime_error("annular intersection test failed");
 };
 check({{2,0,0},{-1,0,0}},-1,{});
 check({{2,.75,0},{-1,0,0}},1,{1,0,0});
 check({{0,0,0},{0,1,0}},.5,{0,-1,0});
 check({{0,2,0},{0,-1,0}},1,{0,1,0});
 shapes.clear();
 annulus(-1,1,0,0,.8,1.2,.5,brushed);
 Hit h;intersect({{0,2,0},{0,-1,0}},0,h);
 if(h.s!=0||abs(h.t-1)>1e-8||dot(h.n,unit({-.2,1,0}))<.99999)throw runtime_error("taper test failed");
 shapes.clear();
 cout<<"geometry probes: 5 passed\n";
}
void collar(double x,double y,double z,double r,double bore,double w,Mat m){
 annulus(x-w/2,x-w/2+.025,y,z,r-.025,r,bore,m);
 annulus(x-w/2+.025,x+w/2-.025,y,z,r,r,bore,m);
 annulus(x+w/2-.025,x+w/2,y,z,r,r-.025,bore,m);
}
void scene(int view){
 verify_annulus();
 const double y=0,z=0;
 // Housing: sealed rear, actual open bore and tapered shoulders.
 annulus(-2.58,-2.47,y,z,.61,.72,0,brushed);
 annulus(-2.47,-2.34,y,z,.72,.79,.63,brushed);
 annulus(-2.34,-.24,y,z,.79,.79,.69,brushed);
 annulus(-.24,-.05,y,z,.79,.90,.69,brushed);
 collar(.02,y,z,.95,.69,.15,satin);
 collar(-2.27,y,z,.81,.69,.075,steel);
 for(int i=0;i<12;i++){
  double a=2*PI*i/12;double yy=.835*cos(a),zz=.835*sin(a);
  cyl({.116,yy,zz},0,.043,.025,graphite);cyl({.145,yy,zz},0,.033,.010,steel);
 }
 // Longitudinal seam rings and understated contrasting identification plate.
 collar(-1.94,y,z,.803,.69,.06,satin);collar(-.48,y,z,.803,.69,.06,satin);
 box({-1.40,.07,.795},{.32,.135,.012},graphite);
 box({-1.40,.07,.809},{.29,.112,.003},label);
 for(int i=0;i<4;i++)box({-1.43,.01+i*.039,.814},{.16-.02*i,.004,.001},graphite);
 // All cartridge subcomponents translate together between views.
 const double dx=view==0?-2.04:1.03;
 annulus(dx,dx+1.74,y,z,.43,.43,.28,media);
 for(int i=0;i<72;i++){
  double a=2*PI*i/72;double yy=.477*cos(a),zz=.477*sin(a);
  cyl({dx+.87,yy,zz},0,.038,.835,media);
 }
 for(double x:{dx+.045,dx+1.695}){
  collar(x,y,z,.565,.28,.09,cobalt);
  collar(x,y,z,.578,.28,.055,satin);
 }
 for(double x:{dx+.43,dx+1.30})collar(x,y,z,.527,.28,.065,satin);
 // Open centering hub, precision lip, and no fabricated gauge reading or operational data.
 annulus(dx+1.74,dx+1.84,y,z,.35,.30,.23,brushed);
 // Seal and lid are separate coaxial groups; geometry is identical between states.
 const double sx=view==0?.15:3.46, lx=view==0?.36:4.31;
 collar(sx,y,z,.84,.73,.075,gasket);
 collar(sx+.067,y,z,.88,.81,.06,jade);
 collar(lx,y,z,.94,.0,.24,brushed);
 annulus(lx+.12,lx+.25,y,z,.76,.59,0,brushed);
 annulus(lx+.25,lx+.38,y,z,.59,.49,0,cobalt);
 collar(lx+.40,y,z,.49,.24,.105,satin);
 for(int i=0;i<12;i++){
  double a=2*PI*i/12;double yy=.82*cos(a),zz=.82*sin(a);
  cyl({lx+.135,yy,zz},0,.04,.032,graphite);cyl({lx+.169,yy,zz},0,.029,.008,steel);
 }
 for(int i=0;i<(int)shapes.size();i++)order.push_back(i);
 build(0,order.size());
}
"""+s[end:]
once("#include <thread>","#include <thread>\n#include <stdexcept>")
once("scene();vector<unsigned char> pixels((size_t)W*H*4);int view=argc>5?stoi(argv[5]):0;if(view<0||view>2)return 1;","int view=argc>5?stoi(argv[5]):0;if(view<0||view>1)return 1;scene(view);vector<unsigned char> pixels((size_t)W*H*4);")
start=s.index("V target=")
end=s.index("V f=unit",start)
s=s[:start]+"""V target=view==0?V{-1.0,0,0}:V{1.0,0,0};
V cam=target+V{5.0,2.9,11.5};double scale=view==0?4.1:8.5;"""+s[end:]
once("double a=.24;rgb=rgb+V{.018,.030,.034}*a;alpha+=a;","double a=0.;rgb=rgb+V{.018,.030,.034}*a;alpha+=a;")
out.write_text(s)
# Reuse the existing studio lighting code, replacing only the source scene and geometry extension.
temp=out.with_suffix(".clean.cpp")
out.replace(temp)
subprocess.run([sys.executable,str(root/"studio_materials.py"),str(temp),str(out)],check=True)
temp.unlink()
