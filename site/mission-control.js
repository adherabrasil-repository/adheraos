/* ÆON Mission Control — local workflow prototype, not connected agents or server telemetry. */
(function(global){
"use strict";
const initialBrief={company:"Serra Mineral",sector:"Mineração",audience:"Empresas industriais e parceiros comerciais",objective:"Construir uma identidade visual confiável, contemporânea e coerente com a operação da empresa."};
const tasks=[
 {id:"orchestrator",agent:"ÆON Orchestrator",role:"Planejamento e delegação",deps:[],artifact:"Briefing estruturado",hardware:"CPU / RAM · coordenação",workspace:"orchestrator"},
 {id:"branding",agent:"ÆON Branding",role:"Estratégia e posicionamento",deps:["orchestrator"],artifact:"Direção de marca",hardware:"CPU / RAM · modelo via Core (futuro)",workspace:"branding"},
 {id:"design",agent:"ÆON Design",role:"Sistema visual",deps:["branding"],artifact:"Especificação visual",hardware:"CPU / RAM · ferramentas visuais (futuro)",workspace:"design"},
 {id:"copy",agent:"ÆON Copy",role:"Identidade verbal",deps:["branding"],artifact:"Guia de linguagem",hardware:"CPU / RAM · modelo via Core (futuro)",workspace:"copy"},
 {id:"audiovisual",agent:"ÆON Audiovisual",role:"Direção de imagem e vídeo",deps:["design","copy"],artifact:"Storyboard e direção audiovisual",hardware:"GPU / VRAM · renderização (futuro)",workspace:"audiovisual"},
 {id:"review",agent:"Revisão humana",role:"Consistência e aprovação",deps:["audiovisual"],artifact:"Registro de aprovação",hardware:"Decisão do operador",workspace:"review"},
 {id:"delivery",agent:"ÆON Orchestrator",role:"Consolidação da entrega",deps:["review"],artifact:"Pacote de identidade",hardware:"CPU / RAM · SSD (futuro)",workspace:"delivery"}
];
const labels={waiting:"Aguardando",running:"Em execução",done:"Concluído",review:"Em revisão"};
const byId=id=>tasks.find(t=>t.id===id);
const clean=s=>String(s??"").trim();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
function normalizeBrief(brief){
 return Object.fromEntries(Object.keys(initialBrief).map(k=>[k,clean(brief[k]).slice(0,k==="objective"?500:120)]));
}
function createRun(brief=initialBrief,clock=()=>new Date().toISOString()){
 const b=normalizeBrief(brief);
 if(Object.values(b).some(v=>!v))throw Error("Preencha o briefing completo.");
 let state={brief:b,version:1,phase:"idle",states:Object.fromEntries(tasks.map(t=>[t.id,"waiting"])),outputs:{},events:[],feedback:[]};
 const log=(actor,message,task=null)=>state.events.push({time:clock(),actor,message,task,version:state.version});
 const ready=t=>state.states[t.id]==="waiting"&&t.deps.every(d=>state.states[d]==="done");
 function artifact(id){
  const b=state.brief, f=state.feedback.at(-1),revision=f?" · Revisão solicitada: "+f:"";
  const upstream=byId(id).deps.map(d=>({task:d,artifact:state.outputs[d]?.title}));
  const title=byId(id).artifact;
  const body={
   orchestrator:[["Empresa",b.company+" · "+b.sector],["Público",b.audience],["Objetivo",b.objective],["Plano","Branding → Design e Copy em paralelo → Audiovisual → revisão → entrega."],["Restrições","Aprovação humana; verificar direitos das referências; nenhum envio ou publicação automática."]],
   branding:[["Posicionamento proposto",b.company+" — clareza, confiança e diferenciação no setor de "+b.sector+"."],["Público prioritário",b.audience],["Atributos a validar","Confiabilidade · precisão · consistência"],["Direção estratégica",b.objective+revision],["Pendências","Validar concorrentes, percepção do público e disponibilidade da marca."]],
   design:[["Direção recebida",state.outputs.branding?.sections[0][1]||""],["Sistema visual proposto","Composição limpa; contraste verificável; símbolo, assinatura, tipografia e paleta a desenvolver."],["Entregáveis","Logo principal, versões reduzidas e monocromáticas; paleta; tipografia; grid; aplicações; manual."],["Verificação","Legibilidade em tamanhos pequenos, contraste, versões e originalidade."],["Status","Especificação textual de demonstração; não contém logotipo ou arquivos gráficos finais."]],
   copy:[["Mensagem central","Apresentar "+b.company+" ao público definido com clareza e confiança."],["Tom de voz","Direto, preciso, profissional; sem promessas não verificadas."],["Linha de trabalho","Proposta de valor, slogan exploratório, manifesto curto, textos de apresentação e regras de linguagem."],["Alinhamento",state.outputs.branding?.sections[3][1]||""],["Status","Rascunho a revisar; não é copy final aprovada."]],
   audiovisual:[["Direção visual",state.outputs.design?.sections[1][1]||""],["Direção narrativa",state.outputs.copy?.sections[0][1]||""],["Storyboard","01 · Contexto da operação → 02 · Pessoas e processo → 03 · Solução e identidade → 04 · Assinatura de marca."],["Entregáveis propostos","Guia de fotografia, roteiro, plano de cenas, referências e peças de lançamento."],["Status","Pré-produção textual; não gerou imagens, vídeo ou áudio."]],
   review:[["Decisão","Aprovação humana do roteiro e dos rascunhos demonstrativos."],["Escopo",b.company+" · versão "+state.version],["Observação","A aprovação não certifica ativos gráficos, direitos, resultados comerciais ou produção final."]],
   delivery:[["Cliente",b.company],["Pacote","Briefing, direção de marca, design, copy, direção audiovisual e registro de revisão."],["Versão",String(state.version)],["Próximos passos","Produzir ativos reais com especialistas e ferramentas autorizadas, validar com o cliente e só então publicar."]]
  }[id];
  return {title,version:state.version,upstream,sections:body};
 }
 function dispatch(){
  for(const t of tasks){
   if(!ready(t))continue;
   if(t.id==="review"){state.states[t.id]="review";state.phase="review";log("ÆON Orchestrator","Encaminhou o conjunto de rascunhos para aprovação humana.",t.id);return}
   state.states[t.id]="running";log("ÆON Orchestrator","Delegou "+t.artifact+" a "+t.agent+".",t.id);
  }
  if(state.states.delivery==="done"){state.phase="complete";log("ÆON Orchestrator","Pacote demonstrativo consolidado.", "delivery")}
 }
 function step(){
  if(state.phase==="review"||state.phase==="complete")return false;
  if(state.phase==="idle"){state.phase="running";log("ÆON Orchestrator","Operação de identidade visual iniciada.");dispatch();return true}
  const running=tasks.filter(t=>state.states[t.id]==="running");
  for(const t of running){state.outputs[t.id]=artifact(t.id);state.states[t.id]="done";log(t.agent,"Registrou "+t.artifact+" (rascunho local).",t.id)}
  dispatch();return !!running.length;
 }
 function approve(){
  if(state.phase!=="review")return false;
  state.outputs.review=artifact("review");state.states.review="done";state.phase="running";log("Operador","Aprovou a versão demonstrativa.","review");dispatch();return true;
 }
 function revise(reason){
  reason=clean(reason).slice(0,500);
  if(state.phase!=="review"||!reason)return false;
  log("Operador","Solicitou ajustes: "+reason,"review");state.feedback.push(reason);state.version++;
  for(const t of tasks){if(t.id!=="orchestrator"){state.states[t.id]="waiting";delete state.outputs[t.id]}}
  state.phase="running";dispatch();return true;
 }
 return {state,step,approve,revise};
}

let draft={...initialBrief},run=createRun(draft),selected="orchestrator",auto=false,timer=null,active=null,layout=null,feedback="",notice="";
const snapshot=()=>run.state;
function stopTimer(){clearTimeout(timer);timer=null;auto=false}
function stop(){stopTimer();active=null;layout=null}
function schedule(){
 clearTimeout(timer);timer=null;
 if(!auto||snapshot().phase!=="running"){auto=false;return}
 timer=setTimeout(()=>{timer=null;advance();schedule();refresh()},1250);
}
function advance(){
 run.step();
 const s=snapshot();selected=s.phase==="review"?"review":s.phase==="complete"?"delivery":tasks.find(t=>s.states[t.id]==="running")?.id||selected;
 if(s.phase!=="running")stopTimer();
}
function markup(){return '<div class="mapport"><div class="map mcCanvas"></div></div>'}
const desktop={W:900,H:318,w:156,h:79,coords:{orchestrator:[8,116],branding:[190,116],design:[372,40],copy:[372,192],audiovisual:[554,116],review:[736,66],delivery:[736,204]}};
const mobile={W:338,H:570,w:146,h:73,coords:{orchestrator:[96,5],branding:[96,99],design:[5,193],copy:[187,193],audiovisual:[96,290],review:[96,384],delivery:[96,489]}};
function graphMarkup(m){
 const g=m?mobile:desktop,s=snapshot();
 function point(id){const [x,y]=g.coords[id];return{x,y,cx:x+g.w/2,cy:y+g.h/2}}
 function route(a,b){
  const A=point(a),B=point(b);
  if(m||a==="review"){const mid=(A.y+g.h+B.y)/2;return 'M'+A.cx+' '+(A.y+g.h)+'V'+mid+'H'+B.cx+'V'+B.y}
  const mid=(A.x+g.w+B.x)/2;return 'M'+(A.x+g.w)+' '+A.cy+'H'+mid+'V'+B.cy+'H'+B.x;
 }
 const edges=tasks.flatMap(t=>t.deps.map(d=>{
  const path=route(d,t.id),live=s.states[d]==="done"&&["running","review"].includes(s.states[t.id]),done=s.states[t.id]==="done";
  return '<path class="mcWire '+(live?"live":done?"done":"")+'" d="'+path+'" marker-end="url(#mcArrow)"/>'+(live?'<path class="mcPulse" pathLength="100" d="'+path+'"/>':"");
 })).join("");
 return '<svg class="mcWires" viewBox="0 0 '+g.W+' '+g.H+'" aria-hidden="true"><defs><marker id="mcArrow" viewBox="0 0 10 10" markerWidth="7" markerHeight="7" refX="9" refY="5" orient="auto"><path d="M0 0L10 5L0 10L2.5 5Z" fill="currentColor"/></marker></defs>'+edges+'</svg>'+tasks.map(t=>{
  const [x,y]=g.coords[t.id],status=s.states[t.id];
  return '<button class="mcNode '+status+'" data-mc-node="'+t.id+'" aria-pressed="'+(selected===t.id)+'" aria-label="'+esc(t.agent+" · "+t.role+" · "+labels[status])+'" style="left:'+x/g.W*100+'%;top:'+y/g.H*100+'%;width:'+g.w/g.W*100+'%;height:'+g.h/g.H*100+'%"><span class="mcNodeStatus"><i></i>'+labels[status]+'</span><strong>'+esc(t.agent)+'</strong><small>'+esc(t.role)+'</small></button>';
 }).join("");
}
function setBriefDisabled(el,disabled){el.querySelectorAll(".mcBrief input,.mcBrief textarea").forEach(e=>e.disabled=disabled)}
function render(el,m,onLayout){
 active=el;layout=onLayout;el.classList.toggle("mcMobile",m);
 el.innerHTML='<header class="mcHeader"><div><small>ÆON MARKETING / MISSION CONTROL</small><h1>Identidade visual</h1><p>Orquestração de uma operação criativa · execução local demonstrativa</p></div><div class="mcMetrics"></div></header>'+
 '<div class="mcBrief"><label>Empresa<input data-mc-brief="company" maxlength="120" value="'+esc(draft.company)+'"></label><label>Setor<input data-mc-brief="sector" maxlength="120" value="'+esc(draft.sector)+'"></label><label>Público<input data-mc-brief="audience" maxlength="120" value="'+esc(draft.audience)+'"></label><label class="mcObjective">Objetivo<textarea rows="2" data-mc-brief="objective" maxlength="500">'+esc(draft.objective)+'</textarea></label></div>'+
 '<div class="mcBody"><section class="mcGraph"><div class="mcSectionHead"><h2>Fluxo de delegação</h2><span><i class="mcLegendDot"></i> Em execução</span></div><div class="mcStage" style="aspect-ratio:'+(m?mobile.W+"/"+mobile.H:desktop.W+"/"+desktop.H)+'"></div><div class="mcControls"><button class="mcPrimary" data-mc="play"></button><button data-mc="step">Avançar etapa</button><button data-mc="reset">Nova missão</button><button data-mc="export" hidden>Baixar pacote ↓</button></div><p class="mcNotice" role="status"></p></section><aside class="mcDetail" aria-label="Detalhes do agente"></aside></div>'+
 '<section class="mcJournal"><div class="mcSectionHead"><h2>Registro da missão</h2><span class="mcEventCount"></span></div><ol class="mcEvents"></ol></section>';
 el.oninput=e=>{
  if(e.target.dataset.mcBrief){draft[e.target.dataset.mcBrief]=e.target.value;notice="";el.querySelector(".mcNotice").textContent=""}
  if(e.target.matches("[data-mc-feedback]"))feedback=e.target.value;
 };
 el.onclick=e=>{
  const node=e.target.closest("[data-mc-node]");if(node){selected=node.dataset.mcNode;refresh();el.querySelector('[data-mc-node="'+selected+'"]')?.focus({preventScroll:true});return}
  const b=e.target.closest("[data-mc]");if(!b)return;
  const a=b.dataset.mc;
  if(a==="reset"){stopTimer();run=createRun(initialBrief);draft={...initialBrief};selected="orchestrator";feedback="";notice="";render(el,m,onLayout);return}
  if(a==="export"){if(snapshot().phase!=="complete")return;const blob=new Blob([JSON.stringify({mode:"local-workflow-demo",...snapshot()},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="aeon-identidade-visual.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);return}
  if(a==="approve"){if(run.approve()){selected="delivery";feedback="";notice="";auto=true;schedule()}refresh();return}
  if(a==="revise"){if(run.revise(feedback)){selected="branding";feedback="";notice="";auto=true;schedule()}else notice="Descreva os ajustes antes de solicitar revisão.";refresh();return}
  if(a==="play"&&auto){stopTimer();refresh();return}
  if(snapshot().phase==="idle"){
   try{run=createRun(draft)}catch(err){notice=err.message;refresh();return}
  }
  notice="";
  if(a==="step"){stopTimer();advance()}
  else if(a==="play"){auto=true;if(snapshot().phase==="idle")advance();if(snapshot().phase==="running"){auto=true;schedule()}}
  refresh();
 };
 refresh();
 return {width:m?362:1330};
}
function refresh(){
 const el=active;if(!el?.isConnected)return;
 const s=snapshot(),m=el.classList.contains("mcMobile"),done=tasks.filter(t=>s.states[t.id]==="done").length,running=tasks.filter(t=>s.states[t.id]==="running").length;
 el.querySelector(".mcMetrics").innerHTML='<div><small>Tarefas</small><strong>'+done+' / '+tasks.length+'</strong></div><div><small>Em execução</small><strong>'+running+'</strong></div><div><small>Versão</small><strong>'+String(s.version).padStart(2,"0")+'</strong></div>';
 setBriefDisabled(el,s.phase!=="idle");
 el.querySelector(".mcStage").innerHTML=graphMarkup(m);
 const play=el.querySelector('[data-mc="play"]'),step=el.querySelector('[data-mc="step"]');
 play.textContent=auto?"Ⅱ Pausar":s.phase==="idle"?"▶ Iniciar missão":"▶ Continuar";
 play.disabled=step.disabled=s.phase==="review"||s.phase==="complete";
 el.querySelector('[data-mc="export"]').hidden=s.phase!=="complete";
 el.querySelector(".mcNotice").textContent=notice||(s.phase==="review"?"Aguardando sua decisão. Selecione Revisão humana para aprovar ou solicitar ajustes.":s.phase==="complete"?"Missão concluída. Baixe o registro e os rascunhos textuais.":"Ambientes lógicos isolados · sem chamadas a modelos ou publicação externa.");
 const task=byId(selected),output=s.outputs[selected],status=s.states[selected];
 el.querySelector(".mcDetail").innerHTML='<div class="mcDetailTitle"><div><small>'+esc(labels[status])+'</small><h2>'+esc(task.agent)+'</h2></div><span class="mcDetailVersion">v'+s.version+'</span></div><p>'+esc(task.role)+'</p><dl><dt>Recebe de</dt><dd>'+esc(task.deps.length?task.deps.map(d=>byId(d).agent).join(" + "):"Briefing do operador")+'</dd><dt>Responsável pela entrega</dt><dd>'+esc(task.artifact)+'</dd><dt>Ambiente previsto</dt><dd><code>marketing/'+esc(task.workspace)+'/</code><br>'+esc(task.hardware)+'</dd></dl>'+
 (output?'<div class="mcArtifact"><h3>'+esc(output.title)+'</h3>'+output.sections.map(([k,v])=>'<p><b>'+esc(k)+'</b><br>'+esc(v)+'</p>').join("")+'</div>':'<p class="mcPending">'+(status==="running"?"Gerando rascunho a partir das dependências.":status==="review"?"Confira os rascunhos de todos os especialistas antes de decidir.":"O artefato será exibido após a execução.")+'</p>')+
 (selected==="review"&&s.phase==="review"?'<div class="mcReview"><label>Ajustes solicitados<textarea maxlength="500" rows="2" data-mc-feedback placeholder="Ex.: reforçar o posicionamento técnico">'+esc(feedback)+'</textarea></label><div><button class="mcPrimary" data-mc="approve">Aprovar versão</button><button data-mc="revise">Solicitar ajustes</button></div></div>':"");
 el.querySelector(".mcEventCount").textContent=s.events.length+" eventos · sessão local";
 el.querySelector(".mcEvents").innerHTML=s.events.length?s.events.slice(-5).reverse().map(e=>'<li><time>'+esc(new Date(e.time).toLocaleTimeString("pt-BR",{hour12:false}))+'</time><strong>'+esc(e.actor)+'</strong><span>'+esc(e.message)+'</span></li>').join(""):'<li class="mcEmpty">Nenhuma tarefa delegada. Inicie a missão para acompanhar a execução.</li>';
 layout?.();
}
const api={markup,render,stop,createRun,tasks,initialBrief};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else global.AdheraMissionControl=api;
})(typeof window==="undefined"?globalThis:window);
