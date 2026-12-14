"""C4 visual-only conceptual assembly motion study; preserve selected C2 sources.
No maintenance procedure, real equipment model or calibrated physical simulation.
"""
from pathlib import Path
import subprocess
import sys

if len(sys.argv) != 3:
    raise SystemExit("usage: build_component_motion.py offline-render-dir output.cpp")
root, out = map(Path, sys.argv[1:])
subprocess.run([sys.executable, str(root / "build_component.py"), str(root), str(out)], check=True)
s = out.read_text()
def once(old, new):
    global s
    if s.count(old) != 1:
        raise ValueError("source contract mismatch: " + old[:100])
    s = s.replace(old, new, 1)

# All geometry remains on the selected conceptual axis. Nine repeatable visual states.
once("void scene(int view){", """double progress(int view){
 double t=view/8.0;return t*t*(3-2*t);
}
void verify_motion(){
 double prior=-1;
 for(int i=0;i<=8;i++){double t=progress(i);if(t<prior||t<0||t>1)throw runtime_error("motion range");prior=t;}
 if(progress(0)!=0||progress(8)!=1||abs(progress(4)-.5)>1e-12)throw runtime_error("motion endpoints");
 cout<<"motion progress probes: 12 passed\\n";
}
void scene(int view){
 verify_motion();""")
once("const double dx=view==0?-2.04:1.03;", "const double t=progress(view), dx=-2.04+3.07*t;")
once("const double sx=view==0?.105:3.32, lx=view==0?.285:4.06;",
     "const double sx=.105+3.215*t, lx=.285+3.775*t;")
once("if(view<0||view>1)return 1;", "if(view<0||view>8)return 1;")
once("V target=view==0?V{-1.0,0,0}:V{1.0,0,0};\nV cam=target+V{5.0,3.7,11.5};double scale=view==0?4.25:8.10;",
     "double t=progress(view);V target={-1.0+2.0*t,0,0};\nV cam=target+V{5.0,3.7,11.5};double scale=4.85+3.60*t;")
# Optional finish variant isolates material/geometry changes from the camera path.
# No changed physical ratings or operational conclusions.
if "MOTION_BASELINE" not in s:
    once("const Mat brushed={{.66,.69,.71},.23,.96,.045}, satin={{.39,.43,.46},.33,.90,.035};",
         """#ifdef MOTION_BASELINE
const Mat brushed={{.66,.69,.71},.23,.96,.045}, satin={{.39,.43,.46},.33,.90,.035};
#else
const Mat brushed={{.70,.73,.76},.20,.96,.065}, satin={{.43,.47,.51},.30,.91,.045};
#endif""")
once("collar(-1.94,y,z,.803,.69,.06,satin);collar(-.48,y,z,.803,.69,.06,satin);",
     """collar(-1.94,y,z,.803,.69,.06,satin);collar(-.48,y,z,.803,.69,.06,satin);
#ifndef MOTION_BASELINE
 // Fine, shallow visual shoulder highlights; not manufacturing dimensions.
 collar(-2.30,y,z,.815,.69,.065,brushed);
 collar(-.16,y,z,.889,.69,.065,brushed);
 for(double x:{-1.87,-.41})annulus(x-.012,x+.012,y,z,.796,.796,.69,graphite);
#endif""")
once("double strip1=exp(-pow((d.x+.50)/.17,2)-pow((d.y-.38)/.75,2));",
     """#ifdef MOTION_BASELINE
 double strip1=exp(-pow((d.x+.50)/.17,2)-pow((d.y-.38)/.75,2));
#else
 double strip1=exp(-pow((d.x+.50)/.14,2)-pow((d.y-.38)/.75,2));
#endif""")
once("return env+V{2.5,2.42,2.30}*strip1+V{1.4,1.62,1.85}*strip2+V{1.55,1.55,1.52}*overhead;",
     """#ifdef MOTION_BASELINE
 return env+V{2.5,2.42,2.30}*strip1+V{1.4,1.62,1.85}*strip2+V{1.55,1.55,1.52}*overhead;
#else
 double edge=exp(-pow((d.x+.77)/.065,2)-pow((d.y-.21)/.58,2));
 return env+V{2.75,2.68,2.57}*strip1+V{1.4,1.62,1.85}*strip2+V{1.55,1.55,1.52}*overhead+V{.92,1.02,1.12}*edge;
#endif""")
out.write_text(s)
