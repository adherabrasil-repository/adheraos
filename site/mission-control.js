/* ÆON Mission Control — local workflow prototype, not connected agents or server telemetry. */
(function(global){
"use strict";
const initialBrief={company:"Serra Mineral",sector:"Mineração",audience:"B2B · empresas industriais e parceiros comerciais",objective:"Construir uma identidade visual B2B que transmita confiança, solidez operacional e profissionalismo."};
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
const clean=s=>String(s??"").trim();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const clone=x=>JSON.parse(JSON.stringify(x));
const money=cents=>(Number(cents||0)/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const planData={
 identity:{label:"Identidade visual",description:"Estratégia, sistema visual, linguagem e direção audiovisual.",objective:initialBrief.objective,plan:"Branding → Design e Copy em paralelo → Audiovisual → revisão → entrega.",rates:[10,30,150,20,300,0,10],roles:{}},
 campaign:{label:"Campanha de marketing",description:"Posicionamento da campanha, mensagem, criativos e roteiro.",objective:"Planejar uma campanha para gerar oportunidades comerciais e apresentar a proposta de valor da empresa.",plan:"Branding → Copy → Design → Audiovisual → revisão → entrega.",rates:[10,25,100,35,250,0,10],roles:{branding:["Estratégia da campanha","Direção da campanha"],copy:["Mensagem e anúncios","Copy de campanha"],design:["Criação de peças","Especificação de criativos"],audiovisual:["Roteiro e formatos","Plano audiovisual da campanha"],delivery:["Consolidação da campanha","Pacote da campanha"]}},
 launch:{label:"Vídeo institucional",description:"Conceito, direção de arte, roteiro e plano de produção.",objective:"Apresentar a história, os valores e a proposta da empresa por meio de um vídeo institucional.",plan:"Branding → Design e Copy em paralelo → Audiovisual → revisão → entrega.",rates:[10,25,90,45,450,0,10],roles:{branding:["Conceito institucional","Conceito e posicionamento"],design:["Direção de arte","Guia de direção de arte"],copy:["Narrativa e locução","Roteiro institucional"],audiovisual:["Storyboard e produção","Plano de produção audiovisual"],delivery:["Consolidação do vídeo","Pacote de pré-produção"]}}
};
const toolProfiles={
 orchestrator:{local:["ÆON Runtime","Briefing local"],planned:["ÆON Core · inferência","Fila de execução no servidor"]},
 branding:{local:["ÆON Runtime","Rascunhador de estratégia"],planned:["ÆON Memory · pesquisa autorizada","Modelo de linguagem via ÆON Core"]},
 design:{local:["ÆON Runtime","Rascunhador de especificações"],planned:["Figma","Inkscape","Modelo de geração de imagens"]},
 copy:{local:["ÆON Runtime","Rascunhador de texto"],planned:["Modelo de linguagem via ÆON Core","ÆON Memory · guia da marca"]},
 audiovisual:{local:["ÆON Runtime","Rascunhador de storyboard"],planned:["FFmpeg","DaVinci Resolve","Modelo de geração de vídeo"]},
 review:{local:["Interface de aprovação"],planned:[]},
 delivery:{local:["ÆON Runtime","Consolidador JSON"],planned:["ÆON Vault · armazenamento protegido"]}
};
function getPlan(id="identity"){
 const p=planData[id];if(!p)throw Error("Orquestração não encontrada.");
 return {id,...p,tasks:tasks.map((t,i)=>{
  const r=p.roles[t.id];
  return {...t,role:r?.[0]||t.role,artifact:r?.[1]||t.artifact,deps:id==="campaign"&&t.id==="design"?["copy"]:[...t.deps],rate:p.rates[i],tools:toolProfiles[t.id]};
 })};
}
function normalizeBrief(brief){
 return Object.fromEntries(Object.keys(initialBrief).map(k=>[k,clean(brief[k]).slice(0,k==="objective"?500:120)]));
}
function createRun(brief=initialBrief,clock=()=>new Date().toISOString(),template="identity",rates={}){
 const b=normalizeBrief(brief);
 if(Object.values(b).some(v=>!v))throw Error("Preencha o briefing completo.");
 const plan=getPlan(template),ts=plan.tasks,byId=id=>ts.find(t=>t.id===id);
 const state={template,brief:b,version:1,phase:"idle",states:Object.fromEntries(ts.map(t=>[t.id,"waiting"])),outputs:{},events:[],feedback:[],messages:[],traces:[],toolUses:[],ledger:[],rates:Object.fromEntries(ts.map(t=>[t.id,t.id==="review"?0:validRate(rates[t.id],t.rate)]))};
 const log=(actor,message,task=null)=>state.events.push({time:clock(),actor,message,task,version:state.version});
 const trace=(task,kind,message)=>state.traces.push({time:clock(),task,kind,message,version:state.version});
 const ready=t=>state.states[t.id]==="waiting"&&t.deps.every(d=>state.states[d]==="done");
 const actor=id=>byId(id)?.agent||"Operador";
 function send(from,to,kind,title,payload){
  const msg={id:state.messages.length+1,time:clock(),version:state.version,from,to,kind,title,payload:clone(payload)};
  state.messages.push(msg);
  if(byId(from))trace(from,"send","→ "+actor(to)+" / "+title+" · #"+msg.id);
  if(byId(to))trace(to,"receive","← "+actor(from)+" / "+title+" · #"+msg.id);
 }
 function tool(task,name){state.toolUses.push({time:clock(),task,name,version:state.version});trace(task,"tool","[local] "+name)}
 function validRate(value,fallback){return typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(1000000,Math.round(value))):fallback}
 function setRate(id,value){if(state.phase!=="idle"||!byId(id)||id==="review")return false;state.rates[id]=validRate(value,state.rates[id]);return true}
 function totals(){
  const incurred=state.ledger.reduce((sum,e)=>sum+e.cents,0);
  const remaining=ts.filter(t=>state.states[t.id]!=="done").reduce((sum,t)=>sum+state.rates[t.id],0);
  const individual=ts.map(t=>({task:t.id,agent:t.agent,role:t.role,rate:state.rates[t.id],attempts:state.ledger.filter(e=>e.task===t.id).length,cents:state.ledger.filter(e=>e.task===t.id).reduce((sum,e)=>sum+e.cents,0)}));
  const agents=Object.values(individual.reduce((map,t)=>{const a=map[t.agent]??={agent:t.agent,cents:0,attempts:0};a.cents+=t.cents;a.attempts+=t.attempts;return map},{}));
  return {incurred,remaining,forecast:incurred+remaining,actualExternal:0,individual,agents};
 }
 function artifact(id){
  const b=state.brief, f=state.feedback.at(-1),revision=f?" · Revisão solicitada: "+f:"";
  const upstream=byId(id).deps.map(d=>({task:d,artifact:state.outputs[d]?.title}));
  const title=byId(id).artifact;
  let body={
   orchestrator:[["Empresa",b.company+" · "+b.sector],["Público",b.audience],["Objetivo",b.objective],["Plano",plan.plan],["Restrições","Aprovação humana; verificar direitos das referências; nenhum envio ou publicação automática."]],
   branding:[["Posicionamento proposto",b.company+" — clareza, confiança e diferenciação no setor de "+b.sector+"."],["Público prioritário",b.audience],["Atributos a validar","Confiabilidade · precisão · consistência"],["Direção estratégica",b.objective+revision],["Pendências","Validar concorrentes, percepção do público e disponibilidade da marca."]],
   design:[["Direção recebida",state.outputs.branding?.sections[0][1]||""],["Sistema visual proposto","Composição limpa; contraste verificável; símbolo, assinatura, tipografia e paleta a desenvolver."],["Entregáveis","Logo principal, versões reduzidas e monocromáticas; paleta; tipografia; grid; aplicações; manual."],["Verificação","Legibilidade em tamanhos pequenos, contraste, versões e originalidade."],["Status","Especificação textual de demonstração; não contém logotipo ou arquivos gráficos finais."]],
   copy:[["Mensagem central","Apresentar "+b.company+" ao público definido com clareza e confiança."],["Tom de voz","Direto, preciso, profissional; sem promessas não verificadas."],["Linha de trabalho","Proposta de valor, slogan exploratório, manifesto curto, textos de apresentação e regras de linguagem."],["Alinhamento",state.outputs.branding?.sections[3][1]||""],["Status","Rascunho a revisar; não é copy final aprovada."]],
   audiovisual:[["Direção visual",state.outputs.design?.sections[1][1]||""],["Direção narrativa",state.outputs.copy?.sections[0][1]||""],["Storyboard","01 · Contexto da operação → 02 · Pessoas e processo → 03 · Solução e identidade → 04 · Assinatura de marca."],["Entregáveis propostos","Guia de fotografia, roteiro, plano de cenas, referências e peças de lançamento."],["Status","Pré-produção textual; não gerou imagens, vídeo ou áudio."]],
   review:[["Decisão","Aprovação humana do roteiro e dos rascunhos demonstrativos."],["Escopo",b.company+" · versão "+state.version],["Observação","A aprovação não certifica ativos gráficos, direitos, resultados comerciais ou produção final."]],
   delivery:[["Cliente",b.company],["Pacote","Briefing, direção de marca, design, copy, direção audiovisual e registro de revisão."],["Versão",String(state.version)],["Próximos passos","Produzir ativos reais com especialistas e ferramentas autorizadas, validar com o cliente e só então publicar."]]
  }[id];

  if(template==="campaign"){
   const variants={
    branding:[["Objetivo da campanha",b.objective+revision],["Público",b.audience],["Posicionamento","Evidenciar a proposta de valor de "+b.company+" em "+b.sector+"."],["Indicadores a validar","Leads qualificados, alcance, conversão e custo por oportunidade."]],
    copy:[["Mensagem","Conheça a proposta de valor de "+b.company+"."],["Direção recebida",state.outputs.branding?.sections[0][1]||""],["Rascunhos","Headline, texto de anúncio e chamada para ação; validar alegações e oferta."],["CTA proposto","Solicitar diagnóstico"]],
    design:[["Mensagem recebida",state.outputs.copy?.sections[0][1]||""],["Peças","Feed, stories e banner; propor layouts, tipografia e variações A/B."],["Validação","Consistência de marca, contraste, formatos e direitos das referências."]],
    audiovisual:[["Direção visual",state.outputs.design?.sections[1][1]||""],["Narrativa",state.outputs.copy?.sections[0][1]||""],["Plano","Roteiro de 15–30 segundos, cortes verticais e versão para apresentação."],["Status","Pré-produção textual, sem mídia gerada."]],
    delivery:[["Cliente",b.company],["Pacote","Direção da campanha, copy, criativos especificados, roteiro e aprovação."],["Versão",String(state.version)]]
   };
   body=variants[id]||body;
  }
  if(template==="launch"){
   const variants={
    branding:[["Conceito",b.company+" · história, valores e propósito."],["Direção estratégica",b.objective+revision],["Público",b.audience],["Pendências","Confirmar fatos, depoimentos e direitos das imagens."]],
    copy:[["Narrativa","Apresentar "+b.company+" por sua história, operação e impacto."],["Roteiro","Abertura de contexto → história → pessoas e operação → propósito → assinatura."],["Locução","Rascunho a desenvolver com voz e linguagem da marca."]],
    design:[["Conceito recebido",state.outputs.branding?.sections[0][1]||""],["Direção de arte","Paleta, tipografia, enquadramentos, títulos e assinatura visual."],["Validação","Coerência com a marca e legibilidade."]],
    audiovisual:[["Direção visual",state.outputs.design?.sections[1][1]||""],["Roteiro recebido",state.outputs.copy?.sections[1][1]||""],["Plano de produção","Lista de cenas, fontes de vídeo autorizadas, locução, montagem e revisão."],["Status","Pré-produção textual, sem renderização ou áudio gerado."]],
    delivery:[["Cliente",b.company],["Pacote","Conceito, direção de arte, roteiro, plano de produção e aprovação."],["Versão",String(state.version)]]
   };
   body=variants[id]||body;
  }
  if(id==="review")body[0][1]="Aprovação humana dos rascunhos de "+plan.label.toLowerCase()+".";
  return {title,version:state.version,upstream,sections:body};
 }
 function dispatch(){
  for(const t of ts){
   if(!ready(t))continue;
   if(t.id==="orchestrator"){send("operator",t.id,"briefing","Briefing da missão",state.brief)}
   else{
    send("orchestrator",t.id,"delegation","Tarefa delegada",{task:t.artifact,objective:state.brief.objective,dependencies:t.deps,version:state.version,feedback:state.feedback.at(-1)||null});
    const deps=t.id==="review"?["branding","design","copy","audiovisual"]:t.deps;
    for(const d of deps)if(state.outputs[d])send(d,t.id,"artifact",state.outputs[d].title,state.outputs[d]);
   }
   if(t.id==="review"){state.states[t.id]="review";state.phase="review";trace(t.id,"wait","Aguardando aprovação explícita do operador.");log("ÆON Orchestrator","Encaminhou o conjunto de rascunhos para aprovação humana.",t.id);return}
   state.states[t.id]="running";
   trace(t.id,"start","runtime.start · "+t.role);
   trace(t.id,"workspace","Contexto lógico: marketing/"+template+"/"+t.workspace+"/");
   tool(t.id,"ÆON Runtime");
   log("ÆON Orchestrator","Delegou "+t.artifact+" a "+t.agent+".",t.id);
  }
  if(state.states.delivery==="done"){state.phase="complete";send("delivery","operator","delivery","Pacote consolidado",{template,version:state.version,artifacts:Object.values(state.outputs),estimatedCostCents:totals().incurred});log("ÆON Orchestrator","Pacote demonstrativo consolidado.","delivery")}
 }
 function step(){
  if(state.phase==="review"||state.phase==="complete")return false;
  if(state.phase==="idle"){state.phase="running";log("ÆON Orchestrator","Operação de "+plan.label.toLowerCase()+" iniciada.");dispatch();return true}
  const running=ts.filter(t=>state.states[t.id]==="running");
  for(const t of running){
   tool(t.id,t.tools.local[1]||t.tools.local[0]);
   state.outputs[t.id]=artifact(t.id);state.states[t.id]="done";
   state.ledger.push({time:clock(),task:t.id,agent:t.agent,version:state.version,cents:state.rates[t.id],actualExternal:0});
   trace(t.id,"complete","✓ "+t.artifact+" · rascunho local registrado.");
   trace(t.id,"cost","Estimativa contabilizada: "+money(state.rates[t.id])+" · API externa: R$ 0,00.");
   log(t.agent,"Registrou "+t.artifact+" (rascunho local).",t.id);
  }
  dispatch();return !!running.length;
 }
 function approve(){
  if(state.phase!=="review")return false;
  tool("review","Interface de aprovação");state.outputs.review=artifact("review");state.states.review="done";state.phase="running";
  trace("review","complete","✓ Aprovado pelo operador.");
  log("Operador","Aprovou a versão demonstrativa.","review");dispatch();return true;
 }
 function revise(reason){
  reason=clean(reason).slice(0,500);
  if(state.phase!=="review"||!reason)return false;
  tool("review","Interface de aprovação");
  trace("review","revision","Ajustes solicitados pelo operador: "+reason);
  send("review","orchestrator","feedback","Solicitação de revisão",{reason,version:state.version});
  log("Operador","Solicitou ajustes: "+reason,"review");state.feedback.push(reason);state.version++;
  for(const t of ts){if(t.id!=="orchestrator"){state.states[t.id]="waiting";delete state.outputs[t.id]}}
  state.phase="running";dispatch();return true;
 }
 return {state,step,approve,revise,totals,setRate,plan};
}
let template="identity",draft={...initialBrief},run=createRun(draft),selected="orchestrator",tab="terminal",follow=true,auto=false,timer=null,active=null,layout=null,feedback="",notice="",dialog=null;
let expandedMessages=new Set();
const snapshot=()=>run.state;
const plan=()=>run.plan, currentTasks=()=>plan().tasks, byId=id=>currentTasks().find(t=>t.id===id);
const actor=id=>byId(id)?.agent||"Operador";
function stopTimer(){clearTimeout(timer);timer=null;auto=false}
function closeDialog(){if(dialog){const d=dialog;dialog=null;if(d.open)d.close();d.remove()}}
function stop(){stopTimer();closeDialog();active=null;layout=null}
function schedule(){
 clearTimeout(timer);timer=null;
 if(!auto||snapshot().phase!=="running"){auto=false;return}
 timer=setTimeout(()=>{timer=null;advance();schedule();refresh()},1550);
}
function followActive(){
 const s=snapshot();if(!follow)return;
 selected=s.phase==="review"?"review":s.phase==="complete"?"delivery":currentTasks().find(t=>s.states[t.id]==="running")?.id||selected;
 if(tab==="operation"&&!isOrchestration(selected))tab="terminal";
}
function advance(){run.step();followActive();if(snapshot().phase!=="running")stopTimer()}
function markup(){return '<div class="mapport"><div class="map mcCanvas"></div></div>'}
const desktop={W:820,H:290,w:176,h:87,coords:{orchestrator:[8,101],branding:[218,101],design:[428,25],copy:[428,177],audiovisual:[638,101]}};
const mobile={W:326,H:397,w:144,h:75,coords:{orchestrator:[91,7],branding:[91,109],design:[6,211],copy:[176,211],audiovisual:[91,313]}};
const orchestrationStages=[["orchestrator","Planejamento"],["review","Revisão"],["delivery","Entrega"]];
const isOrchestration=id=>orchestrationStages.some(([k])=>k===id);
function orchestrationTask(){const s=snapshot();return s.phase==="review"?"review":s.phase==="complete"||s.states.delivery==="running"?"delivery":"orchestrator"}
function graphMarkup(m){
 const g=m?mobile:desktop,s=snapshot(),visible=currentTasks().filter(t=>g.coords[t.id]);
 function point(id){const [x,y]=g.coords[id];return{x,y,cx:x+g.w/2,cy:y+g.h/2}}
 function route(a,b){
  const A=point(a),B=point(b);
  if(a==="copy"&&b==="design")return m?'M'+A.x+' '+A.cy+'H'+(B.x+g.w):'M'+A.cx+' '+A.y+'V'+(B.y+g.h);
  if(m||a==="review"){const mid=(A.y+g.h+B.y)/2;return 'M'+A.cx+' '+(A.y+g.h)+'V'+mid+'H'+B.cx+'V'+B.y}
  const mid=(A.x+g.w+B.x)/2;
  return 'M'+(A.x+g.w)+' '+A.cy+'H'+mid+'V'+B.cy+'H'+B.x;
 }
 const edges=visible.flatMap(t=>t.deps.filter(d=>g.coords[d]).map(d=>{
  const path=route(d,t.id),live=s.states[d]==="done"&&["running","review"].includes(s.states[t.id]),done=s.states[t.id]==="done";
  return '<path class="mcWire '+(live?"live":done?"done":"")+'" d="'+path+'" marker-end="url(#mcArrow)"/>'+(live?'<path class="mcPulse" pathLength="100" d="'+path+'"/>':"");
 })).join("");
 return '<svg class="mcWires" viewBox="0 0 '+g.W+' '+g.H+'" aria-hidden="true"><defs><marker id="mcArrow" viewBox="0 0 10 10" markerWidth="7" markerHeight="7" refX="9" refY="5" orient="auto"><path d="M0 0L10 5L0 10L2.5 5Z" fill="currentColor"/></marker></defs>'+edges+'</svg>'+visible.map(t=>{
  const [x,y]=g.coords[t.id],stage=t.id==="orchestrator"?orchestrationTask():t.id,status=s.states[stage],role=stage==="review"?"Aprovação humana":stage==="delivery"?"Consolidação da entrega":t.role;
  const pressed=t.id==="orchestrator"?isOrchestration(selected):selected===t.id;
  return '<button class="mcNode '+status+'" data-mc-node="'+t.id+'" aria-pressed="'+pressed+'" aria-label="'+esc(t.agent+" · "+role+" · "+labels[status])+'" style="left:'+x/g.W*100+'%;top:'+y/g.H*100+'%;width:'+g.w/g.W*100+'%;height:'+g.h/g.H*100+'%"><span class="mcNodeStatus"><i></i>'+labels[status]+'</span><strong>'+esc(t.agent)+'</strong><small>'+esc(role)+'</small></button>';
 }).join("");
}
function operationContent(){
 const s=snapshot(),disabled=s.phase!=="idle"?"disabled":"";
 return '<div class="mcOperation"><div class="mcSectionHead"><h3>Orquestrações recorrentes</h3></div><div class="mcPresetRail" role="group" aria-label="Fluxos recorrentes">'+Object.entries(planData).map(([id,p])=>'<button data-mc-template="'+id+'" aria-pressed="'+(id===template)+'" '+disabled+'>'+esc(p.label)+'</button>').join("")+'</div>'+
 '<div class="mcBriefEdit"><label>Empresa<input data-mc-brief="company" maxlength="120" value="'+esc(draft.company)+'" '+disabled+'></label><label>Setor<input data-mc-brief="sector" maxlength="120" value="'+esc(draft.sector)+'" '+disabled+'></label><label>Público<input data-mc-brief="audience" maxlength="120" value="'+esc(draft.audience)+'" '+disabled+'></label><label>Objetivo<textarea data-mc-brief="objective" rows="3" maxlength="500" '+disabled+'>'+esc(draft.objective)+'</textarea></label></div>'+
 '<div class="mcControls"><button class="mcPrimary" data-mc="play" '+(["review","complete"].includes(s.phase)?"disabled":"")+'>'+(auto?"Pausar":s.phase==="idle"?"Iniciar missão":"Continuar")+'</button><button data-mc="step" '+(["review","complete"].includes(s.phase)?"disabled":"")+'>Avançar etapa</button><button data-mc="reviewjump" '+(s.phase==="review"?"":"hidden")+'>Revisar missão</button><button data-mc="reset">Nova missão</button><button data-mc="export" '+(s.phase==="idle"?"hidden":"")+'>Baixar registro</button></div><p class="mcMicro" role="status">'+esc(notice||"Execução local de demonstração; nenhum aplicativo externo é acionado.")+'</p></div>';
}
function formatTime(v){return new Date(v).toLocaleTimeString("pt-BR",{hour12:false})}
function terminalContent(task){
 const trace=snapshot().traces.filter(e=>e.task===task.id);
 return '<div class="mcTerminal"><div class="mcTermHeader"><i></i><i></i><i></i><code>aeon://'+esc(template+'/'+task.workspace)+'</code><span>LOCAL</span></div><div class="mcTermBody" role="log" aria-label="Log de execução do agente"><div class="mcTermIntro">$ aeon status --agent '+esc(task.id)+'<br><span>ambiente de demonstração · sem shell remoto</span></div>'+
 (trace.length?trace.map(e=>'<div class="mcTermLine"><time>'+esc(formatTime(e.time))+'</time><span class="mcTermKind '+esc(e.kind)+'">'+esc(e.kind.toUpperCase())+'</span><span>'+esc(e.message)+'</span></div>').join(""):'<p class="mcTermEmpty">Aguardando o primeiro evento de execução.</p>')+
 '<div class="mcTermCursor">› <i></i></div></div></div><p class="mcMicro">Eventos emitidos pelo runtime local. Não é um terminal do servidor nem um registro do raciocínio privado do modelo.</p>';
}
function taskContent(task){
 const s=snapshot(),output=s.outputs[task.id],status=s.states[task.id];
 const attempts=s.ledger.filter(e=>e.task===task.id);
 return '<dl class="mcTaskFields"><dt>Estado da tarefa</dt><dd>'+esc(labels[status])+'</dd><dt>Recebe de</dt><dd>'+esc(task.deps.length?task.deps.map(actor).join(" + "):"Briefing do operador")+'</dd><dt>Entrega</dt><dd>'+esc(task.artifact)+'</dd><dt>Contexto lógico previsto</dt><dd><code>marketing/'+esc(template+'/'+task.workspace)+'/</code><br>'+esc(task.hardware)+'</dd><dt>Execuções contabilizadas</dt><dd>'+attempts.length+'</dd></dl>'+
 (output?'<div class="mcArtifact"><h3>'+esc(output.title)+'</h3>'+output.sections.map(([k,v])=>'<p><b>'+esc(k)+'</b><br>'+esc(v)+'</p>').join("")+'</div>':'<p class="mcPending">'+(status==="running"?"Preparando o rascunho.":status==="review"?"Confira os rascunhos dos especialistas antes de decidir.":"O artefato ficará disponível após a execução.")+'</p>');
}
function messageContent(task){
 const list=snapshot().messages.filter(m=>m.from===task.id||m.to===task.id);
 return '<div class="mcListHead"><span>'+list.filter(m=>m.to===task.id).length+' recebidas</span><span>'+list.filter(m=>m.from===task.id).length+' enviadas</span></div>'+
 (list.length?list.slice().reverse().map(m=>'<details class="mcMessage" data-mc-message="'+m.id+'" '+(expandedMessages.has(m.id)?"open":"")+'><summary><span class="mcMsgArrow">'+(m.from===task.id?"↗":"↙")+'</span><span><strong>'+esc(m.title)+'</strong><small>'+esc(actor(m.from))+' → '+esc(actor(m.to))+'</small></span><time>v'+m.version+' · '+esc(formatTime(m.time))+'</time></summary><pre>'+esc(JSON.stringify(m.payload,null,2))+'</pre></details>').join(""):'<p class="mcMicro">Ainda não houve mensagens. As delegações e os artefatos trocados aparecerão aqui com o conteúdo enviado.</p>');
}
function appsContent(task){
 const hits=snapshot().toolUses.filter(e=>e.task===task.id);
 return '<h3 class="mcSmallHeading">Ferramentas do protótipo</h3>'+task.tools.local.map(n=>{
  const count=hits.filter(h=>h.name===n).length;
  return '<div class="mcApp"><span><i class="'+(count?"used":"")+'"></i>'+esc(n)+'</span><small>'+(count?count+' acionamento(s)':'Disponível localmente')+'</small></div>';
 }).join("")+(task.tools.planned.length?'<h3 class="mcSmallHeading">Integrações previstas</h3>'+task.tools.planned.map(n=>'<div class="mcApp"><span><i></i>'+esc(n)+'</span><small>Não conectado</small></div>').join(""):"")+'<p class="mcMicro">Somente as ferramentas locais registram acionamentos. Os aplicativos externos são propostas de integração.</p>';
}
function costContent(task){
 const s=snapshot(),totals=run.totals(),row=totals.individual.find(t=>t.task===task.id),group=totals.agents.find(a=>a.agent===task.agent);
 return '<div class="mcCostTotals"><div><small>Etapa selecionada</small><strong>'+esc(money(row.cents))+'</strong></div><div><small>Agente (todas as etapas)</small><strong>'+esc(money(group.cents))+'</strong></div></div>'+
 '<div class="mcCostRate"><label>Estimativa por execução (R$)<input type="number" min="0" max="10000" step="0.01" data-mc-rate="'+task.id+'" value="'+(row.rate/100).toFixed(2)+'" '+(s.phase!=="idle"||task.id==="review"?"disabled":"")+'></label><span>'+row.attempts+' execução(ões)</span></div>'+
 '<h3 class="mcSmallHeading">Conjunto · '+esc(plan().label)+'</h3><div class="mcCostRows">'+totals.agents.map(a=>'<div><span>'+esc(a.agent)+'</span><strong>'+esc(money(a.cents))+'</strong></div>').join("")+'<div class="mcCostSum"><span>Total estimado contabilizado</span><strong>'+esc(money(totals.incurred))+'</strong></div><div><span>Estimativa total, com pendências</span><strong data-mc-forecast-detail>'+esc(money(totals.forecast))+'</strong></div><div><span>Chamadas externas / custo de API</span><strong>0 / R$ 0,00</strong></div></div>'+
 '<p class="mcMicro">Valores de exemplo, editáveis antes da missão; reexecuções entram no total. Não medem faturamento, eletricidade, GPU, tokens ou consumo de APIs.</p>';
}
function inspectorMarkup(expanded=false){
 const s=snapshot(),task=byId(selected),status=s.states[selected],msgs=s.messages.filter(m=>m.from===selected||m.to===selected).length;
 const items=[["terminal","Terminal"],["tasks","Tarefas"],["messages","Mensagens"+(msgs?" ("+msgs+")":"")],["apps","Apps"],["costs","Custos"]];
 if(isOrchestration(selected))items.push(["operation","Operação"]);
 const panel=({terminal:terminalContent,tasks:taskContent,messages:messageContent,apps:appsContent,costs:costContent,operation:operationContent})[tab](task);
 return '<div class="mcDetailTitle"><div><small>'+esc(labels[status])+' · V'+s.version+'</small><h2>'+esc(task.agent)+'</h2></div><div class="mcInspectActions"><button data-mc="follow" aria-pressed="'+follow+'" title="Acompanhar o agente ativo">'+(follow?"Seguindo":"Seguir")+'</button>'+(expanded?'<button data-mc="close" aria-label="Fechar terminal">×</button>':'<button data-mc="expand" aria-label="Ampliar terminal" title="Ampliar terminal">↗</button>')+'</div></div><p class="mcRole">'+esc(task.role)+'</p>'+(isOrchestration(selected)?'<div class="mcStageTabs" role="group" aria-label="Etapas da orquestração">'+orchestrationStages.map(([id,label])=>'<button data-mc-stage="'+id+'" aria-pressed="'+(selected===id)+'">'+label+'</button>').join("")+'</div>':"")+'<div class="mcTabs" role="group" aria-label="Informações do agente">'+items.map(([id,label])=>'<button data-mc-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+label+'</button>').join("")+'</div><div class="mcInspectPanel" data-mc-panel="'+tab+'">'+panel+'</div>'+
 (selected==="review"&&s.phase==="review"?'<div class="mcReview"><label>Ajustes solicitados<textarea maxlength="500" rows="2" data-mc-feedback placeholder="Ex.: reforçar o posicionamento técnico">'+esc(feedback)+'</textarea></label><div><button class="mcPrimary" data-mc="approve">Aprovar versão</button><button data-mc="revise">Solicitar ajustes</button></div><p class="mcMicro">Aprovação de rascunhos demonstrativos, não de produção real.</p></div>':"");
}
function refreshInspector(container,expanded=false,preserveFocus=true){
 if(!container)return;
 const term=container.querySelector(".mcTermBody"),old=term?.scrollTop||0,bottom=term?term.scrollHeight-term.clientHeight-old<24:true;
 const scroll=container.scrollTop;const focused=container.contains(global.document?.activeElement)?global.document.activeElement:null;
 // During a running mission only step events cause a refresh; never replace focused form controls.
 if(preserveFocus&&focused?.matches("[data-mc-feedback],[data-mc-rate],[data-mc-brief]"))return;
 container.innerHTML=inspectorMarkup(expanded);
 container.scrollTop=scroll;
 const next=container.querySelector(".mcTermBody");if(next)next.scrollTop=bottom?next.scrollHeight:old;
 if(focused&&preserveFocus){
  const target=focused.dataset.mcTab?container.querySelector('[data-mc-tab="'+focused.dataset.mcTab+'"]'):focused.dataset.mc?container.querySelector('[data-mc="'+focused.dataset.mc+'"]'):null;
  target?.focus({preventScroll:true});
 }
}
function openDialog(){
 if(dialog||!global.document)return;
 dialog=global.document.createElement("dialog");dialog.className="mcDialog";dialog.setAttribute("aria-label","Terminal do agente");
 dialog.innerHTML='<div class="mcDialogBody"></div>';
 dialog.addEventListener("click",handleClick);dialog.addEventListener("input",handleInput);dialog.addEventListener("change",handleChange);dialog.addEventListener("toggle",handleToggle,true);
 dialog.addEventListener("close",()=>{if(dialog&&!dialog.open)closeDialog()});
 global.document.body.append(dialog);refreshInspector(dialog.querySelector(".mcDialogBody"),true,false);dialog.showModal();const log=dialog.querySelector(".mcTermBody");if(log)log.scrollTop=log.scrollHeight;
}
function newRun(id=template,keepBrief=true){
 stopTimer();closeDialog();template=id;draft=keepBrief?{...draft,objective:planData[id].objective}:{...initialBrief,objective:planData[id].objective};
 run=createRun({...initialBrief,objective:planData[id].objective},undefined,id);selected="orchestrator";tab="terminal";follow=true;feedback="";notice="";expandedMessages=new Set();
}
function handleInput(e){
 if(e.target.dataset.mcBrief){draft[e.target.dataset.mcBrief]=e.target.value;notice="";syncBrief()}
 if(e.target.matches("[data-mc-feedback]"))feedback=e.target.value;
 if(e.target.matches("[data-mc-rate]")&&e.target.value!==""){
  const value=Number(e.target.value);
  if(Number.isFinite(value)&&run.setRate(e.target.dataset.mcRate,Math.round(value*100))){
   const forecast=money(run.totals().forecast);
   const container=e.target.closest(".mcDetail,.mcDialogBody");
   container?.querySelector("[data-mc-forecast-detail]")?.replaceChildren(forecast);
  }
 }
}
function handleChange(e){
 if(e.target.matches("[data-mc-rate]")){
  const id=e.target.dataset.mcRate;e.target.value=(snapshot().rates[id]/100).toFixed(2);
 }
}
function handleToggle(e){
 const id=Number(e.target.dataset?.mcMessage);if(id){if(e.target.open)expandedMessages.add(id);else expandedMessages.delete(id)}
}
function handleClick(e){
 const el=active;if(!el)return;
 const node=e.target.closest("[data-mc-node]");
 if(node){selected=node.dataset.mcNode==="orchestrator"?orchestrationTask():node.dataset.mcNode;tab=selected==="review"?"tasks":"terminal";follow=false;refresh(false);openDialog();return}
 const stage=e.target.closest("[data-mc-stage]");
 if(stage){selected=stage.dataset.mcStage;tab=selected==="review"?"tasks":"terminal";follow=false;refresh(false);return}
 const preset=e.target.closest("[data-mc-template]");
 if(preset){const id=preset.dataset.mcTemplate;if(snapshot().phase==="idle"&&id!==template&&planData[id]){const m=el.classList.contains("mcMobile"),fn=layout;newRun(id,true);tab="operation";render(el,m,fn);openDialog()}return}
 const tabButton=e.target.closest("[data-mc-tab]");
 if(tabButton){tab=tabButton.dataset.mcTab;refresh(false);const scope=dialog?.open?dialog:el;scope.querySelector('[data-mc-tab="'+tab+'"]')?.focus({preventScroll:true});return}
 const b=e.target.closest("[data-mc]");if(!b)return;
 const a=b.dataset.mc;
 if(a==="expand"){openDialog();return}
 if(a==="close"){closeDialog();return}
 if(a==="follow"){follow=!follow;followActive();refresh(false);return}
 if(a==="reviewjump"||a==="deliveryjump"){selected=a==="reviewjump"?"review":"delivery";follow=false;tab="tasks";refresh(false);openDialog();return}
 if(a==="reset"){
  if(snapshot().phase!=="idle"&&snapshot().phase!=="complete"&&global.confirm&&!global.confirm("Iniciar outra missão? O registro desta sessão será descartado."))return;
  const fn=layout,m=el.classList.contains("mcMobile");newRun(template,false);tab="operation";render(el,m,fn);openDialog();return
 }
 if(a==="export"){
  if(snapshot().phase==="idle")return;
  const blob=new Blob([JSON.stringify({mode:"local-workflow-demo",...snapshot(),costSummary:run.totals()},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="aeon-"+template+"-registro.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);return
 }
 if(a==="approve"){
  if(run.approve()){selected="delivery";tab="terminal";follow=true;feedback="";notice="";auto=true;schedule()}
  refresh(false);return
 }
 if(a==="revise"){
  if(run.revise(feedback)){selected="branding";tab="terminal";follow=true;feedback="";notice="";auto=true;schedule()}
  else{notice="Descreva os ajustes antes de solicitar revisão.";global.document?.querySelector(".mcDialog [data-mc-feedback]")?.focus()}
  refresh(false);return
 }
 if(a==="play"&&auto){stopTimer();refresh();return}
 if(snapshot().phase==="idle"){
  try{run=createRun(draft,undefined,template,snapshot().rates)}catch(err){notice=err.message;refresh();return}
 }
 notice="";
 if(a==="step"){stopTimer();advance()}
 else if(a==="play"){auto=true;if(snapshot().phase==="idle")advance();if(snapshot().phase==="running"){auto=true;schedule()}}
 refresh(false);
}
function render(el,m,onLayout){
 active=el;layout=onLayout;el.classList.toggle("mcMobile",m);
 el.innerHTML='<div class="mcWorkspace"><section class="mcGraphCard" aria-label="Agentes da operação"><div class="mcCardHeading"><h2>Agentes</h2><small>Simulação</small></div><div class="mcStage" style="aspect-ratio:'+(m?mobile.W+"/"+mobile.H:desktop.W+"/"+desktop.H)+'"></div></section>'+
 '<aside class="mcBriefCard" aria-label="Briefing da operação"><div class="mcCardHeading"><h2>Briefing</h2></div><div class="mcBriefContent"></div><div class="mcBriefFoot"><button class="mcLaunch" data-mc-main-action data-mc="play"></button><p class="mcBriefNotice" role="status" hidden></p></div></aside></div>';
 el.oninput=handleInput;el.onchange=handleChange;el.onclick=handleClick;
 if(!el._mcToggle){el.addEventListener("toggle",handleToggle,true);el._mcToggle=true}
 refresh(false);
 return {width:m?362:1180};
}
function syncBrief(){
 const el=active;if(!el?.isConnected)return;
 const s=snapshot(),b=s.phase==="idle"?draft:s.brief,body=el.querySelector(".mcBriefContent");
 if(body)body.innerHTML='<h3>'+esc(b.company)+'</h3><p class="mcSector">'+esc(b.sector)+'</p><div class="mcBriefObjective"><small>'+esc(plan().label)+'</small><p>'+esc(b.objective)+'</p></div><div class="mcBriefAudience"><small>Público</small><p>'+esc(b.audience)+'</p></div>';
}
function refresh(preserveFocus=true){
 const el=active;if(!el?.isConnected)return;
 const s=snapshot(),m=el.classList.contains("mcMobile");
 syncBrief();
 el.querySelector(".mcStage").innerHTML=graphMarkup(m);
 const play=el.querySelector("[data-mc-main-action]");
 play.dataset.mc=s.phase==="review"?"reviewjump":s.phase==="complete"?"deliveryjump":"play";
 play.textContent=auto?"Pausar missão":s.phase==="idle"?"Iniciar missão":s.phase==="review"?"Revisar missão":s.phase==="complete"?"Ver entrega":"Continuar missão";
 const msg=el.querySelector(".mcBriefNotice");msg.textContent=notice;msg.hidden=!notice;
 if(dialog?.open)refreshInspector(dialog.querySelector(".mcDialogBody"),true,preserveFocus);
 layout?.();
}
const api={markup,render,stop,createRun,tasks,initialBrief,getPlan,planData};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else global.AdheraMissionControl=api;
})(typeof window==="undefined"?globalThis:window);
