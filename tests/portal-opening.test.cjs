const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const portal=fs.readFileSync(__dirname+'/../site/portal.html','utf8'),login=fs.readFileSync(__dirname+'/../site/acesso.html','utf8');
test('first paint is an opaque branded splash, not the obsolete background',()=>{
 assert(!portal.includes('id="sky"'));assert(!portal.includes('#sky{'));
 assert(portal.includes('<style>html,body{background:#000}</style>'));
 assert(portal.includes('<section id="loading" class="booting" inert'));
 assert(portal.includes('<div id="desktop" hidden>'));
 assert(portal.includes('#loading:not(.ready){background:#000}'));
 assert(portal.includes('#loading.booting :is(#welcomeTop,#dayNews){opacity:0!important;visibility:hidden!important'));
 assert(portal.includes('#loading.ready .welcome::before,#loading.ready .welcome::after{opacity:1'));
 assert(portal.includes('@view-transition{navigation:none}'));
});
test('login transition uses the same original logo on a black background',()=>{
 const a=login.match(/#arrival \.arrivalLogo\{[^\n]+?background-image:(url\(data:image\/png;base64,[^)]+\))/)[1];
 const b=portal.match(/\.originalLogo,\.originalSymbol,\.originalName\{[^\n]+?background-image:(url\(data:image\/png;base64,[^)]+\))/)[1];
 assert.equal(a,b);
 assert(login.match(/#arrival\{[^\n]*background:#000;transition/));
 assert(login.includes('<span class="arrivalLogo"></span>'));
 assert(login.includes("location.replace('/portal'+"));
});
function mockBoot(session,refresh=false){
 const events=[],ctx={supabaseClient:{auth:{getSession:async()=>({data:{session}}),onAuthStateChange(){}},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{}}),then:(resolve)=>resolve({data:[]})})})})},
 uid:'',accountEmail:'',profile:{},projects:[],proposals:[],errors:{},first:'',start:'panel',
 location:{replace:x=>events.push(x)},loadAppearance(){},guessCountry:()=> 'BR',warmNews(){},restoreIdentity:async()=>{},localStorage:{getItem:()=>null},openWelcome:()=>events.push('welcome'),resumePullRefresh:()=>{if(refresh)events.push('refresh');return refresh}};
 vm.runInNewContext(portal.slice(portal.indexOf('async function boot(){'),portal.indexOf("window.addEventListener('pageshow'")),ctx);
 return {events,boot:ctx.boot};
}
test('unconfirmed session redirects to login without opening presentation',async()=>{
 const r=mockBoot(null);await r.boot();assert.deepEqual(r.events,['/acesso']);
});
test('confirmed session opens presentation only after profile data are loaded',async()=>{
 const r=mockBoot({user:{id:'demo',email:'demo@example.test',app_metadata:{},user_metadata:{}}});await r.boot();assert.deepEqual(r.events,['welcome']);
 assert(portal.includes("intro.hidden=false;intro.inert=false;intro.classList.remove('leaving','booting')"));
 assert(portal.includes("intro.classList.remove('booting','ready','leaving','complete');intro.removeAttribute('aria-busy')"));
});

test('authenticated pull refresh bypasses the welcome and only opens the saved view',async()=>{
 const r=mockBoot({user:{id:'demo',email:'demo@example.test',app_metadata:{},user_metadata:{}}},true);
 await r.boot();assert.deepEqual(r.events,['refresh']);
});
test('saved section and map subview are restored only for the authenticated account',()=>{
 const code=portal.slice(portal.indexOf('function resumePullRefresh(){'),portal.indexOf('function bindCamera(){'));
 for(const [saved,expected] of [[{uid:'demo',page:'map',map:7},'map'],[{uid:'demo',page:'workspace',map:0},'workspace'],[{uid:'other',page:'map',map:7},null],[{uid:'demo',page:'invalid',map:7},null]]){
  const nav=[],desktop={hidden:true,inert:true},g={sessionStorage:{},AdheraMobileGestures:{readRefresh:(s,consume)=>{assert.equal(consume,true);return saved}},uid:'demo',ids:['map','workspace'],intro:{},$:()=>desktop,document:{documentElement:{classList:{remove(){}}}},navigate:p=>nav.push(p)};
  vm.runInNewContext(code,g);assert.equal(g.resumePullRefresh(),expected!==null);
  assert.deepEqual(nav,expected?[expected]:[]);if(expected){assert.equal(g.intro.hidden,true);assert.equal(desktop.hidden,false);assert.equal(g.missionMap,saved.map===7)}
 }
});
