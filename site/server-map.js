(() => {
"use strict";
const folder=(name,desc,children=[],kind="directory",compute="SSD · sistema de arquivos")=>({name,desc,children,kind,compute});
const file=(name,desc,compute)=>folder(name,desc,[],"file",compute);
const service=(name,desc,compute)=>folder(name,desc,[file("service.conf","Configuração de exemplo: permissões, limites e dependências. Arquivo ilustrativo, não contém segredos."),file("app","Executável ou ponto de entrada do serviço. Salvo em disco e carregado na RAM para execução.","SSD → RAM → CPU")],"service",compute);
function build(families){
 const central=families[0].items.map(a=>{
  const id=a[0]==="ÆON"?"aeon":a[0].replace("ÆON ","aeon-").toLowerCase();
  const hw=({"aeon-core":"CPU/RAM · GPU/VRAM local ou API autorizada","aeon-memory":"CPU/RAM · SSD · índice vetorial","aeon-orchestrator":"CPU/RAM · distribui tarefas","aeon-compute":"CPU/RAM · monitora recursos","aeon-lab":"CPU/GPU · avaliação e treinamento","aeon-vault":"SSD · CPU/RAM · controle de acesso"})[id]||"CPU/RAM · inferência via ÆON Core";
  return service(id,a[0]+" — "+a[3],hw);
 });
 const groups=families.slice(1).map(g=>folder(g.title==="Funcionais"?"funcionais":"setoriais",g.desc,g.items.map(a=>service(a[0].replace("ÆON ","aeon-").toLowerCase(),a[0]+" — "+a[3],"CPU/RAM · consultas ao Memory · inferência via Core"))));
 const agents=central.find(n=>n.name==="aeon-agents"); if(agents)agents.children.push(...groups);
 let root=folder("/","Raiz do sistema de arquivos Linux. Esta árvore é uma proposta de implantação, não um acesso ao servidor real.",[
 folder("boot","Arquivos usados para iniciar o sistema.",[file("vmlinuz","Imagem do kernel Linux. O kernel controla CPU, memória e dispositivos."),file("initrd.img","Sistema de arquivos inicial carregado antes da inicialização completa."),folder("grub","Configuração do carregador de inicialização.",[file("grub.cfg","Configuração de boot ilustrativa.")])]),
 folder("etc","Configurações do sistema e dos serviços.",[folder("adhera","Configurações da implantação.",[file("services.conf","Serviços habilitados e limites de recursos."),file("policies.conf","Políticas de acesso e isolamento por cliente.")]),folder("systemd","Configuração e unidades de serviço.")]),
 folder("usr","Programas e bibliotecas fornecidos pela distribuição.",[folder("bin","Comandos e aplicações."),folder("lib","Bibliotecas do sistema e drivers em espaço de usuário.")]),
 folder("dev","Interfaces virtuais para comunicação com dispositivos.",[],"virtual","Kernel · dispositivos"),
 folder("proc","Sistema de arquivos virtual, informações de processos e kernel.",[file("cpuinfo","Informações sobre a CPU.","Kernel · dados virtuais"),file("meminfo","Informações sobre memória.","Kernel · dados virtuais")],"virtual","Kernel · dados virtuais"),
 folder("home","Diretórios de usuários do sistema."),
 folder("media","Ponto de montagem de mídias removíveis."),
 folder("mnt","Ponto de montagem de volumes adicionais."),
 folder("tmp","Arquivos temporários que podem desaparecer após reinicialização."),
 folder("opt","Aplicações instaladas separadamente.",[folder("adhera","Software proprietário da Adhera.",[service("adhera-os","Portal e serviços de acesso para os clientes.","CPU/RAM · rede"),...central])]),
 folder("var","Dados variáveis e persistentes dos serviços.",[folder("lib","Estado persistente de aplicações.",[folder("adhera","Dados da infraestrutura ÆON.",[folder("models","Pesos de modelos locais e metadados de versões."),folder("memory","Índices e banco de conhecimento com isolamento."),folder("lab","Experimentos e avaliações versionadas.")])]),folder("log","Registros de execução.",[folder("adhera","Logs de eventos autorizados e auditoria.")]),folder("cache","Caches que podem ser recriados.")]),
 folder("srv","Dados fornecidos pelos serviços.",[folder("adhera","Dados autorizados e isolados por cliente.",[folder("vault","Documentos, versões e cópias protegidas."),folder("clients","Ambientes lógicos separados; não contém dados reais.",["serra-mineral","energia","tecnologia"].map(n=>folder(n,"Perfil de cliente ilustrativo. Requer controle de acesso independente.",[folder("sources","Fontes autorizadas."),folder("knowledge","Conhecimento derivado e validado."),folder("outputs","Entregáveis aprovados.")])) )])])
 ]);
 function index(n,parent){n.parent=parent;n.path=parent?(parent.path==="/"?"/":parent.path+"/")+n.name:"/";n.children.forEach(ch=>index(ch,n))}
 index(root,null);return root;
}
const steps=[
 {path:"/opt/adhera/adhera-os",title:"Receber a pergunta",hardware:["Rede","CPU","RAM"],text:"O portal recebe a solicitação e identifica o cliente. O código do serviço roda na CPU; a solicitação está na RAM."},
 {path:"/opt/adhera/aeon-orchestrator",title:"Planejar a investigação",hardware:["CPU","RAM"],text:"O Orchestrator define as tarefas, escolhe as inteligências e organiza a sequência de trabalho."},
 {path:"/etc/adhera/policies.conf",title:"Verificar permissões",hardware:["SSD","CPU","RAM"],text:"O serviço verifica as políticas de acesso. A configuração persistente pode já estar carregada na memória."},
 {path:"/opt/adhera/aeon-memory",title:"Localizar o conhecimento",hardware:["CPU","RAM","SSD"],text:"O Memory usa RAG para recuperar evidências relevantes no índice de conhecimento autorizado."},
 {path:"/var/lib/adhera/memory",title:"Consultar o índice",hardware:["SSD","CPU","RAM"],text:"O índice vetorial pode estar na RAM ou ser consultado no SSD. A busca encontra documentos pertinentes."},
 {path:"/srv/adhera/clients/serra-mineral/sources",title:"Ler as fontes da mineradora",hardware:["SSD","CPU","RAM"],text:"São recuperados os trechos autorizados de produção, energia e manutenção. Os dados de outros clientes permanecem isolados."},
 {path:"/opt/adhera/aeon-orchestrator",title:"Encaminhar as evidências",hardware:["CPU","RAM"],text:"O Orchestrator distribui o material coletado aos especialistas necessários."},
 {path:"/opt/adhera/aeon-agents/setoriais/aeon-energy",title:"Analisar o consumo",hardware:["CPU","RAM"],text:"O agente Energy organiza métricas e ferramentas de cálculo. Quando precisa do modelo de linguagem, delega ao Core."},
 {path:"/opt/adhera/aeon-agents/funcionais/aeon-maintenance",title:"Analisar a manutenção",hardware:["CPU","RAM"],text:"O Maintenance relaciona as paradas de equipamentos com os registros da operação e devolve evidências."},
 {path:"/var/lib/adhera/models",title:"Disponibilizar o modelo",hardware:["SSD","RAM","VRAM"],text:"Se o modelo local ainda não estiver carregado, seus pesos são lidos do SSD e colocados na memória necessária para inferência. Modelos já carregados não precisam ser relidos."},
 {path:"/opt/adhera/aeon-core",title:"Executar a inferência",hardware:["CPU","GPU","VRAM"],text:"O Core envia as operações matemáticas do modelo local à GPU. A VRAM contém pesos e dados temporários durante os cálculos."},
 {path:"/opt/adhera/aeon-orchestrator",title:"Validar e consolidar",hardware:["CPU","RAM"],text:"O Orchestrator reúne as análises e verifica se a resposta referencia as fontes. Se faltar informação, pode repetir a investigação."},
 {path:"/var/log/adhera",title:"Registrar a operação",hardware:["CPU","SSD"],text:"Eventos autorizados são registrados para auditoria. Os dados registrados obedecem à política de retenção do cliente."},
 {path:"/srv/adhera/clients/serra-mineral/outputs",title:"Preservar o resultado",hardware:["CPU","SSD"],text:"Se permitido, a resposta aprovada é salva em armazenamento persistente. A RAM e a VRAM não são o arquivo definitivo."},
 {path:"/opt/adhera/adhera-os",title:"Entregar a resposta",hardware:["CPU","RAM","Rede"],text:"O portal devolve a resposta ao cliente, com as evidências. A investigação completa pode ser acompanhada nesta simulação."}
];
const question="Por que gastamos mais energia por tonelada na última semana?";
let root=null,current=null,selected=null,yaw=.19,tilt=.43,route=false,step=0,timer=null,animFrame=0;
const esc=s=>String(s).replace(/[&<>"']/g,v=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[v]);
const find=(n,path)=>n.path===path?n:n.children.map(ch=>find(ch,path)).find(Boolean);
function markup(){return '<div class="mapport"><div class="map serverCanvas"></div></div>'}
function stop(){if(timer)clearInterval(timer);timer=null;if(animFrame)cancelAnimationFrame(animFrame);animFrame=0;}
function render(el,families,mobile,gestures={}){
 stop();
 if(!root){root=build(families);current=root;selected=root}
 const W=mobile?374:1320,H=mobile?650:630,sw=mobile?374:805,sh=mobile?290:500;
 el.innerHTML='<div class="srvHead"><div><h1>Servidor Linux</h1><p>Arquitetura proposta · '+families.reduce((s,g)=>s+g.items.length,0)+' funções ÆON</p></div><div class="srvMode"><button data-mode="tree">Diretórios</button><button data-mode="route">Percurso</button></div></div><div class="srvCrumb"><button class="srvUp" aria-label="Subir um diretório">↑</button><div class="srvPath"></div><button class="srvRoot">Raiz</button><button class="srvAeon">ÆON</button></div><div class="srvContent"><div class="srvStage" style="width:'+sw+'px;height:'+sh+'px"><canvas aria-hidden="true"></canvas><div class="srvNodes"></div><span class="srvHint">Arraste para girar · toque para abrir</span></div><aside class="srvLeft"></aside><aside class="srvInfo" aria-live="polite"></aside></div>';
 el.classList.toggle("srvMobile",mobile);
 const stage=el.querySelector(".srvStage"),c=stage.querySelector("canvas"),layer=stage.querySelector(".srvNodes"),info=el.querySelector(".srvInfo"),left=el.querySelector(".srvLeft"),ctx=c.getContext("2d");
 c.width=sw*2;c.height=sh*2;ctx.scale(2,2);
 let activePath=null;
 const showStep=()=>{const n=find(root,steps[step].path); if(!n)return; current=n.parent||n;selected=n;update()};
 function next(n){stop();route=false;selected=n;if(n.kind!=="file"){current=n;yaw=.19}update()}
 function go(i,pause=true){if(pause)stop();step=Math.max(0,Math.min(steps.length-1,i));route=true;showStep()}
 function play(){
  if(timer){stop();update();return}
  if(step===steps.length-1)step=0;
  timer=setInterval(()=>{if(!el.isConnected){stop();return}if(step===steps.length-1){stop();update();return}go(step+1,false)},4500);showStep()
 }
 function mode(r){stop();route=r;if(r){step=0;showStep()}else{current=root;selected=root;update()}}
 function update(){
  if(!el.isConnected)return;
  const item=route?steps[step]:null;activePath=item?.path||null;
  el.classList.toggle("srvRoute",route);
  el.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===(route?"route":"tree"))));
  const ancestry=[];for(let n=current;n;n=n.parent)ancestry.unshift(n);
  const crumb=el.querySelector(".srvPath");
  crumb.innerHTML=ancestry.map((n,i)=>'<button data-index="'+i+'">'+esc(n.name)+'</button>').join('<span>/</span>')+(route?'<span>/</span><b>'+esc(selected.name)+'</b>':'');
  crumb.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>next(ancestry[i]));crumb.scrollLeft=crumb.scrollWidth;
  el.querySelector(".srvUp").disabled=!current.parent;
  if(route){
   left.innerHTML='<small>SIMULAÇÃO · SERRA MINERAL</small><h2>'+esc(question)+'</h2><div class="srvStep">'+String(step+1).padStart(2,"0")+' / '+steps.length+'</div><div class="srvProgress"><i style="width:'+((step+1)/steps.length*100)+'%"></i></div><div class="srvPlayback"><button data-srv="prev" aria-label="Etapa anterior" '+(step===0?'disabled':'')+'>‹</button><button data-srv="play">'+(timer?'Pausar':step===steps.length-1?'Repetir':'Apresentar')+'</button><button data-srv="next" aria-label="Próxima etapa" '+(step===steps.length-1?'disabled':'')+'>›</button></div><div class="srvTimeline">'+steps.map((s,i)=>'<button data-srv-step="'+i+'" aria-current="'+(step===i?'step':'false')+'"><span>'+String(i+1).padStart(2,"0")+'</span>'+esc(s.title)+'</button>').join('')+'</div>';
   const hardware=["Rede","CPU","RAM","GPU","VRAM","SSD"];
   info.innerHTML='<small>ETAPA '+String(step+1).padStart(2,"0")+'</small><h2>'+esc(item.title)+'</h2><code>'+esc(item.path)+'</code><p>'+esc(item.text)+'</p><div class="srvHardware"><small>Hardware em uso</small><div class="srvHwStrip">'+hardware.map(h=>'<span class="'+(item.hardware.includes(h)?'active':'')+'">'+h+'</span>').join('')+'</div></div><p class="srvClarify">As pastas representam os programas e dados. A pergunta circula entre processos e serviços, não fisicamente pelas pastas.</p>';
   left.querySelector('[data-srv=prev]').onclick=()=>go(step-1);left.querySelector('[data-srv=next]').onclick=()=>go(step+1);left.querySelector('[data-srv=play]').onclick=play;
   left.querySelectorAll("[data-srv-step]").forEach((b,i)=>b.onclick=()=>go(i));
   const currentBtn=left.querySelector('[aria-current="step"]');if(currentBtn){const container=currentBtn.parentElement;container.scrollTop=Math.max(0,currentBtn.offsetTop-container.offsetTop-container.clientHeight/2)}
  }else{
   left.innerHTML='<small>ESTRUTURA DO SERVIDOR</small><h2>'+esc(current.path)+'</h2><p>Explore os diretórios do Linux e as funções do ÆON.</p><button class="srvStart">Apresentar caminho da pergunta →</button>';
   left.querySelector(".srvStart").onclick=()=>mode(true);
   info.innerHTML='<small>'+esc(selected.kind==="service"?"SERVIÇO":selected.kind==="virtual"?"SISTEMA VIRTUAL":selected.kind==="file"?"ARQUIVO":"DIRETÓRIO")+'</small><h2>'+esc(selected.name)+'</h2><code>'+esc(selected.path)+'</code><p>'+esc(selected.desc)+'</p><div class="srvHardware"><small>Onde opera</small><strong>'+esc(selected.compute)+'</strong></div><div class="srvListHead">'+current.children.length+' itens em '+esc(current.name)+'</div><div class="srvList">'+current.children.map((n,i)=>'<button data-child="'+i+'" '+(n===selected?'aria-current="true"':'')+'><span>'+ (n.kind==="file"?'▤':'▰')+'</span>'+esc(n.name)+'<i>'+ (n.kind==="file"?'':'›')+'</i></button>').join("")+'</div>';
   info.querySelectorAll("[data-child]").forEach((b,i)=>b.onclick=()=>next(current.children[i]));
  }
  layer.replaceChildren();
  const all=[current,...current.children];
  all.forEach((n,i)=>{let b=document.createElement("button");b.className="srvNode"+(i===0?" srvDisk":n.kind==="file"?" srvFile":"")+(n.path===activePath?" srvActive":"");b.innerHTML=i===0?'<span class="srvDiskShape"></span>':'<span class="srvFolderShape"><i></i></span>';b.insertAdjacentHTML("beforeend","<strong>"+esc(n.name)+"</strong>");b.title=n.path;b.setAttribute("aria-label",n.path+" — "+n.desc);if(n.path===activePath)b.setAttribute("aria-current","step");b.onclick=()=>{if(i)next(n);else if(!route){selected=current;update()}};layer.append(b)});
  stage.querySelector(".srvHint").textContent=route?"Pasta selecionada · sinal representa o percurso":"Arraste para girar · toque para abrir";
  draw(performance.now());
  if(animFrame)cancelAnimationFrame(animFrame);
  if(route&&!matchMedia("(prefers-reduced-motion: reduce)").matches)animFrame=requestAnimationFrame(animate);
 }
 function animate(t){if(!el.isConnected||!route)return;draw(t);animFrame=requestAnimationFrame(animate)}
 function draw(time=0){
  ctx.clearRect(0,0,sw,sh);let children=current.children,N=children.length,rad=mobile?116:Math.min(265,Math.max(142,N*27));const cx=sw/2,cy=sh*.60;
  const project=(x,y,z)=>{let r=x*Math.cos(yaw)-z*Math.sin(yaw),d=x*Math.sin(yaw)+z*Math.cos(yaw),scale=1+d/(mobile?700:1200);return [cx+r*scale,cy+y*scale+d*tilt,scale,d]};
  const top=project(0,-sh*.33,0);
  const pts=children.map((n,i)=>{let a=i*2*Math.PI/Math.max(N,1);return project(rad*Math.cos(a),Math.sin(i*2.2)*(mobile?20:14),rad*Math.sin(a))});
  ctx.lineWidth=1;ctx.strokeStyle="rgba(230,238,255,.20)";
  if(N>1){ctx.beginPath();for(let i=0;i<=80;i++){let p=project(rad*Math.cos(i*Math.PI/40),0,rad*Math.sin(i*Math.PI/40));i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])}ctx.stroke()}
  pts.forEach((p,i)=>{const on=children[i].path===activePath, a=[top[0],top[1]+10],b=[top[0],top[1]+sh*.16],d=[p[0],p[1]-sh*.14],e=[p[0],p[1]];ctx.strokeStyle=on?"#fff2b5":"rgba(238,243,255,.46)";ctx.lineWidth=on?2.6:1;ctx.beginPath();ctx.moveTo(...a);ctx.bezierCurveTo(...b,...d,...e);ctx.stroke();if(on){const t=(time%1600)/1600,u=1-t;const x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*d[0]+t*t*t*e[0],y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*d[1]+t*t*t*e[1];ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fillStyle="#fff1a8";ctx.fill()}});
  [top,...pts].forEach((p,i)=>{const b=layer.children[i];if(!b)return;b.style.left=p[0]+"px";b.style.top=p[1]+"px";b.style.zIndex=String(i===0?2000:1000+Math.round(p[3]));b.style.transform="translate(-50%,-50%) scale("+p[2]+")";});
 }
 const pointers=new Map();let wasPinch=false,lastTap=null;
 const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 stage.addEventListener("pointerdown",e=>{if(e.target.closest("button")||e.button!==0)return;e.stopPropagation();if(!pointers.size)wasPinch=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});if(pointers.size>1)wasPinch=true;stage.setPointerCapture(e.pointerId)});
 stage.addEventListener("pointermove",e=>{const old=pointers.get(e.pointerId);if(!old)return;e.stopPropagation();const before=pointers.size===2?distance():0;const dx=e.clientX-old.x,dy=e.clientY-old.y;old.x=e.clientX;old.y=e.clientY;if(pointers.size===2){const [a,b]=pointers.values();gestures.zoom?.(distance()/Math.max(1,before),(a.x+b.x)/2,(a.y+b.y)/2);return}yaw+=dx*.009;tilt=Math.max(.19,Math.min(.72,tilt+dy*.003));draw(performance.now())});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(type,e=>{const old=pointers.get(e.pointerId);if(!old)return;e.stopPropagation();pointers.delete(e.pointerId);if(type==="pointerup"&&e.pointerType==="touch"&&!wasPinch&&Math.hypot(old.x-old.startX,old.y-old.startY)<12){const now=performance.now();if(lastTap&&now-lastTap.t<330&&Math.hypot(old.x-lastTap.x,old.y-lastTap.y)<40){gestures.reset?.();lastTap=null}else lastTap={t:now,x:old.x,y:old.y}}});
 stage.addEventListener("dblclick",e=>{if(!e.target.closest("button")){e.stopPropagation();gestures.reset?.()}});
 el.querySelector(".srvUp").onclick=()=>{if(current.parent)next(current.parent)};
 el.querySelector(".srvRoot").onclick=()=>next(root);el.querySelector(".srvAeon").onclick=()=>next(find(root,"/opt/adhera"));
 el.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>mode(b.dataset.mode==="route"));
 if(route)showStep();else update();
 return {width:W,height:H}
}
window.AdheraServerMap={markup,render,stop};
})();
