(function(){
 'use strict';
 var opener=document.querySelector('[data-discovery-open]'),dialog=document.getElementById('portfolio-discovery');
 if(!opener||!dialog||typeof dialog.showModal!=='function')return;
 var input=document.getElementById('discovery-query'),status=dialog.querySelector('[data-discovery-status]'),empty=dialog.querySelector('[data-discovery-empty]'),clear=dialog.querySelector('[data-discovery-clear]'),close=dialog.querySelector('[data-discovery-close]');
 if(!input||!status||!empty||!clear||!close)return;
 var results=dialog.querySelector('.discovery-results');
 var fold=function(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
 var items=Array.from(dialog.querySelectorAll('[data-discovery-item]')).map(function(el){return {el:el,text:fold(el.textContent+' '+el.dataset.search)};});
 if(!items.length||!results)return;
 function filter(){
  var terms=fold(input.value.slice(0,100)).trim().split(/\s+/).filter(Boolean),count=0;
  items.forEach(function(item){var show=terms.every(function(t){return item.text.includes(t);});item.el.hidden=!show;if(show)count++;});
  status.textContent=count+' of '+items.length+' destinations';empty.hidden=count!==0;results.scrollTop=0;
 }
 opener.addEventListener('click',function(){if(dialog.open)return;try{dialog.showModal();filter();input.focus({preventScroll:true});}catch(error){opener.hidden=true;}});
 close.addEventListener('click',function(){dialog.close();});
 dialog.addEventListener('close',function(){opener.focus({preventScroll:true});});
 // A focused search input may consume Escape before the native dialog cancel action.
 dialog.addEventListener('keydown',function(event){if(event.key==='Escape'&&dialog.open&&!event.isComposing){event.preventDefault();event.stopPropagation();dialog.close();}},true);
 input.addEventListener('input',filter);
 clear.addEventListener('click',function(){input.value='';filter();input.focus();});
 results.addEventListener('click',function(event){var link=event.target.closest('a[href]');if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&event.button===0)dialog.close();});
 opener.hidden=false;
}());
