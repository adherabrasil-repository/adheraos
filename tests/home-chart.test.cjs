const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../site/portal.html','utf8');
test('chart palettes switch with the active theme and stay scoped to Home',()=>{
 assert(html.includes('#view[data-page=panel]{--home-chart-start:#7b3ec0'));
 assert(html.includes('body[data-theme=blue] #view[data-page=panel]{--home-chart-start:#4358b6'));
 assert(html.includes('body[data-theme=peach] #view[data-page=panel]{--home-chart-start:#657894'));
 assert(html.includes('#homeImpact .impactBars i{background:linear-gradient(to top,var(--home-chart-start)'));
 assert(!html.includes('.impactBars button:is(:hover,:focus-visible) i{opacity:1;background:#fff}'));
 assert(html.includes('#projectFocus .dial strong{color:#fff}'));
});
test('project gradient paints only the progress arc, preserving percentage and track',()=>{
 const code=html.slice(html.indexOf('function projectBlock(rows){'),html.indexOf('function impactBlock(){'));
 const c={errors:{},sampleProjects:[],focusProject:0,esc:x=>x,button:()=>'',homeDate:x=>x};
 const render=vm.runInNewContext(code+'\nprojectBlock',c);
 for(const pct of [0,45,75,100,null]){
  const markup=render([{i:0,name:'Projeto',pct,status:'Em execução'}]);
  assert(markup.includes('stroke="url(#homeProjectGradient)"'));
  assert(markup.includes('stroke="#ffffff26"'));
  assert(markup.includes('stroke-dasharray="'+(pct||0)+' 100"'));
  assert(markup.includes('<strong>'+(pct===null?'—':pct+'%')+'</strong>'));
  for(const x of ['Start','Mid','End'])assert(markup.includes('class="homeChart'+x+'"'));
 }
});

test('impact columns use equal width rectangular tracks with a shared baseline',()=>{
 assert(html.includes('grid-auto-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)'));
 assert(html.includes('position:absolute;bottom:0;left:0;width:100%;border-radius:0;box-shadow:none;transform:none'));
 assert(html.includes('#homeImpact .impactBars button:active{transform:none}'));
 const code=html.slice(html.indexOf('function impactBlock(){'),html.indexOf('function panel(){'));
 const ctx={period:0,impactMetric:0,impactData:[[[11200,15230,12800,21100,27100],[18,26,22,37,45]]]};
 const render=vm.runInNewContext(code+'\nimpactBlock',ctx);
 const markup=render();
 assert.equal((markup.match(/class="impactTrack"/g)||[]).length,5);
 assert.equal((markup.match(/height:100%/g)||[]).length,1);
 assert(markup.includes('aria-label="Dias 1–6 · R$'));
});
