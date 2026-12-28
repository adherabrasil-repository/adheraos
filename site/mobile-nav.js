(() => {
"use strict";
const mq=matchMedia("(max-width: 767px)");
let open=false,group="panel",activeGroup="panel",previousFocus=null,lastSwipe=null;
const $=s=>document.querySelector(s);
function groupSelect(g){group=g;$("#mobileDrawer").querySelectorAll("[data-mobile-group]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mobileGroup===g)));$("#mobileDrawer").querySelectorAll("[data-mobile-pagegroup]").forEach(p=>p.hidden=p.dataset.mobilePagegroup!==g)}
function setOpen(next,restoreFocus=true){
 const desktop=$("#desktop"),drawer=$("#mobileDrawer"),bar=$("#mobileBar"),scrim=$("#mobileScrim"),edge=$("#mobileEdge");
 if(!drawer||!bar||!scrim||!edge)return;
 if(next&&(!mq.matches||desktop.hidden||desktop.inert||$("#modal")?.open))return;
 if(open===next)return;
 open=next;
 if(next){previousFocus=document.activeElement;groupSelect(activeGroup)}
 desktop.classList.toggle("mobileNavOpen",next);
 drawer.inert=!next;drawer.setAttribute("aria-hidden",String(!next));
 scrim.inert=!next;bar.querySelector("[data-mobile-toggle]").setAttribute("aria-expanded",String(next));
 for(const s of ["#view","#dock","#mobileBar","#mobileEdge"]){const e=$(s);if(e)e.inert=next}
 if(next){drawer.querySelector("[data-mobile-close]")?.focus({preventScroll:true})}
 else if(restoreFocus){const target=previousFocus?.isConnected?previousFocus:bar.querySelector("[data-mobile-toggle]");target?.focus({preventScroll:true})}
}
function render({bar,drawer,mode}){
 const barEl=$("#mobileBar"),drawerEl=$("#mobileDrawer");if(!barEl||!drawerEl)return;
 if(open)setOpen(false,false);
 activeGroup=mode;barEl.innerHTML=bar;drawerEl.innerHTML=drawer;groupSelect(activeGroup);
}
function bind(){
 document.addEventListener("click",e=>{
  if(e.target.closest("[data-mobile-toggle]")){setOpen(!open);return}
  if(e.target.closest("[data-mobile-close]")||e.target===$("#mobileScrim")){setOpen(false);return}
  const b=e.target.closest("[data-mobile-group]");if(b){groupSelect(b.dataset.mobileGroup);return}
 },true);
 document.addEventListener("click",e=>{if(open&&e.target.closest("#mobileDrawer [data-do]"))setOpen(false,false)},true);
 // A vertical drag is always native scrolling. A deliberate right swipe opens navigation.
 // When viewing a free-form map, reserve the left edge to avoid stealing its camera gestures.
 let start=null;
 const view=$("#view");
 view.addEventListener("touchstart",e=>{
  if(!mq.matches||open||e.touches.length!==1||e.target.closest("input,textarea,select,[contenteditable],.srvStage,.layerStage")){start=null;return}
  const t=e.touches[0];if(view.dataset.page==="map"&&t.clientX>42){start=null;return}
  start={x:t.clientX,y:t.clientY,claimed:false};
 },{passive:true,capture:true});
 view.addEventListener("touchmove",e=>{
  if(!start||open||e.touches.length!==1){start=null;return}
  const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
  if(!start.claimed&&Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){start=null;return}
  if(dx>12&&dx>Math.abs(dy)*1.4)start.claimed=true;
  if(start.claimed){
   if(e.cancelable)e.preventDefault();
   if(dx>38){start=null;setOpen(true)}
  }
 },{passive:false,capture:true});
 ["touchend","touchcancel"].forEach(k=>view.addEventListener(k,()=>{start=null},{passive:true,capture:true}));
 const drawer=$("#mobileDrawer");
 drawer.addEventListener("touchstart",e=>{if(e.touches.length!==1){lastSwipe=null;return}const t=e.touches[0];lastSwipe={x:t.clientX,y:t.clientY}}, {passive:true});
 drawer.addEventListener("touchend",e=>{if(!lastSwipe)return;const t=e.changedTouches[0];if(lastSwipe.x-t.clientX>55&&lastSwipe.x-t.clientX>Math.abs(t.clientY-lastSwipe.y)*1.4)setOpen(false);lastSwipe=null},{passive:true});
 drawer.addEventListener("touchcancel",()=>{lastSwipe=null},{passive:true});
 document.addEventListener("keydown",e=>{if(!open)return;if(e.key==="Escape"){e.preventDefault();setOpen(false);return}if(e.key==="Tab"){const a=[...drawer.querySelectorAll("button:not(:disabled),a[href]")].filter(n=>n.getClientRects().length);if(!a.length)return;if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0].focus()}}});
 mq.addEventListener("change",()=>{if(!mq.matches)setOpen(false,false)});
}
window.AdheraMobileNav={render,close:()=>setOpen(false,false),bind};
})();
