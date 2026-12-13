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
// Six planar flats and two end faces; fictional fastener detail, no specified hardware.
void hexhead(V c,double radius,double half,Mat m){
 V h={half,radius,radius};shapes.push_back({5,0,c,h,m,{c-h,c+h}});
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
 }else if(s.type==5){
 double lo=-INF,hi=INF;V ln,hn;
 auto plane=[&](V normal,double limit){
  double denom=dot(normal,d),offset=limit-dot(normal,o);
  if(abs(denom)<1e-12)return offset>=0;
  double v=offset/denom;
  if(denom<0){if(v>lo){lo=v;ln=normal;}}
  else if(v<hi){hi=v;hn=normal;}
  return lo<=hi;
 };
 if(!plane({1,0,0},s.h.x)||!plane({-1,0,0},s.h.x))return;
 for(int k=0;k<6;k++){double a=k*PI/3;
  if(!plane({0,cos(a),sin(a)},s.h.y*cos(PI/6)))return;
 }
 accept(lo,ln);accept(hi,hn);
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
 hexhead({0,0,0},1,.25,brushed);
 Hit flat;intersect({{0,2,0},{0,-1,0}},0,flat);
 if(flat.s!=0||abs(flat.t-(2-cos(PI/6)))>1e-8||dot(flat.n,{0,1,0})<.99999)throw runtime_error("hex flat probe failed");
 Hit cap;intersect({{2,0,0},{-1,0,0}},0,cap);
 if(cap.s!=0||abs(cap.t-1.75)>1e-8||dot(cap.n,{1,0,0})<.99999)throw runtime_error("hex cap probe failed");
 Hit miss;intersect({{2,1.1,0},{-1,0,0}},0,miss);
 if(miss.s>=0)throw runtime_error("hex miss probe failed");
 shapes.clear();
 cout<<"geometry probes: 8 passed\n";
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
  cyl({.099,yy,zz},0,.050,.006,graphite);
 }
 // Longitudinal seam rings and understated contrasting identification plate.
 collar(-1.94,y,z,.803,.69,.06,satin);collar(-.48,y,z,.803,.69,.06,satin);
 box({-1.40,.07,.795},{.32,.135,.012},graphite);
 box({-1.40,.07,.809},{.29,.112,.003},label);
 for(int i=0;i<4;i++)box({-1.43,.01+i*.039,.814},{.16-.02*i,.004,.001},graphite);
 // All cartridge subcomponents translate together between views.
 const double dx=view==0?-2.04:1.03;
 annulus(dx,dx+1.74,y,z,.45,.45,.28,media);
 for(int i=0;i<96;i++){
  double a=2*PI*i/96;double yy=.474*cos(a),zz=.474*sin(a);
  cyl({dx+.87,yy,zz},0,.030,.835,media);
 }
 for(double x:{dx+.36,dx+.87,dx+1.38})collar(x,y,z,.511,.28,.055,media);
 for(double x:{dx+.045,dx+1.695}){
  collar(x,y,z,.565,.28,.09,cobalt);
  collar(x,y,z,.578,.28,.055,satin);
 }
 for(double x:{dx+.43,dx+1.30})collar(x,y,z,.527,.28,.065,satin);
 // Open centering hub, precision lip, and no fabricated gauge reading or operational data.
 annulus(dx+1.74,dx+1.84,y,z,.35,.30,.23,brushed);
 // Seal and lid are separate coaxial groups; geometry is identical between states.
 const double sx=view==0?.105:3.32, lx=view==0?.285:4.06;
 collar(sx,y,z,.84,.73,.075,gasket);
 collar(sx+.067,y,z,.88,.81,.06,jade);
 collar(lx,y,z,.94,.24,.24,brushed);
 annulus(lx+.12,lx+.25,y,z,.76,.59,.24,brushed);
 annulus(lx+.25,lx+.38,y,z,.59,.49,.24,cobalt);
 collar(lx+.40,y,z,.49,.24,.105,satin);
 for(int i=0;i<12;i++){
  double a=2*PI*i/12;double yy=.82*cos(a),zz=.82*sin(a);
  cyl({lx+.13,yy,zz},0,.058,.012,satin);
  hexhead({lx+.158,yy,zz},.047,.020,graphite);
  cyl({lx+.180,yy,zz},0,.029,.004,steel);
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
V cam=target+V{5.0,3.7,11.5};double scale=view==0?4.25:8.10;"""+s[end:]
once("double a=.24;rgb=rgb+V{.018,.030,.034}*a;alpha+=a;","double a=0.;rgb=rgb+V{.018,.030,.034}*a;alpha+=a;")
out.write_text(s)
# Reuse the existing studio lighting code, replacing only the source scene and geometry extension.
temp=out.with_suffix(".clean.cpp")
out.replace(temp)
subprocess.run([sys.executable,str(root/"studio_materials.py"),str(temp),str(out)],check=True)
temp.unlink()
# Scene-specific finish only; preserve earlier studio_materials.py and its accepted outputs.
s = out.read_text()
once("brushed={{.66,.69,.71},.24,.96,.09}", "brushed={{.66,.69,.71},.23,.96,.045}")
once("satin={{.39,.43,.46},.36,.90,.06}", "satin={{.39,.43,.46},.33,.90,.035}")
once("double grain=sin(p.y*365+1.7*sin(p.x*37+p.z*29))*sin(p.x*17+p.z*23);",
     "double grain=sin(p.x*510+1.1*sin(p.y*19+p.z*23))*sin(p.y*31+p.z*37);")
out.write_text(s)
