/* ÆON Neural Inspector — local educational inference, never server telemetry. */
(function(global){
"use strict";
const DIMS=[4,7,8,6,3], LABELS=["Entrada","Camada 1","Camada 2","Camada 3","Saída"];
const DEFAULT=[.8,.4,.6,.2], FEATURES=["Produção","Energia","Manutenção","Custos"];
const f=Math.fround, sum=(arr)=>arr.reduce((a,b)=>a+b,0), fmt=n=>Number(n).toLocaleString("pt-BR",{minimumFractionDigits:4,maximumFractionDigits:4});
function makeModel(){
 let seed=1979;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return DIMS.slice(1).map((out,i)=>({in:DIMS[i],out,weights:Float32Array.from({length:DIMS[i]*out},()=>f(Math.round((rnd()*1.8-.9)*100)/100)),bias:Float32Array.from({length:out},()=>f(Math.round((rnd()*.4-.2)*100)/100)),relu:i<DIMS.length-2}));
}
function cpuLayer(input,L){
 const z=new Float32Array(L.out),a=new Float32Array(L.out);
 for(let j=0;j<L.out;j++){let v=L.bias[j];for(let i=0;i<L.in;i++)v=f(v+f(input[i]*L.weights[j*L.in+i]));z[j]=v;a[j]=L.relu?Math.max(0,v):v}
 return {z,a};
}
function cpuRun(input,model){
 const start=performance.now(),layers=[{a:Float32Array.from(input)}],times=[];
 for(const L of model){const t=performance.now();layers.push(cpuLayer(layers.at(-1).a,L));times.push(performance.now()-t)}
 return {layers,times,elapsed:performance.now()-start,device:"CPU · JavaScript",backend:"cpu"};
}
let gpuDevice=null;
function shaderFor(L){return `
@group(0) @binding(0) var<storage, read> inputs: array<f32>;
@group(0) @binding(1) var<storage, read> weights: array<f32>;
@group(0) @binding(2) var<storage, read> biases: array<f32>;
@group(0) @binding(3) var<storage, read_write> results: array<f32>;
@compute @workgroup_size(32)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  let j = id.x;
  if (j >= ${L.out}u) { return; }
  var z = biases[j];
  for (var i = 0u; i < ${L.in}u; i = i + 1u) {
    z = z + inputs[i] * weights[j * ${L.in}u + i];
  }
  results[j] = z;
  results[j + ${L.out}u] = ${L.relu?"max(0.0, z)":"z"};
}`}
async function getDevice(){
 if(gpuDevice)return gpuDevice;
 if(!global.navigator?.gpu)throw Error("WebGPU não disponível neste navegador.");
 const adapter=await global.navigator.gpu.requestAdapter();
 if(!adapter||adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter)throw Error("Adaptador GPU de hardware não disponível.");
 const device=await adapter.requestDevice();
 const state={device,pipelines:new Map()};
 gpuDevice=state;
 device.lost.then(()=>{if(gpuDevice===state)gpuDevice=null});
 return state;
}
async function gpuLayer(input,L,state){
 const {device,pipelines}=state,U=global.GPUBufferUsage;
 const buffers=[];
 const alloc=(size,usage)=>{const b=device.createBuffer({size,usage});buffers.push(b);return b};
 const dataBuffer=data=>{const b=alloc(data.byteLength,U.STORAGE|U.COPY_DST);device.queue.writeBuffer(b,0,data);return b};
 const key=[L.in,L.out,+L.relu].join(":");
 let p=pipelines.get(key);
 if(!p){p=await device.createComputePipelineAsync({layout:"auto",compute:{module:device.createShaderModule({code:shaderFor(L)}),entryPoint:"main"}});pipelines.set(key,p)}
 let scoped=false,stage;
 try{
  device.pushErrorScope("validation");scoped=true;
  const result=alloc(L.out*8,U.STORAGE|U.COPY_SRC);
  stage=alloc(L.out*8,U.COPY_DST|U.MAP_READ);
  const group=device.createBindGroup({layout:p.getBindGroupLayout(0),entries:[dataBuffer(input),dataBuffer(L.weights),dataBuffer(L.bias),result].map((buffer,binding)=>({binding,resource:{buffer}}))});
  const enc=device.createCommandEncoder(),pass=enc.beginComputePass();
  pass.setPipeline(p);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(L.out/32));pass.end();
  enc.copyBufferToBuffer(result,0,stage,0,L.out*8);device.queue.submit([enc.finish()]);
  const validation=await device.popErrorScope();scoped=false;if(validation)throw Error(validation.message);
  await stage.mapAsync(global.GPUMapMode.READ);
  const values=new Float32Array(stage.getMappedRange().slice(0));stage.unmap();
  if(values.some(v=>!Number.isFinite(v)))throw Error("Resultado inválido.");
  return {z:values.slice(0,L.out),a:values.slice(L.out)};
 }finally{if(scoped)await device.popErrorScope().catch(()=>{});for(const b of buffers)b.destroy()}
}
async function gpuRun(input,model){
 const start=performance.now(),state=await getDevice(),layers=[{a:Float32Array.from(input)}],times=[];
 for(const L of model){const t=performance.now();layers.push(await gpuLayer(layers.at(-1).a,L,state));times.push(performance.now()-t)}
 return {layers,times,elapsed:performance.now()-start,device:"GPU · WebGPU",backend:"gpu"};
}
function describe(model,result,l,j){
 if(l===0)return {value:result.layers[0].a[j],rows:[],bias:null,z:null,relu:false};
 const L=model[l-1],prev=result.layers[l-1].a,rows=Array.from(prev,(x,i)=>({i,x,w:L.weights[j*L.in+i],product:f(x*L.weights[j*L.in+i])}));
 return {rows,bias:L.bias[j],z:result.layers[l].z[j],value:result.layers[l].a[j],relu:L.relu};
}
const model=makeModel(),params=sum(model.map(L=>L.weights.length+L.bias.length)),products=sum(model.map(L=>L.weights.length));
let values=DEFAULT.slice(),result=cpuRun(values,model),selected=[2,2],revealed=4,mode="auto",request=0,busy=false,active=null,timer=null,reason="",stale=false,onLayout=null; 
function stopAnimation(){clearTimeout(timer);timer=null;}
function stop(){stopAnimation();request++;busy=false;active=null;onLayout=null;}
function replay(){
 stopAnimation();revealed=0;selected=[0,0];refresh();
 if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){revealed=4;selected=[4,0];refresh();return}
 const advance=()=>{if(!active?.isConnected){stopAnimation();return}revealed=Math.min(4,revealed+1);selected=[revealed,Math.min(selected[1],DIMS[revealed]-1)];if(revealed<4)timer=setTimeout(advance,650);else timer=null;refresh()};
 timer=setTimeout(advance,650);refresh();
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const markup=()=>'<div class="mapport"><div class="map neuralInspectorCanvas"></div></div>';
function render(el,mobile,layout){
 stopAnimation();active=el;onLayout=layout;el.classList.toggle("niMobile",mobile);
 el.innerHTML=`<header class="niHead"><div><small>ÆON LAB / REDE NEURAL</small><h1>Neural Inspector</h1><p>Inspecione operações reais de uma rede didática.</p></div><div class="niModes"><button data-do="nninspect:0">Visão geral</button><button aria-pressed="true" data-do="nninspect:1">Inspector</button></div></header>
 <div class="niMetrics"><div><small>Arquitetura</small><strong>${DIMS.join("–")}</strong></div><div><small>Parâmetros</small><strong>${params}</strong></div><div><small>Multiplicações</small><strong>${products}</strong></div><div><small>Somas</small><strong>${products}</strong></div><div><small>Dispositivo da execução</small><strong data-ni-device></strong></div></div>
 <div class="niLayout"><aside class="niInputs"><h2>Entrada</h2><p>Valores normalizados de exemplo</p><div class="niSliders"></div><div class="niRun"><label for="ni-backend">Dispositivo</label><select id="ni-backend"><option value="auto">Automático</option><option value="cpu">CPU · JavaScript</option><option value="gpu">GPU · WebGPU</option></select><button class="niPrimary" data-ni="run">Executar rede <span>→</span></button><button data-ni="reset">Restaurar entradas</button></div><div class="niDeviceNote" role="status"></div></aside>
 <section class="niGraph"><div class="niGraphTop"><div><small>INFERÊNCIA</small><h2>Fluxo de ativações</h2></div><div class="niLegend"><i></i> Positivo <i></i> Negativo <i></i> Zero</div></div><div class="niStage" aria-label="Rede de neurônios"></div><div class="niGraphBottom"><button data-ni="prev" aria-label="Camada anterior">‹</button><button data-ni="replay">Reproduzir cálculo</button><button data-ni="next" aria-label="Próxima camada">›</button><span class="niProgress"></span></div><div class="niOutputs"></div><p class="niCaption">Pesos fixos de exemplo · sem treinamento ou interpretação empresarial. A animação reproduz valores calculados, não a velocidade física da GPU.</p></section>
 <aside class="niDetail" aria-live="polite"></aside></div>`;
 const sliders=el.querySelector(".niSliders");
 sliders.innerHTML=values.map((x,i)=>`<label class="niInput"><span>${FEATURES[i]} <output data-ni-value="${i}">${x.toFixed(2).replace(".",",")}</output></span><input aria-label="${FEATURES[i]}" data-ni-input="${i}" type="range" min="0" max="1" step=".01" value="${x}"></label>`).join("");
 el.querySelector("#ni-backend").value=mode;
 el.querySelector("#ni-backend").onchange=e=>{mode=e.target.value;refresh()};
 sliders.oninput=e=>{const i=Number(e.target.dataset.niInput);if(!Number.isInteger(i)||i<0||i>=values.length)return;values[i]=Number(e.target.value);sliders.querySelector('[data-ni-value="'+i+'"]').value=values[i].toFixed(2).replace(".",",");stale=true;stopAnimation();refresh()};
 el.addEventListener("click",handle);
 refresh();
 return {width:mobile?374:1320,height:mobile?1550:730};
}
function handle(e){
 const b=e.target.closest("button[data-ni],button[data-ni-node]");
 if(!b||!active?.contains(b))return;
 if(b.dataset.niNode){const [l,j]=b.dataset.niNode.split(":").map(Number);selected=[l,j];revealed=Math.max(revealed,l);stopAnimation();refresh();active.querySelector('[data-ni-node="'+l+':'+j+'"]')?.focus({preventScroll:true});return}
 switch(b.dataset.ni){
 case "run":run();break;
 case "reset":values=DEFAULT.slice();active.querySelectorAll("[data-ni-input]").forEach((e,i)=>{e.value=values[i];active.querySelector('[data-ni-value="'+i+'"]').value=values[i].toFixed(2).replace(".",",")});stale=true;run();break;
 case "replay":if(timer){stopAnimation();refresh()}else if(revealed<4){ // Resume from the currently exposed layer.
  const next=()=>{if(!active?.isConnected){stopAnimation();return}revealed=Math.min(4,revealed+1);selected=[revealed,Math.min(selected[1],DIMS[revealed]-1)];if(revealed<4)timer=setTimeout(next,650);else timer=null;refresh()};timer=setTimeout(next,650);refresh();
 }else replay();break;
 case "prev":stopAnimation();revealed=Math.max(0,revealed-1);selected=[revealed,Math.min(selected[1],DIMS[revealed]-1)];refresh();break;
 case "next":stopAnimation();revealed=Math.min(4,revealed+1);selected=[revealed,Math.min(selected[1],DIMS[revealed]-1)];refresh();break;
 }
}
async function run(){
 if(busy)return;
 stopAnimation();const token=++request,input=values.slice(),requested=mode;busy=true;reason="";refresh();let r,fallbackReason="";
 if(requested!=="cpu"){
  try{r=await gpuRun(input,model)}catch(err){fallbackReason="GPU indisponível nesta sessão. Cálculos executados na CPU."}
 }
 if(!r)r=cpuRun(input,model);
 if(token!==request||!active?.isConnected)return;
 result=r;reason=fallbackReason;busy=false;stale=input.some((v,i)=>v!==values[i]);replay();
}
function color(v){return Math.abs(v)<1e-7?"zero":v>0?"pos":"neg"}
function refresh(){
 if(!active?.isConnected)return;
 const el=active,mobile=el.classList.contains("niMobile"),W=mobile?350:716,H=mobile?295:340;
 const graph=el.querySelector(".niStage"),[l,j]=selected;
 const xy=DIMS.map((n,i)=>Array.from({length:n},(_,k)=>[mobile?30+i*(W-60)/4:47+i*(W-94)/4,38+(H-72)*(k+1)/(n+1)]));
 let edges="",nodes="",labels="";
 for(let c=0;c<DIMS.length;c++){
  labels+=`<text x="${xy[c][0][0]}" y="15" text-anchor="middle" class="niLaneLabel">${mobile?["X","C1","C2","C3","Y"][c]:LABELS[c]}</text><text x="${xy[c][0][0]}" y="${H-5}" class="niLaneCount" text-anchor="middle">${DIMS[c]} ${mobile?"":"unid."}</text>`;
  xy[c].forEach(([x,y],k)=>{
   const val=result.layers[c].a[k],cls=color(val),chosen=c===l&&k===j;
   if(c)xy[c-1].forEach(([px,py],i)=>{
    const w=model[c-1].weights[k*DIMS[c-1]+i],hot=(c===l&&k===j)||(c===l+1&&i===j),lit=c<=revealed;
    const d=`M${px} ${py} C${(px+x)/2} ${py} ${(px+x)/2} ${y} ${x} ${y}`;
    edges+=`<path d="${d}" class="niEdge ${w>=0?"pos":"neg"}${hot?" hot":""}${lit?" lit":""}"/>`;
    if(hot&&lit&&timer)edges+=`<path d="${d}" class="niSignal" pathLength="100"/>`;
   });
   const title=(c===0?FEATURES[k]:LABELS[c]+" · "+(k+1))+" · "+fmt(val);
   nodes+=`<button data-ni-node="${c}:${k}" aria-label="${esc(title)}" title="${esc(title)}" aria-pressed="${chosen}" class="niNeuron ${cls}${c<=revealed?" lit":""}" style="left:${x/W*100}%;top:${y/H*100}%"><i></i>${chosen?`<span>${fmt(val)}</span>`:""}</button>`;
  });
 }
 graph.style.aspectRatio=W+"/"+H;
 graph.innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${edges}${labels}</svg>${nodes}`;
 el.querySelector("[data-ni-device]").textContent=result.device;
 el.querySelector(".niDeviceNote").textContent=busy?"Calculando e aguardando resultados...":(stale?"Entradas alteradas. Execute para atualizar a rede.":reason||(result.backend==="gpu"?"Resultados calculados via WebGPU neste dispositivo.":"Cálculo local na CPU. GPU disponível apenas em navegadores compatíveis."));
 el.querySelector("[data-ni=run]").disabled=busy;el.querySelector("[data-ni=reset]").disabled=busy;
 el.querySelector("[data-ni=prev]").disabled=busy||revealed===0;
 el.querySelector("[data-ni=next]").disabled=busy||revealed===4;
 el.querySelector("[data-ni=replay]").disabled=busy;
 el.querySelector("[data-ni=replay]").textContent=timer?"Pausar":revealed<4?"Continuar":"Reproduzir cálculo";
 el.querySelector(".niProgress").textContent=(revealed+1)+"/5 · "+LABELS[revealed];
 el.querySelector(".niOutputs").innerHTML=`<div><small>Saída numérica</small><div class="niOutputValues">${Array.from(result.layers[4].a,(v,i)=>`<button data-ni-node="4:${i}" aria-pressed="${l===4&&j===i}"><span>Y${i+1}</span> <strong>${revealed===4?fmt(v):"—"}</strong></button>`).join("")}</div></div><div class="niTime"><small>Tempo total medido</small><strong>${result.elapsed.toFixed(2).replace(".",",")} ms</strong><small>${result.backend==="gpu"?"Inclui envio e leitura dos resultados":"Execução JS"}</small></div>`;
 const d=describe(model,result,l,j);
 const detail=el.querySelector(".niDetail");
 detail.innerHTML=`<div class="niDetailTop"><small>${l===0?"VETOR DE ENTRADA":LABELS[l].toUpperCase()}</small><h2>${l===0?FEATURES[j]:"Neurônio "+String(j+1).padStart(2,"0")}</h2><span class="niValue ${color(d.value)}">${fmt(d.value)}</span></div>`+(l===0?
 `<p>Valor numérico fornecido como entrada para a primeira camada.</p><div class="niEq">x<sub>${j+1}</sub> = ${fmt(d.value)}</div>`:
 `<p>Produto de cada entrada pelo peso da conexão.</p><table class="niCalc"><thead><tr><th>Entrada x</th><th>Peso w</th><th>x · w</th></tr></thead><tbody>${d.rows.map(row=>`<tr><td>${fmt(row.x)}</td><td class="${color(row.w)}">${fmt(row.w)}</td><td class="${color(row.product)}">${fmt(row.product)}</td></tr>`).join("")}</tbody></table><div class="niSummaries"><div><span>Viés b</span><strong>${fmt(d.bias)}</strong></div><div><span>z = Σ(x · w) + b</span><strong>${fmt(d.z)}</strong></div><div><span>${d.relu?"ReLU · max(0, z)":"Identidade · z"}</span><strong>${fmt(d.value)}</strong></div></div><small class="niRounding">Produtos reconstruídos em FP32; z e saída lidos da execução. Valores arredondados para exibição.</small>`)+
 `<div class="niExecution"><small>EXECUÇÃO</small><div><span>Camada</span><strong>${l?result.times[l-1].toFixed(3).replace(".",",")+" ms":"—"}</strong></div><div><span>Pesos da camada</span><strong>${l?model[l-1].weights.length:"—"}</strong></div><div><span>Precisão</span><strong>Float32</strong></div><p>Sem telemetria de VRAM ou servidor; medição local de tempo decorrido.</p></div>`;
 onLayout?.();
}
const api={markup,render,stop,makeModel,cpuRun,cpuLayer,describe,shaderFor,gpuRun,params,products,DIMS};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else global.AdheraNeuralInspector=api;
})(typeof window==="undefined"?globalThis:window);
