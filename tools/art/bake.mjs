// Renders the space art. Usage, from this folder: node bake.mjs jobs.json
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const jobs = JSON.parse(fs.readFileSync(process.argv[2]||'jobs.json','utf8'));
const lib = fs.readFileSync(new URL('noise.glsl', import.meta.url),'utf8');
const b = await puppeteer.launch({channel:'chrome',headless:true,protocolTimeout:240000,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--disable-gpu-watchdog']});
const run = async (j) => {
  const t0=Date.now(); const p = await b.newPage(); p.on('console',m=>console.log(m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
  const src = fs.readFileSync(j.frag,'utf8').replace('//#LIB',lib);
  const data = await p.evaluate(async (src,j)=>{
    const c=document.createElement('canvas'); c.width=j.w; c.height=j.h;
    const gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false,powerPreference:'high-performance'});
    const ext=gl.getExtension('WEBGL_debug_renderer_info'); console.log('gpu:',ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).slice(0,70):'?');
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
    const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}')); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,src)); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error('link '+gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    gl.uniform2f(gl.getUniformLocation(pr,'uRes'),j.w,j.h);
    for(const [k,v] of Object.entries(j.u||{})){const l=gl.getUniformLocation(pr,k); if(Array.isArray(v)) gl['uniform'+v.length+'f'](l,...v); else gl.uniform1f(l,v);}
    gl.viewport(0,0,j.w,j.h); gl.enable(gl.SCISSOR_TEST); const T=j.tile||256; const px=new Uint8Array(4);
    for(let y=0;y<j.h;y+=T) for(let x=0;x<j.w;x+=T){ gl.scissor(x,y,T,T); gl.drawArrays(gl.TRIANGLES,0,3); gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); await new Promise(r=>setTimeout(r,0)); }
    const bl=await new Promise(r=>c.toBlob(r,'image/png')); const u8=new Uint8Array(await bl.arrayBuffer()); let s=''; for(let i=0;i<u8.length;i+=32768) s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768)); return btoa(s);
  },src,j);
  fs.writeFileSync(j.out,Buffer.from(data,'base64')); console.log(j.out,((Date.now()-t0)/1000).toFixed(1)+'s'); await p.close();
};
for (const j of jobs) { try { await run(j); } catch(e){ console.log('FAIL',j.out,String(e.message).slice(0,900)); } }
await b.close();
