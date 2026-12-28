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
let root=null,current=null,selected=null,yaw=0.19,tilt=.43;
const esc=s=>String(s).replace(/[&<>"']/g,v=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[v]);
function markup(){return '<div class="mapport"><div class="map serverCanvas"></div></div>'}
function render(el,families,mobile){
 if(!root){root=build(families);current=root;selected=root}
 const W=mobile?374:1260,H=mobile?700:620;const sw=mobile?350:855,sh=mobile?350:490;
 el.innerHTML='<div class="srvHead"><div><h1>Servidor Linux</h1><p>Arquitetura proposta · '+families.reduce((s,g)=>s+g.items.length,0)+' funções ÆON</p></div><span>Simulação de diretórios</span></div><div class="srvCrumb"><button class="srvUp" aria-label="Subir um diretório">↑</button><div class="srvPath"></div><button class="srvRoot">Raiz</button><button class="srvAeon">ÆON</button></div><div class="srvContent"><div class="srvStage" style="width:'+sw+'px;height:'+sh+'px"><canvas aria-hidden="true"></canvas><div class="srvNodes"></div><div class="srvOrbit"><button aria-label="Girar para esquerda">↶</button><button aria-label="Girar para direita">↷</button></div><span class="srvHint">Arraste para girar · toque para abrir</span></div><aside class="srvInfo" aria-live="polite"></aside></div>';
 el.classList.toggle("srvMobile",mobile);el.style.setProperty("--srv-width",W+"px");
 const stage=el.querySelector(".srvStage"),c=stage.querySelector("canvas"),layer=stage.querySelector(".srvNodes"),info=el.querySelector(".srvInfo"),ctx=c.getContext("2d");
 c.width=sw*2;c.height=sh*2;ctx.scale(2,2);
 const find=(n,path)=>n.path===path?n:n.children.map(ch=>find(ch,path)).find(Boolean);
 function next(n){selected=n;if(n.kind!=="file"){current=n;yaw=.19;}update()}
 function update(){
  const ancestry=[];for(let n=current;n;n=n.parent)ancestry.unshift(n);
  const crumb=el.querySelector(".srvPath");
  crumb.innerHTML=ancestry.map((n,i)=>'<button data-index="'+i+'">'+esc(n.name)+'</button>').join('<span>/</span>');
  crumb.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>next(ancestry[i]));crumb.scrollLeft=crumb.scrollWidth;
  el.querySelector(".srvUp").disabled=!current.parent;
  info.innerHTML='<small>'+esc(selected.kind==="service"?"SERVIÇO":selected.kind==="virtual"?"SISTEMA VIRTUAL":selected.kind==="file"?"ARQUIVO":"DIRETÓRIO")+'</small><h2>'+esc(selected.name)+'</h2><code>'+esc(selected.path)+'</code><p>'+esc(selected.desc)+'</p><div class="srvHardware"><small>Onde opera</small><strong>'+esc(selected.compute)+'</strong></div><div class="srvListHead">'+current.children.length+' itens em '+esc(current.name)+'</div><div class="srvList">'+current.children.map((n,i)=>'<button data-child="'+i+'" '+(n===selected?'aria-current="true"':'')+'><span>'+ (n.kind==="file"?'▤':'▰')+'</span>'+esc(n.name)+'<i>'+ (n.kind==="file"?'':'›')+'</i></button>').join("")+'</div>';
  info.querySelectorAll("[data-child]").forEach((b,i)=>b.onclick=()=>next(current.children[i]));
  layer.replaceChildren();
  const all=[current,...current.children];
  all.forEach((n,i)=>{let b=document.createElement("button");b.className="srvNode"+(i===0?" srvDisk":n.kind==="file"?" srvFile":"");b.innerHTML=i===0?'<span class="srvDiskShape"></span>':'<span class="srvFolderShape"><i></i></span>';b.insertAdjacentHTML("beforeend","<strong>"+esc(n.name)+"</strong>");b.title=n.path;b.setAttribute("aria-label",n.path+" — "+n.desc);b.onclick=()=>i?next(n):(selected=current,update());layer.append(b)});
  draw()
 }
 function draw(){
  ctx.clearRect(0,0,sw,sh);let children=current.children,N=children.length,rad=mobile?111:Math.min(310,Math.max(175,N*25));const cx=sw/2,cy=sh*.55;
  const project=(x,y,z)=>{let r=x*Math.cos(yaw)-z*Math.sin(yaw),d=x*Math.sin(yaw)+z*Math.cos(yaw),scale=1+d/(mobile?700:1200);return [cx+r*scale,cy+y*scale+d*tilt,scale,d]};
  const top=project(0,-sh*.36,0);
  const pts=children.map((n,i)=>{let a=i*2*Math.PI/Math.max(N,1);return project(rad*Math.cos(a),Math.sin(i*2.2)*(mobile?22:16),rad*Math.sin(a))});
  ctx.lineWidth=1;ctx.strokeStyle="rgba(230,238,255,.18)";
  if(N>1){ctx.beginPath();for(let i=0;i<=80;i++){let p=project(rad*Math.cos(i*Math.PI/40),0,rad*Math.sin(i*Math.PI/40));i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])}ctx.stroke()}
  for(const p of pts){ctx.strokeStyle="rgba(238,243,255,.46)";ctx.beginPath();ctx.moveTo(top[0],top[1]+10);ctx.bezierCurveTo(top[0],top[1]+sh*.16,p[0],p[1]-sh*.14,p[0],p[1]);ctx.stroke()}
  [top,...pts].forEach((p,i)=>{const b=layer.children[i];if(!b)return;b.style.left=p[0]+"px";b.style.top=p[1]+"px";b.style.zIndex=String(1000+Math.round(p[3]));b.style.transform="translate(-50%,-50%) scale("+p[2]+")";});
 }
 let drag=null;
 stage.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;e.stopPropagation();drag={x:e.clientX,y:e.clientY,id:e.pointerId};stage.setPointerCapture(e.pointerId)});
 stage.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;e.stopPropagation();const dx=e.clientX-drag.x,dy=e.clientY-drag.y;yaw+=dx*.009;tilt=Math.max(.18,Math.min(.85,tilt+dy*.003));drag.x=e.clientX;drag.y=e.clientY;draw()});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(type,e=>{if(drag){e.stopPropagation();drag=null}});
 stage.querySelectorAll(".srvOrbit button").forEach((b,i)=>b.onclick=()=>{yaw+=(i?1:-1)*.28;draw()});
 el.querySelector(".srvUp").onclick=()=>{if(current.parent)next(current.parent)};
 el.querySelector(".srvRoot").onclick=()=>next(root);el.querySelector(".srvAeon").onclick=()=>next(find(root,"/opt/adhera"));
 update();return {width:W,height:H};
}
window.AdheraServerMap={markup,render};
})();
