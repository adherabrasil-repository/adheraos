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
}
function advance(){run.step();followActive();if(snapshot().phase!=="running")stopTimer()}
function markup(){return '<div class="mapport"><div class="map mcCanvas"></div></div>'}
const desktop={W:900,H:318,w:156,h:79,coords:{orchestrator:[8,116],branding:[190,116],design:[372,40],copy:[372,192],audiovisual:[554,116],review:[736,66],delivery:[736,204]}};
const mobile={W:338,H:570,w:146,h:73,coords:{orchestrator:[96,5],branding:[96,99],design:[5,193],copy:[187,193],audiovisual:[96,290],review:[96,384],delivery:[96,489]}};
function graphMarkup(m){
 const g=m?mobile:desktop,s=snapshot();
 function point(id){const [x,y]=g.coords[id];return{x,y,cx:x+g.w/2,cy:y+g.h/2}}
 function route(a,b){
  const A=point(a),B=point(b);
  if(a==="copy"&&b==="design")return m?'M'+A.x+' '+A.cy+'H'+(B.x+g.w):'M'+A.cx+' '+A.y+'V'+(B.y+g.h);
  if(m||a==="review"){const mid=(A.y+g.h+B.y)/2;return 'M'+A.cx+' '+(A.y+g.h)+'V'+mid+'H'+B.cx+'V'+B.y}
  const mid=(A.x+g.w+B.x)/2;
  return 'M'+(A.x+g.w)+' '+A.cy+'H'+mid+'V'+B.cy+'H'+B.x;
 }
 const edges=currentTasks().flatMap(t=>t.deps.map(d=>{
  const path=route(d,t.id),live=s.states[d]==="done"&&["running","review"].includes(s.states[t.id]),done=s.states[t.id]==="done";
  return '<path class="mcWire '+(live?"live":done?"done":"")+'" d="'+path+'" marker-end="url(#mcArrow)"/>'+(live?'<path class="mcPulse" pathLength="100" d="'+path+'"/>':"");
 })).join("");
 const costs=run.totals().individual;
 return '<svg class="mcWires" viewBox="0 0 '+g.W+' '+g.H+'" aria-hidden="true"><defs><marker id="mcArrow" viewBox="0 0 10 10" markerWidth="7" markerHeight="7" refX="9" refY="5" orient="auto"><path d="M0 0L10 5L0 10L2.5 5Z" fill="currentColor"/></marker></defs>'+edges+'</svg>'+currentTasks().map(t=>{
  const [x,y]=g.coords[t.id],status=s.states[t.id],cost=costs.find(c=>c.task===t.id).cents;
  return '<button class="mcNode '+status+'" data-mc-node="'+t.id+'" aria-pressed="'+(selected===t.id)+'" aria-label="'+esc(t.agent+" · "+t.role+" · "+labels[status])+'" style="left:'+x/g.W*100+'%;top:'+y/g.H*100+'%;width:'+g.w/g.W*100+'%;height:'+g.h/g.H*100+'%"><span class="mcNodeStatus"><i></i>'+labels[status]+(t.id==="review"?"":'<span class="mcNodeCost" title="Custo simulado contabilizado">'+esc(money(cost))+'</span>')+'</span><strong>'+esc(t.agent)+'</strong><small>'+esc(t.role)+'</small></button>';
 }).join("");
}
function setBriefDisabled(el,disabled){el.querySelectorAll(".mcBrief input,.mcBrief textarea,.mcPresetRail button").forEach(e=>e.disabled=disabled)}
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
 const panel=({terminal:terminalContent,tasks:taskContent,messages:messageContent,apps:appsContent,costs:costContent})[tab](task);
 return '<div class="mcDetailTitle"><div><small>'+esc(labels[status])+' · V'+s.version+'</small><h2>'+esc(task.agent)+'</h2></div><div class="mcInspectActions"><button data-mc="follow" aria-pressed="'+follow+'" title="Acompanhar o agente ativo">'+(follow?"Seguindo":"Seguir")+'</button>'+(expanded?'<button data-mc="close" aria-label="Fechar terminal">×</button>':'<button data-mc="expand" aria-label="Ampliar terminal" title="Ampliar terminal">↗</button>')+'</div></div><p class="mcRole">'+esc(task.role)+'</p><div class="mcTabs" role="group" aria-label="Informações do agente">'+items.map(([id,label])=>'<button data-mc-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+label+'</button>').join("")+'</div><div class="mcInspectPanel" data-mc-panel="'+tab+'">'+panel+'</div>'+
 (selected==="review"&&s.phase==="review"?'<div class="mcReview"><label>Ajustes solicitados<textarea maxlength="500" rows="2" data-mc-feedback placeholder="Ex.: reforçar o posicionamento técnico">'+esc(feedback)+'</textarea></label><div><button class="mcPrimary" data-mc="approve">Aprovar versão</button><button data-mc="revise">Solicitar ajustes</button></div><p class="mcMicro">Aprovação de rascunhos demonstrativos, não de produção real.</p></div>':"");
}
function refreshInspector(container,expanded=false,preserveFocus=true){
 if(!container)return;
 const term=container.querySelector(".mcTermBody"),old=term?.scrollTop||0,bottom=term?term.scrollHeight-term.clientHeight-old<24:true;
 const scroll=container.scrollTop;const focused=container.contains(global.document?.activeElement)?global.document.activeElement:null;
 // During a running mission only step events cause a refresh; never replace focused form controls.
 if(preserveFocus&&focused?.matches("[data-mc-feedback],[data-mc-rate]"))return;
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
 if(e.target.dataset.mcBrief){draft[e.target.dataset.mcBrief]=e.target.value;notice="";active.querySelector(".mcNotice").textContent=""}
 if(e.target.matches("[data-mc-feedback]"))feedback=e.target.value;
 if(e.target.matches("[data-mc-rate]")&&e.target.value!==""){
  const value=Number(e.target.value);
  if(Number.isFinite(value)&&run.setRate(e.target.dataset.mcRate,Math.round(value*100))){
   const forecast=money(run.totals().forecast);
   active?.querySelector("[data-mc-forecast]")?.replaceChildren(forecast);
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
 if(node){selected=node.dataset.mcNode;tab="terminal";follow=false;refresh(false);if(el.classList.contains("mcMobile"))openDialog();else el.querySelector('[data-mc-node="'+selected+'"]')?.focus({preventScroll:true});return}
 const preset=e.target.closest("[data-mc-template]");
 if(preset){const id=preset.dataset.mcTemplate;if(snapshot().phase==="idle"&&id!==template&&planData[id]){const m=el.classList.contains("mcMobile"),fn=layout;newRun(id,true);render(el,m,fn)}return}
 const tabButton=e.target.closest("[data-mc-tab]");
 if(tabButton){tab=tabButton.dataset.mcTab;refresh(false);const scope=dialog?.open?dialog:el;scope.querySelector('[data-mc-tab="'+tab+'"]')?.focus({preventScroll:true});return}
 const b=e.target.closest("[data-mc]");if(!b)return;
 const a=b.dataset.mc;
 if(a==="expand"){openDialog();return}
 if(a==="close"){closeDialog();return}
 if(a==="follow"){follow=!follow;followActive();refresh(false);return}
 if(a==="reviewjump"){selected="review";follow=false;tab="tasks";refresh(false);if(el.classList.contains("mcMobile"))openDialog();return}
 if(a==="reset"){
  if(snapshot().phase!=="idle"&&snapshot().phase!=="complete"&&global.confirm&&!global.confirm("Iniciar outra missão? O registro desta sessão será descartado."))return;
  const fn=layout,m=el.classList.contains("mcMobile");newRun(template,false);render(el,m,fn);return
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
 el.innerHTML='<header class="mcHeader"><div><small>ÆON MARKETING / MISSION CONTROL</small><h1>'+esc(plan().label)+'</h1><p>Orquestração local demonstrativa · sem execução externa</p></div><div class="mcMetrics"></div></header>'+
 '<div class="mcPresets"><span>Fluxos fixados</span><div class="mcPresetRail" role="group" aria-label="Orquestrações recorrentes">'+Object.entries(planData).map(([id,p])=>'<button data-mc-template="'+id+'" aria-pressed="'+(id===template)+'" title="'+esc(p.description)+'"><span aria-hidden="true">◇</span> '+esc(p.label)+'</button>').join("")+'</div></div>'+
 '<div class="mcBrief"><label>Empresa<input data-mc-brief="company" maxlength="120" value="'+esc(draft.company)+'"></label><label>Setor<input data-mc-brief="sector" maxlength="120" value="'+esc(draft.sector)+'"></label><label>Público<input data-mc-brief="audience" maxlength="120" value="'+esc(draft.audience)+'"></label><label class="mcObjective">Objetivo<textarea rows="2" data-mc-brief="objective" maxlength="500">'+esc(draft.objective)+'</textarea></label></div>'+
 '<div class="mcBody"><section class="mcGraph"><div class="mcSectionHead"><h2>Fluxo de delegação</h2><span><i class="mcLegendDot"></i> Em execução</span></div><div class="mcStage" style="aspect-ratio:'+(m?mobile.W+"/"+mobile.H:desktop.W+"/"+desktop.H)+'"></div><div class="mcControls"><button class="mcPrimary" data-mc="play"></button><button data-mc="step">Avançar etapa</button><button data-mc="reviewjump" hidden>Ir à revisão ↗</button><button data-mc="reset">Nova missão</button><button data-mc="export" hidden>Baixar registro ↓</button></div><p class="mcNotice" role="status"></p></section><aside class="mcDetail" aria-label="Detalhes do agente"></aside></div>'+
 '<section class="mcJournal"><div class="mcSectionHead"><h2>Registro da missão</h2><span class="mcEventCount"></span></div><ol class="mcEvents"></ol></section>';
 el.oninput=handleInput;el.onchange=handleChange;el.onclick=handleClick;
 // toggle does not normally bubble on details; capture it once per canvas.
 if(!el._mcToggle){el.addEventListener("toggle",handleToggle,true);el._mcToggle=true}
 refresh(false);
 return {width:m?362:1330};
}
function refresh(preserveFocus=true){
 const el=active;if(!el?.isConnected)return;
 const s=snapshot(),m=el.classList.contains("mcMobile"),done=currentTasks().filter(t=>s.states[t.id]==="done").length,running=currentTasks().filter(t=>s.states[t.id]==="running").length,totals=run.totals();
 el.querySelector(".mcMetrics").innerHTML='<div><small>Tarefas</small><strong>'+done+' / '+tasks.length+'</strong></div><div><small>Ativas</small><strong>'+running+'</strong></div><div><small>Gasto estimado</small><strong>'+esc(money(totals.incurred))+'</strong></div><div><small>Previsão total</small><strong data-mc-forecast>'+esc(money(totals.forecast))+'</strong></div>';
 setBriefDisabled(el,s.phase!=="idle");
 el.querySelector(".mcStage").innerHTML=graphMarkup(m);
 const play=el.querySelector('[data-mc="play"]'),step=el.querySelector('[data-mc="step"]');
 play.textContent=auto?"Ⅱ Pausar":s.phase==="idle"?"▶ Iniciar missão":"▶ Continuar";
 play.disabled=step.disabled=s.phase==="review"||s.phase==="complete";
 el.querySelector('[data-mc="reviewjump"]').hidden=s.phase!=="review";
 el.querySelector('[data-mc="export"]').hidden=s.phase==="idle";
 el.querySelector(".mcNotice").textContent=notice||(s.phase==="review"?"Aguardando sua decisão. Abra a revisão para aprovar ou solicitar ajustes.":s.phase==="complete"?"Missão concluída. Baixe os eventos, artefatos, mensagens e custos simulados.":"Selecione um agente para inspecionar a execução. Valores em R$ são estimativas de exemplo.");
 refreshInspector(el.querySelector(".mcDetail"),false,preserveFocus);
 if(dialog?.open)refreshInspector(dialog.querySelector(".mcDialogBody"),true,preserveFocus);
 el.querySelector(".mcEventCount").textContent=s.events.length+" eventos · "+s.messages.length+" mensagens · v"+s.version;
 el.querySelector(".mcEvents").innerHTML=s.events.length?s.events.slice(-5).reverse().map(e=>'<li><time>'+esc(formatTime(e.time))+'</time><strong>'+esc(e.actor)+'</strong><span>'+esc(e.message)+'</span></li>').join(""):'<li class="mcEmpty">Nenhuma tarefa delegada. Inicie a missão para acompanhar a execução.</li>';
 layout?.();
}
const api={markup,render,stop,createRun,tasks,initialBrief,getPlan,planData};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else global.AdheraMissionControl=api;
})(typeof window==="undefined"?globalThis:window);
