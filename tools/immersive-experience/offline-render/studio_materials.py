"""Experimental studio shading for the independently fictional clean skid.
Keep canonical input recipes and previous render unchanged. Not a validated PBR engine.
"""
from pathlib import Path
import sys

if len(sys.argv) != 3:
    raise SystemExit('usage: studio_materials.py clean.cpp studio.cpp')
s = Path(sys.argv[1]).read_text()
if s.count('const Mat brushed=') != 1 or s.count('double a=0.;rgb=') != 1:
    raise ValueError('expected clean skid source')
start = s.index('V sky(V d){')
end = s.index('unsigned char encode(', start)
s = s[:start] + r'''// Original procedural high-key studio: neutral fill, broad white softboxes.
V sky(V d){
 double u=max(0.,d.y);
 V env=V{.095,.115,.135}*(1-u)+V{.55,.61,.66}*u;
 double strip1=exp(-pow((d.x+.50)/.17,2)-pow((d.y-.38)/.75,2));
 double strip2=exp(-pow((d.x-.62)/.24,2)-pow((d.y-.26)/.8,2));
 double overhead=pow(max(0.,d.y),14);
 return env+V{2.5,2.42,2.30}*strip1+V{1.4,1.62,1.85}*strip2+V{1.55,1.55,1.52}*overhead;
}
V schlick(V f0,double c){return f0+(V{1,1,1}-f0)*pow(1-clamp(c,0.,1.),5);}
double smith(double nd,double k){return nd/(nd*(1-k)+k);}
V cosineLobe(V n,uint32_t& rng){
 V tangent=unit(cross(abs(n.y)<.98?V{0,1,0}:V{1,0,0},n));
 V bitangent=cross(n,tangent);
 double r=sqrt(rand01(rng)),a=2*PI*rand01(rng);
 return unit(tangent*(r*cos(a))+bitangent*(r*sin(a))+n*sqrt(max(0.,1-r*r)));
}
V shade(Ray ray,Hit h,uint32_t& rng,int depth){
 if(h.s<0)return sky(ray.d);
 V p=ray.o+ray.d*h.t,n=h.n,view=ray.d*-1;
 Mat m=shapes[h.s].m;
 // Directional fine grain; bounded and deterministic, no texture files.
 double grain=sin(p.y*365+1.7*sin(p.x*37+p.z*29))*sin(p.x*17+p.z*23);
 V al=m.color*(1+.42*m.grain*grain),f0=V{.04,.04,.04}*(1-m.metal)+al*m.metal;
 double nv=max(1e-5,dot(n,view)),rough=clamp(m.rough,.11,.8),a=rough*rough,a2=a*a,k=pow(rough+1,2)/8;
 V out{};
 const V lights[3]={{-3,7,6},{6,4,-4},{-6,2,-3}};
 const V colors[3]={{2.7,2.58,2.40},{1.85,2.08,2.30},{.92,1.02,1.09}};
 for(int i=0;i<3;i++){
  V lp=lights[i]+V{rand01(rng)-.5,rand01(rng)-.5,rand01(rng)-.5}*2.0;
  V delta=lp-p;double dist=sqrt(dot(delta,delta));V l=delta/dist;
  double nl=max(0.,dot(n,l));if(nl<=0||occluded(p+n*.001,l,dist-.001))continue;
  V hv=unit(l+view);double nh=max(0.,dot(n,hv)),vh=max(0.,dot(view,hv));
  double denom=nh*nh*(a2-1)+1,D=a2/(PI*denom*denom),G=smith(nl,k)*smith(nv,k);
  V F=schlick(f0,vh);V diffuse=al*(V{1,1,1}-F)*((1-m.metal)/PI);
  // Clamp rare point-sampled peaks: bounded approximation, not calibrated radiometry.
  V spec=F*min(4.,D*G/max(1e-5,4*nl*nv));
  out=out+(diffuse+spec)*colors[i]*nl;
 }
 V diffuseDir=cosineLobe(n,rng);Hit bounce;trace({p+n*.001,diffuseDir},0,bounce);
 V ambient=bounce.s<0?sky(diffuseDir):shapes[bounce.s].m.color*.22;
 out=out+al*ambient*(.58*(1-m.metal));
 V reflection=ray.d-n*(2*dot(n,ray.d));
 V jitter=cosineLobe(reflection,rng);
 V direction=unit(reflection*(1-rough*rough)+jitter*(rough*rough));
 if(dot(n,direction)<=0)direction=reflection;
 V env=sky(direction);
 if(depth==0){Hit r;trace({p+n*.001,direction},0,r);if(r.s>=0)env=shade({p+n*.001,direction},r,rng,1)*.80;}
 out=out+env*schlick(f0,nv)*(.94-.32*rough);
 return out;
}
''' + s[end:]
# Give the neutral metal brighter, more plausible reflectance; retain geometry.
s = s.replace('brushed={{.32,.37,.40},.19,.88,.11}', 'brushed={{.66,.69,.71},.24,.96,.09}')
s = s.replace('satin={{.16,.21,.24},.31,.73,.07}', 'satin={{.39,.43,.46},.36,.90,.06}')
Path(sys.argv[2]).write_text(s)
