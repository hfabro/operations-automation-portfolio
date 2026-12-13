"""Generate an experimental fictional filtration-skid scene from the existing renderer."""
from pathlib import Path
import sys

source = Path(sys.argv[1]).read_text()
start = source.index('void scene(){')
end = source.index('V sky(', start)
scene = r'''// Independently fictional conceptual skid. No dimensions or equipment claims.
const Mat brushed={{.32,.37,.40},.19,.88,.11}, satin={{.16,.21,.24},.31,.73,.07}, blue={{.025,.14,.20},.39,.23,.06}, orange={{.78,.24,.036},.39,.08,.025};
// Stacked circular profiles approximate formed shoulders; not manufacturing geometry.
void shoulder(V c,double radius,double height,bool upper){
 for(int i=0;i<12;i++){double t=(i+.5)/12.;double r=radius*sqrt(1-.77*t*t);V q=c;q.y+=(upper?1:-1)*height*t;cyl(q,1,r,height/24+.001,brushed);}
}
void vessel(double x,double z){
 cyl({x,1.75,z},1,.48,.87,brushed);shoulder({x,2.62,z},.48,.27,true);shoulder({x,.88,z},.48,.27,false);
 for(double y:{1.05,2.44}){cyl({x,y,z},1,.494,.024,satin);cyl({x,y+.025,z},1,.49,.011,steel);}
 for(int i=0;i<4;i++){double a=PI/4+i*PI/2;double dx=.34*cos(a),dz=.34*sin(a);cyl({x+dx,.51,z+dz},1,.048,.31,satin);box({x+dx,.22,z+dz},{.09,.035,.09},steel);}
 cyl({x,2.99,z},1,.13,.16,brushed);flange({x,3.10,z},1,.22,.04);
 cyl({x,.54,z},1,.10,.17,brushed);flange({x,.45,z},1,.16,.035);
 box({x,1.82,z+.482},{.18,.105,.012},satin);box({x,1.82,z+.497},{.16,.082,.004},label);
 for(int i=0;i<4;i++)box({x-.025,1.78+.027*i,z+.503},{.105-.012*i,.004,.002},dark);
}
void valve(double x,double y,double z){
 ball({x,y,z},.17,satin);flange({x-.17,y,z},0,.19,.025);flange({x+.17,y,z},0,.19,.025);
 cyl({x,y+.19,z},1,.055,.16,brass);cyl({x,y+.35,z},1,.17,.025,orange);
 for(int i=0;i<4;i++){double a=i*PI/2;ball({x+.14*cos(a),y+.35,z+.14*sin(a)},.037,orange);}
}
void gauge(double x,double y,double z){
 cyl({x,y-.15,z},1,.035,.13,brass);cyl({x,y,z},2,.14,.048,brushed);cyl({x,y,z+.052},2,.114,.009,dark);cyl({x,y,z+.064},2,.105,.005,label);
 for(int i=0;i<9;i++){double a=.1*PI+i*.225*PI;ball({x+.088*cos(a),y+.088*sin(a),z+.071},.008,dark);}
 // No measured value: illustrative unmarked instrument face.
}
void scene(){
 box({0,.12,0},{2.75,.115,1.06},dark);box({0,.255,0},{2.66,.035,.98},satin);
 for(double x:{-2.57,2.57})for(double z:{-.88,.88}){box({x,.08,z},{.16,.08,.13},dark);cyl({x,.31,z},1,.059,.035,steel);}
 for(double x:{-1.8,-.55,.70})vessel(x,-.30);
 // High manifold with capped branches, supports and valve bodies.
 cyl({-.55,3.34,-.30},0,.112,1.52,brushed);for(double x:{-2.07,-.55,1.0})flange({x,3.34,-.30},0,.18,.035);
 for(double x:{-1.8,-.55,.70}){cyl({x,3.23,-.30},1,.095,.12,brushed);ball({x,3.34,-.30},.112,brushed);}
 for(double x:{-1.8,-.55,.70}){cyl({x,.48,.17},2,.095,.45,brushed);ball({x,.48,.61},.12,brushed);}
 cyl({-.55,.48,.61},0,.105,1.62,brushed);for(double x:{-1.18,.08,1.0})valve(x,.48,.61);
 gauge(-1.18,.99,.61);gauge(.08,.99,.61);
 // Panel and plinth: generic status indicators, no live data.
 box({1.91,.67,-.15},{.54,.38,.45},blue);box({1.91,1.64,-.15},{.57,.60,.42},blue);box({1.91,1.64,.285},{.545,.57,.033},satin);
 box({1.91,1.87,.327},{.35,.19,.012},dark);box({1.91,1.87,.342},{.31,.15,.003},blue);
 for(int i=0;i<3;i++)box({1.88,1.78+i*.055,.348},{.18-.04*i,.012,.002},label);
 for(int i=0;i<3;i++){cyl({1.68+i*.23,1.52,.33},2,.062,.025,steel);cyl({1.68+i*.23,1.52,.36},2,.045,.013,i==1?orange:paint);}
 box({2.34,1.32,.34},{.025,.11,.018},dark);
 for(int i=0;i<9;i++)box({1.91,1.17+i*.028,.323},{.23,.007,.008},dark);
 // Manifold frame and external capped connection.
 for(double x:{-2.37,1.24}){box({x,1.77,-.76},{.055,1.47,.055},satin);box({x,3.19,-.52},{.055,.045,.29},steel);}
 cyl({-2.31,3.34,-.30},0,.112,.19,brushed);flange({-2.50,3.34,-.30},0,.21,.055);cyl({-2.56,3.34,-.30},0,.11,.008,dark);
 for(int i=0;i<(int)shapes.size();i++){order.push_back(i);}build(0,order.size());}
'''
source = source[:start] + scene + source[end:]
# Keep the original engine and use a separate illustration-specific camera.
a = source.index('V target=')
b = source.index('atomic<int> y', a)
source = source[:a] + 'V target={0,1.70,0},cam={7.8,5.1,10.5},f=unit(target-cam),right=unit(cross(f,{0,1,0})),up=cross(right,f);double scale=6.9;' + source[b:]
Path(sys.argv[2]).write_text(source)
