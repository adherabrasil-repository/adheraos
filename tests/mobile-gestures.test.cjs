const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function rig(){
 let now=0,frames=new Map(),id=0,events=[];const push=(k,...xs)=>events.push([k,...xs]);
 const g={window:{},performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:n=>frames.delete(n)};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../site/mobile-gestures.js','utf8'),g);
 const a=g.window.AdheraMobileGestures.create({pan:(...v)=>push('pan',...v),pinch:(...v)=>push('pinch',...v),orbit:(...v)=>push('orbit',...v),openMenu:()=>push('menu'),edge:v=>push('edge',v),dragging:v=>push('drag',v),inertia:()=>false,enabled:()=>true,tap:()=>push('reset'),refreshProgress:(...v)=>push('progress',...v),refresh:()=>push('refresh')});
 const t=(id,x,y)=>({identifier:id,clientX:x,clientY:y});
 const s=(x,y,c={})=>a.start([t(1,x,y)],c);
 const m=(x,y)=>{now+=16;return a.move([t(1,x,y)])};
 const end=(x,y)=>a.finish([],false,[t(1,x,y)]);
 return {a,s,m,end,t,events,api:g.window.AdheraMobileGestures,claim:g.window.AdheraMobileGestures.claimEdgeTouch,find:k=>events.filter(e=>e[0]===k)};
}
test('interior horizontal drag pans, never opens navigation',()=>{let r=rig();r.s(120,200);r.m(200,201);r.end(200,201);assert.equal(r.find('pan').length,1);assert.equal(r.find('menu').length,0)});
test('right swipe starting at the visible left grip opens menu only on release',()=>{let r=rig();r.s(28,230);r.m(100,233);assert.equal(r.find('menu').length,0);r.end(100,233);assert.equal(r.find('menu').length,1);assert.equal(r.find('pan').length,0)});
test('vertical swipe starting at left grip still moves workspace',()=>{let r=rig();r.s(28,250);r.m(30,150);r.end(30,150);assert.equal(r.find('pan').length,1);assert.equal(r.find('menu').length,0)});
test('pinch out and pinch in both work, including a pinch beginning near menu edge',()=>{let r=rig();r.s(28,200);r.m(62,202);r.a.start([r.t(1,62,202),r.t(2,160,202)]);r.a.move([r.t(1,50,202),r.t(2,200,202)]);r.a.move([r.t(1,85,202),r.t(2,155,202)]);r.a.finish([]);assert(r.find('pinch')[0][1]>1);assert(r.find('pinch')[1][1]<1);assert.equal(r.find('menu').length,0)});
test('server diagram horizontal movement rotates and vertical movement pans',()=>{let r=rig();r.s(160,220,{stage:true});r.m(205,223);r.end(205,223);assert.equal(r.find('orbit').length,1);r.s(160,220,{stage:true});r.m(162,140);r.end(162,140);assert.equal(r.find('pan').length,1)});
test('tap remains tap, no move or menu; double tap recenters',()=>{let r=rig();r.s(120,200);assert.equal(r.end(120,200),false);r.s(120,200);assert.equal(r.end(120,200),true);assert.equal(r.find('reset').length,1)});
test('interactive fields keep normal tap behavior',()=>{let r=rig();r.s(120,200,{interactive:true});r.m(190,200);r.end(190,200);assert.equal(r.find('pan').length,0);assert.equal(r.find('menu').length,0)});
test('cancelled edge never opens',()=>{let r=rig();r.s(28,200);r.m(100,200);r.a.finish([],true);assert.equal(r.find('menu').length,0)});

test('physical left edge also opens the in-app menu',()=>{let r=rig();r.s(0,230);r.m(110,232);r.end(110,232);assert.equal(r.find('menu').length,1)});
test('touchstart claims the physical edge before the browser default action',()=>{
 const r=rig();
 for(const x of [0,8,38,56,389]){
  const e={touches:[r.t(1,x,200)],cancelable:true,defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};
  assert.equal(r.claim(e,390),true);assert.equal(e.defaultPrevented,true)
 }
});
test('edge guard leaves interior, interactive controls and multi-touch untouched',()=>{
 const r=rig();
 for(const [xs,interactive,cancelable] of [[[100],false,true],[[5],true,true],[[5,180],false,true],[[5],false,false]]){
  const e={touches:xs.map((x,i)=>r.t(i,x,200)),cancelable,defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};
  assert.equal(r.claim(e,390,interactive),false);assert.equal(e.defaultPrevented,false)
 }
});
test('portal listens for non-passive edge touchstart in the shared camera',()=>{
 const s=fs.readFileSync(__dirname+'/../site/portal.html','utf8')
 const handler=s.match(/view\.addEventListener\('touchstart',e=>\{[\s\S]*?\},\{passive:false,capture:true\}\)/)
 assert(handler);assert(handler[0].includes('AdheraMobileGestures.claimEdgeTouch'))
});

test('pulling at the top shows progress and refreshes once on release',()=>{
 let r=rig();r.s(160,100,{refresh:true});r.m(163,144);assert.equal(r.find('progress').at(-1)[2],false);
 r.m(164,210);assert.equal(r.find('progress').at(-1)[2],true);assert.equal(r.find('refresh').length,0);
 r.end(164,210);r.a.finish([]);assert.equal(r.find('refresh').length,1);assert.equal(r.find('pan').length,0)
});
test('short or reversed pulls cancel; touchcancel never reloads',()=>{
 for(const [moves,cancel] of [[[[160,150]],false],[[[160,220],[160,148]],false],[[[160,220]],true]]){
  let r=rig();r.s(160,100,{refresh:true});for(const [x,y] of moves)r.m(x,y);r.a.finish([],cancel);
  assert.equal(r.find('refresh').length,0);assert.equal(r.find('progress').at(-1)[1],0)
 }
});
test('vertical pan off the top, upward scroll and horizontal edge navigation never refresh',()=>{
 for(const [x,y,dx,dy,ctx,event] of [[160,100,1,140,{},'pan'],[160,150,1,-100,{refresh:true},'pan'],[26,100,90,4,{refresh:true},'menu']]){
  let r=rig();r.s(x,y,ctx);r.m(x+dx,y+dy);r.end(x+dx,y+dy);assert.equal(r.find(event).length,1);assert.equal(r.find('refresh').length,0)
 }
});
test('pinch interrupts an armed pull and leaves zoom functional',()=>{
 let r=rig();r.s(150,100,{refresh:true});r.m(150,215);r.a.start([r.t(1,150,215),r.t(2,250,215)]);
 r.a.move([r.t(1,100,215),r.t(2,300,215)]);r.a.finish([]);
 assert.equal(r.find('refresh').length,0);assert.equal(r.find('pinch').length,1);assert.equal(r.find('progress').at(-1)[1],0)
});
test('refresh state is one-use, validated, and expires',()=>{
 const {api}=rig();const m=new Map(),store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert.equal(api.saveRefresh(store,{uid:'a',page:'map',map:7},1000),true);
 assert.equal(api.readRefresh(store,false,1001).map,7);
 assert.equal(api.readRefresh(store,true,1002).page,'map');assert.equal(api.readRefresh(store,false,1003),null);
 api.saveRefresh(store,{uid:'a',page:'map',map:7},1000);assert.equal(api.readRefresh(store,true,181001),null);
 api.saveRefresh(store,{uid:'a',page:'map',map:9},1000);assert.equal(api.readRefresh(store,true,1001),null)
});
