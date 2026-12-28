const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../site/portal.html','utf8');
const source=html.slice(html.indexOf('function bindNewsSwipe(){'),html.indexOf('function updateClock(){'));
function rig(){
 const events=[],calls=[],timers=new Map();let next=0;
 const cls=()=>{const c=new Set(['ready']);return {add:(...v)=>v.forEach(x=>c.add(x)),remove:(...v)=>v.forEach(x=>c.delete(x)),contains:x=>c.has(x)}};
 function el(){const ls=new Map();return {hidden:false,inert:false,style:{transform:'translate3d(0,0px,0)'},classList:cls(),scrollHeight:700,clientHeight:700,getBoundingClientRect:()=>({height:100}),setPointerCapture(){},addEventListener:(n,f,o)=>{ls.set(n,{f,o})},ls}}
 const intro=el(),rail=el(),win=el(),viewport=el();
 const ctx={intro,newsRail:rail,window:win,$:s=>s==='#newsWindow'?viewport:null,headlines:[{title:'A'},{title:'B'},{title:'C'},{title:'D'}],staged:false,newsIndex:0,swipe:null,wheelTrack:null,blockNewsClick:false,pausedByKey:false,
  stopNewsTimer(){events.push('pause')},syncNewsTimer(){events.push('resume')},showNews(i,mode){calls.push([i,mode]);ctx.newsIndex=i;rail.style.transform='translate3d(0,'+(-i*100)+'px,0)'},
  resetWheel(){ctx.wheelTrack=null},setTimeout:(f)=>{timers.set(++next,f);return next},clearTimeout:id=>timers.delete(id),
  getComputedStyle:()=>({transform:rail.style.transform}),DOMMatrixReadOnly:class{constructor(s){this.m42=+(s.match(/,(-?[\d.]+)px,/)||[])[1]||0}}
 };
 vm.runInNewContext(source+'\nbindNewsSwipe()',ctx);
 const target={closest:s=>s==='#newsWindow'?{}:null};
 const control={closest:s=>s.includes('button')?{}:null};
 const touch=(y,x=100)=>({identifier:1,clientX:x,clientY:y});
 const fire=(el,name,extra={})=>{const e={target,cancelable:true,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},stopPropagation(){},timeStamp:0,...extra};el.ls.get(name).f(e);return e};
 function start(y=300,extra={}){return fire(intro,'touchstart',{touches:[touch(y)],...extra})}
 function move(y,x=100){return fire(intro,'touchmove',{touches:[touch(y,x)],timeStamp:100})}
 function end(y,x=100,commit=true){return fire(intro,commit?'touchend':'touchcancel',{touches:[],changedTouches:[touch(y,x)],timeStamp:200})}
 return {ctx,intro,rail,win,viewport,events,calls,start,move,end,fire,control,touch};
}
test('headline remains a link and never gets the white underline on hover or tap',()=>{
 assert(html.includes('link.href=article.url'));assert(html.includes("link.target='_blank'"));
 assert(html.includes('#loading a.newsHeadline:is(:link,:visited,:hover,:active,:focus){text-decoration:none!important'));
 assert(!html.includes('.newsHeadline[href]:hover{text-decoration:underline'));
});
test('touch drag follows the finger, pauses autoplay and commits just one article each way',()=>{
 const r=rig();r.start();assert.equal(r.events.at(-1),'pause');
 assert(r.move(255).defaultPrevented);assert.equal(r.rail.style.transform,'translate3d(0,-45px,0)');
 r.move(-200);assert.equal(r.rail.style.transform,'translate3d(0,-100px,0)');
 assert(r.end(-200).defaultPrevented);assert.equal(r.ctx.newsIndex,1);
 r.start();assert(r.move(370).defaultPrevented);r.end(370);assert.equal(r.ctx.newsIndex,0);
 assert.equal(r.calls.length,2);
});
test('tap does not block the headline, completed swipe cannot open it',()=>{
 const r=rig();assert(!r.start().defaultPrevented);assert(!r.end(300).defaultPrevented);assert(!r.fire(r.viewport,'click').defaultPrevented);assert.equal(r.events.at(-1),'resume');
 r.start();r.move(240);r.end(240);assert(r.fire(r.viewport,'click').defaultPrevented);
 r.start();r.end(300);assert(!r.fire(r.viewport,'click').defaultPrevented);
});
test('cancelled or horizontal gesture does not navigate; controls remain native',()=>{
 const r=rig();r.start();r.move(240);r.end(240,100,false);assert.equal(r.ctx.newsIndex,0);
 r.start();r.move(302,170);assert(r.end(302,170).defaultPrevented);assert.equal(r.ctx.newsIndex,0);
 r.start(300,{target:r.control});assert.equal(r.ctx.swipe,null);
});
test('touch listeners can cancel native scroll while mouse pointer is handled separately',()=>{
 const r=rig();assert.equal(r.intro.ls.get('touchmove').o.passive,false);assert.equal(r.intro.ls.get('touchend').o.passive,false);
 r.fire(r.viewport,'pointerdown',{pointerType:'touch',pointerId:1,isPrimary:true,button:0,clientY:300,clientX:100});assert.equal(r.ctx.swipe,null);
 r.fire(r.viewport,'pointerdown',{pointerType:'mouse',pointerId:2,isPrimary:true,button:0,clientY:300,clientX:100});assert.equal(r.ctx.swipe.kind,'pointer');
 r.fire(r.win,'pointermove',{pointerType:'mouse',pointerId:2,clientY:240,clientX:100,timeStamp:100});
 r.fire(r.win,'pointerup',{pointerType:'mouse',pointerId:2,clientY:240,clientX:100,timeStamp:200});assert.equal(r.ctx.newsIndex,1);
 assert(html.includes('grid-column:1;grid-row:1;touch-action:none;overscroll-behavior:contain'));
});
