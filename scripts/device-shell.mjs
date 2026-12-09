// Reusable presentation-only device shell. The supplied app DOM remains the sole session.
export function mountDeviceShell(root,{label="Application",initial="phone"}={}){
 const doc=root.ownerDocument,parent=root.parentElement,win=doc.defaultView;
 const previous=Object.fromEntries(["role","aria-label","tabindex"].map(k=>[k,root.getAttribute(k)]));
 const shell=doc.createElement("div");shell.className="sim-device-shell";
 const top=doc.createElement("div");top.className="sim-device-bezel-top";top.setAttribute("aria-hidden","true");top.innerHTML='<span class="sim-device-camera"></span>';
 const bottom=doc.createElement("div");bottom.className="sim-device-bezel-bottom";bottom.setAttribute("aria-hidden","true");bottom.innerHTML='<span></span>';
 parent.insertBefore(shell,root);shell.append(top,root,bottom);root.classList.add("sim-device-screen");
 let mode=null,lastTop=0;
 function setMode(next){
  if(!["phone","tablet","workspace"].includes(next)||mode===next)return;
  if(mode&&mode!=="workspace")lastTop=root.scrollTop;
  mode=next;shell.dataset.simMode=mode;
  if(mode==="workspace"){
   for(const [k,v] of Object.entries(previous))v===null?root.removeAttribute(k):root.setAttribute(k,v);
   root.scrollTop=0;
  }else{
   root.setAttribute("role","region");root.setAttribute("aria-label",label+" — scrollable "+mode+" screen");root.tabIndex=0;
   root.scrollTop=lastTop;
  }
 }
 function reveal(node,block="nearest"){
  if(mode==="workspace"||!root.contains(node))return false;
  const screen=root.getBoundingClientRect(),target=node.getBoundingClientRect(),top=screen.top+root.clientTop,bottom=top+root.clientHeight;
  let delta=0;
  if(block==="start")delta=target.top-top-12;
  else if(block==="center")delta=(target.top+target.bottom-top-bottom)/2;
  else if(target.top<top+8)delta=target.top-top-8;
  else if(target.bottom>bottom-8)delta=target.bottom-bottom+8;
  if(delta)root.scrollTop+=delta;
  return true;
 }
 // Direct fragment entry may need to bring the physical device into view once.
 // Ordinary internal focus and launch actions never scroll the outer document.
 function focusWithin(node,block="nearest",target=node){
  if(mode==="workspace"||!root.contains(node)||!root.contains(target))return false;
  // Reveal before focus: focusing an off-screen descendant can move an ancestor
  // even with preventScroll in some browser/scrollport combinations.
  reveal(target,block);
  node.focus({preventScroll:true});
  return true;
 }
 function ensureVisible(){
  if(mode==="workspace")return;
  const b=shell.getBoundingClientRect();
  if(b.top<0||b.bottom>win.innerHeight)shell.scrollIntoView({block:"nearest",behavior:"instant"});
 }
 setMode(initial);
 return {setMode,reveal,focusWithin,ensureVisible,dispose(){
  parent.insertBefore(root,shell);shell.remove();root.classList.remove("sim-device-screen");
  for(const [k,v] of Object.entries(previous))v===null?root.removeAttribute(k):root.setAttribute(k,v);
 }};
}
