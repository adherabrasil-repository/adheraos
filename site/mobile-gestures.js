(() => {
"use strict";
/* One touch recognizer for the entire mobile workspace. It owns neither the
   navigation state nor camera geometry; its callbacks apply the chosen gesture. */
const EDGE_MIN=0,EDGE_MAX=56,EDGE_THRESHOLD=43,AXIS_THRESHOLD=8,REFRESH_THRESHOLD=96;
const point=t=>({id:t.identifier,x:t.clientX,y:t.clientY});
const distance=(a,b)=>Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
// Safari decides whether to start its history swipe on touchstart, not touchmove.
function claimEdgeTouch(event,viewportWidth,interactive=false){
 if(interactive||!event.cancelable||event.touches.length!==1)return false;
 const x=event.touches[0].clientX;
 if(x>EDGE_MAX&&x<viewportWidth-22)return false;
 event.preventDefault();
 return event.defaultPrevented;
}
function create(callbacks){
 let mode=null,origin=null,last=null,lastPair=null,stage=false,refreshAllowed=false,refreshReady=false,tapAllowed=false,used=false,edgeReady=false,velocity={x:0,y:0},time=0,lastMove=0,frame=0,lastTap=null;
 const clock=()=>performance.now();
 const cancelInertia=()=>{if(frame)cancelAnimationFrame(frame);frame=0};
 const reset=()=>{cancelInertia();mode=null;origin=last=lastPair=null;stage=used=edgeReady=refreshAllowed=refreshReady=false;lastTap=null;callbacks.refreshProgress?.(0,false);callbacks.dragging?.(false)};
 function choosePair(pts){return pts.slice(0,2)}
 function start(touches,context={}){
  if(!touches.length)return;
  cancelInertia();
  const pts=Array.from(touches,point);
  if(pts.length>=2){
   mode="pinch";used=true;edgeReady=refreshReady=false;callbacks.refreshProgress?.(0,false);callbacks.edge?.(false);lastPair=choosePair(pts);velocity={x:0,y:0};lastTap=null;callbacks.dragging?.(true);return;
  }
  if(mode)return;
  if(context.interactive){lastTap=null;return;}
  origin=last=pts[0];mode=origin.x>=EDGE_MIN&&origin.x<=EDGE_MAX?"pending-edge":"pending";
  stage=!!context.stage;refreshAllowed=!!context.refresh;refreshReady=false;tapAllowed=context.tapAllowed!==false;used=edgeReady=false;velocity={x:0,y:0};time=clock();lastMove=time;
 }
 function move(touches){
  if(!mode||!touches.length)return false;
  const pts=Array.from(touches,point),now=clock();
  if(pts.length>=2){
   const pair=choosePair(pts),m=middle(...pair);
   if(mode!=="pinch"||!lastPair||lastPair.some((p,i)=>p.id!==pair[i].id)){mode="pinch";used=true;edgeReady=refreshReady=false;callbacks.refreshProgress?.(0,false);callbacks.edge?.(false);lastPair=pair;lastTap=null;callbacks.dragging?.(true);return true}
   const before=middle(...lastPair);callbacks.pinch?.(distance(...pair)/distance(...lastPair),before.x,before.y,m.x-before.x,m.y-before.y);
   lastPair=pair;return true;
  }
  const p=pts[0];
  if(mode==="pinch"||!last||p.id!==last.id){mode="pan";last=origin=p;lastPair=null;velocity={x:0,y:0};time=now;lastTap=null;return true}
  const totalX=p.x-origin.x,totalY=p.y-origin.y,dx=p.x-last.x,dy=p.y-last.y;
  if(mode==="pending"||mode==="pending-edge"){
   if(Math.hypot(totalX,totalY)<AXIS_THRESHOLD)return false;
   if(mode==="pending-edge"&&totalX>0&&totalX>Math.abs(totalY)*1.65)mode="edge";
   else if(refreshAllowed&&totalY>Math.abs(totalX)*1.5)mode="refresh";
   else if(stage&&Math.abs(totalX)>Math.abs(totalY)*1.35)mode="orbit";
   else mode="pan";
   used=true;lastTap=null;callbacks.dragging?.(true)
  }
  if(mode==="edge"){
   edgeReady=totalX>=EDGE_THRESHOLD&&totalX>Math.abs(totalY)*1.45;
   callbacks.edge?.(edgeReady);last=p;return true
  }
  if(mode==="refresh"){
   refreshReady=totalY>=REFRESH_THRESHOLD;callbacks.refreshProgress?.(Math.min(1.25,Math.max(0,totalY/REFRESH_THRESHOLD)),refreshReady);last=p;return true
  }
  if(mode==="orbit"){callbacks.orbit?.(dx);last=p;return true}
  if(mode==="pan"){
   const dt=Math.max(8,Math.min(70,now-time));
   velocity={x:velocity.x*.38+dx/dt*.62,y:velocity.y*.38+dy/dt*.62};
   callbacks.pan?.(dx,dy);lastMove=now;time=now;last=p;return true;
  }
  return false;
 }
 function finish(touches,cancelled=false,changed=[]){
  if(!mode)return false;
  if(touches.length){if(mode==="pinch"){const p=Array.from(touches,point)[0];mode="pan";last=origin=p;lastPair=null;time=clock();velocity={x:0,y:0}}return used}
  const previous=mode,wasUsed=used,open=mode==="edge"&&edgeReady&&!cancelled;
  const refresh=mode==="refresh"&&refreshReady&&!cancelled;
  let v=velocity,now=clock();mode=null;origin=last=lastPair=null;used=edgeReady=refreshReady=refreshAllowed=false;
  callbacks.dragging?.(false);callbacks.edge?.(false);
  if(previous==="refresh"){callbacks.refreshProgress?.(0,false);if(refresh)callbacks.refresh?.();return true}
  if(open){lastTap=null;callbacks.openMenu?.();return true}
  if(!wasUsed&&!cancelled&&tapAllowed&&changed.length&&callbacks.tap){
   const p=point(changed[0]);if(lastTap&&now-lastTap.t<330&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<35){callbacks.tap();lastTap=null;return true}lastTap={...p,t:now}
  }
  if(!cancelled&&previous==="pan"&&now-lastMove<85&&Math.hypot(v.x,v.y)>.105&&callbacks.inertia?.()!==false){
   let prev=now;
   const glide=t=>{const dt=Math.min(30,t-prev);prev=t;const decay=Math.exp(-dt/155);v={x:v.x*decay,y:v.y*decay};if(Math.hypot(v.x,v.y)<.025||callbacks.enabled?.()===false){frame=0;return}callbacks.pan?.(v.x*dt,v.y*dt);frame=requestAnimationFrame(glide)};
   frame=requestAnimationFrame(glide);
  }
  return wasUsed
 }
 return {start,move,finish,reset,cancelInertia}
}
const REFRESH_KEY="adhera-pull-refresh-v1",REFRESH_TTL=180000;
function readRefresh(storage,consume=false,now=Date.now()){
 try{
  const raw=storage.getItem(REFRESH_KEY);
  if(consume&&raw)storage.removeItem(REFRESH_KEY);
  if(!raw)return null;
  const r=JSON.parse(raw);
  if(!r||typeof r.uid!=="string"||typeof r.page!=="string"||!Number.isFinite(r.at)||r.at>now+1000||now-r.at>REFRESH_TTL||!Number.isInteger(r.map)||r.map<0||r.map>7)return null;
  return r;
 }catch{return null}
}
function saveRefresh(storage,state,now=Date.now()){
 try{storage.setItem(REFRESH_KEY,JSON.stringify({...state,at:now}));return true}catch{return false}
}
window.AdheraMobileGestures={create,claimEdgeTouch,readRefresh,saveRefresh,REFRESH_THRESHOLD,EDGE_MIN,EDGE_MAX};
})();
