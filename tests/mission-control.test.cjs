const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const site=path.join(__dirname,"../site"),context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(site,"mission-control.js"),"utf8"),context);
const m=context.window.AdheraMissionControl,make=()=>m.createRun({company:"Empresa X",sector:"Energia",audience:"Operadoras",objective:"Fortalecer a marca"},()=>"2026-12-30T12:00:00Z");
function reachReview(r){for(let i=0;i<10&&r.state.phase!=="review";i++)r.step();assert.equal(r.state.phase,"review")}
test("briefing, brand, parallel design & copy, audiovisual, review, delivery",()=>{
 const r=make(),s=r.state;
 assert.equal(s.phase,"idle");assert(!r.approve());r.step();
 assert.equal(s.states.orchestrator,"running");assert.equal(s.states.branding,"waiting");
 r.step();assert.equal(s.states.branding,"running");r.step();
 assert.equal(s.states.design,"running");assert.equal(s.states.copy,"running");assert.equal(s.states.audiovisual,"waiting");
 r.step();assert.equal(s.states.audiovisual,"running");
 assert.equal(s.outputs.copy.sections[0][1],"Apresentar Empresa X ao público definido com clareza e confiança.");
 r.step();assert.equal(s.phase,"review");assert(!r.step());assert.equal(s.states.delivery,"waiting");
 assert(r.approve());assert.equal(s.states.delivery,"running");r.step();assert.equal(s.phase,"complete");
 assert.equal(Object.keys(s.outputs).length,7);assert(!r.step());
 assert(s.events.find(e=>e.actor==="Operador"&&e.task==="review"));
});
test("revision is blocked without feedback and invalidates downstream outputs",()=>{
 const r=make(),s=r.state;reachReview(r);const old=s.events.length;
 assert(!r.revise("  "));assert(r.revise("Tom técnico"));assert.equal(s.version,2);assert.equal(s.states.branding,"running");
 for(const id of ["design","copy","audiovisual","review","delivery"]){assert.equal(s.states[id],"waiting");assert.equal(s.outputs[id],undefined)}
 reachReview(r);assert(s.outputs.branding.sections[3][1].includes("Tom técnico"));assert(s.outputs.copy.sections[3][1].includes("Tom técnico"));
 assert(s.events.length>old);assert(r.approve());r.step();assert.equal(s.phase,"complete");
});
test("briefing validation and independent runs",()=>{
 assert.throws(()=>m.createRun({company:"",sector:"x",audience:"x",objective:"x"}),/briefing/);
 const a=make(),b=make();a.step();assert.equal(b.state.phase,"idle");assert.equal(b.state.events.length,0);
});
test("portal integration on desktop and mobile, without replacing existing routes",()=>{
 const p=fs.readFileSync(path.join(site,"portal.html"),"utf8");
 for(const x of ['mission-control.css?v=2','mission-control.js?v=2','data-do="network:7"','missionMap=i===7','if(missionMap)return AdheraMissionControl.markup()','if(missionMap)return missionDraw(center)','const activeMap=missionMap?7','AdheraMissionControl.stop();','\'Servidor\',\'Mission Control\''])assert(p.includes(x),x);
});

test("the recurring campaign actually executes copy before design and transmits its draft",()=>{
 const brief={...m.initialBrief,company:"Empresa de teste"};
 const r=m.createRun(brief,()=> "2026-12-30T12:00:00Z","campaign"),s=r.state;
 r.step();r.step();r.step();
 assert.equal(s.states.copy,"running");assert.equal(s.states.design,"waiting");
 r.step();assert.equal(s.states.copy,"done");assert.equal(s.states.design,"running");
 const transfer=s.messages.find(e=>e.from==="copy"&&e.to==="design"&&e.kind==="artifact");
 assert(transfer);assert.equal(transfer.payload.title,"Copy de campanha");
 assert.equal(transfer.payload.sections[0][1],"Conheça a proposta de valor de Empresa de teste.");
 reachReview(r);assert(s.outputs.audiovisual.title.includes("campanha"));assert.equal(s.states.delivery,"waiting");
});
test("fixed video preset has a different objective and output, and no external media tools run",()=>{
 const p=m.getPlan("launch"),r=m.createRun({...m.initialBrief,objective:p.objective},undefined,"launch");
 reachReview(r);assert.equal(r.state.outputs.audiovisual.title,"Plano de produção audiovisual");
 assert(r.state.outputs.audiovisual.sections[2][1].includes("cenas"));
 assert(r.state.toolUses.some(t=>t.name==="Rascunhador de storyboard"));
 assert(!r.state.toolUses.some(t=>["FFmpeg","DaVinci Resolve"].includes(t.name)));
 assert.equal(r.totals().actualExternal,0);
});
test("terminal traces and messages reflect actual task dispatch, with immutable versioned payloads",()=>{
 const r=make(),s=r.state;reachReview(r);
 const input=s.messages.find(e=>e.from==="operator"&&e.to==="orchestrator");
 assert.equal(input.payload.company,"Empresa X");
 const transfer=s.messages.find(e=>e.kind==="artifact"&&e.from==="branding"&&e.to==="design");
 assert(transfer);assert.equal(transfer.version,1);
 assert(s.traces.some(t=>t.task==="branding"&&t.kind==="send"));
 assert(s.traces.some(t=>t.task==="design"&&t.kind==="receive"));
 assert(s.traces.some(t=>t.task==="design"&&t.kind==="complete"));
 assert(s.messages.filter(e=>e.to==="review"&&e.kind==="artifact").length===4);
 assert(r.revise("Nova direção"));reachReview(r);
 assert(transfer.payload.sections[3][1].includes("Fortalecer"));
 assert(!transfer.payload.sections[3][1].includes("Nova direção"));
 const updated=s.messages.find(e=>e.version===2&&e.from==="branding"&&e.to==="design"&&e.kind==="artifact");
 assert(updated.payload.sections[3][1].includes("Nova direção"));
 assert(r.approve());r.step();
 assert(s.messages.some(e=>e.kind==="delivery"&&e.to==="operator"));
});
test("estimates are configurable in cents, counted once per execution and aggregated by agent across reviews",()=>{
 const r=make(),s=r.state;
 assert.equal(r.totals().forecast,520);assert.equal(r.totals().incurred,0);
 assert(r.setRate("design",200));assert.equal(r.totals().forecast,570);
 r.step();assert(!r.setRate("design",1));assert.equal(r.totals().incurred,0);
 reachReview(r);
 assert.equal(r.totals().incurred,560);assert.equal(s.ledger.length,5);
 const priorForecast=r.totals().forecast;
 assert(r.revise("revisar"));
 assert.equal(r.totals().incurred,560);assert.equal(r.totals().forecast,priorForecast+550);
 reachReview(r);assert(r.approve());r.step();
 const t=r.totals();assert.equal(t.incurred,1120);assert.equal(t.forecast,t.incurred);assert.equal(t.remaining,0);
 assert.equal(t.agents.find(a=>a.agent==="ÆON Design").cents,400);
 assert.equal(t.agents.find(a=>a.agent==="ÆON Orchestrator").cents,20);
 assert.equal(t.actualExternal,0);assert.equal(s.ledger.length,10);
});
test("terminal UI exposes actual trace, messages, tasks, integrations and cost inspector, with mobile dialog",()=>{
 const p=fs.readFileSync(path.join(site,"mission-control.js"),"utf8"),css=fs.readFileSync(path.join(site,"mission-control.css"),"utf8");
 for(const tab of ["terminal","tasks","messages","apps","costs"])assert(p.includes('["'+tab+'",'));
 for(const markup of ["mcTermBody","mcMessage","mcApp","mcCostRows","data-mc-template","openDialog()","data-mc-forecast"])assert(p.includes(markup));
 assert(p.includes("if(el.classList.contains(\"mcMobile\"))openDialog()"));assert(css.includes(".mcMobile .mcDetail{display:none}"));
});
