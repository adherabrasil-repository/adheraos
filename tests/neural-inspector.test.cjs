const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site=fs.existsSync(path.join(__dirname,'../site/neural-inspector.js'))?path.join(__dirname,'../site'):__dirname;
const n=require(path.join(site,'neural-inspector.js'));
const model=n.makeModel();
test('fixed architecture and exact operation counts',()=>{
 assert.deepEqual(n.DIMS,[4,7,8,6,3]);assert.equal(n.params,174);assert.equal(n.products,150);
 assert.deepEqual(n.makeModel(),model);
});
test('neuron calculation with signed weights, bias and ReLU',()=>{
 const L={in:3,out:1,weights:Float32Array.from([.5,.3,.2]),bias:Float32Array.from([0]),relu:true};
 assert(Math.abs(n.cpuLayer(Float32Array.from([.8,.4,.6]),L).a[0]-.64)<1e-6);
 L.bias[0]=-1;const result=n.cpuLayer(Float32Array.from([.8,.4,.6]),L);assert(result.z[0]<0);assert.equal(result.a[0],0);
 L.relu=false;assert.equal(n.cpuLayer(Float32Array.from([.8,.4,.6]),L).a[0],result.z[0]);
});
test('each displayed detail reconstructs the correct neuron and activation',()=>{
 const r=n.cpuRun([.8,.4,.6,.2],model);assert.equal(r.layers.length,5);assert.equal(r.backend,'cpu');
 for(let l=1;l<5;l++)for(let j=0;j<n.DIMS[l];j++){
  const d=n.describe(model,r,l,j);assert.equal(d.rows.length,n.DIMS[l-1]);
  const z=d.rows.reduce((acc,row)=>Math.fround(acc+row.product),d.bias);
  assert.equal(z,d.z);assert.equal(d.value,d.relu?Math.max(0,z):z);
 }
 assert(Math.abs(r.layers[4].a[0]-(-.0243513491))<1e-7);
 const r2=n.cpuRun([0,1,0,1],model);assert.notDeepEqual(r.layers[4].a,r2.layers[4].a);
});
test('GPU shader writes preactivation and activation, with layer dimensions and bounds',()=>{
 for(const L of model){const wgsl=n.shaderFor(L);
 assert(wgsl.includes('j >= '+L.out+'u'));assert(wgsl.includes('i < '+L.in+'u'));
 assert(wgsl.includes('results[j] = z'));assert(wgsl.includes('results[j + '+L.out+'u] = '+(L.relu?'max(0.0, z)':'z')));
 }
});
test('GPU absent does not report invented GPU results',async()=>{
 await assert.rejects(n.gpuRun([.8,.4,.6,.2],model),/WebGPU não disponível/);
});
test('GPU pipeline plumbing uses returned GPU buffer and dispatch per layer (mock device)',async()=>{
 const orig=Object.getOwnPropertyDescriptor(globalThis,'navigator'),U={STORAGE:1,COPY_DST:2,COPY_SRC:4,MAP_READ:8};
 let dispatches=0,readbacks=0,destroyed=0,uploaded=0;
 const dev={
  lost:new Promise(()=>{}),pushErrorScope(){},async popErrorScope(){return null},
  createBuffer({size}){return {data:new ArrayBuffer(size),destroy(){destroyed++},async mapAsync(){readbacks++},getMappedRange(){return this.data},unmap(){}}},
  queue:{writeBuffer(buf,offset,data){new Uint8Array(buf.data).set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),offset);uploaded++},submit(commands){for(const cmd of commands)cmd()}},
  createShaderModule({code}){return code},async createComputePipelineAsync({compute}){return {code:compute.module,getBindGroupLayout(){return 0}}},
  createBindGroup({entries}){return entries.map(e=>e.resource.buffer)},
  createCommandEncoder(){let p,g,tasks=[];return {beginComputePass(){return {setPipeline(v){p=v},setBindGroup(_,v){g=v},dispatchWorkgroups(count){assert.equal(count,1);tasks.push(()=>{dispatches++;const [input,weights,bias,res]=g.map(x=>new Float32Array(x.data));const L={in:input.length,out:bias.length,weights,bias,relu:p.code.includes('max(0.0, z)')},r=n.cpuLayer(input,L);res.set(r.z);res.set(r.a,L.out)})},end(){}}},copyBufferToBuffer(src,from,dest,to,size){tasks.push(()=>{new Uint8Array(dest.data).set(new Uint8Array(src.data,from,size),to)})},finish(){return ()=>tasks.forEach(fn=>fn())}}}
 };
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{gpu:{async requestAdapter(){return {info:{isFallbackAdapter:false},async requestDevice(){return dev}}}}}});
 globalThis.GPUBufferUsage=U;globalThis.GPUMapMode={READ:1};
 try{const r=await n.gpuRun([.8,.4,.6,.2],model),cpu=n.cpuRun([.8,.4,.6,.2],model);
 assert.deepEqual(r.layers,cpu.layers);assert.equal(r.backend,'gpu');assert.equal(dispatches,4);assert.equal(readbacks,4);assert.equal(uploaded,12);assert.equal(destroyed,20);
 }finally{if(orig)Object.defineProperty(globalThis,'navigator',orig);else delete globalThis.navigator;delete globalThis.GPUBufferUsage;delete globalThis.GPUMapMode;}
});
test('portal integration preserves existing map routes and navigation',()=>{
 const p=fs.readFileSync(path.join(site,'portal.html'),'utf8');
 assert(p.includes('/neural-inspector.js?v=1'));assert(p.includes('nnInspector?AdheraNeuralInspector.markup()'));
 assert(p.includes('data-do="nninspect:1"'));assert(p.includes("case 'nninspect':if(neural&&page==='map')"));
 assert(p.includes('if(serverMap)return AdheraServerMap.markup()'));
 assert(p.includes('AdheraNeuralInspector.stop();restoreGesture()'));
 assert(p.includes('function bindNewsSwipe()'));
 const css=fs.readFileSync(path.join(site,'neural-inspector.css'),'utf8');assert(css.includes('.niMobile .niLayout'));
});
