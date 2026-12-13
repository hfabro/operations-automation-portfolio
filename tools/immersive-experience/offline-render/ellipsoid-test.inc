#include <cassert>
int main(){
 ellipsoid({0,0,0},{2,1,3},steel);
 auto test=[](Ray r,double expected,V n){Hit h;intersect(r,0,h);assert(h.s==0);assert(abs(h.t-expected)<1e-9);assert(dot(h.n-n,h.n-n)<1e-16);};
 test({{0,3,0},{0,-1,0}},2,{0,1,0});
 test({{0,0,0},{1,0,0}},2,{1,0,0});
 test({{0,0,5},{0,0,-1}},2,{0,0,1});
 test({{2,0,5},{0,0,-1}},5,{1,0,0});
 Hit miss;intersect({{3,0,5},{0,0,-1}},0,miss);assert(miss.s==-1);
 cout<<"5 ellipsoid intersection checks passed\n";
}
