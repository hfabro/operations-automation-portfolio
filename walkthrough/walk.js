/* Presentation only. No simulation runtime or records. Original portfolio artworks. */
(() => {
  const container=document.querySelector('.home-factory-tour')||document.querySelector('.walkthrough-page');
  if(!container)return;
  const inline=container.classList.contains('home-factory-tour');
  const assetBase=document.currentScript?.src||document.baseURI;
  const stage=container.querySelector('.stage'),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const chapters=[...container.querySelectorAll('.chapter')],art=[
    {id:'arrival',src:'art/arrival.webp?v=14b39e550021e78d',name:'Arrival',focus:.62,from:.40,to:.66,zoom:.25,fy:.48,ty:.60,depth:.71,dir:1},
    {id:'receiving',src:'art/receiving.webp?v=066f5e62f18cca58',name:'Receiving · material flow',focus:.53,from:.39,to:.57,zoom:.13,fy:.39,ty:.64,depth:.80,dir:1},
    {id:'production',src:'art/production.webp?v=b97d6c3fca53884b',name:'Production',focus:.78,from:.24,to:.78,zoom:.14,fy:.45,ty:.52,depth:.85,dir:1},
    {id:'utilities',src:'art/utilities.webp?v=fa54bb486cc58655',name:'Utilities · reliability',focus:.53,from:.27,to:.56,zoom:.10,fy:.43,ty:.56,depth:.87,dir:1},
    {id:'quality',src:'art/quality.webp?v=47b746897bfecfb2',name:'Quality · customer delivery',focus:.27,from:.24,to:.45,zoom:.08,fy:.39,ty:.47,depth:.86,dir:1},
    {id:'office',src:'art/office.webp?v=32c5031f7193ee2d',name:'Executive operating review',focus:.54,from:.32,to:.58,zoom:.12,fy:.41,ty:.50,depth:.84,dir:1}
  ];
  const routeMenu=stage.querySelector('.tour-menu'), routeAction=stage.querySelector('.stage-action');
  const actionLabels=['Run the shift','Try Kanban','Guided decision','Capital decisions','Delivery decision','Leadership review'];
  const locationLabels=['Arrival','Receiving','Production','Utilities','Quality & delivery','Executive review'];
  let displayed=-1;
  function updateLocation(rendered){
    if(displayed!==rendered){
      stage.querySelector('.stage-label').textContent=locationLabels[rendered];
      stage.querySelectorAll('.tour-route a').forEach((a,i)=>{if(i===rendered)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
      displayed=rendered;
    }
    if(document.activeElement!==routeAction&&routeAction.dataset.scene!==art[rendered].id){
      const link=chapters[rendered].querySelector('a.primary');
      routeAction.dataset.scene=art[rendered].id;
      // Arrival is orientation, not a second launch prompt. The standalone page
      // has its native launch; Home already provides the primary tutorial launch.
      routeAction.hidden=rendered===0||!link;
      if(routeAction.hidden){routeAction.removeAttribute('href');routeAction.textContent='';}
      else{routeAction.href=link.href;routeAction.textContent=actionLabels[rendered]+' ↗';}
    }
  }
  routeAction.addEventListener('blur',()=>{if(displayed>=0)updateLocation(displayed)});
  routeMenu.addEventListener('click',e=>{const link=e.target.closest('a[href^="#"]');if(!link)return;requestAnimationFrame(()=>{routeMenu.open=false;const el=document.getElementById(link.hash.slice(1));if(el){el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}})});
  routeMenu.addEventListener('keydown',e=>{if(e.key==='Escape'&&routeMenu.open){routeMenu.open=false;routeMenu.querySelector('summary').focus()}});
  let target=0,current=0,raf=0,visible=!inline,loaded=0,dead=false,priorFrame=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const ease=v=>v*v*(3-2*v);
  function load(i){
    if(!art[i]||art[i].img||art[i].pending||art[i].failed)return;
    const item=art[i],im=i===0?stage.querySelector('.poster img'):new Image();item.pending=true;im.decoding='async';
    if(i!==0)im.src=new URL(item.src,assetBase).href;
    im.decode().then(()=>{item.img=im;item.pending=false;loaded++;if(i===0)stage.classList.add('ready');schedule()})
      .catch(()=>{item.pending=false;item.failed=true;if(i===0)dead=true});
  }
  function resize(){
    let w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    let ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2000000/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);schedule();
  }
  function scroll(){
    if(inline&&!visible)return;
    const mid=innerHeight*(innerWidth<=800?.76:.50);
    let value=0;
    for(let i=0;i<chapters.length;i++){
      const r=chapters[i].getBoundingClientRect();
      if(mid>=r.top)value=i+clamp((mid-r.top)/Math.max(r.height,1),0,.999);
    }
    target=clamp(value,0,art.length-.001);
    const i=Math.floor(target),phase=target-i;
    load(i);if(phase>.60)load(i+1);if(i>0)load(i-1);
    stage.style.setProperty('--progress',String(clamp((target+.1)/art.length,.05,1)));
    schedule();
  }
  function draw(item,phase){
    if(!item.img)return;
    const {width:w,height:h}=canvas,im=item.img;
    const p=reduce.matches?0:ease(clamp(phase/.78,0,1));
    const focus=reduce.matches?item.focus:item.from+(item.to-item.from)*p;
    const vertical=reduce.matches?.50:item.fy+(item.ty-item.fy)*p;
    const size=Math.max(w/im.width,h/im.height)*(1+(reduce.matches?0:.015+item.zoom*p));
    const iw=im.width*size,ih=im.height*size;
    const x=(w-iw)*focus,y=(h-ih)*vertical;
    ctx.drawImage(im,x,y,iw,ih);
    // Continuous depth-band projection: foreground floor/sill travels a little
    // faster than the midground. Avoid displacing rigid machinery or people.
    // The bands reuse one source image, no fabricated hidden geometry.
    if(!reduce.matches&&p>.005){
      const start=item.depth*im.height,step=(im.height-start)/14;
      for(let k=0;k<14;k++){
        const sy=start+k*step,sh=Math.min(step+1,im.height-sy);
        const dy=y+sy*size,dh=sh*size;
        if(dy>h||dy+dh<0)continue;
        const depth=ease((k+1)/14),dx=(p-.5)*depth*Math.min(w*.012,13);
        const leftPad=Math.abs(dx)+1;
        ctx.drawImage(im,0,sy,im.width,sh,x+dx-leftPad,dy,iw+leftPad*2,dh);
      }
    }
  }
  function frame(now){
    raf=0;if(dead||!visible||document.hidden||!loaded)return;
    const dt=priorFrame?Math.min(64,Math.max(1,now-priorFrame)):16.7;
    priorFrame=now;
    // Large anchor jumps do not play through unrelated, unloaded departments.
    current=reduce.matches?Math.floor(target):Math.abs(target-current)>1.15?target:current+(target-current)*(1-Math.exp(-dt/90));
    if(Math.abs(target-current)<.003&&!reduce.matches)current=target;
    let lo=Math.floor(current),hi=Math.min(art.length-1,lo+1),phase=current-lo,mix=ease(clamp((phase-.76)/.24,0,1));
    if(!art[lo]?.img){lo=art.reduce((best,item,k)=>item.img&&(best===-1||Math.abs(k-current)<Math.abs(best-current))?k:best,-1);hi=lo;mix=0;phase=0}
    if(!art[hi]?.img||reduce.matches){hi=lo;mix=0}
    draw(art[lo],phase);
    if(hi!==lo&&mix>0){
      // Directional reveal rather than ghosting two sets of equipment.
      // A short shadowed edge reads as a passage through a doorway.
      const {width:w,height:h}=canvas,edge=w*(1-mix);
      ctx.save();ctx.beginPath();ctx.rect(edge,0,w-edge,h);ctx.clip();
      draw(art[hi],0);ctx.restore();
      const feather=Math.min(26,w*.04)*Math.sin(Math.PI*mix);
      if(feather>0.4){const g=ctx.createLinearGradient(edge-feather,0,edge+feather,0);g.addColorStop(0,'rgba(21,43,66,0)');g.addColorStop(.5,'rgba(21,43,66,.72)');g.addColorStop(1,'rgba(21,43,66,0)');ctx.fillStyle=g;ctx.fillRect(edge-feather,0,feather*2,h)}
    }
    const rendered=mix>.5?hi:lo;
    stage.dataset.rendered=art[rendered].id;
    stage.dataset.camera=String(Math.round(phase*1000)/1000);
    stage.dataset.transition=String(Math.round(mix*1000)/1000);
    updateLocation(rendered);
    if(Math.abs(target-current)>.003&&!reduce.matches)schedule();else priorFrame=0;
  }
  function schedule(){if(!raf&&!document.hidden&&visible&&!dead)raf=requestAnimationFrame(frame)}
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible){if(inline)load(0);scroll();schedule()}else {if(raf)cancelAnimationFrame(raf);raf=0;priorFrame=0}}, {threshold:0}).observe(stage);
  addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll,{passive:true});
  document.addEventListener('toggle',scroll,true);
  reduce.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;priorFrame=0}else schedule()});
  if(inline){
    function revealHash(){
      let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}if(!id)return;
      const el=document.getElementById(id);if(!el||!container.contains(el))return;
      const details=el.closest('.tour-evidence');if(details&&!details.open){details.open=true;requestAnimationFrame(()=>el.scrollIntoView())}
    }
    addEventListener('hashchange',revealHash);revealHash();
    const header=document.querySelector('.site-header');if(header)new ResizeObserver(()=>container.style.setProperty('--tour-header',header.getBoundingClientRect().height+'px')).observe(header)}
  if(!inline)load(0);resize();scroll();
})();
