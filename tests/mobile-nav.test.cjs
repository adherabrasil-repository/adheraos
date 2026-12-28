const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const portal=fs.readFileSync(__dirname+'/../site/portal.html','utf8');
const nav=fs.readFileSync(__dirname+'/../site/mobile-nav.js','utf8');
const css=fs.readFileSync(__dirname+'/../site/mobile-nav.css','utf8');
const render=portal.slice(portal.indexOf('function renderMobileNav(){'),portal.indexOf('function selectMap(i){'));
function getMarkup(page='panel'){
 let value;
 const c={page,profile:{contact_name:'Adhera'},first:'Adhera',serverMap:false,evolutionMap:false,computeMap:false,flowLab:false,architecture:false,neural:false,
  esc:s=>String(s),ic:s=>'<i>'+s+'</i>',mark:()=>'',avatar:()=>'',AdheraMobileNav:{render:x=>value=x}};
 vm.runInNewContext(portal.split('\n').filter(l=>l.startsWith('const names=')||l.startsWith('const modIcon=')||l.startsWith('const ids=Object.keys(names),nav=')).join('\n')+'\n'+render+'\nrenderMobileNav()',c);
 return value;
}
test('root links preserve direct access and have separate expand buttons',()=>{
 const m=getMarkup().drawer;
 assert(m.includes('data-mobile-expand="panel-root"'));assert(m.includes('data-do="go:panel"'));assert(m.includes('data-mobile-expand="map-root"'));assert(m.includes('data-do="mobilemap:0"'));
 for(const id of ['projects','workspace','vault','intelligence','analytics','integrations','automations'])assert(m.includes('data-do="go:'+id+'"'));
 assert(m.includes('data-mobile-expand="intelligence"'));assert(m.includes('data-do="go:memory"'));assert(m.includes('data-do="go:agents"'));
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
test('tree toggles remain in drawer and nested selection expands ancestors',()=>{
 let listener,markup,active=null;
 const classList={toggle(){}},attrs={},nodes=[];
 function branch(id,label,parent){
  const children={hidden:true},toggle={dataset:{mobileExpand:id},setAttribute:(k,v)=>{attrs[id+':'+k]=v}},span={textContent:label};
  const n={dataset:{mobileBranch:id},classList,parentElement:{closest:()=>parent},querySelector:s=>s.includes('mobileExpand')||s.includes('data-mobile-expand')?toggle:s.includes('mobileTreeChildren')?children:span,children,toggle};
  nodes.push(n);return n;
 }
 const panel=branch('panel-root','Painel',null),intelligence=branch('intelligence','Intelligence',panel),map=branch('map-root','Mapa',null);
 const drawer={querySelectorAll:()=>nodes,addEventListener(){},set innerHTML(v){markup=v},get innerHTML(){return markup}};
 const bar={};
 const doc={querySelector:s=>({'#mobileDrawer':drawer,'#mobileBar':bar,'#mobileDrawer .mobileExplorer [aria-current=page]':active}[s]),addEventListener:(name,f)=>{if(name==='click'&&!listener)listener=f}};
 const c={window:{},document:doc,matchMedia:()=>({matches:true,addEventListener(){}})};
 vm.runInNewContext(nav,c);const a=c.window.AdheraMobileNav;a.bind();a.render({bar:'',drawer:'',mode:'panel'});
 assert(!panel.children.hidden);assert(map.children.hidden);assert(intelligence.children.hidden);
 listener({target:{closest:s=>s==='[data-mobile-expand]'?map.toggle:null}});
 assert(!map.children.hidden);assert.equal(attrs['map-root:aria-expanded'],'true');
 listener({target:{closest:s=>s==='[data-mobile-expand]'?map.toggle:null}});
 assert(map.children.hidden);
 active={parentElement:{closest:()=>intelligence}};a.render({bar:'',drawer:'',mode:'panel'});
 assert(!intelligence.children.hidden);assert(!panel.children.hidden);
 a.render({bar:'',drawer:'',mode:'map'});assert(!map.children.hidden);
});
