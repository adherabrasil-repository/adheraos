(() => {
"use strict";
const folder=(name,desc,children=[],kind="directory",compute="SSD · sistema de arquivos")=>({name,desc,children,kind,compute});
const file=(name,desc,compute)=>folder(name,desc,[],"file",compute);
const service=(name,desc,compute)=>folder(name,desc,[file("service.conf","Configuração de exemplo: permissões, limites e dependências. Arquivo ilustrativo, não contém segredos."),file("app","Executável ou ponto de entrada do serviço. Salvo em disco e carregado na RAM para execução.","SSD → RAM → CPU")],"service",compute);
const platforms={
 linux:{name:"Linux",root:"/",sep:"/",app:"/opt/adhera",config:"/etc/adhera",data:"/var/lib/adhera",clients:"/srv/adhera/clients",logs:"/var/log/adhera",kernel:"Linux · kernel e drivers",shell:"Bash / terminal",rootText:"Uma única árvore começa em /. Outros discos podem ser montados em diretórios como /mnt, sem mudar o formato do caminho.",fs:"ext4, XFS ou outros",example:"ls /",reference:"https://refspecs.linuxfoundation.org/FHS_3.0/fhs-3.0.html"},
 windows:{name:"Windows",root:"C:\\",sep:"\\",app:"C:\\Program Files\\Adhera",config:"C:\\ProgramData\\Adhera\\config",data:"C:\\ProgramData\\Adhera",clients:"C:\\ProgramData\\Adhera\\clients",logs:"C:\\ProgramData\\Adhera\\logs",kernel:"Windows NT · kernel e drivers",shell:"PowerShell",rootText:"C:\\ é a raiz de um volume, geralmente o do Windows. D:\\ e E:\\ podem ser outros volumes, não subpastas de C:\\. C: sozinho não indica necessariamente a raiz.",fs:"NTFS (comum)",example:"Get-ChildItem C:\\",reference:"https://learn.microsoft.com/en-us/dotnet/standard/io/file-path-formats"},
 mac:{name:"macOS",root:"/",sep:"/",app:"/Library/Application Support/Adhera/services",config:"/Library/Application Support/Adhera/config",data:"/Library/Application Support/Adhera",clients:"/Library/Application Support/Adhera/clients",logs:"/Library/Logs/Adhera",kernel:"Darwin / XNU · drivers",shell:"Zsh / terminal",rootText:"Assim como no Linux, / é a raiz lógica. O macOS normalmente combina os volumes APFS de sistema e dados em uma árvore, e monta volumes adicionais em /Volumes.",fs:"APFS (comum)",example:"ls /",reference:"https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemOverview/FileSystemOverview.html"}
};
let osId="linux";
const platform=()=>platforms[osId];
const unified=()=>osId==="mac";
function build(families,id=osId){
 const os=platforms[id],isMac=id==="mac";
 const central=families[0].items.map(a=>{
  const id=a[0]==="ÆON"?"aeon":a[0].replace("ÆON ","aeon-").toLowerCase();
  const hw=({"aeon-core":"CPU/RAM · GPU/VRAM local ou API autorizada","aeon-memory":"CPU/RAM · SSD · índice vetorial","aeon-orchestrator":"CPU/RAM · distribui tarefas","aeon-compute":"CPU/RAM · monitora recursos","aeon-lab":"CPU/GPU · avaliação e treinamento","aeon-vault":"SSD · CPU/RAM · controle de acesso"})[id]||"CPU/RAM · inferência via ÆON Core";
  return service(id,a[0]+" — "+a[3],isMac?hw.replace("GPU/VRAM local","GPU local").replaceAll("CPU/RAM","CPU / memória unificada"):hw);
 });
 const groups=families.slice(1).map(g=>folder(g.title==="Funcionais"?"funcionais":"setoriais",g.desc,g.items.map(a=>service(a[0].replace("ÆON ","aeon-").toLowerCase(),a[0]+" — "+a[3],"CPU/RAM · consultas ao Memory · inferência via Core"))));
 const agents=central.find(n=>n.name==="aeon-agents"); if(agents)agents.children.push(...groups);
 let root=folder("/",platforms.linux.rootText+" Esta árvore é ilustrativa, não um acesso ao servidor real.",[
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
 // Build native directory examples, reusing the same proposed ÆON services and data.
 const at=(n,...names)=>names.reduce((node,name)=>node.children.find(c=>c.name===name),n);
 const app=at(root,"opt","adhera"),config=at(root,"etc","adhera"),
       data=at(root,"var","lib","adhera"),logs=at(root,"var","log","adhera"),
       clients=at(root,"srv","adhera","clients"),vault=at(root,"srv","adhera","vault");
 const named=(node,name)=>({...node,name});
 const customData=()=>[named(config,"config"),...data.children,clients,vault];
 const profile=(name,desc,children)=>folder(name,desc,children);
 if(id==="windows"){
  root=folder(os.root,os.rootText+" Estrutura típica de Windows 64 bits; nomes de volumes e pastas podem variar.",[
   folder("Windows","Arquivos do sistema operacional Windows.",[
    folder("System32","Componentes de sistema, executáveis e bibliotecas (incluindo em Windows de 64 bits). Não é o destino dos agentes ÆON.",[
     file("ntoskrnl.exe","Núcleo do Windows NT: gerencia processos, memória e acesso ao hardware.","CPU · RAM · kernel"),
     folder("drivers","Drivers do sistema que ajudam o kernel a operar dispositivos."),
     folder("config","Arquivos de configuração de partes do Registro do Windows.")
    ]),folder("WinSxS","Repositório de componentes usado na manutenção e atualização do Windows."),
    folder("Temp","Arquivos temporários do sistema.")
   ]),
   folder("Program Files","Aplicativos instalados para o sistema, normalmente de 64 bits.",[named(app,"Adhera")]),
   folder("Program Files (x86)","Aplicativos de 32 bits em uma instalação típica de Windows x64."),
   folder("ProgramData","Dados e configurações de aplicações compartilhados entre usuários. Normalmente é uma pasta oculta.",[
    folder("Adhera","Dados da implantação ÆON. Local sugerido, não pasta nativa do Windows.",[...customData(),named(logs,"logs")])
   ]),
   folder("Users","Perfis de usuários da máquina.",[
    profile("Operador","Perfil ilustrativo de uma pessoa.",[folder("Desktop","Área de trabalho."),folder("Documents","Documentos pessoais."),folder("AppData","Configurações e dados por usuário.",[folder("Local","Dados e caches locais."),folder("Roaming","Dados de perfil que podem acompanhar o usuário, conforme a configuração.")])]),
    folder("Public","Arquivos que podem ser compartilhados entre usuários, sujeitos às permissões.")
   ]),
   folder("Recovery","Recursos de recuperação, quando presentes e acessíveis.")
  ]);
  const change=n=>{if(n.kind==="service"){const entry=n.children.find(f=>f.name==="app");if(entry){entry.name="app.exe";entry.desc="Executável ilustrativo do serviço. O serviço pode ser iniciado pelo gerenciador de serviços do Windows; o programa é carregado na RAM e executado pela CPU."}}n.children.forEach(change)};
  change(root);
 }else if(id==="mac"){
  root=folder("/",os.rootText+" Exemplo de Mac com Apple silicon; Intel tem arquitetura de memória diferente.",[
   folder("System","Arquivos protegidos fornecidos pela Apple. O volume de sistema assinado é separado dos dados graváveis.",[
    folder("Library","Bibliotecas e componentes de sistema. Não é o local para instalar ÆON.",[folder("Frameworks","APIs e bibliotecas do macOS."),folder("Extensions","Componentes de extensão do sistema; mecanismos atuais também usam extensões em espaço de usuário.")])
   ]),
   folder("Applications","Aplicativos instalados, como os mostrados no Finder.",[folder("Adhera OS.app","Exemplo opcional de cliente nativo empacotado. O portal web não exige este aplicativo.",[folder("Contents","Estrutura interna de um pacote .app.")])]),
   folder("Library","Recursos e dados de aplicativos disponíveis no sistema.",[
    folder("Application Support","Dados e recursos de aplicativos.",[folder("Adhera","Local sugerido da implantação, fora do volume de sistema protegido.",[named(app,"services"),...customData()])]),
    folder("LaunchDaemons","Definições de serviços de sistema para o launchd.",[file("com.adhera.aeon.plist","Exemplo de definição para iniciar um serviço autorizado. Não é um arquivo existente.")]),
    folder("Logs","Registros de aplicações.",[named(logs,"Adhera")])
   ]),
   folder("Users","Dados pessoais dos usuários, no volume gravável.",[profile("operador","Perfil ilustrativo.",[folder("Documents","Documentos pessoais."),folder("Desktop","Área de trabalho."),folder("Library","Dados e preferências particulares do usuário.")])]),
   folder("Volumes","Pontos de montagem de discos e compartilhamentos. Não usam letras de unidade.",[folder("Disco Externo","Exemplo de volume adicional montado.")]),
   folder("private","Diretórios de configuração e dados variáveis, como /private/etc e /private/var.",[folder("etc","Configurações do sistema."),folder("var","Dados variáveis e registros."),folder("tmp","Arquivos temporários.")]),
   folder("usr","Ferramentas Unix e bibliotecas.",[folder("bin","Utilitários de linha de comando.")]),
   folder("bin","Comandos essenciais, incluindo ferramentas de terminal."),
   folder("dev","Interfaces para dispositivos.",[], "virtual","Kernel · dispositivos")
  ]);
  const change=n=>{if(n.kind==="service"){const e=n.children.find(f=>f.name==="app");if(e)e.desc="Ponto de entrada executável ilustrativo. Pode ser iniciado por launchd; roda como processo na CPU."}n.children.forEach(change)};
  change(root);
 }
 function index(n,parent){n.parent=parent;n.path=parent?parent.path+(parent.path.endsWith(os.sep)?"":os.sep)+n.name:os.root;n.children.forEach(ch=>index(ch,n))}
 index(root,null);return root;
}
const linuxSteps=[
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
function stepsFor(id=osId){
 const os=platforms[id];
 const mapping=[["/opt/adhera",os.app],["/etc/adhera",os.config],["/var/lib/adhera",os.data],["/srv/adhera/clients",os.clients],["/var/log/adhera",os.logs]];
 return linuxSteps.map((s,i)=>{
  const [src,dest]=mapping.find(([src])=>s.path===src||s.path.startsWith(src+"/"));
  const path=dest+s.path.slice(src.length).split("/").join(os.sep);
  const a={...s,path,hardware:s.hardware.slice()};
  if(id==="mac"){
   a.text=a.text.replaceAll("na RAM","na memória unificada").replaceAll("em RAM","em memória unificada");
   a.hardware=[...new Set(a.hardware.map(h=>h==="RAM"||h==="VRAM"?"Memória unificada":h))];
   if(i===9)a.text="Se os pesos ainda não estiverem carregados, o modelo é lido do SSD para a memória unificada do Apple silicon, acessível à CPU e GPU.";
   if(i===10)a.text="O Core pode usar uma biblioteca compatível com Metal para inferência na GPU, que compartilha memória unificada com a CPU. A aceleração depende do modelo e do runtime.";
   if(i===13)a.text="Se permitido, o resultado validado é salvo no SSD. A memória unificada é volátil, não o armazenamento definitivo.";
  }
  return a;
 });
}
let steps=stepsFor();
const question="Por que gastamos mais energia por tonelada na última semana?";
let root=null,current=null,selected=null,yaw=.19,tilt=.43,route=false,step=0,timer=null,animFrame=0;
const esc=s=>String(s).replace(/[&<>"']/g,v=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[v]);
const find=(n,path)=>n.path===path?n:n.children.map(ch=>find(ch,path)).find(Boolean);
function platformHeader(families,mode){
 const os=platform();
 return '<div class="srvHead"><div><h1>'+esc(os.name)+' <span class="srvTitleRoot">'+esc(os.root)+'</span></h1><p>Sistema de arquivos · '+esc(os.fs)+' · '+families.reduce((s,g)=>s+g.items.length,0)+' funções ÆON</p></div><div class="srvMode" aria-label="Modo de exploração"><button data-mode="tree">Diretórios</button><button data-mode="route">Percurso</button><button data-mode="layers" '+(mode==="layers"?'aria-pressed="true"':'')+'>Camadas</button></div></div><div class="srvPlatforms" role="group" aria-label="Sistema operacional">'+Object.entries(platforms).map(([id,p])=>'<button data-os="'+id+'" aria-pressed="'+(id===osId)+'">'+esc(p.name)+' <code>'+esc(p.root)+'</code></button>').join("")+'</div>';
}
function bindPlatforms(el,families,mobile,gestures){
 el.querySelectorAll("[data-os]").forEach(b=>b.onclick=()=>{
  if(b.dataset.os===osId)return;
  stop();osId=b.dataset.os;root=build(families);current=root;selected=root;steps=stepsFor();yaw=.19;tilt=.43;
  render(el,families,mobile,gestures);gestures.layout?.();
 });
}
function markup(){return '<div class="mapport"><div class="map serverCanvas"></div></div>'}
let mobileOrbit=null;
function stop(){stopLayers();if(timer)clearInterval(timer);timer=null;if(animFrame)cancelAnimationFrame(animFrame);animFrame=0;}
function render(el,families,mobile,gestures={}){
 stop();
 if(layersMode)return renderLayers(el,families,mobile,gestures);
 el.classList.remove("srvLayers");
 if(!root){root=build(families);current=root;selected=root}
 const W=mobile?374:1320,H=mobile?720:678,sw=mobile?374:805,sh=mobile?290:500;
 el.innerHTML=platformHeader(families,route?"route":"tree")+'<div class="srvCrumb"><button class="srvUp" aria-label="Subir um diretório">↑</button><div class="srvPath"></div><button class="srvRoot">Raiz</button><button class="srvAeon">ÆON</button></div><div class="srvContent"><div class="srvStage" style="width:'+sw+'px;height:'+sh+'px"><canvas aria-hidden="true"></canvas><div class="srvNodes"></div><span class="srvHint">Arraste para girar · toque para abrir</span></div><aside class="srvLeft"></aside><aside class="srvInfo" aria-live="polite"></aside></div>';
 el.classList.toggle("srvMobile",mobile);
 bindPlatforms(el,families,mobile,gestures);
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
  const crumb=el.querySelector(".srvPath"),sep=esc(platform().sep);
  crumb.innerHTML=ancestry.map((n,i)=>(i>1?'<span>'+sep+'</span>':'')+'<button data-index="'+i+'">'+esc(n.name)+'</button>').join("")+(route?'<span>'+sep+'</span><b>'+esc(selected.name)+'</b>':'');
  crumb.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>next(ancestry[i]));crumb.scrollLeft=crumb.scrollWidth;
  el.querySelector(".srvUp").disabled=!current.parent;
  if(route){
   left.innerHTML='<small>SIMULAÇÃO · SERRA MINERAL</small><h2>'+esc(question)+'</h2><div class="srvStep">'+String(step+1).padStart(2,"0")+' / '+steps.length+'</div><div class="srvProgress"><i style="width:'+((step+1)/steps.length*100)+'%"></i></div><div class="srvPlayback"><button data-srv="prev" aria-label="Etapa anterior" '+(step===0?'disabled':'')+'>‹</button><button data-srv="play">'+(timer?'Pausar':step===steps.length-1?'Repetir':'Apresentar')+'</button><button data-srv="next" aria-label="Próxima etapa" '+(step===steps.length-1?'disabled':'')+'>›</button></div><div class="srvTimeline">'+steps.map((s,i)=>'<button data-srv-step="'+i+'" aria-current="'+(step===i?'step':'false')+'"><span>'+String(i+1).padStart(2,"0")+'</span>'+esc(s.title)+'</button>').join('')+'</div>';
   const hardware=unified()?["Rede","CPU","GPU","Memória unificada","SSD"]:["Rede","CPU","RAM","GPU","VRAM","SSD"];
   info.innerHTML='<small>ETAPA '+String(step+1).padStart(2,"0")+'</small><h2>'+esc(item.title)+'</h2><code>'+esc(item.path)+'</code><p>'+esc(item.text)+'</p><div class="srvHardware"><small>Hardware em uso</small><div class="srvHwStrip">'+hardware.map(h=>'<span class="'+(item.hardware.includes(h)?'active':'')+'">'+h+'</span>').join('')+'</div></div><p class="srvClarify">As pastas representam os programas e dados. A pergunta circula entre processos e serviços, não fisicamente pelas pastas.</p>';
   left.querySelector('[data-srv=prev]').onclick=()=>go(step-1);left.querySelector('[data-srv=next]').onclick=()=>go(step+1);left.querySelector('[data-srv=play]').onclick=play;
   left.querySelectorAll("[data-srv-step]").forEach((b,i)=>b.onclick=()=>go(i));
   const currentBtn=left.querySelector('[aria-current="step"]');if(currentBtn){const container=currentBtn.parentElement;container.scrollTop=Math.max(0,currentBtn.offsetTop-container.offsetTop-container.clientHeight/2)}
  }else{
   left.innerHTML='<small>COMO O SISTEMA SE ORGANIZA</small><h2>'+esc(platform().root)+'</h2><p>'+esc(platform().rootText)+'</p><div class="srvExample"><small>'+esc(platform().shell)+' · listar a raiz</small><code>'+esc(platform().example)+'</code></div><p class="srvImpl">ÆON: os mesmos serviços, caminhos diferentes. A implantação exibida é uma proposta.</p><button class="srvStart">Apresentar caminho da pergunta →</button><a class="srvReference" href="'+platform().reference+'" target="_blank" rel="noopener noreferrer">Documentação técnica ↗</a>';
   left.querySelector(".srvStart").onclick=()=>mode(true);
   info.innerHTML='<small>'+esc(selected.kind==="service"?"SERVIÇO":selected.kind==="virtual"?"SISTEMA VIRTUAL":selected.kind==="file"?"ARQUIVO":"DIRETÓRIO")+'</small><h2>'+esc(selected.name)+'</h2><code>'+esc(selected.path)+'</code><p>'+esc(selected.desc)+'</p><div class="srvHardware"><small>Onde opera</small><strong>'+esc(selected.compute)+'</strong></div>'+((mobile&&selected===root)?'<div class="srvExample"><small>'+esc(platform().shell)+' · listar a raiz</small><code>'+esc(platform().example)+'</code></div><a class="srvReference" href="'+platform().reference+'" target="_blank" rel="noopener noreferrer">Documentação técnica ↗</a>':'')+'<div class="srvListHead">'+current.children.length+' itens em '+esc(current.name)+'</div><div class="srvList">'+current.children.map((n,i)=>'<button data-child="'+i+'" '+(n===selected?'aria-current="true"':'')+'><span>'+ (n.kind==="file"?'▤':'▰')+'</span>'+esc(n.name)+'<i>'+ (n.kind==="file"?'':'›')+'</i></button>').join("")+'</div>';
   info.querySelectorAll("[data-child]").forEach((b,i)=>b.onclick=()=>next(current.children[i]));
  }
  layer.replaceChildren();
  const all=[current,...current.children];
  all.forEach((n,i)=>{let b=document.createElement("button");b.className="srvNode"+(i===0?" srvDisk":n.kind==="file"?" srvFile":"")+(n.path===activePath?" srvActive":"");b.innerHTML=i===0?'<span class="srvDiskShape"></span>':'<span class="srvFolderShape"><i></i></span>';b.insertAdjacentHTML("beforeend","<strong>"+esc(n.name)+"</strong>");b.title=n.path;b.setAttribute("aria-label",n.path+" — "+n.desc);if(n.path===activePath)b.setAttribute("aria-current","step");b.onclick=()=>{if(i)next(n);else if(!route){selected=current;update()}};layer.append(b)});
  stage.querySelector(".srvHint").textContent=route?"Pasta selecionada · sinal representa o percurso":"Arraste para girar · toque para abrir";
  draw(performance.now());gestures.layout?.();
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
 mobileOrbit=dx=>{yaw+=dx*.009;draw(performance.now())};
 const pointers=new Map();let wasPinch=false,lastTap=null;
 const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 stage.addEventListener("pointerdown",e=>{if((matchMedia("(max-width:767px)").matches&&e.pointerType==="touch")||e.target.closest("button")||e.button!==0)return;e.stopPropagation();if(!pointers.size)wasPinch=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});if(pointers.size>1)wasPinch=true;stage.setPointerCapture(e.pointerId)});
 stage.addEventListener("pointermove",e=>{const old=pointers.get(e.pointerId);if(!old)return;e.stopPropagation();const before=pointers.size===2?distance():0;const dx=e.clientX-old.x,dy=e.clientY-old.y;old.x=e.clientX;old.y=e.clientY;if(pointers.size===2){const [a,b]=pointers.values();gestures.zoom?.(distance()/Math.max(1,before),(a.x+b.x)/2,(a.y+b.y)/2);return}yaw+=dx*.009;tilt=Math.max(.19,Math.min(.72,tilt+dy*.003));draw(performance.now())});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(type,e=>{const old=pointers.get(e.pointerId);if(!old)return;e.stopPropagation();pointers.delete(e.pointerId);if(type==="pointerup"&&e.pointerType==="touch"&&!wasPinch&&Math.hypot(old.x-old.startX,old.y-old.startY)<12){const now=performance.now();if(lastTap&&now-lastTap.t<330&&Math.hypot(old.x-lastTap.x,old.y-lastTap.y)<40){gestures.reset?.();lastTap=null}else lastTap={t:now,x:old.x,y:old.y}}});
 stage.addEventListener("dblclick",e=>{if(!e.target.closest("button")){e.stopPropagation();gestures.reset?.()}});
 el.querySelector(".srvUp").onclick=()=>{if(current.parent)next(current.parent)};
 el.querySelector(".srvRoot").onclick=()=>next(root);el.querySelector(".srvAeon").onclick=()=>next(find(root,platform().app));
 el.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{if(b.dataset.mode==="layers"){layersMode=true;render(el,families,mobile,gestures)}else mode(b.dataset.mode==="route")});
 if(route)showStep();else update();
 return {width:W,height:H}
}
// Didactic exploded 3D model: software layers request work from existing hardware.
let layersMode=false,layerTimer=null,layerFrame=0,layerStep=0,layerYaw=.14;
function stopLayers(){if(layerTimer)clearInterval(layerTimer);layerTimer=null;if(layerFrame)cancelAnimationFrame(layerFrame);layerFrame=0}
const baseLayerSteps=[
 {title:"A pergunta entra",tier:3,detail:"O cliente envia uma pergunta pelo Adhera OS. O portal recebe a mensagem pela rede e chama o ÆON Orchestrator.",code:"POST /api/aeon/ask",chips:["Rede","CPU","RAM"]},
 {title:"O software planeja",tier:3,detail:"O Orchestrator, um programa, seleciona as ferramentas e o conhecimento permitido. Ele não cria circuitos nem escreve diretamente na CPU.",code:"orchestrator.run(pergunta)",chips:["CPU","RAM"]},
 {title:"As instruções viram operações",tier:2,detail:"O ambiente Python e as bibliotecas executam as funções do agente. Um terminal poderia iniciar esse programa, mas não é necessário para cada pergunta.",code:"python -m aeon.orchestrator",chips:["CPU","RAM"]},
 {title:"O Linux intermedeia",tier:1,detail:"O programa solicita acesso a arquivos, memória e dispositivos por chamadas de sistema e bibliotecas. O kernel controla recursos; os drivers comunicam-se com os dispositivos.",code:"read(fd, buffer, tamanho)",chips:["CPU","RAM","SSD"]},
 {title:"O hardware executa",tier:0,detail:"A CPU executa instruções da sua arquitetura. A GPU realiza cálculos do modelo via biblioteca e driver; a VRAM contém dados do modelo em uso. O SSD entrega ou guarda dados persistentes.",code:"inferência → GPU · leitura → SSD",chips:["CPU","GPU","VRAM","RAM","SSD"]},
 {title:"O resultado faz o caminho de volta",tier:3,detail:"Os resultados retornam ao programa, que interpreta, verifica e responde ao cliente. Somente informações autorizadas são preservadas no SSD.",code:"return resposta",chips:["GPU","CPU","RAM","SSD","Rede"]}
];
function getLayers(){
 const out=baseLayerSteps.map(x=>({...x,chips:x.chips.slice()}));
 out[2].code=osId==="windows"?"python -m aeon.orchestrator":"python3 -m aeon.orchestrator";
 if(osId==="windows")out[3]={...out[3],title:"O Windows intermedeia",detail:"O runtime pede recursos por APIs Win32 e chamadas de sistema. O kernel NT controla processos e memória; drivers do Windows operam o hardware.",code:"API Win32 → kernel NT → drivers"};
 if(osId==="mac"){
  out[3]={...out[3],title:"O macOS intermedeia",detail:"O runtime solicita acesso a arquivos e dispositivos por bibliotecas e chamadas de sistema. O kernel XNU e os drivers intermedeiam a operação; Metal pode acionar a GPU.",code:"APIs → XNU / Metal → dispositivos"};
  out[4]={...out[4],detail:"No Apple silicon, CPU e GPU podem usar a mesma memória unificada. O SSD preserva os dados; a inferência local depende de um runtime compatível.",code:"Metal → GPU · memória unificada · SSD"};
  return out.map(x=>({...x,chips:[...new Set(x.chips.map(h=>h==="RAM"||h==="VRAM"?"Memória unificada":h))]}));
 }
 return out;
}
function renderLayers(el,families,mobile,gestures){
 stopLayers();const W=mobile?374:1320,H=mobile?810:678;
 const layerSteps=getLayers(),layerNames=["Hardware físico",platform().kernel,"Runtime · bibliotecas","Adhera OS · ÆON"];
 el.classList.toggle("srvMobile",mobile);el.classList.add("srvLayers");el.classList.remove("srvRoute");
 el.innerHTML=platformHeader(families,"layers")+'<div class="layerLayout"><div class="layerIntro"><small>SOFTWARE → HARDWARE</small><h2>Uma máquina.<br>Muitas inteligências.</h2><p>As camadas são abstrações do software, não placas físicas adicionais.</p><div class="layerSteps"></div></div><div class="layerStage"><canvas aria-label="Modelo tridimensional das camadas do servidor"></canvas><div class="layerCaption">Arraste na horizontal para girar · toque em uma camada</div></div><aside class="layerDetail" aria-live="polite"></aside></div>';
 bindPlatforms(el,families,mobile,gestures);
 const stage=el.querySelector(".layerStage"),canvas=stage.querySelector("canvas"),ctx=canvas.getContext("2d"),details=el.querySelector(".layerDetail"),stepsEl=el.querySelector(".layerSteps");
 let hits=[],drag=null,lastTime=0,dirty=true,stepTime=performance.now();
 const select=i=>{layerStep=Math.max(0,Math.min(layerSteps.length-1,i));stepTime=performance.now();dirty=true;refresh();draw(stepTime)};
 const escHtml=v=>esc(v);
 function refresh(){
  stepsEl.innerHTML=layerSteps.map((s,i)=>'<button data-layer-step="'+i+'" aria-current="'+(i===layerStep?'step':'false')+'"><span>'+String(i+1).padStart(2,"0")+'</span>'+escHtml(s.title)+'</button>').join("");
  stepsEl.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{stopLayers();select(i)});
  let item=layerSteps[layerStep];details.innerHTML='<small>'+String(layerStep+1).padStart(2,"0")+' / '+layerSteps.length+' · '+escHtml(layerNames[item.tier])+'</small><h2>'+escHtml(item.title)+'</h2><p>'+escHtml(item.detail)+'</p><div class="layerCode"><small>'+ (layerStep===2?'Terminal opcional · exemplo':'Representação simplificada') +'</small><code>'+escHtml(item.code)+'</code></div><div class="srvHwStrip">'+item.chips.map(c=>'<span class="active">'+escHtml(c)+'</span>').join("")+'</div><div class="srvPlayback"><button data-layer-nav="prev" aria-label="Anterior" '+(!layerStep?'disabled':'')+'>‹</button><button data-layer-nav="play">'+(layerTimer?'Pausar':layerStep===layerSteps.length-1?'Repetir':'Apresentar')+'</button><button data-layer-nav="next" aria-label="Próxima" '+(layerStep===layerSteps.length-1?'disabled':'')+'>›</button></div>';
  gestures.layout?.();
  details.querySelector('[data-layer-nav=prev]').onclick=()=>{stopLayers();select(layerStep-1)};
  details.querySelector('[data-layer-nav=next]').onclick=()=>{stopLayers();select(layerStep+1)};
  details.querySelector('[data-layer-nav=play]').onclick=()=>{if(layerTimer){stopLayers();refresh();return}if(layerStep===layerSteps.length-1)layerStep=0;layerTimer=setInterval(()=>{if(!el.isConnected||!layersMode){stopLayers();return}if(layerStep===layerSteps.length-1){stopLayers();refresh();return}select(layerStep+1)},5300);stepTime=performance.now();refresh();loop(stepTime)};
 }
 function draw(time){
  if(!el.isConnected)return;const w=stage.clientWidth||Math.min(W,720),h=stage.clientHeight-24||480,dpr=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);dirty=true}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);hits=[];
  const k=Math.min(w/560,h/500),cx=w*.5,cy=h*.834,scale=k,spacing=113,angle=layerYaw;
  function p(x,z,y){const xx=x*Math.cos(angle)-z*Math.sin(angle),zz=x*Math.sin(angle)+z*Math.cos(angle);return [cx+(xx+zz*.50)*scale,cy+(zz*.37-xx*.09-y)*scale]}
  function poly(points,fill,stroke,width=1){ctx.beginPath();points.forEach((a,i)=>i?ctx.lineTo(...a):ctx.moveTo(...a));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
  function line(a,b,stroke,width=1,dash=[]){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.setLineDash(dash);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([])}
  function label(x,z,y,t,size=15,color="#f8f8ff",weight=500){const a=p(x,z,y);ctx.font=weight+" "+Math.max(9,size*scale)+"px system-ui,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(t,a[0],a[1])}
  function box(x,z,y,ww,dd,height,fill,edge="#c6d3eb80",side="#20304a"){
   const a=p(x-ww/2,z-dd/2,y+height),b=p(x+ww/2,z-dd/2,y+height),c=p(x+ww/2,z+dd/2,y+height),d=p(x-ww/2,z+dd/2,y+height);
   poly([b,c,p(x+ww/2,z+dd/2,y),p(x+ww/2,z-dd/2,y)],side,edge,.65);
   poly([c,d,p(x-ww/2,z+dd/2,y),p(x+ww/2,z+dd/2,y)],side,edge,.65);
   poly([a,b,c,d],fill,edge,1);return [a,b,c,d]
  }
  const active=layerSteps[layerStep].tier,colors=["#203653","#253b60","#405173","#53668c"];
  // Vertical rails show service calls, not physical wires between software abstractions.
  for(const x of [-218,218])line(p(x,15,5),p(x,15,3*spacing+40),"#edf0ff65",1.2,[4,6]);
  for(let i=0;i<4;i++){
   const y=i*spacing,on=i===active;
   if(i===0){
    box(0,0,y,428,194,12,on?"#304869":"#273c56",on?"#fff2b7":"#aebfe9a0","#192b40");
    for(let z=-70;z<=70;z+=35)line(p(-196,z,13),p(196,z,13),"#b5c6eb18");
    for(let x=-180;x<=180;x+=45)line(p(x,-82,13),p(x,82,13),"#b5c6eb15");
    const hw=unified()?[[-112,-36,153,70,"CPU"],[80,-36,180,70,"GPU"],[-85,56,227,33,"Memória unificada"],[132,56,120,33,"SSD"]]:[[-135,-36,96,70,"CPU"],[-6,-36,132,70,"GPU"],[140,-39,90,50,"VRAM"],[-103,56,148,33,"RAM"],[92,56,142,33,"SSD"]];
    hw.forEach(([x,z,ww,dd,t])=>{const hit=layerSteps[layerStep].chips.includes(t)&&on;box(x,z,13,ww,dd,14,hit?"#65788e":"#172b46",hit?"#fff0b0":"#9cb6e5ae","#101e32");label(x,z,28,t,t.length>10?13:17,hit?"#fff2b6":"#f6f7ff",650)});
   }else{
    box(0,0,y,428,164,6,on?"#607292":colors[i],on?"#fff1b6":"#bac8e7a0","#253650");
    label(0,-48,y+8,layerNames[i],17,on?"#fff4c3":"#f8f8ff",650);
    const cells=i===1?["Kernel","Drivers"]:i===2?["Python / serviços","APIs / bibliotecas"]:["Adhera OS","ÆON Core","Orchestrator"];
    const ww= i===3?124:185;
    cells.forEach((t,j)=>{const x=(j-(cells.length-1)/2)*(ww+10);box(x,34,y+7,ww,52,8,on?"#344866":"#263b56",on?"#fff1b688":"#b2c5ef80");label(x,34,y+16,t,i===3?14:15,"#fff",550)});
   }
   let [lx,ly]=p(-218,-90,y+15),[rx,ry]=p(218,90,y+28);
   hits.push({i,x1:Math.min(lx,rx)-20,x2:Math.max(lx,rx)+20,y:(ly+ry)/2});
   const anchor=p(218,15,y+8);ctx.beginPath();ctx.arc(...anchor,on?4.5:2.5,0,Math.PI*2);ctx.fillStyle=on?"#fff2b7":"#dbe5f9";ctx.fill();
  }
  // Moving request signal; return direction is reversed in the final step.
  const progress=((time-stepTime)%1600)/1600,from=layerStep===5?0:Math.min(3,active+1),to=active;
  for(let j=0;j<3;j++){const t=(progress+j/3)%1;let a=p(218,15,(from+(to-from)*t)*spacing+8);ctx.beginPath();ctx.arc(...a,Math.max(2,4*scale),0,Math.PI*2);ctx.fillStyle="#fff3bd";ctx.fill()}
  dirty=false;
 }
 function loop(t){if(!layerTimer||!layersMode||!el.isConnected){layerFrame=0;return}if(t-lastTime>30){lastTime=t;draw(t)}layerFrame=requestAnimationFrame(loop)}
 const pointer=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 mobileOrbit=dx=>{layerYaw=Math.max(-.72,Math.min(.72,layerYaw+dx*.004));draw(performance.now())};
 stage.addEventListener("pointerdown",e=>{if((matchMedia("(max-width:767px)").matches&&e.pointerType==="touch")||e.button!==0)return;e.stopPropagation();drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:e.clientX};stage.setPointerCapture(e.pointerId)});
 stage.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;e.stopPropagation();layerYaw=Math.max(-.72,Math.min(.72,layerYaw+(e.clientX-drag.x)*.004));drag.x=e.clientX;draw(performance.now())});
 stage.addEventListener("pointerup",e=>{if(!drag||e.pointerId!==drag.id)return;e.stopPropagation();if(Math.abs(e.clientX-drag.origin)<8&&Math.abs(e.clientY-drag.y)<10){const [x,y]=pointer(e),hit=hits.filter(h=>x>=h.x1&&x<=h.x2).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0];if(hit){stopLayers();select([4,3,2,0][hit.i])}}drag=null});
 stage.addEventListener("pointercancel",()=>drag=null);stage.addEventListener("lostpointercapture",()=>drag=null);
 el.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{if(b.dataset.mode==="layers")return;stopLayers();layersMode=false;route=b.dataset.mode==="route";if(route)step=0;render(el,families,mobile,gestures)});
 refresh();draw(performance.now());requestAnimationFrame(t=>{if(el.isConnected&&el.classList.contains("srvLayers"))draw(t)});
 return {width:W,height:H};
}

window.AdheraServerMap={markup,render,stop,orbitMobile:dx=>mobileOrbit?.(dx)};
})();
