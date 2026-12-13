"""Offline study: smooth ellipsoid shoulders and studio reflections, not engineering geometry."""
from pathlib import Path
import subprocess
import sys

if len(sys.argv) != 4:
    raise SystemExit('usage: refine_skid.py build_skid.py render.cpp output.cpp')
recipe, renderer, output = map(Path, sys.argv[1:])
subprocess.run([sys.executable, str(recipe), str(renderer), str(output)], check=True)
s = output.read_text()

def replace_once(old, new):
    global s
    if s.count(old) != 1:
        raise ValueError('renderer contract mismatch: ' + old[:60])
    s = s.replace(old, new, 1)

replace_once('struct Hit{', '''void ellipsoid(V c,V h,Mat m){shapes.push_back({3,0,c,h,m,{c-h,c+h}});}
struct Hit{''')
replace_once('}else if(s.type==2){', '''}else if(s.type==3){
 V q={o.x/s.h.x,o.y/s.h.y,o.z/s.h.z},v={d.x/s.h.x,d.y/s.h.y,d.z/s.h.z};
 double A=dot(v,v),B=dot(q,v),C=dot(q,q)-1,disc=B*B-A*C;
 if(A>1e-14&&disc>=0)for(double k:{(-B-sqrt(disc))/A,(-B+sqrt(disc))/A}){
  V p=o+d*k;accept(k,unit({p.x/(s.h.x*s.h.x),p.y/(s.h.y*s.h.y),p.z/(s.h.z*s.h.z)}));
 }
 }else if(s.type==2){''')
start=s.index('// Stacked circular profiles')
end=s.index('void vessel(',start)
s=s[:start]+'''// Overlapping ellipsoids and cylindrical body meet tangentially at the equator.
void shoulder(V c,double radius,double height,bool upper){
 (void)upper;ellipsoid(c,{radius,height,radius},brushed);
}
'''+s[end:]
replace_once('V sky(V d){double u=max(0.,d.y);return V{.19,.28,.33}*(1-u)+V{.85,.92,1.0}*u;}', '''V sky(V d){
 // Approximate a neutral dark studio with two broad strip reflections.
 double u=max(0.,d.y);V env=V{.055,.072,.083}*(1-u)+V{.28,.32,.36}*u;
 double key=exp(-pow((d.x+.44)/.22,2)-pow((d.y-.25)/.75,2));
 double fill=exp(-pow((d.x-.68)/.20,2)-pow((d.y-.34)/.65,2));
 return env+V{1.20,1.12,1.02}*key+V{.51,.65,.82}*fill;
}''')
replace_once('V out=al*V{.29,.36,.40};','V out=al*V{.15,.18,.21};')
replace_once('V{.075,.075,.075}*(1-m.metal)+al*m.metal','V{.045,.045,.045}*(1-m.metal)+al*m.metal')
replace_once('if(r.s>=0)env=shade({p+n*.001,reflected},r,rng,1);','if(r.s>=0)env=shade({p+n*.001,reflected},r,rng,1)*.65;')
replace_once('env*(.055+.28*m.metal+.14*fres)','env*(.035+.46*m.metal+.18*fres)')
output.write_text(s)
