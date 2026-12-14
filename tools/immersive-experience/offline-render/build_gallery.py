"""Original fictional industrial exhibition scene, not facility or engineering geometry."""
from pathlib import Path
import sys

if len(sys.argv) != 3:
    raise SystemExit('usage: build_gallery.py studio.cpp gallery.cpp')
s = Path(sys.argv[1]).read_text()
def once(old, new):
    global s
    if s.count(old) != 1:
        raise ValueError('unexpected input contract: ' + old[:60])
    s = s.replace(old, new, 1)

once('void scene(){', 'void skid(){')
once('for(int i=0;i<(int)shapes.size();i++){order.push_back(i);}build(0,order.size());}', r''' }
// Exhibition maquette: invented spatial arrangement, not the native facility.
const Mat ivory={{.80,.83,.80},.62,.04,.022}, floorMat={{.61,.70,.69},.44,.06,.035}, teal={{.025,.48,.49},.42,.10,.018}, amber={{.90,.49,.055},.48,.05,.015}, white={{.91,.92,.87},.41,.03,.008}, glass={{.15,.36,.40},.18,.28,.015};
void moveShapes(size_t start,V offset){
 for(size_t i=start;i<shapes.size();i++){auto &q=shapes[i];q.c=q.c+offset;q.b.a=q.b.a+offset;q.b.b=q.b.b+offset;}
}
void scene(){
 // Open-front plinth with a pale floor and graphic walkway, no claimed dimensions.
 box({0,-.24,0},{6.8,.24,4.65},ivory);box({0,.015,0},{6.66,.025,4.51},floorMat);
 box({0,.045,2.15},{6.52,.008,.90},teal);
 for(double z:{1.20,3.10})box({0,.056,z},{6.52,.004,.035},white);
 for(int i=-5;i<=5;i++)box({i*1.12,.057,2.15},{.21,.004,.025},white);
 // Back wall with independent window bands, exposed columns and overhead beam.
 box({0,1.1,-4.42},{6.63,1.08,.095},ivory);
 box({0,3.75,-4.42},{6.63,.18,.095},white);
 for(int i=-5;i<=5;i++){
  double x=i*1.14;
  box({x,2.86,-4.42},{.045,.70,.10},white);
  if(i<5)box({x+.57,2.86,-4.46},{.52,.66,.045},glass);
 }
 for(double x:{-6.38,-3.2,0.,3.2,6.38}){
  box({x,1.95,-4.13},{.095,1.90,.10},white);
  box({x,3.68,-2.75},{.09,.10,1.46},white);
  box({x,3.53,-1.58},{.07,.07,.23},amber);
 }
 box({0,3.68,-1.52},{6.4,.10,.10},white);
 // Existing conceptual skid is reused as an illustrative object, without a native model mapping.
 size_t n=shapes.size();skid();moveShapes(n,{-3.10,0,-2.12});
 // Generic enclosed qualification stations, invented fixtures and control panels.
 for(double x:{1.55,4.43}){
  box({x,.28,-1.91},{1.16,.25,.90},dark);
  box({x,1.48,-1.91},{1.17,1.01,.91},ivory);
  box({x,1.69,-.989},{.82,.62,.018},teal);
  box({x,1.75,-.968},{.67,.48,.015},glass);
  box({x,1.11,-.954},{.80,.052,.018},white);
  for(double dx:{-.87,.87})box({x+dx,1.7,-.944},{.023,.64,.018},white);
  box({x+.92,1.70,-.91},{.18,.30,.06},dark);
  box({x+.92,1.78,-.84},{.12,.13,.009},teal);
  cyl({x+.92,1.54,-.83},2,.047,.012,amber);
  for(int i=0;i<6;i++)box({x-.72+i*.13,.56,-.984},{.037,.024,.013},dark);
  cyl({x+.88,2.63,-1.98},1,.055,.16,amber);
 }
 // Display benches and sample racks in the open foreground.
 for(double x:{-4.4,-1.6,3.7}){
  box({x,.98,.35},{.95,.06,.55},white);
  for(double dx:{-.84,.84})for(double dz:{-.44,.44})box({x+dx,.48,.35+dz},{.045,.47,.045},teal);
  box({x,.27,.35},{.82,.04,.45},ivory);
  for(int i=0;i<3;i++)cyl({x-.56+i*.55,1.13,.35},1,.17,.09,brushed);
  box({x+.65,1.24,.14},{.22,.19,.045},dark);
  box({x+.65,1.24,.19},{.18,.14,.009},glass);
 }
 // Finishing display furniture; no safety-clearance or utility assertions.
 for(double x:{-5.8,5.8}){
  for(double z:{3.5,4.25})box({x,.38,z},{.05,.38,.05},amber);
  box({x,.77,3.875},{.05,.045,.425},amber);
 }
 for(int i=0;i<(int)shapes.size();i++)order.push_back(i);
 build(0,order.size());}
''')
once('V target={0,1.70,0},cam={7.8,5.1,10.5}', 'V target={0,1.05,0},cam={10.5,10.8,17.8}')
once('double scale=6.9;', 'double scale=17.5;')
once('const V lights[3]={{-3,7,6},{6,4,-4},{-6,2,-3}};', 'const V lights[3]={{-7,12,9},{8,10,2},{-9,8,-5}};')
Path(sys.argv[2]).write_text(s)
