/* Home presentation only. Keep state scoped to this browser history entry. */
(()=>{
 const shelf=document.querySelector('.picks')
 if(shelf){
   const track=document.querySelector('#showcase-projects'), video=document.querySelector('.living-teaser video')
   function syncMedia(){
    video.closest('figure').classList.toggle('playing',!video.paused)
   }
   if(video){video.addEventListener('playing',syncMedia);video.addEventListener('pause',syncMedia);syncMedia()}
   function locate(restore){
    const target=document.getElementById(location.hash.slice(1))
    if(target&&shelf.contains(target)&&target.id!=='selected-title'){
      shelf.open=true
      if(target.id==='manufacturing-platform'&&target.hidden)document.querySelector('[data-showcase-filter="all"]')?.click()
    }else if(restore&&history.state?.demoOpen){shelf.open=true}
    if(shelf.open)requestAnimationFrame(()=>{
      if(restore){
        const first=[...track.querySelectorAll('article:not([hidden])')],card=first[history.state?.showcasePosition||0]
        if(card)track.scrollTo({left:card.offsetLeft-first[0].offsetLeft,behavior:'instant'})
      }
      dispatchEvent(new Event('resize'))
    })
   }
   shelf.addEventListener('toggle',()=>{
     history.replaceState({...history.state,demoOpen:shelf.open},'')
     if(shelf.open)dispatchEvent(new Event('resize'))
   })
   locate(true)
   addEventListener('pageshow',()=>locate(true))
   addEventListener('hashchange',()=>locate(false))
 }
})();
