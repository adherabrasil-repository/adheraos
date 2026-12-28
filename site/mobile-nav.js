(() => {
"use strict";
const mq=matchMedia("(max-width: 767px)");
let open=false,previousFocus=null,lastSwipe=null,keepOpenOnRender=false;
const expanded=new Set();
const $=s=>document.querySelector(s);
function syncTree(){
 const drawer=$("#mobileDrawer");
 drawer.querySelectorAll("[data-mobile-branch]").forEach(branch=>{
  const id=branch.dataset.mobileBranch,show=expanded.has(id);
  const toggle=branch.querySelector(":scope > .mobileTreeRow > [data-mobile-expand]"),children=branch.querySelector(":scope > .mobileTreeChildren");
  toggle.setAttribute("aria-expanded",String(show));
  toggle.setAttribute("aria-label",(show?"Recolher ":"Expandir ")+branch.querySelector(":scope > .mobileTreeRow .mobileTreeLink span").textContent);
  children.hidden=!show;
  branch.classList.toggle("expanded",show)
 })
}
function revealActive(){
 const current=$("#mobileDrawer .mobileExplorer [aria-current=page]");
 for(let parent=current?.parentElement?.closest("[data-mobile-branch]");parent;parent=parent.parentElement.closest("[data-mobile-branch]"))expanded.add(parent.dataset.mobileBranch);
 syncTree()
}
function setOpen(next,restoreFocus=true){
 const desktop=$("#desktop"),drawer=$("#mobileDrawer"),bar=$("#mobileBar"),scrim=$("#mobileScrim"),edge=$("#mobileEdge");
 if(!drawer||!bar||!scrim||!edge)return;
 if(next&&(!mq.matches||desktop.hidden||desktop.inert||$("#modal")?.open))return;
 if(open===next)return;
 open=next;
 if(next){previousFocus=document.activeElement;revealActive()}
 desktop.classList.toggle("mobileNavOpen",next);
 drawer.inert=!next;drawer.setAttribute("aria-hidden",String(!next));
 scrim.inert=!next;bar.querySelector("[data-mobile-toggle]").setAttribute("aria-expanded",String(next));
 for(const s of ["#view","#dock","#mobileBar","#mobileEdge"]){const e=$(s);if(e)e.inert=next}
 if(next){drawer.querySelector("[data-mobile-close]")?.focus({preventScroll:true})}
 else if(restoreFocus){const target=previousFocus?.isConnected?previousFocus:bar.querySelector("[data-mobile-toggle]");target?.focus({preventScroll:true})}
}
function render({bar,drawer}){
 const barEl=$("#mobileBar"),drawerEl=$("#mobileDrawer");if(!barEl||!drawerEl)return;
 const keep=keepOpenOnRender;keepOpenOnRender=false;
 if(open)setOpen(false,false);
 barEl.innerHTML=bar;drawerEl.innerHTML=drawer;revealActive();
 if(keep)setOpen(true,false);
}
function bind(){
 document.addEventListener("click",e=>{
  if(e.target.closest("[data-mobile-toggle]")){setOpen(!open);return}
  if(e.target.closest("[data-mobile-close]")||e.target===$("#mobileScrim")){setOpen(false);return}
  if(open&&e.target.closest("#mobileDrawer [data-mobile-mode]")){keepOpenOnRender=true;return}
  const b=e.target.closest("[data-mobile-expand]");if(b){const id=b.dataset.mobileExpand;expanded.has(id)?expanded.delete(id):expanded.add(id);syncTree();return}
 },true);
 document.addEventListener("click",e=>{if(open&&e.target.closest("#mobileDrawer [data-do]"))setOpen(false,false)},true);
 const drawer=$("#mobileDrawer");
 drawer.addEventListener("touchstart",e=>{if(e.touches.length!==1){lastSwipe=null;return}const t=e.touches[0];lastSwipe={x:t.clientX,y:t.clientY}}, {passive:true});
 drawer.addEventListener("touchend",e=>{if(!lastSwipe)return;const t=e.changedTouches[0];if(lastSwipe.x-t.clientX>55&&lastSwipe.x-t.clientX>Math.abs(t.clientY-lastSwipe.y)*1.4)setOpen(false);lastSwipe=null},{passive:true});
 drawer.addEventListener("touchcancel",()=>{lastSwipe=null},{passive:true});
 document.addEventListener("keydown",e=>{if(!open)return;if(e.key==="Escape"){e.preventDefault();setOpen(false);return}if(e.key==="Tab"){const a=[...drawer.querySelectorAll("button:not(:disabled),a[href]")].filter(n=>n.getClientRects().length);if(!a.length)return;if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0].focus()}}});
 mq.addEventListener("change",()=>{if(!mq.matches)setOpen(false,false)});
}
window.AdheraMobileNav={render,open:()=>setOpen(true),close:()=>setOpen(false,false),isOpen:()=>open,bind};
})();
