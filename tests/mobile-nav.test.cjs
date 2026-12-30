const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const portal=fs.readFileSync(__dirname+'/../site/portal.html','utf8');
const nav=fs.readFileSync(__dirname+'/../site/mobile-nav.js','utf8');
const css=fs.readFileSync(__dirname+'/../site/mobile-nav.css','utf8');
const render=portal.slice(portal.indexOf('function renderMobileNav(){'),portal.indexOf('function selectMap(i){'));
function getMarkup(page='panel'){
 let value;
 const c={page,profile:{contact_name:'Adhera'},first:'Adhera',missionMap:false,serverMap:false,evolutionMap:false,computeMap:false,flowLab:false,architecture:false,neural:false,
  esc:s=>String(s),ic:s=>'<i>'+s+'</i>',mark:()=>'',avatar:()=>'',AdheraMobileNav:{render:x=>value=x}};
 vm.runInNewContext(portal.split('\n').filter(l=>l.startsWith('const names=')||l.startsWith('const modIcon=')||l.startsWith('const ids=Object.keys(names),nav=')).join('\n')+'\n'+render+'\nrenderMobileNav()',c);
 return value;
}
test('top selectors retain direct navigation and only the selected tree is present',()=>{
 const panel=getMarkup().drawer,map=getMarkup('map').drawer;
 for(const [m,selected] of [[panel,'panel'],[map,'map']]){
  assert(m.includes('data-mobile-mode="panel" data-do="go:panel" aria-pressed="'+(selected==='panel')+'"'));
  assert(m.includes('data-mobile-mode="map" data-do="mobilemap:0" aria-pressed="'+(selected==='map')+'"'));
  assert.equal((m.match(/class="mobileRootFolder"/g)||[]).length,1);
 }
 for(const id of ['projects','workspace','vault','intelligence','analytics','integrations','automations']){
  assert(panel.includes('data-do="go:'+id+'"'));assert(!map.includes('data-do="go:'+id+'"'));
 }
 assert(panel.includes('data-mobile-expand="intelligence"'));assert(panel.includes('data-do="go:memory"'));assert(panel.includes('data-do="go:agents"'));
 assert(!panel.includes('data-do="mobilemap:1"'));assert(map.includes('data-do="mobilemap:1"'));
 assert(map.includes('data-do="mobilemap:6"'));assert(map.includes('data-do="mobilemap:7"'));
});
test('fixed row and icon columns align text regardless of label width',()=>{
 assert(css.includes('grid-template-columns:22px minmax(0,1fr)'));
 assert(css.includes('grid-template-columns:18px minmax(0,1fr);justify-content:start;justify-items:start'));
 assert(css.includes('text-align:left!important'));assert(css.includes('background:var(--os-action,'));
});
test('selection appears on the correct leaf, including nested pages',()=>{
 for(const [page,action] of [['panel','go:panel'],['memory','go:memory'],['map','mobilemap:0']]){
  const m=getMarkup(page).drawer;
  assert(m.includes('data-do="'+action+'" aria-current="page"'));assert.equal((m.match(/aria-current="page"/g)||[]).length,1);
 }
});
test('invisible grip is hidden while the previously working gesture handler stays installed',()=>{
 assert(css.includes('#mobileEdge{display:none!important}'));
 assert(portal.includes('AdheraMobileGestures.claimEdgeTouch(e,window.innerWidth,interactive)'));assert(portal.includes('mobileGestures.start(e.touches'));
});
test('nested folders toggle without closing and the active page reveals its ancestors',()=>{
 let listener,active=null,attrs={};
 const classList={toggle(){}},children={hidden:true};
 const toggle={dataset:{mobileExpand:'intelligence'},setAttribute:(k,v)=>attrs[k]=v},span={textContent:'Intelligence'};
 const branch={dataset:{mobileBranch:'intelligence'},classList,parentElement:{closest:()=>null},querySelector:s=>s.includes('data-mobile-expand')?toggle:s.includes('mobileTreeChildren')?children:span};
 const drawer={querySelectorAll:()=>[branch],addEventListener(){}};
 const doc={querySelector:s=>({'#mobileDrawer':drawer,'#mobileBar':{},'#mobileDrawer .mobileExplorer [aria-current=page]':active}[s]),addEventListener:(name,f)=>{if(name==='click'&&!listener)listener=f}};
 const c={window:{},document:doc,matchMedia:()=>({matches:true,addEventListener(){}})};
 vm.runInNewContext(nav,c);const a=c.window.AdheraMobileNav;a.bind();a.render({bar:'',drawer:''});
 assert(children.hidden);
 listener({target:{closest:s=>s==='[data-mobile-expand]'?toggle:null}});
 assert(!children.hidden);assert.equal(attrs['aria-expanded'],'true');
 listener({target:{closest:s=>s==='[data-mobile-expand]'?toggle:null}});assert(children.hidden);
 active={parentElement:{closest:()=>branch}};a.render({bar:'',drawer:''});assert(!children.hidden);
});
test('mode selector switches real page while keeping the drawer open',()=>{
 const clicks=[],attrs={},classList={toggle(){}},noop=()=>{};
 const closeButton={focus:noop};
 const desktop={hidden:false,inert:false,classList};
 const drawer={inert:true,setAttribute:(k,v)=>attrs[k]=v,querySelectorAll:()=>[],addEventListener:noop,querySelector:()=>closeButton};
 const bar={inert:false,querySelector:()=>({setAttribute:noop})};
 const scrim={inert:true};
 const objects={'#desktop':desktop,'#mobileDrawer':drawer,'#mobileBar':bar,'#mobileScrim':scrim,'#mobileEdge':{},'#modal':{},'#view':{},'#dock':{}};
 const doc={querySelector:s=>objects[s],addEventListener:(n,f)=>{if(n==='click')clicks.push(f)}};
 const c={window:{},document:doc,matchMedia:()=>({matches:true,addEventListener:noop})};vm.runInNewContext(nav,c);
 const a=c.window.AdheraMobileNav;a.bind();a.render({bar:'',drawer:''});a.open();assert(a.isOpen());
 // Capture mode press then the existing application route calls close() and render().
 const e={target:{closest:s=>s.includes('[data-mobile-mode]')||s.includes('[data-do]')?{}:null}};
 clicks.forEach(fn=>fn(e));a.close();a.render({bar:'',drawer:''});
 assert(a.isOpen());assert.equal(attrs['aria-hidden'],'false');
});
