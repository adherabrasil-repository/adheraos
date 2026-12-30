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
 for(const x of ['mission-control.css?v=1','mission-control.js?v=1','data-do="network:7"','missionMap=i===7','if(missionMap)return AdheraMissionControl.markup()','if(missionMap)return missionDraw(center)','const activeMap=missionMap?7','AdheraMissionControl.stop();','\'Servidor\',\'Mission Control\''])assert(p.includes(x),x);
});
