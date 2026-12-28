const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const site=fs.existsSync(path.join(__dirname,'../site/portal.html'))?path.join(__dirname,'../site'):__dirname;
const portal=fs.readFileSync(site===__dirname?path.join(__dirname,'../aeon-mobile-fix/portal.html'):path.join(site,'portal.html'),'utf8');
const families=JSON.parse(portal.match(/^const evolutionFamilies=(.*)$/m)[1]);
const src=fs.readFileSync(path.join(site,'server-map.js'),'utf8');
const code=src.replace('window.AdheraServerMap={markup,render,stop,orbitMobile:dx=>mobileOrbit?.(dx)};','window.AdheraServerMap={build,stepsFor,find,platforms,platformHeader,getLayers,select:id=>{osId=id}};');
const ctx={window:{}};vm.runInNewContext(code,ctx);
const {build,stepsFor,find,platforms,platformHeader,getLayers,select}=ctx.window.AdheraServerMap;
const walk=(n,cb)=>{cb(n);n.children.forEach(c=>walk(c,cb))};
for(const [id,rootPath,appPath] of [['linux','/','/opt/adhera'],['windows','C:\\','C:\\Program Files\\Adhera'],['mac','/','/Library/Application Support/Adhera/services']]){
 test(id+' root, hierarchy and all functions',()=>{
  const root=build(families,id);assert.equal(root.path,rootPath);
  const app=find(root,appPath);assert(app);
  const expected=families.reduce((n,g)=>n+g.items.length,0),seen=new Set(),paths=new Set();
  walk(root,n=>{assert(!paths.has(n.path),n.path);paths.add(n.path);if(n.kind==='service'&&n.name!=='adhera-os')seen.add(n.name);if(n.parent)assert.equal(n.path,n.parent.path+(n.parent.path.endsWith(platforms[id].sep)?'':platforms[id].sep)+n.name);});
  assert.equal(seen.size,expected);assert(seen.has('aeon-military'));
  for(const name of ['aeon-core','aeon-orchestrator','aeon-memory'])assert(find(root,appPath+platforms[id].sep+name));
 });
 test(id+' all 15 steps resolve to actual nodes',()=>{
  const root=build(families,id),steps=stepsFor(id);assert.equal(steps.length,15);
  for(const step of steps){assert(find(root,step.path),'Missing path: '+step.path);assert(step.hardware.length);}
 });
 test(id+' controls and kernel layer',()=>{
  select(id);const header=platformHeader(families,'layers');
  for(const k of ['linux','windows','mac'])assert(header.includes('data-os="'+k+'"'));
  assert(header.includes('data-os="'+id+'" aria-pressed="true"'));
  assert.equal(getLayers().length,6);
  assert.match(getLayers()[3].title,id==='windows'?/Windows/:id==='mac'?/macOS/:/Linux/);
 });
}
test('Windows: separate program and data directories, no Unix path separators',()=>{
 const root=build(families,'windows');
 for(const path of ['C:\\Windows\\System32\\ntoskrnl.exe','C:\\Program Files\\Adhera\\aeon-core\\app.exe','C:\\ProgramData\\Adhera\\config\\policies.conf','C:\\Users\\Operador\\AppData\\Local'])assert(find(root,path),path);
 for(const s of stepsFor('windows'))assert(!s.path.includes('/'));
});
test('Mac includes native system, volumes, app support, launchd and unified memory',()=>{
 const root=build(families,'mac');
 for(const path of ['/System/Library/Frameworks','/Volumes/Disco Externo','/Library/LaunchDaemons/com.adhera.aeon.plist','/Library/Application Support/Adhera/services/aeon-core'])assert(find(root,path),path);
 for(const s of stepsFor('mac'))assert(!s.hardware.includes('VRAM')&&!s.hardware.includes('RAM'));
 assert(stepsFor('mac')[10].hardware.includes('Memória unificada'));
 select('mac');assert(getLayers()[4].chips.includes('Memória unificada'));assert.match(getLayers()[4].code,/Metal/);
});
