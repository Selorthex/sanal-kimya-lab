// Sanal kimya laboratuvarı — ana program
// Çalıştırmak için: npm install, ardından npm run dev
import * as THREE from 'three';
import './style.css';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BILGI, D, CH, KAT0, XI, CHX, GHS } from './data.js';
import { makeFX } from './fx.js';
{
const $=s=>document.getElementById(s);
const fmt=(v,d=1)=>(Math.round(v*10**d)/10**d).toFixed(d).replace('.',',');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){$('lp').textContent='Bu cihaz 3B grafik (WebGL) desteklemiyor.';throw e}
const DPR=Math.min(devicePixelRatio,1.75);renderer.setPixelRatio(DPR);
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
$('view').appendChild(renderer.domElement);const cv=renderer.domElement;
// Kenar yumuşatma birleştirilirken yalnızca renk kopyalanır. three derinliği ve maskeyi de kopyalıyordu: kullanılmıyor, ama Windows'ta (ANGLE) kare başına 10 ms'den fazla bekletiyordu.
{const gl=renderer.getContext();if(gl.blitFramebuffer){const b=gl.blitFramebuffer.bind(gl);gl.blitFramebuffer=(x0,y0,x1,y1,X0,Y0,X1,Y1,mask,f)=>b(x0,y0,x1,y1,X0,Y0,X1,Y1,mask&gl.COLOR_BUFFER_BIT,f)}}
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1a2124);
const camera=new THREE.PerspectiveCamera(62,1,.1,150);camera.rotation.order='YXZ';scene.add(camera);
const PFX=makeFX(THREE,scene);
// ---- son işlem efektleri: ortam gölgesi (SSAO), parlama (bloom), renk düzeltme
const FX={on:true};
const rt=new THREE.WebGLRenderTarget(innerWidth*DPR,innerHeight*DPR,{type:THREE.HalfFloatType,depthBuffer:false}); // yalnızca tam ekran geçişler çizilir; sahne ssao.beautyRenderTarget'a çizilir
const composer=new EffectComposer(renderer,rt);composer.setPixelRatio(DPR);
const ssao=new SSAOPass(scene,camera,innerWidth,innerHeight);ssao.kernelRadius=3;ssao.minDistance=.0008;ssao.maxDistance=.03;// stencilBuffer: three r147 ancak böyle 24 bit derinlik ayırır (yoksa 16 bit: uzak yüzeyler titrer)
ssao.beautyRenderTarget.stencilBuffer=true;ssao.beautyRenderTarget.samples=4;ssao.ao=true;
// sahne tam boy, ortam gölgesi yarı boy; Orta kalitede (ao=false) gölge geçişleri atlanır
ssao.setSize=function(w,h){SSAOPass.prototype.setSize.call(this,Math.ceil(w/2),Math.ceil(h/2));this.beautyRenderTarget.setSize(w,h)};
{const rp=ssao.renderPass;ssao.renderPass=function(ren,m,...a){if(!this.ao&&(m===this.ssaoMaterial||m===this.blurMaterial||(m===this.copyMaterial&&m.uniforms.tDiffuse.value===this.blurRenderTarget.texture)))return;return rp.call(this,ren,m,...a)};
 const ro=ssao.renderOverride;ssao.renderOverride=function(...a){if(this.ao)ro.apply(this,a)}}
// camın kırdığı arka plan yarı boy çizilir (three bu boyutu buradan okur)
{const g=renderer.getDrawingBufferSize.bind(renderer);renderer.getDrawingBufferSize=v=>g(v).multiplyScalar(.5).floor().max(new THREE.Vector2(1,1))}

// saydam nesneler ortam gölgesine girmez: camın altında siyah lekeye yol açıyorlardı
ssao.overrideVisibility=function(){const c=this._visibilityCache;this.scene.traverse(o=>{const m=o.material;if(o.isPoints||o.isLine||o.isSprite||(o.isMesh&&!Array.isArray(m)&&(m.transparent||m.transmission>0))){c.set(o,o.visible);if(o.isMesh)o.layers.disable(0);else o.visible=false}})};
ssao.restoreVisibility=function(){const c=this._visibilityCache;c.forEach((v,o)=>{if(o.isMesh){if(!o.userData.birlesik)o.layers.enable(0)}else o.visible=v});c.clear()};
composer.addPass(ssao);
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.28,.35,.93);composer.addPass(bloom);
const toneFX=new ShaderPass({uniforms:{tDiffuse:{value:null},exposure:{value:1.0},contrast:{value:1.1},sat:{value:1.08},vig:{value:.22}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float exposure,contrast,sat,vig;varying vec2 vUv;
 vec3 RRT(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}
 vec3 aces(vec3 c){const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));c*=exposure/0.6;c=O*RRT(I*c);return clamp(c,0.,1.);}
 void main(){vec4 t=texture2D(tDiffuse,vUv);vec3 c=t.rgb*exposure;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=(c-.5)*contrast+.5;vec2 d=vUv-.5;c*=1.-vig*dot(d,d)*2.2;gl_FragColor=vec4(clamp(c,0.,1.),t.a);}`});
composer.addPass(toneFX);
composer.addPass(new ShaderPass(GammaCorrectionShader));
const ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy());


const byId={};D.forEach(d=>byId[d.id]=d);

// ---- malzemeler (paylaşılan)
const SH=new Set(),sh=m=>{SH.add(m);return m};
const MS=o=>new THREE.MeshStandardMaterial(o);
const glass=sh(new THREE.MeshPhysicalMaterial({color:0xeaf6fb,roughness:.02,metalness:0,transmission:1,thickness:.04,ior:1.5,specularIntensity:1,clearcoat:.6,envMapIntensity:1.4,side:THREE.FrontSide,depthWrite:false,attenuationColor:new THREE.Color(0xd8f0f4),attenuationDistance:2}));
const glassT=sh(new THREE.MeshPhysicalMaterial({color:0xdcf0f6,roughness:.04,metalness:0,transmission:.92,thickness:.12,ior:1.5,specularIntensity:1,clearcoat:.6,envMapIntensity:1.4,side:THREE.FrontSide,depthWrite:false,attenuationColor:new THREE.Color(0xc8e8ee),attenuationDistance:1}));
const amber=sh(new THREE.MeshPhysicalMaterial({color:0x8a4a12,roughness:.08,clearcoat:1,transparent:true,opacity:.72,side:THREE.FrontSide,depthWrite:false}));
const metal=sh(MS({color:0xa7b0b5,metalness:.85,roughness:.28})),dark=sh(MS({color:0x3b4247,metalness:.55,roughness:.45}));
const porc=sh(MS({color:0xf5f3ee,roughness:.35})),wood=sh(MS({color:0x9a6a3d,roughness:.7})),paper=sh(MS({color:0xffffff,roughness:.9,side:THREE.DoubleSide}));
const rubber=sh(MS({color:0xb8352a,roughness:.65})),rubberO=sh(MS({color:0xd2691e,roughness:.6})),hoseM=sh(MS({color:0x7a3b2e,roughness:.6}));
const plastic=sh(MS({color:0xeef6f8,roughness:.4,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));
const ptfe=sh(MS({color:0xf4f4f2,roughness:.3})),blue=sh(MS({color:0x2f6fd0,roughness:.4})),ink=sh(MS({color:0x1c2a30})),white=sh(MS({color:0xffffff,roughness:.5}));
const solid=sh(MS({color:0xf3eedf,roughness:.6})),imp=sh(MS({color:0x4a3524,roughness:.8})),cryst=sh(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.15,clearcoat:1,transparent:true,opacity:.85}));
const stoneM=sh(MS({color:0x5c5f62,roughness:.95})),body=sh(MS({color:0xe9ecec,roughness:.5})),panelM=sh(MS({color:0x30383d,roughness:.5}));
const liq=(c,o=.55)=>MS({color:c,roughness:.15,transparent:true,opacity:o,depthWrite:false});

// ---- geometri yardımcıları
const V2=(r,y)=>new THREE.Vector2(r,y),V3=(x,y,z)=>new THREE.Vector3(x,y,z),grp=()=>new THREE.Group();
// Cam: önce arka yüzler, sonra ön yüzler çizilsin diye her üçgen iki kez yazılır (ilk yarı ters yönlü). Böylece tek çizimde doğru sıra: yoksa cam diplerinde dişli lekeler çıkar.
function camGeo(g){if(g.userData.cam)return g;const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,n=P.count,o=new THREE.BufferGeometry();let ix=g.index?Array.from(g.index.array):Array.from({length:n},(_,i)=>i);
 if(g.type==='LatheGeometry'){const a=g.parameters.points.length-1,b=g.parameters.segments,y=[];for(let j=0;j<a;j++)for(let i=0;i<b;i++){const k=(i*a+j)*6;for(let q=0;q<6;q++)y.push(ix[k+q])}ix=y}
 const cift=(A,t,k)=>{const v=new Float32Array(n*2*t);for(let i=0;i<n*t;i++){v[i]=A.array[i]*k;v[i+n*t]=A.array[i]}return new THREE.BufferAttribute(v,t)};
 o.setAttribute('position',cift(P,3,1));o.setAttribute('normal',cift(N,3,-1));if(U)o.setAttribute('uv',cift(U,2,1));const I=[];for(let i=0;i<ix.length;i+=3)I.push(ix[i],ix[i+2],ix[i+1]);for(const v of ix)I.push(v+n);o.setIndex(I);o.userData.cam=1;g.dispose();return o}
function mesh(geo,m){if(m===glass||m===glassT||m===amber)geo=camGeo(geo);const o=new THREE.Mesh(geo,m);const tr=m.transparent||m.transmission>0;o.castShadow=!tr;o.receiveShadow=true;o.renderOrder=(m===glass||m===glassT||m===amber||m===plastic)?3:(tr?1:0);return o}
// keskin köşelerin iki yanına çok yakın birer nokta eklenir: yoksa yüzey yönü köşede yumuşar ve cam diplerinde siyah sivri lekeler çıkar
function koseler(p){const o=[p[0]];for(let i=1;i<p.length-1;i++){const [a,b,c]=[p[i-1],p[i],p[i+1]],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);
 if(lu>.02&&lv>.02&&(u[0]*v[0]+u[1]*v[1])/(lu*lv)>-.64){const e=.004;o.push([b[0]+u[0]/lu*e,b[1]+u[1]/lu*e],[b[0]+v[0]/lv*e,b[1]+v[1]/lv*e])}else o.push(b)}o.push(p[p.length-1]);return o}
const L=(p,m,s=40)=>mesh(new THREE.LatheGeometry((p.length>2?koseler(p):p).map(q=>V2(q[0],q[1])),s),m);
const cylG=(rt,rb,h,s=28)=>new THREE.CylinderGeometry(rt,rb,h,s);
const cylBG=(r,h,s=24)=>{const g=new THREE.CylinderGeometry(r,r,h,s);g.translate(0,h/2,0);return g};
const box=(x,y,z,m)=>mesh(new THREE.BoxGeometry(x,y,z),m);
const sph=(r,m,s=16)=>mesh(new THREE.SphereGeometry(r,s,Math.max(8,s*.7|0)),m);
function at(g,o,x=0,y=0,z=0){o.position.set(x,y,z);g.add(o);return o}
function rod(a,b,r,m){const d=b.clone().sub(a),o=mesh(cylG(r,r,d.length(),12),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return o}
const tubeC=(pts,r,m,s=40)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V3(...p))),s,r,10),m);
function interp(p,y){for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];if(b[1]>a[1]&&y>=a[1]&&y<=b[1])return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}return y<p[0][1]?p[0][0]:p[p.length-1][0]}
function fillG(p,y0,y1,ins=.012,dip=0){const ys=[y0];p.forEach(q=>{if(q[1]>y0&&q[1]<y1)ys.push(q[1])});ys.push(y1);const pts=[V2(0,y0)];ys.forEach(y=>pts.push(V2(Math.max(.002,interp(p,y)-ins),y)));if(dip>.004){const R=Math.max(.002,interp(p,y1)-ins);for(let i=1;i<10;i++){const q=1-i/10;pts.push(V2(R*q,y1-dip*Math.exp(-q*q*7)))}pts.push(V2(0,y1-dip))}else pts.push(V2(0,y1));return new THREE.LatheGeometry(pts,36)}
function liqIn(g,p,y0,y1,c,o=.5,ins=.012){const m=mesh(fillG(p,y0,Math.max(y1,y0+.002),ins),liq(c,o));g.add(m);Object.assign(g.userData,{liq:m,lp:p,ly0:y0,lv:y1,lins:ins});m.visible=y1>y0+.004;return m}
function setLevel(g,y){const u=g.userData;if(!u.liq||Math.abs(y-u.lv)<.002)return;u.lv=y;u.liq.geometry.dispose();u.liq.geometry=fillG(u.lp,u.ly0,Math.max(y,u.ly0+.002),u.lins);u.liq.visible=y>u.ly0+.004}
function marksP(g,p,ys,arc=.45){ys.forEach(y=>{const t=mesh(new THREE.TorusGeometry(interp(p,y)+.002,.0022,4,24,Math.PI*arc),ink);t.rotation.x=Math.PI/2;at(g,t,0,y,0)})}
function clampTo(g,a,b,r=.06){at(g,box(.08,.08,.08,dark),a.x,a.y,a.z);const d=b.clone().sub(a),n=d.length();g.add(rod(a,a.clone().add(d.multiplyScalar((n-r)/n)),.012,metal));const t=mesh(new THREE.TorusGeometry(r,.014,8,24),metal);t.position.copy(b);t.rotation.x=Math.PI/2;g.add(t)}
function tupPts(r,h){const p=[[0,0]];for(let a=1;a<=8;a++){const t=a/8*Math.PI/2;p.push([Math.sin(t)*r,r-Math.cos(t)*r])}p.push([r,h],[r+.01,h+.015]);return p}
function txtTex(s,w=256,h=64,bg='#0d1a12',fg='#7dff9b'){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font='bold 40px monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(s,w/2,h/2+2);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}



// ================= MALZEME MODELLERİ =================
const ERL=[[0,0],[.4,0],[.42,.03],[.12,.7],[.12,.95],[.14,.97]];
const AY=[[.016,.3],[.05,.34],[.16,.5],[.22,.7],[.2,.85],[.1,.98],[.04,1.02],[.04,1.12],[.05,1.13]];
const BLN=(()=>{const p=[];for(let i=0;i<=14;i++){const t=i/14*(Math.PI-.2);p.push([.3*Math.sin(t),.3-.3*Math.cos(t)])}p.push([.06,.85],[.075,.87]);return p})();
const B={
beher(o){const g=grp(),r=o.r||.35,h=o.h||.8,p=[[0,0],[r,0],[r,h],[r+.04,h+.03]];at(g,L(p,glass));marksP(g,p,[.25,.4,.55,.7].map(v=>v*h));liqIn(g,p,.012,o.f??.35*h,o.c??0x9fd0f0,o.o??.5);return g},
erlen(o){const g=grp(),s=o.s||1,p=ERL.map(([r,y])=>[r*s,y*s]);at(g,L(p,o.m||glass));marksP(g,p,[.15,.25,.35].map(v=>v*s));liqIn(g,p,.012*s,o.f??.22*s,o.c??0xeaf5ff,o.o??.45);return g},
balonjoje(){const g=grp(),p=[[0,0],[.25,0],[.33,.12],[.34,.25],[.28,.4],[.07,.5],[.06,1.3],[.08,1.32]];at(g,L(p,glass));liqIn(g,p,.012,1.1,0xbfe8c8,.55,.01);
 const r=mesh(new THREE.TorusGeometry(.062,.003,6,32),ink);r.rotation.x=Math.PI/2;at(g,r,0,1.1,0);at(g,mesh(cylG(.07,.06,.08),blue),0,1.36,0);return g},
mezur(o){const g=grp(),p=[[0,.04],[.09,.04],[.09,1.3],[.115,1.32]];at(g,mesh(cylG(.17,.17,.04,6),glassT),0,.02,0);at(g,L(p,glass));
 marksP(g,p,Array.from({length:10},(_,i)=>.15+i*.11),.3);liqIn(g,p,.045,o.f??.6,o.c??0xcfdcff,.55,.008);return g},
buret(o){const g=grp();at(g,L([[.006,0],[.03,.11],[.04,.14]],glass));const sc=at(g,mesh(cylG(.022,.022,.16),ptfe),0,.1,0);sc.rotation.z=Math.PI/2;at(g,box(.03,.09,.02,blue),.09,.1,0);
 at(g,L([[.04,.14],[.05,.16],[.05,1.55],[.062,1.57]],glass));for(let i=0;i<6;i++){const r=mesh(new THREE.TorusGeometry(.051,.0025,6,32),ink);r.rotation.x=Math.PI/2;at(g,r,0,1.45-i*.24,0)}
 const m=liq(o.c??0xdcefff,.5),lq=at(g,mesh(cylBG(.042,1.29),m),0,.16,0);g.userData.lm=m;g.userData.setV=v=>lq.scale.y=Math.max(.01,(1.29-v/50*1.2)/1.29);return g},
pipet(){const g=grp();at(g,L([[.006,0],[.025,.1],[.025,.45],[.07,.55],[.07,.7],[.025,.8],[.025,1.25],[.028,1.26]],glass,24));const r=mesh(new THREE.TorusGeometry(.027,.003,6,24),ink);r.rotation.x=Math.PI/2;at(g,r,0,1.05,0);return g},
dpipet(){const g=grp(),p=[[.006,0],[.022,.08],[.022,1.25],[.026,1.26]];at(g,L(p,glass,24));marksP(g,p,Array.from({length:14},(_,i)=>.2+i*.07),.3);return g},
puar(){const g=grp();at(g,mesh(cylBG(.02,.2),rubber));const b=at(g,sph(.11,rubber,24),0,.31,0);b.scale.y=1.15;at(g,mesh(cylBG(.035,.07),rubber),0,.42,0);at(g,sph(.035,rubber),.11,.31,0);at(g,sph(.03,rubber),.02,.13,0);return g},
damlalik(){const g=grp();at(g,L([[.004,0],[.012,.06],[.02,.25],[.022,.58]],glass,24));at(g,L([[.026,.56],[.03,.6],[.04,.72],[.036,.82],[0,.86]],rubberO,24));return g},
tup(o){const g=grp(),r=o.r||.07,h=o.h||.75,p=tupPts(r,h);at(g,L(p,glass,24));if(o.c!==null)liqIn(g,p,.004,o.f??.3,o.c??0x3a8fd8,.75,.008);return g},
tupluk(){const g=grp();at(g,box(1.1,.03,.28,wood),0,.42,0);at(g,box(1.1,.03,.28,wood),0,.015,0);at(g,box(.03,.42,.28,wood),-.54,.21,0);at(g,box(.03,.42,.28,wood),.54,.21,0);
 [0xff5fa2,0x3a8fd8,null,0xf2c230,0x3fb36b,null].forEach((c,i)=>{const t=B.tup({c,f:.28});t.position.set(-.4+i*.16,.03,0);g.add(t)});return g},
tupmasasi(){const g=grp();at(g,box(.5,.05,.06,wood),-.25,.03,0);const a=at(g,box(.38,.012,.05,metal),.17,.055,0);a.rotation.z=.06;const b=at(g,box(.38,.012,.05,metal),.17,.012,0);b.rotation.z=-.06;
 const s=mesh(new THREE.TorusGeometry(.03,.008,8,16),metal);s.rotation.y=Math.PI/2;at(g,s,.02,.035,0);return g},
huni(o){const g=grp();at(g,L([[.025,0],[.03,0],[.03,.3],[.3,.6],[.32,.62]],glass));if(o.paper)at(g,L([[.035,.34],[.27,.585]],paper,32));return g},
ayirma(){const g=grp();at(g,L([[.012,0],[.016,0],[.016,.25]],glass,20));at(g,mesh(cylBG(.026,.06,20),glassT),0,.24,0);const sc=at(g,mesh(cylG(.022,.022,.1),ptfe),0,.27,0);sc.rotation.z=Math.PI/2;at(g,box(.02,.07,.015,blue),.06,.27,0);
 at(g,L(AY,glass));const st=at(g,mesh(cylG(.045,.035,.08),ptfe),0,1.16,0);g.userData.stopper=st;g.userData.layers=[];
 g.userData.setLayers=arr=>{g.userData.layers.forEach(m=>{g.remove(m);m.geometry.dispose();m.material.dispose()});g.userData.layers=arr.filter(l=>l[1]-l[0]>.004).map(([y0,y1,c,o])=>{const m=mesh(fillG(AY,y0,y1,.01),liq(c,o));g.add(m);return m})};return g},
baget(){const g=grp();at(g,mesh(cylBG(.016,1,12),glassT));return g},
saat(){const g=grp(),p=[];for(let i=0;i<=10;i++)p.push([.3*i/10,.01+.07*(i/10)**2]);at(g,L(p,glassT));return g},
petri(){const g=grp();at(g,L([[0,0],[.3,0],[.3,.05]],glass));at(g,mesh(cylG(.29,.29,.03,40),liq(0xe7c25f,.85)),0,.017,0);
 [[.1,.05],[-.12,.08],[.02,-.14],[-.05,-.02],[.15,-.1]].forEach(([x,z])=>{const c=at(g,sph(.025,solid,10),x,.033,z);c.scale.y=.4});at(g,L([[0,.085],[.315,.085],[.315,.055]],glass),.09,0,.04);return g},
balon(o){const g=grp();at(g,L(BLN,glass));if(o.stones)for(let i=0;i<4;i++)at(g,mesh(new THREE.DodecahedronGeometry(.022),stoneM),(i-1.5)*.05,.025,(i%2-.5)*.06);liqIn(g,BLN,.012,o.f??.25,o.c??0xcfe6f7,.5);return g},
liebig(){const g=grp();at(g,L([[.022,0],[.025,0],[.025,1.7],[.022,1.7]],glass,20));at(g,L([[.026,.14],[.07,.2],[.07,1.5],[.026,1.56]],glass));
 [.28,1.42].forEach(y=>{const a=at(g,mesh(cylG(.018,.018,.13,12),glass),.125,y,0);a.rotation.z=Math.PI/2});
 const w=at(g,mesh(cylBG(.066,1.28),liq(0x7fc4ec,.28)),0,.21,0);w.visible=false;g.userData.water=w;return g},
vigreux(){const g=grp();at(g,L([[.045,0],[.05,0],[.05,.8],[.056,.82]],glass,28));for(let i=0;i<6;i++)for(let k=0;k<3;k++){const a=k*2.09+i*.6;at(g,sph(.014,glassT,8),Math.cos(a)*.036,.1+i*.12,Math.sin(a)*.036)}return g},
termometre(){const g=grp();at(g,mesh(cylBG(.016,.98,14),glassT),0,.04,0);at(g,sph(.022,rubber,14),0,.035,0);const c=at(g,mesh(cylBG(.0055,1,8),rubber),0,.05,0);
 for(let i=0;i<10;i++){const t=mesh(new THREE.TorusGeometry(.017,.0018,4,16,Math.PI*.35),ink);t.rotation.x=Math.PI/2;at(g,t,0,.15+i*.08,0)}g.userData.setT=T=>c.scale.y=.1+Math.min(1,Math.max(0,T/110))*.82;g.userData.setT(20);return g},
baslik(){const g=grp();at(g,L([[.045,0],[.05,0],[.05,.45],[.056,.47]],glass,28));const a=at(g,mesh(new THREE.CylinderGeometry(.035,.035,.44,20,1,true),glass),.2125,.2735,0);a.rotation.z=-1.8308;
 at(g,mesh(cylG(.05,.045,.06),dark),0,.49,0);return g},
alonj(){const g=grp();g.add(tubeC([[0,0,0],[.25,-.07,0],[.31,-.15,0],[.33,-.26,0],[.33,-.42,0]],.03,glass));const n=at(g,mesh(cylG(.012,.012,.1,10),glass),.2,.0,0);return g},
buchner(o){const g=grp();at(g,L([[.025,0],[.03,0],[.03,.18],[.05,.22],[.18,.24],[.2,.26],[.2,.48],[.18,.48],[.18,.28],[0,.28]],porc));
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2,r=i%2?.12:.06;const d=mesh(new THREE.CircleGeometry(.012,10),ink);d.rotation.x=-Math.PI/2;at(g,d,Math.cos(a)*r,.282,Math.sin(a)*r)}
 at(g,L([[.035,.0],[.055,.03],[.075,.17],[.04,.17]],rubber,24));return g},
nuce(o){const g=grp(),s=1.1,p=ERL.map(([r,y])=>[r*s,y*s]);at(g,L(p,glassT));const a=at(g,mesh(cylG(.02,.02,.2,12),glassT),.22,.92,0);a.rotation.z=Math.PI/2;liqIn(g,p,.013,o.f??.012,0xf4f0dc,.5);return g},
desikator(){const g=grp(),p=[[0,0],[.3,0],[.42,.25],[.44,.45],[.48,.47],[.48,.5]];at(g,L(p,glassT));liqIn(g,p,.012,.2,0x3d7be0,.85);at(g,mesh(cylG(.38,.38,.02,40),porc),0,.3,0);
 at(g,L([[.48,.52],[.47,.56],[.35,.72],[.1,.78],[0,.78]],glassT));at(g,sph(.05,glassT),0,.82,0);return g},
kroze(){const g=grp();at(g,L([[0,0],[.08,0],[.12,.2],[.11,.2],[.075,.015],[0,.015]],porc,32));at(g,L([[0,.225],[.13,.21],[.13,.2],[0,.215]],porc,32));at(g,sph(.025,porc,10),0,.23,0);return g},
krozemasasi(){const g=grp();[1,-1].forEach(s=>g.add(tubeC([[0,.02,0],[.3,.03,s*.03],[.55,.035,s*.05],[.66,.03,s*.02],[.74,.02,s*.035]],.011,metal)));return g},
kapsul(){const g=grp();at(g,L([[0,0],[.12,0],[.24,.05],[.32,.14],[.35,.17],[.33,.17],[.3,.14],[.22,.06],[.1,.02],[0,.02]],porc));return g},
havan(){const g=grp();at(g,L([[0,0],[.2,0],[.22,.02],[.28,.12],[.3,.26],[.27,.27],[.25,.14],[.18,.08],[0,.07]],porc));const p=at(g,L([[0,0],[.05,.02],[.06,.08],[.035,.2],[.03,.45],[.035,.5],[0,.52]],porc,24),.02,.08,0);p.rotation.z=-.55;return g},
bunsen(o){const g=grp();at(g,L([[0,0],[.25,0],[.25,.04],[.2,.07],[.06,.09],[0,.09]],dark));at(g,mesh(cylG(.045,.045,.62),metal),0,.4,0);at(g,mesh(cylG(.056,.056,.08),dark),0,.2,0);const n=at(g,mesh(cylG(.02,.02,.22,12),metal),.13,.06,0);n.rotation.z=Math.PI/2;
 const f=grp();f.position.y=.71;g.add(f);const cone=(r,h,c,op)=>{const cg=new THREE.ConeGeometry(r,h,24,1,true);cg.translate(0,h/2,0);const m=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.userData.noPick=1;f.add(m);return m};
 const fo=cone(.05,.36,0x3f6dff,.6),fi=cone(.03,.15,0x9fe8ff,.85);f.visible=!!o.on;g.userData.flame=f;g.userData.anim=t=>{f.scale.y=1+Math.sin(t*31)*.05+Math.random()*.04};return g},
karistirici(){const g=grp();at(g,box(.6,.16,.7,body),0,.08,0);at(g,box(.6,.1,.02,panelM),0,.07,.36);const pm=MS({color:0xe7e7e3,roughness:.4,emissive:0xff3010,emissiveIntensity:0});at(g,mesh(cylG(.27,.27,.03,40),pm),0,.175,-.02);
 [-.15,.15].forEach(x=>{const k=at(g,mesh(cylG(.04,.04,.04,20),dark),x,.07,.39);k.rotation.x=Math.PI/2});g.userData.glow=on=>pm.emissiveIntensity=on?.55:0;return g},
balik(){const g=grp();const c=at(g,mesh(new THREE.CapsuleGeometry(.022,.1,6,12),ptfe),0,.022,0);c.rotation.z=Math.PI/2;return g},
ceper(){const g=grp();const fm=MS({color:0x8a95a0,roughness:.9,emissive:0xff4a10,emissiveIntensity:0});at(g,L([[0,0],[.42,0],[.45,.05],[.45,.3],[.43,.33],[.32,.33]],dark));
 const p=[];for(let i=0;i<=10;i++){const t=i/10*Math.PI/2;p.push([.31*Math.sin(t),.33-.31*Math.cos(t)])}at(g,L(p,fm));at(g,box(.18,.1,.06,panelM),0,.12,.44);g.userData.glow=on=>fm.emissiveIntensity=on?.45:0;return g},
sacayagi(){const g=grp();const t=mesh(new THREE.TorusGeometry(.25,.012,8,40),metal);t.rotation.x=Math.PI/2;at(g,t,0,.6,0);for(let i=0;i<3;i++){const a=i*2.094;g.add(rod(V3(Math.cos(a)*.25,.6,Math.sin(a)*.25),V3(Math.cos(a)*.33,0,Math.sin(a)*.33),.012,metal))}
 at(g,box(.55,.008,.55,dark),0,.616,0);at(g,mesh(cylG(.16,.16,.01,32),white),0,.622,0);return g},
spor(o){const g=grp(),h=o.h||2.2;at(g,box(o.bw||.38,.05,o.bd||.5,dark),o.bx||0,.025,o.bz??.16);at(g,mesh(cylBG(.022,h,14),metal),0,.05,0);if(!o.bare)clampTo(g,V3(0,1.3,0),V3(0,1.3,.45));return g},
halka(o){const g=grp(),t=mesh(new THREE.TorusGeometry(.12,.012,8,32),metal);t.rotation.x=Math.PI/2;g.add(t);const to=o.to||V3(-.45,0,0),d=to.clone().normalize();g.add(rod(d.clone().multiplyScalar(.12),to,.01,metal));at(g,box(.08,.08,.08,dark),to.x,to.y,to.z);return g},
piset(){const g=grp();at(g,L([[0,0],[.17,0],[.19,.03],[.19,.5],[.12,.62],[.06,.66]],plastic));at(g,mesh(cylBG(.17,.3),liq(0xd6f0ff,.35)),0,.01,0);at(g,mesh(cylG(.065,.065,.09),blue),0,.7,0);
 g.add(tubeC([[0,.74,0],[0,.92,0],[.08,1.01,0],[.24,.98,0]],.013,ptfe,24));return g},
spatul(){const g=grp();at(g,box(.7,.008,.028,metal),0,.01,0);const s=at(g,sph(.04,metal,14),-.37,.012,0);s.scale.set(1.3,.2,1);at(g,box(.12,.006,.05,metal),.4,.01,0);return g},
terazi(){const g=grp();at(g,box(.7,.14,.8,body),0,.07,0);at(g,box(.7,.06,.2,body),0,.17,-.3);const d=at(g,box(.26,.07,.012,MS({map:txtTex('0,0000 g'),emissive:0xffffff,emissiveMap:txtTex('0,0000 g'),emissiveIntensity:.6})),0,.08,.406);
 at(g,mesh(cylG(.13,.13,.012,32),metal),0,.15,.05);at(g,box(.62,.42,.56,glass),0,.36,.06);at(g,box(.64,.015,.58,body),0,.575,.06);[-.15,.15].forEach(x=>at(g,box(.06,.03,.012,panelM),x,.03,.406));return g},
kristalizuvar(o){const g=grp(),R=o.r||.42,p=[[0,0],[R,0],[R,.22],[R+.03,.24]];at(g,L(p,glass));if(o.ice){liqIn(g,p,.01,.15,0xcfe9f7,.4);for(let i=0;i<12;i++){const a=i*.52,r=R-.09;const c=at(g,box(.09,.08,.09,glassT),Math.cos(a)*r,.12,Math.sin(a)*r);c.rotation.set(a,a*2,0)}}return g},
sise(){const g=grp();at(g,L([[0,0],[.16,0],[.17,.02],[.17,.45],[.1,.55],[.05,.6],[.05,.7],[.06,.72]],amber));at(g,L([[0,.69],[.045,.69],[.05,.76],[.07,.8],[0,.83]],glassT,24));
 const lb=mesh(new THREE.CylinderGeometry(.172,.172,.18,32,1,true,-.6,1.2),white);at(g,lb,0,.25,0);return g},
taslar(){const g=grp();for(let i=0;i<9;i++){const s=at(g,mesh(new THREE.DodecahedronGeometry(.03+(i%3)*.008),stoneM),Math.cos(i*2.4)*.12*(i%4+1)/3,.03,Math.sin(i*2.4)*.12*(i%4+1)/3);s.rotation.set(i,i*2,i*3)}return g},
kriko(o){const g=grp(),h=o.h||.45;at(g,box(.5,.03,.42,metal),0,h-.015,0);at(g,box(.5,.03,.42,metal),0,.015,0);const ln=Math.hypot(.4,h-.06),an=Math.atan2(h-.06,.4);
 [.17,-.17].forEach(z=>[1,-1].forEach(s=>{const b=at(g,box(ln,.025,.02,dark),0,h/2,z);b.rotation.z=s*an}));const sc=at(g,mesh(cylG(.012,.012,.62,10),metal),0,h/2,0);sc.rotation.z=Math.PI/2;at(g,sph(.035,dark),.32,h/2,0);return g}
};



// ================= YARDIMCILAR =================
let TG=null;
function make(id,o){const g=B[id](o||{});g.userData.id=id;return g}
function put(id,x=0,y=0,z=0,o){const g=make(id,o);g.position.set(x,y,z);TG.add(g);return g}
function dispose(o){o.traverse(m=>{if(m.isMesh||m.isSprite){m.geometry&&m.geometry.dispose();const ms=Array.isArray(m.material)?m.material:[m.material];ms.forEach(t=>{if(t&&!SH.has(t)){t.map&&t.map.dispose();t.dispose()}})}});o.parent&&o.parent.remove(o)}
function ctex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANI;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
function rep(t,x,y){const c=t.clone();c.needsUpdate=true;c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(x,y);return c}
function noise(x,w,h,n,cols,a0,a1,s0,s1){for(let i=0;i<n;i++){x.globalAlpha=a0+Math.random()*(a1-a0);x.fillStyle=cols[Math.random()*cols.length|0];const s=s0+Math.random()*(s1-s0);x.fillRect(Math.random()*w,Math.random()*h,s,s)}x.globalAlpha=1}
function rrect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function wrapText(x,t,maxW){const ws=t.split(' '),ls=[];let l='';ws.forEach(w=>{const tt=l?l+' '+w:w;if(x.measureText(tt).width>maxW&&l){ls.push(l);l=w}else l=tt});if(l)ls.push(l);return ls}
function boxAt(w,h,d,m,x,y,z,par=scene,cast=true){const o=box(w,h,d,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;par.add(o);return o}
function sprite(text,par,x,y,z){const c=document.createElement('canvas'),k=c.getContext('2d');const F='800 60px Manrope, system-ui, sans-serif';k.font=F;const w=Math.ceil(k.measureText(text).width)+64;c.width=w;c.height=96;k.font=F;
 k.fillStyle='rgba(14,20,23,.82)';rrect(k,0,0,w,96,48);k.fill();k.fillStyle='#ffffff';k.textBaseline='middle';k.fillText(text,32,50);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(w/96*1.25,1.25,1);s.position.set(x,y,z);s.userData.noPick=1;s.raycast=()=>{};s.renderOrder=5;par.add(s);return s}

// ================= IŞIK VE YANSIMA =================
{const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();
 const bx=new THREE.Mesh(new THREE.BoxGeometry(80,30,60),new THREE.MeshBasicMaterial({color:0x7a8084,side:THREE.BackSide}));bx.position.y=15;es.add(bx);
 const pl=(w,h,c,x,y,z,rx=0,ry=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);es.add(m)};
 [[-20,-12],[20,-12],[-20,12],[20,12],[0,0]].forEach(([x,z])=>pl(12,5,new THREE.Color(7,7,6.6),x,29.6,z,Math.PI/2));
 pl(44,11,new THREE.Color(2.4,2.8,3.4),-16,18.5,-29.8);pl(80,60,new THREE.Color(.32,.33,.32),0,.05,0,-Math.PI/2);
 scene.environment=pm.fromScene(es,.04).texture;}
scene.add(new THREE.HemisphereLight(0xf1f5ff,0x6d655c,.32));
const sun=new THREE.DirectionalLight(0xffe7c4,.62);sun.position.set(-18,46,-62);scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-50,right:50,top:46,bottom:-46,near:10,far:170});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
[[-20,-12],[20,-12],[-20,12],[20,12]].forEach(([x,z])=>{const p=new THREE.PointLight(0xfff6ea,.3,90,1);p.position.set(x,27,z);scene.add(p)});

// ================= DOKULAR =================
const floorT=ctex(512,512,(x,w,h)=>{x.fillStyle='#bcc4bf';x.fillRect(0,0,w,h);noise(x,w,h,14000,['#9aa39e','#d9ded9','#88908b','#e9ece7','#a9b8b0'],.12,.45,1,3);x.strokeStyle='rgba(55,64,60,.28)';x.lineWidth=2;for(let i=0;i<=2;i++){x.beginPath();x.moveTo(i*w/2,0);x.lineTo(i*w/2,h);x.stroke();x.beginPath();x.moveTo(0,i*h/2);x.lineTo(w,i*h/2);x.stroke()}},[80/12,60/12]);
const wallT=ctex(256,256,(x,w,h)=>{x.fillStyle='#f0d1aa';x.fillRect(0,0,w,h);noise(x,w,h,3000,['#e6c69e','#f6dcbc'],.2,.5,1,4)},[1,1]);
const ceilT=ctex(256,256,(x,w,h)=>{x.fillStyle='#f2f3ef';x.fillRect(0,0,w,h);noise(x,w,h,2500,['#e1e3de','#fafaf8'],.3,.6,1,2);x.strokeStyle='#c4c8c2';x.lineWidth=5;x.strokeRect(0,0,w,h)},[80/6,60/6]);
const epoxyT=ctex(512,512,(x,w,h)=>{x.fillStyle='#2f69a3';x.fillRect(0,0,w,h);noise(x,w,h,7000,['#4a86c2','#25588c','#6aa0d6','#1f4f80'],.15,.5,1,2)},[6,2]);
const doorT=ctex(256,512,(x,w,h)=>{x.fillStyle='#d4d8d2';x.fillRect(0,0,w,h);noise(x,w,h,2500,['#c9cec8','#dfe2dc'],.3,.6,1,3);x.fillStyle='rgba(40,46,44,.55)';x.fillRect(0,0,4,h);x.fillRect(w-4,0,4,h);x.fillRect(0,0,w,4);x.fillRect(0,h-4,w,4);
 const g=x.createLinearGradient(0,44,0,58);g.addColorStop(0,'#c9d0d3');g.addColorStop(1,'#7b858a');x.fillStyle=g;rrect(x,w/2-60,44,120,14,7);x.fill()});
const skyT=ctex(512,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7fa9d6');g.addColorStop(.6,'#cfdeea');g.addColorStop(1,'#e9eef2');x.fillStyle=g;x.fillRect(0,0,w,h);
 const m=(pts,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,h);pts.forEach(([a,b])=>x.lineTo(a*w,b*h));x.lineTo(w,h);x.fill()};
 m([[0,.62],[.12,.48],[.22,.56],[.36,.38],[.48,.52],[.6,.44],[.74,.58],[.88,.46],[1,.55]],'#dfe7ee');m([[0,.7],[.16,.6],[.3,.68],[.45,.6],[.62,.7],[.8,.62],[1,.7]],'#b9c7d1');m([[0,.86],[.2,.8],[.4,.84],[.6,.79],[.8,.84],[1,.8]],'#f4f6f8');
 for(let i=0;i<40;i++){const a=Math.random()*w,b=h*.8+Math.random()*h*.06;x.fillStyle='#2f3d36';x.beginPath();x.moveTo(a,b-18-Math.random()*14);x.lineTo(a-7,b+6);x.lineTo(a+7,b+6);x.fill()}});

// ---- akan su, ısıtıcı, musluk, simgeler, bilgi
const flowT=ctex(256,32,(x,w,h)=>{x.fillStyle='#2b7bd6';x.fillRect(0,0,w,h);for(let i=0;i<4;i++){const g=x.createLinearGradient(i*64,0,i*64+64,0);g.addColorStop(0,'rgba(170,220,255,0)');g.addColorStop(.7,'rgba(195,235,255,.95)');g.addColorStop(1,'rgba(170,220,255,0)');x.fillStyle=g;x.fillRect(i*64,0,64,h)}},[7,1]);
const jackT=ctex(32,256,(x,w,h)=>{x.fillStyle='#3a8fe0';x.fillRect(0,0,w,h);for(let i=0;i<4;i++){const g=x.createLinearGradient(0,i*64,0,i*64+64);g.addColorStop(0,'rgba(200,236,255,0)');g.addColorStop(.6,'rgba(215,242,255,.92)');g.addColorStop(1,'rgba(200,236,255,0)');x.fillStyle=g;x.fillRect(0,i*64,w,64)}},[3,3]);
const flowM=sh(MS({map:flowT,emissive:0x1c63b8,emissiveIntensity:.45,roughness:.2}));
const jackM=sh(MS({map:jackT,emissive:0x1c63b8,emissiveIntensity:.3,roughness:.15,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide}));
const hoseClr=sh(MS({color:0xeadfca,roughness:.35,transparent:true,opacity:.42,depthWrite:false}));
function iconTex(kind){return ctex(128,128,(x)=>{x.fillStyle=kind==='su'?'#1f7ae0':'#ff5a1f';x.beginPath();x.arc(64,64,60,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=6;x.stroke();x.fillStyle='#fff';x.beginPath();
 if(kind==='su'){x.moveTo(64,20);x.bezierCurveTo(70,34,96,60,96,78);x.arc(64,78,32,0,Math.PI);x.bezierCurveTo(32,60,58,34,64,20)}
 else{x.moveTo(64,16);x.bezierCurveTo(92,46,102,70,90,94);x.quadraticCurveTo(80,112,64,112);x.quadraticCurveTo(44,112,36,94);x.bezierCurveTo(28,70,44,62,52,40);x.bezierCurveTo(58,58,68,58,64,16)}x.fill()})}
const ICT={};
function icon(kind,par,x,y,z,s=.26){ICT[kind]=ICT[kind]||sh(new THREE.SpriteMaterial({map:iconTex(kind),transparent:true,depthTest:false}));const sp=new THREE.Sprite(ICT[kind]);sp.scale.set(s,s,1);sp.position.set(x,y,z);sp.userData.noPick=1;sp.userData.s=s;sp.raycast=()=>{};sp.renderOrder=9;sp.visible=false;par.add(sp);return sp}
{const _l=B.liebig;B.liebig=o=>{const g=_l(o);const w=g.userData.water;w.material.dispose();w.material=jackM;w.renderOrder=2;w.geometry.dispose();const cg=new THREE.CylinderGeometry(.066,.066,1.28,28,1,true);cg.translate(0,-.64,0);w.geometry=cg;w.position.y=1.49;w.scale.y=.001;w.visible=true;return g}}
{const _c=B.ceper;B.ceper=o=>{o=o||{};const g=_c(o);const fm=g.children.map(c=>c.material).find(m=>m&&m.emissive&&m.emissive.getHex()===0xff4a10);
 const led=at(g,sph(.02,MS({color:0x2a2a2a,emissive:0xff2a00,emissiveIntensity:0}),10),.06,.15,.475);const pv=grp();pv.position.set(-.04,.12,.475);g.add(pv);const kn=at(pv,mesh(cylG(.032,.032,.035,16),white));kn.rotation.x=Math.PI/2;at(pv,box(.008,.03,.012,dark),0,.016,.02);
 let L0=null;if(o.light){L0=new THREE.PointLight(0xff6a2a,0,3.2,2);L0.position.set(0,.32,0);g.add(L0)}
 g.userData.glow=on=>{if(fm)fm.emissiveIntensity=on?1:0;led.material.emissiveIntensity=on?2.5:0;pv.rotation.z=on?-1.4:0;if(L0)L0.intensity=on?1.8:0};return g}}
{const _k=B.karistirici;B.karistirici=o=>{const g=_k(o);const g0=g.userData.glow;const led=at(g,sph(.018,MS({color:0x2a2a2a,emissive:0xff2a00,emissiveIntensity:0}),10),0,.09,.375);g.userData.glow=on=>{g0(on);led.material.emissiveIntensity=on?2.5:0};return g}}
{const _b=B.buret;B.buret=o=>{const g=_b(o);const hd=g.children.find(c=>c.material===blue);if(hd){hd.rotation.x=Math.PI/2;g.userData.handle=hd}return g}}
B.musluk=()=>{const g=grp();at(g,mesh(cylG(.07,.08,.03,20),chrome),0,.015,0);at(g,mesh(cylBG(.03,.5,14),chrome));g.add(tubeC([[0,.48,0],[0,.6,0],[0,.62,-.06],[0,.56,-.15],[0,.5,-.16]],.022,chrome,16));
 const pv=grp();pv.position.set(0,.64,0);g.add(pv);at(pv,mesh(cylG(.026,.026,.06,12),chrome));at(pv,box(.22,.028,.04,redM),.1,.03,0);g.userData.set=on=>pv.rotation.y=on?-Math.PI/2:0;return g};
B.gider=()=>{const g=grp();at(g,L([[0,0],[.1,0],[.11,.13],[.095,.13],[.085,.02],[0,.02]],steel,24));const d=mesh(new THREE.CircleGeometry(.035,12),blackM);d.rotation.x=-Math.PI/2;at(g,d,0,.022,0);return g};
function hose(G,pts,id){const c=new THREE.CatmullRomCurve3(pts),o=mesh(new THREE.TubeGeometry(c,48,.025,10),hoseClr),i=mesh(new THREE.TubeGeometry(c,48,.017,8),flowM);o.userData.id=id;i.userData.id=id;i.userData.n=i.geometry.index.count;i.geometry.setDrawRange(0,0);o.castShadow=false;G.add(o,i);return i}
const tagNew=(n0,fix)=>{for(let i=n0;i<scene.children.length;i++){const o=scene.children[i];if(!o.isLight&&!o.userData.floor)o.userData.fix=o.userData.fix||fix}};


function infoOf(id){if(!id)return null;if(id.startsWith&&id.startsWith('chem:')){const c=CHB[id.slice(5)];const x=CHX[c&&c.id]||['',[]];return c?{ad:c.ad,amac:c.ac,veri:`${c.f} · ${x[0]}`,ghs:x[1],dikkat:c.hz?'Tehlikeli madde: eldiven, gözlük ve önlük kullan.':''}:null}if(byId[id])return byId[id];const x=XI[id];return x?{ad:x[0],amac:x[1],dikkat:x[2]||''}:null}

// ================= MALZEME (ODA) =================
const M=o=>sh(MS(o));
const floorM=M({map:floorT,roughness:.5});const ceilM=M({map:ceilT,roughness:.9});
const epoxyM=M({map:epoxyT,roughness:.42,metalness:.02,envMapIntensity:.55});const lamM=M({color:0xd6dad4,roughness:.6});const toeM=M({color:0x2a2f31,roughness:.8});
const whiteP=M({color:0xeef0ee,roughness:.45});const steel=M({color:0xc9ced1,metalness:.9,roughness:.22});const chrome=M({color:0xe8ecee,metalness:1,roughness:.08});
const cabM=M({color:0xdfe3e1,metalness:.25,roughness:.45});const blackM=M({color:0x1e2326,roughness:.5});const redM=M({color:0xc4262e,roughness:.4});
const paneM=sh(new THREE.MeshPhysicalMaterial({color:0xe6f4f8,roughness:.03,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide}));
const OB=[];const PICK=[];
function bench(x0,x1,z0,z1,top=epoxyM){const L=x1-x0,Dd=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
 const dm=sh(MS({map:rep(doorT,L/6,1),roughness:.55})),sm=sh(MS({map:rep(doorT,Dd/6,1),roughness:.55}));
 const b=new THREE.Mesh(new THREE.BoxGeometry(L-.8,7.6,Dd-.8),[sm,sm,lamM,lamM,dm,dm]);b.position.set(cx,4.6,cz);b.castShadow=b.receiveShadow=true;scene.add(b);
 boxAt(L-1.6,.8,Dd-1.6,toeM,cx,.4,cz);const t=boxAt(L+.6,.6,Dd+.6,top,cx,8.7,cz);OB.push([x0,x1,z0,z1]);return t}

// taşınabilir CO₂'li yangın tüpü (duvardaki modelin eldeki hâli ve püskürtme durumu)
const EXT={wall:[],sp:null},EYE={G:null,t:0};
// ================= ODA =================
const room=new THREE.Group();scene.add(room);
{const fl=mesh(new THREE.PlaneGeometry(80,60),floorM);fl.rotation.x=-Math.PI/2;fl.userData.floor=1;fl.receiveShadow=true;room.add(fl);
 const ce=mesh(new THREE.PlaneGeometry(80,60),ceilM);ce.rotation.x=Math.PI/2;ce.position.y=30;ce.castShadow=false;room.add(ce);
 const wall=(w,x,z,ry)=>{const m=mesh(new THREE.PlaneGeometry(w,30),sh(MS({map:rep(wallT,w/10,3),roughness:.92})));m.position.set(x,15,z);m.rotation.y=ry;m.castShadow=false;m.receiveShadow=true;room.add(m)};
 wall(80,0,-30,0);wall(80,0,30,Math.PI);wall(60,-40,0,Math.PI/2);wall(60,40,0,-Math.PI/2);
 const bandM=M({color:0x2f7f86,roughness:.8}),band=(w,x,z,ry)=>{const m=mesh(new THREE.PlaneGeometry(w,11.4),bandM);m.position.set(x,6.7,z);m.rotation.y=ry;m.castShadow=false;m.receiveShadow=true;room.add(m)};
 band(80,0,-29.97,0);band(80,0,29.97,Math.PI);band(60,-39.97,0,Math.PI/2);band(60,39.97,0,-Math.PI/2);
 boxAt(80,.3,.25,whiteP,0,12.45,-29.88,room,false);boxAt(80,.3,.25,whiteP,0,12.45,29.88,room,false);boxAt(.25,.3,60,whiteP,-39.88,12.45,0,room,false);boxAt(.25,.3,60,whiteP,39.88,12.45,0,room,false);
 const sk=M({color:0x3a4144,roughness:.7});boxAt(80,1,.2,sk,0,.5,-29.9,room,false);boxAt(80,1,.2,sk,0,.5,29.9,room,false);boxAt(.2,1,60,sk,-39.9,.5,0,room,false);boxAt(.2,1,60,sk,39.9,.5,0,room,false);
 // tavan lambaları
 const lm=sh(MS({color:0xffffff,emissive:0xfffaf0,emissiveIntensity:1.6}));[[-20,-12],[20,-12],[-20,12],[20,12],[0,0],[0,-20],[0,20]].forEach(([x,z])=>{boxAt(12,.3,4.8,lm,x,29.8,z,room,false);boxAt(12.6,.2,5.4,steel,x,29.95,z,room,false)});
 // pencereler
 const skyM=sh(new THREE.MeshBasicMaterial({map:skyT,toneMapped:false}));
 [-30,-16,-2].forEach(cx=>{const s=mesh(new THREE.PlaneGeometry(12,11),skyM);s.position.set(cx,18.5,-29.85);s.castShadow=false;room.add(s);
  const fr=whiteP;boxAt(12.8,.5,.7,fr,cx,24.25,-29.6,room,false);boxAt(12.8,.5,.7,fr,cx,12.75,-29.6,room,false);boxAt(.5,11.5,.7,fr,cx-6.15,18.5,-29.6,room,false);boxAt(.5,11.5,.7,fr,cx+6.15,18.5,-29.6,room,false);
  boxAt(.3,11,.5,fr,cx,18.5,-29.6,room,false);boxAt(12,.3,.5,fr,cx,21,-29.6,room,false);boxAt(13.4,.35,1.4,fr,cx,12.4,-29.3,room,false);
  const p=mesh(new THREE.PlaneGeometry(12,11),paneM);p.position.set(cx,18.5,-29.45);p.userData.noPick=1;room.add(p)});
 // kapı (ön duvar)
 const dw=M({color:0x8b6a4a,roughness:.55});boxAt(9.4,21.6,.5,whiteP,2,10.8,29.85,room,false);boxAt(8.6,21,.4,dw,2,10.5,29.6,room,false);
 boxAt(2.4,5,.1,paneM,2,15.5,29.38,room,false).userData.noPick=1;const h=boxAt(.25,.25,1.2,chrome,-1.4,10,29.1,room,false);h.rotation.y=Math.PI/2;
 // yangın tüpü, ilk yardım
 const ex=L([[0,0],[.6,0],[.62,.2],[.62,4.2],[.45,4.7],[.18,4.9],[.18,5.3],[0,5.3]],redM,32);ex.position.set(9,2.2,29.1);room.add(ex);ex.userData.fix='yangin';const exk=boxAt(.9,.35,.5,blackM,9.2,7.7,29.1,room,false);exk.userData.fix='yangin';EXT.wall.push(ex,exk);
 {const t=tubeC([[9.3,7.4,29],[9.9,6.6,28.9],[9.9,3.5,28.9],[9.6,2.8,28.9]],.09,blackM);t.userData.fix='yangin';room.add(t);EXT.wall.push(t)}boxAt(1.4,.3,.6,steel,9,2,29.4,room,false).userData.fix='yangin';
 const aid=ctex(128,128,(x,w,h)=>{x.fillStyle='#1d8a4e';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(48,22,32,84);x.fillRect(22,48,84,32)});
 boxAt(3.2,3.2,1,sh(MS({map:aid,roughness:.5})),-9,15,29.45,room,false).userData.fix='ilkyardim';
 // göz duşu (acil göz yıkama)
 {const g=EYE.G=new THREE.Group();g.position.set(-15,0,29.4);g.userData.fix='gozdusu';room.add(g);const yl=M({color:0xf2c21a,roughness:.45}),A=(m,x,y,z)=>{m.position.set(x,y,z);g.add(m);return m};
  A(L([[0,0],[.35,.02],[1.05,.3],[1.3,.62],[1.36,.66],[1.3,.7],[1,.4],[.3,.12],[0,.1]],yl,36),0,8.6,-1.5);g.add(tubeC([[0,8.7,-1.5],[0,7.6,-1.4],[0,7.2,-.6],[0,7.2,0]],.14,chrome));A(boxAt(1.1,1.5,.2,steel,0,0,0,g,false),0,7.6,.1);
  [-1,1].forEach(k=>{g.add(tubeC([[0,8.75,-1.5],[k*.3,8.95,-1.5],[k*.42,9.3,-1.5]],.06,chrome));A(mesh(cylG(.15,.1,.16,18),blackM),k*.42,9.36,-1.5)});
  const lv=A(box(.7,.9,.08,yl),1.55,9.1,-1.5);lv.rotation.z=-.15;
  const t=ctex(256,256,(x,w,h)=>{x.fillStyle='#12804a';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=9;x.strokeRect(12,12,w-24,h-24);x.fillStyle='#fff';x.beginPath();x.ellipse(128,92,66,34,0,0,7);x.fill();x.fillStyle='#12804a';x.beginPath();x.arc(128,92,20,0,7);x.fill();x.strokeStyle='#fff';x.lineCap='round';[-1,1].forEach(k=>{x.beginPath();x.moveTo(128+k*62,186);x.quadraticCurveTo(128+k*50,136,128+k*18,134);x.stroke()});x.font='800 34px Manrope, sans-serif';x.fillStyle='#fff';x.textAlign='center';x.fillText('GÖZ DUŞU',128,228)});
  const sg=mesh(new THREE.PlaneGeometry(2.6,2.6),MS({map:t,roughness:.6}));sg.castShadow=false;sg.rotation.y=Math.PI;A(sg,0,13.2,.3)}
 // tabureler
 [[-12,9.4],[-6,9.6],[6,9.4],[12,9.6]].forEach(([x,z])=>{const s=L([[0,0],[1.5,0],[1.6,.15],[1.5,.5],[0,.55]],blackM,32);s.position.set(x,7,z);s.userData.fix='tabure';room.add(s);const p=mesh(cylG(.2,.2,6.8,12),chrome);p.position.set(x,3.6,z);room.add(p);
  const b=mesh(new THREE.TorusGeometry(1.2,.08,8,32),chrome);b.rotation.x=Math.PI/2;b.position.set(x,2.2,z);room.add(b);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;room.add(rod(V3(x,6.6,z),V3(x+Math.cos(a)*1.6,.05,z+Math.sin(a)*1.6),.1,chrome))}});
 // periyodik tablo
 const PT='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
 const pp=Z=>Z===1?[1,1]:Z===2?[1,18]:Z<=4?[2,Z-2]:Z<=10?[2,Z+8]:Z<=12?[3,Z-10]:Z<=18?[3,Z]:Z<=36?[4,Z-18]:Z<=54?[5,Z-36]:Z<=56?[6,Z-54]:Z===57?[6,3]:Z<=71?[9,Z-54]:Z<=86?[6,Z-68]:Z<=88?[7,Z-86]:Z===89?[7,3]:Z<=103?[10,Z-86]:[7,Z-100];
 const ptT=ctex(2048,1240,(x,w,h)=>{x.fillStyle='#fbfaf6';x.fillRect(0,0,w,h);x.fillStyle='#1d2a33';x.font='800 64px Manrope, sans-serif';x.fillText('PERİYODİK TABLO',64,96);const cw=104,ch=104,ox=36,oy=140;
  PT.forEach((s,i)=>{const Z=i+1,[r,g]=pp(Z);const X=ox+(g-1)*cw*1.03+20,Y=oy+(r-1)*ch*1.02+(r>=9?24:0);x.fillStyle=Z===1?'#eceff1':r>=9?'#a6dccb':g<=2?'#f5a7a2':g>=13&&g<=17?'#f4d98a':g===18?'#d4b9ef':'#a9c7ef';
   x.fillRect(X,Y,cw,ch);x.strokeStyle='#ffffff';x.lineWidth=4;x.strokeRect(X,Y,cw,ch);x.fillStyle='#1d2a33';x.font='600 22px Manrope, sans-serif';x.fillText(Z,X+8,Y+26);x.font='800 46px Manrope, sans-serif';x.fillText(s,X+12,Y+82)})});
 const pt=mesh(new THREE.PlaneGeometry(15,9.1),sh(MS({map:ptT,roughness:.6})));pt.position.set(-39.8,17.55,19);pt.rotation.y=Math.PI/2;pt.castShadow=false;pt.userData.fix='ptablo';room.add(pt);boxAt(.2,9.5,15.4,blackM,-39.95,17.55,19,room,false);
}
// saat
const clkC=document.createElement('canvas');clkC.width=clkC.height=256;const clkT=new THREE.CanvasTexture(clkC);clkT.encoding=THREE.sRGBEncoding;
function drawClock(){const x=clkC.getContext('2d'),d=new Date();x.clearRect(0,0,256,256);x.fillStyle='#fff';x.beginPath();x.arc(128,128,124,0,7);x.fill();x.lineWidth=10;x.strokeStyle='#22292c';x.stroke();
 for(let i=0;i<60;i++){const a=i/60*Math.PI*2,r1=i%5?108:96;x.lineWidth=i%5?2:6;x.beginPath();x.moveTo(128+Math.sin(a)*r1,128-Math.cos(a)*r1);x.lineTo(128+Math.sin(a)*114,128-Math.cos(a)*114);x.stroke()}
 const hand=(a,l,wd,c)=>{x.strokeStyle=c;x.lineWidth=wd;x.lineCap='round';x.beginPath();x.moveTo(128,128);x.lineTo(128+Math.sin(a)*l,128-Math.cos(a)*l);x.stroke()};
 const s=d.getSeconds(),m=d.getMinutes()+s/60,h=d.getHours()%12+m/60;hand(h/12*Math.PI*2,58,10,'#22292c');hand(m/60*Math.PI*2,86,7,'#22292c');hand(s/60*Math.PI*2,96,3,'#d0243d');clkT.needsUpdate=true}
drawClock();{const c=mesh(new THREE.CircleGeometry(1.8,48),sh(MS({map:clkT,roughness:.4})));c.position.set(-39.8,25,2);c.rotation.y=Math.PI/2;c.userData.fix='saat';scene.add(c);const r=mesh(new THREE.TorusGeometry(1.85,.15,10,48),blackM);r.position.set(-39.8,25,2);r.rotation.y=Math.PI/2;scene.add(r)}

// ---- tezgâhlar
bench(-16,16,-6,6);bench(-38,10,-30,-22.2);
// ada üstü raf
{[-15,-5,5,15].forEach(x=>{const p=mesh(cylG(.14,.14,6.4,12),chrome);p.position.set(x,12.2,0);scene.add(p)});boxAt(31,.25,2.2,whiteP,0,14.2,0).userData.fix='raf';boxAt(31,.12,.12,chrome,0,15.4,0)}
// lavabo
const sinkG=new THREE.Group();sinkG.userData.sink=1;scene.add(sinkG);
{const x=-34.5,z=-26;[[4.6,.15,3.8,0,9.07,0],[4.6,1.4,.15,0,9.7,-1.85],[4.6,1.4,.15,0,9.7,1.85],[.15,1.4,3.8,-2.25,9.7,0],[.15,1.4,3.8,2.25,9.7,0]].forEach(a=>boxAt(a[0],a[1],a[2],steel,x+a[3],a[4],z+a[5],sinkG));
 const dr=mesh(new THREE.CircleGeometry(.25,20),blackM);dr.rotation.x=-Math.PI/2;dr.position.set(x,9.16,z);sinkG.add(dr);
 sinkG.add(tubeC([[x,9,-28.6],[x,13,-28.6],[x,14,-27.8],[x,13.6,-26.8],[x,12.6,-26.4]],.16,chrome));[-1,1].forEach(s=>{const k=mesh(cylG(.25,.25,.5,16),chrome);k.position.set(x+s*.9,9.6,-28.5);sinkG.add(k)});
 const wm=liq(0xcfe8f6,.6),w=mesh(cylBG(.06,3.4,10),wm);w.position.set(x,9.2,-26.4);w.visible=false;w.userData.noPick=1;sinkG.add(w);sinkG.userData.water=w}

// ---- çeker ocak
{const n0=scene.children.length;const x0=12,x1=30,cx=21;bench(x0,x1,-30,-21.5);OB.pop();OB.push([x0,x1,-30,-21.3]);
 boxAt(.8,17,8.8,whiteP,x0+.4,17.5,-25.75);boxAt(.8,17,8.8,whiteP,x1-.4,17.5,-25.75);boxAt(17,17,.3,M({color:0xdde2e1,roughness:.5}),cx,17.5,-29.75);
 boxAt(18.4,4,9,whiteP,cx,24,-25.75);boxAt(16.6,.6,.8,steel,cx,15.1,-21.4);boxAt(.4,6.6,.6,steel,x0+.95,18.4,-21.4);boxAt(.4,6.6,.6,steel,x1-.95,18.4,-21.4);
 const sa=mesh(new THREE.PlaneGeometry(16.2,6.4),paneM);sa.position.set(cx,18.5,-21.45);sa.userData.noPick=1;scene.add(sa);
 const lp=mesh(new THREE.PlaneGeometry(15,7),sh(MS({color:0xffffff,emissive:0xffffff,emissiveIntensity:1.2})));lp.rotation.x=Math.PI/2;lp.position.set(cx,21.95,-25.6);scene.add(lp);
 const pl=new THREE.PointLight(0xffffff,.55,24,1.2);pl.position.set(cx,20,-25);scene.add(pl);
 const du=mesh(cylG(1.8,1.8,4,24),steel);du.position.set(cx,28,-26);scene.add(du);boxAt(1.6,.9,.3,blackM,x1-1.6,23,-21.2);
 const led=mesh(new THREE.CircleGeometry(.15,12),sh(new THREE.MeshBasicMaterial({color:0x3dff7a})));led.position.set(x1-1.6,23,-21.04);scene.add(led);tagNew(n0,'cekerocak')}

// ================= KİMYASALLAR =================

const CHB={};CH.forEach(c=>CHB[c.id]=c);


const KC={acid:'#c62f3a',base:'#2d63c8',salt:'#2e8a57',ind:'#7b3fa0',org:'#e0861b',water:'#5f7c88',solid:'#596469'};

function labelTex(ch){return ctex(320,224,(x,w,h)=>{x.fillStyle='#fbfaf5';x.fillRect(0,0,w,h);x.fillStyle=KC[ch.kind];x.fillRect(0,0,w,84);
 x.fillStyle='#fff';let fs=50;x.font=`800 ${fs}px Manrope, sans-serif`;const f=ch.f;while(x.measureText(f).width>w-30&&fs>20){fs-=4;x.font=`800 ${fs}px Manrope, sans-serif`}x.fillText(f,16,60);
 x.fillStyle='#1d2a33';x.font='700 25px Manrope, sans-serif';wrapText(x,ch.ad,w-30-(ch.hz?44:0)).slice(0,3).forEach((l,i)=>x.fillText(l,16,118+i*30));
 if(ch.hz){x.save();x.translate(w-30,h-34);x.rotate(Math.PI/4);x.fillStyle='#fff';x.fillRect(-18,-18,36,36);x.strokeStyle='#d0243d';x.lineWidth=5;x.strokeRect(-18,-18,36,36);x.restore();x.fillStyle='#111';x.font='800 26px Manrope';x.fillText('!',w-35,h-24)}})}
const jarM=M({color:0xf0f1ec,roughness:.55});
function bottle(ch){const g=new THREE.Group();let lr,ly,lh;
 if(ch.kind==='solid'){g.add(L([[0,0],[.42,0],[.44,.05],[.44,1.2],[.36,1.28],[.34,1.32]],jarM,32));const lid=mesh(cylG(.37,.37,.22,32),sh(MS({color:new THREE.Color(KC.solid),roughness:.5})));lid.position.y=1.42;g.add(lid);lr=.445;ly=.62;lh=.72}
 else if(ch.unit==='damla'){const p=[[0,0],[.24,0],[.25,.03],[.25,.62],[.16,.75],[.08,.8],[.08,.88]];g.add(L(p,ch.amb?amber:glassT,28));const lq=mesh(fillG(p,.02,.55,.02),liq(ch.col,.75));g.add(lq);
  const c=mesh(cylG(.1,.1,.14,16),blackM);c.position.y=.95;g.add(c);const b=sph(.085,rubber,14);b.scale.y=1.5;b.position.y=1.12;g.add(b);lr=.255;ly=.35;lh=.42}
 else{const p=[[0,0],[.38,0],[.4,.04],[.4,1.25],[.3,1.42],[.14,1.5],[.13,1.65],[.15,1.68]];g.add(L(p,ch.amb?amber:glassT,32));const lq=mesh(fillG(p,.03,1.05,.025),liq(ch.col,ch.col===0xe3f1ff||ch.col===0xdcefff?.35:.8));g.add(lq);
  const c=mesh(cylG(.17,.17,.24,24),sh(MS({color:new THREE.Color(KC[ch.kind]),roughness:.45})));c.position.y=1.78;g.add(c);lr=.405;ly=.7;lh=.72}
 const lb=mesh(new THREE.CylinderGeometry(lr,lr,lh,32,1,true,-1.1,2.2),MS({map:labelTex(ch),roughness:.6}));lb.position.y=ly;lb.castShadow=false;g.add(lb);g.userData.chem=ch.id;return g}

// ---- kimyasal dolabı
const cab={open:0,a:0};
{const G=new THREE.Group();G.userData.cab=1;scene.add(G);const x0=-40,x1=-34.4,z0=-6,z1=10,cx=(x0+x1)/2,cz=(z0+z1)/2;
 boxAt(.3,21,16,cabM,x0+.15,10.5,cz,G);boxAt(5.6,21,.4,cabM,cx,10.5,z0+.2,G);boxAt(5.6,21,.4,cabM,cx,10.5,z1-.2,G);boxAt(5.8,.5,16.2,cabM,cx,20.75,cz,G);boxAt(5.5,.98,15.8,toeM,cx,.51,cz,G);
 const inner=M({color:0xf4f5f3,roughness:.6});boxAt(.1,19.5,15.2,inner,x0+.32,11,cz,G,false);
 const SY=[2.2,6,9.8,13.6,17.4];SY.forEach(y=>boxAt(5.1,.22,15.2,inner,cx+.1,y,cz,G));
 CH.forEach((ch,i)=>{const sI=Math.floor(i/11),j=i%11;const b=bottle(ch);b.position.set(-37.2,SY[4-sI]+.11,z0+1.0+j*1.34);b.rotation.y=Math.PI/2;scene.add(b);PICK.push(b)});
 const door=(hz,dir)=>{const p=new THREE.Group();p.position.set(x1+.15,0,hz);G.add(p);const W=7.8;
  [[.3,19.6,.4,0,10.8,dir*.2],[.3,19.6,.4,0,10.8,dir*(W-.2)],[.3,.5,W,0,1.25,dir*W/2],[.3,.5,W,0,20.35,dir*W/2],[.3,.4,W,0,7.4,dir*W/2],[.3,.4,W,0,14.2,dir*W/2]].forEach(a=>boxAt(a[0],a[1],a[2],cabM,a[3],a[4],a[5],p));
  const gl=mesh(new THREE.PlaneGeometry(W-.4,18.6),sh(new THREE.MeshPhysicalMaterial({color:0xdff0f5,roughness:.04,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide})));gl.rotation.y=Math.PI/2;gl.position.set(0,10.8,dir*W/2);p.add(gl);
  boxAt(.25,2.6,.25,chrome,.35,10.8,dir*(W-.8),p);return p};
 cab.L=door(z0+.2,1);cab.R=door(z1-.2,-1);
 const st=ctex(128,128,(x,w,h)=>{x.translate(64,64);x.rotate(Math.PI/4);x.fillStyle='#fff';x.fillRect(-40,-40,80,80);x.strokeStyle='#d0243d';x.lineWidth=10;x.strokeRect(-40,-40,80,80);x.rotate(-Math.PI/4);x.fillStyle='#111';x.font='800 64px Manrope';x.textAlign='center';x.fillText('!',0,24)});
 const sg=mesh(new THREE.PlaneGeometry(1.6,1.6),sh(MS({map:st,transparent:true})));sg.rotation.y=Math.PI/2;sg.position.set(.32,17.5,3.9);cab.L.add(sg);
 PICK.push(G);OB.push([x0,x1,z0,z1])}
// ada rafındaki sık kullanılanlar
['su','hcl01','naoh01','php','mo','cuso4','agno3'].forEach((id,i)=>{const b=bottle(CHB[id]);b.position.set(-14.4+i*1.5,14.33,0);b.scale.setScalar(.8);scene.add(b);PICK.push(b)});

// ================= KAPLAR VE KİMYA =================
const PROF={b250:[[0,0],[.35,0],[.35,.95],[.39,.98]],b1000:[[0,0],[.55,0],[.55,1.45],[.6,1.48]],erl:ERL,tup:tupPts(.08,1.5)};
const PP={AgCl:['AgCl','beyaz',0xf2f2ee],AgI:['AgI','açık sarı',0xf0de74],Ag2CrO4:['Ag₂CrO₄','kiremit kırmızısı',0xa3341f],Ag2O:['Ag₂O','kahverengi',0x4a3526],BaSO4:['BaSO₄','beyaz',0xf4f4f1],BaCrO4:['BaCrO₄','sarı',0xf2d23c],
 PbI2:['PbI₂','parlak sarı',0xffd21a],PbCrO4:['PbCrO₄','sarı',0xffc414],PbSO4:['PbSO₄','beyaz',0xf2f2ef],PbOH2:['Pb(OH)₂','beyaz',0xefefea],CuOH2:['Cu(OH)₂','açık mavi',0x6fa8dc],FeOH3:['Fe(OH)₃','kızıl kahve',0x8a3d14],CuI:['CuI','kirli beyaz',0xe9dcc4],MnO2f:['MnO₂','kahverengi',0x3f2412],
 CuKar:['Cu₂(OH)₂CO₃','mavi-yeşil',0x5fb8ae],BaCO3:['BaCO₃','beyaz',0xf4f4f0],PbCO3:['PbCO₃','beyaz',0xf1f1ed],Ag2CO3:['Ag₂CO₃','açık sarı',0xe9dfa6]};
const KARB={CuKar:221.12,BaCO3:197.34,PbCO3:267.21,Ag2CO3:275.75};
const CONTS=[],CB={};let ACTC=null;
const pileM={ag:M({color:0xe9edf0,metalness:.85,roughness:.28}),cuM:M({color:0xa8481f,roughness:.6,metalness:.35}),blk:M({color:0x231d1a,roughness:.9}),w:M({color:0xf4f2ec,roughness:.75}),zn:M({color:0x8d9397,metalness:.8,roughness:.35}),mg:M({color:0xd8dcdf,metalness:.9,roughness:.25}),cu:M({color:0x2a7fd4,roughness:.2}),mn:M({color:0x2a0833,roughness:.3,metalness:.2})};
const bubM=sh(new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.55,roughness:.1,depthWrite:false}));
const S14=1.4,scP=(p,s)=>p.map(([r,y])=>[r*s,y*s]);
const CDEF={b250:{p:PROF.b250,rim:.95,mk:[.24,.38,.52,.66],pid:'beher'},b1000:{p:PROF.b1000,rim:1.45,mk:[.36,.58,.8,1.02],pid:'beher'},erl:{p:PROF.erl,rim:.95,mk:[.15,.25,.35],pid:'erlen'},tup:{p:PROF.tup,rim:1.5,y0:.004,ins:.008,small:1,pid:'tup'},
 beher:{p:scP([[0,0],[.35,0],[.35,.8],[.39,.83]],S14),rim:.8*S14,mk:[.2,.32,.44,.56].map(v=>v*S14),pid:'beher',n:'Beher'},erlen:{p:scP(ERL,S14),rim:.95*S14,mk:[.15,.25,.35].map(v=>v*S14),pid:'erlen',n:'Erlenmayer'},
 tup14:{p:scP(tupPts(.07,.75),S14),rim:.75*S14,y0:.004,ins:.008,small:1,pid:'tup',n:'Deney tüpü'},balon:{p:scP(BLN,S14),rim:.85*S14,pid:'balon',n:'Balon'},
 balonjoje:{p:scP([[0,0],[.25,0],[.33,.12],[.34,.25],[.28,.4],[.07,.5],[.06,1.3],[.08,1.32]],S14),rim:1.3*S14,ring:1.1*S14,pid:'balonjoje',n:'Balon joje'},
 mezur:{p:scP([[0,.04],[.09,.04],[.09,1.3],[.115,1.32]],S14),rim:1.3*S14,y0:.045*S14,ins:.008,small:1,base:1,mk:Array.from({length:10},(_,i)=>(.15+i*.11)*S14),pid:'mezur',n:'Mezür'},
 kristalizuvar:{p:scP([[0,0],[.42,0],[.42,.22],[.45,.24]],S14),rim:.22*S14,pid:'kristalizuvar',n:'Kristalizuvar'},nuce:{p:scP(ERL,1.1*S14),rim:.95*1.1*S14,arm:1,pid:'nuce',n:'Nuçe erleni'}};
const CKIND={beher:'beher',erlen:'erlen',tup:'tup14',balon:'balon',balonjoje:'balonjoje',mezur:'mezur',kristalizuvar:'kristalizuvar',nuce:'nuce'};
function mkCont(id,name,kind,x,y,z){const df=CDEF[kind],p=df.p,g=new THREE.Group();g.position.set(x,y,z);g.userData.cont=id;scene.add(g);PICK.push(g);g.add(L(p,df.arm?glassT:glass,df.small?24:44));
 if(df.mk)marksP(g,p,df.mk,df.small?.3:.45);if(df.base)at(g,mesh(cylG(.17*S14,.17*S14,.04*S14,6),glassT),0,.02*S14,0);
 if(df.ring){const r=mesh(new THREE.TorusGeometry(interp(p,df.ring)+.003,.003,6,32),ink);r.rotation.x=Math.PI/2;at(g,r,0,df.ring,0)}
 if(df.arm){const a=at(g,mesh(cylG(.025,.025,.25,12),glassT),.305,.92*S14,0);a.rotation.z=Math.PI/2}
 const rim=df.rim,y0=df.y0||.012,ins=df.ins||.012,N=160,ys=[],vs=[];let v=0;
 for(let i=0;i<=N;i++){const yy=y0+(rim-y0)*i/N;if(i){const r=Math.max(0,interp(p,yy-(rim-y0)/N/2)-ins);v+=Math.PI*r*r*(rim-y0)/N}ys.push(yy);vs.push(v*1000)}
 const hFor=ml=>{if(ml<=0)return y0;for(let i=1;i<=N;i++)if(vs[i]>=ml){const a=vs[i-1],b=vs[i];return ys[i-1]+(ys[i]-ys[i-1])*(ml-a)/((b-a)||1)}return rim};
 const aM=liq(0xffffff,.3),oM=liq(0xffffff,.3),qM=MS({color:0xffffff,roughness:.9});
 const aq=mesh(fillG(p,y0,y0+.002,ins),aM),og=mesh(fillG(p,y0,y0+.002,ins),oM),pq=mesh(fillG(p,y0,y0+.002,ins+.002),qM);[aq,og,pq].forEach(m=>{m.visible=false;m.castShadow=false;g.add(m)});
 const pile=new THREE.Group();g.add(pile);const bubs=[];for(let i=0;i<16;i++){const b=mesh(new THREE.SphereGeometry(df.small?.008:.014,8,6),bubM);b.visible=false;b.userData.noPick=1;b.castShadow=false;b.userData.t=Math.random();g.add(b);bubs.push(b)}
 const stm=mesh(cylBG(df.small?.01:.016,1,8),liq(0xffffff,.6));stm.visible=false;stm.userData.noPick=1;g.add(stm);
 const ct={id,name,kind,pid:df.pid,small:!!df.small,g,p,y0,ins,rim,hFor,max:vs[N],r0:interp(p,y0+.03)-ins,tot:{},sol:{},solg:{},aq:0,org:0,T:22,log:[],st:null,d:{a:y0,o:y0,q:y0},m:{aq,og,pq,aM,oM,qM,pile,bubs,stm},cloud:0,bub:0,stT:0,parts:[],alk:[],kobs:new Set()};
 ct.st=compute(ct);CONTS.push(ct);CB[id]=ct;return ct}

// katıların çözünme ısısı, J/mol (+ ısı alır)
const DISS={naclk:3900,licl:-37000,nahco3:18700,kik:20300,kmno4k:43600,cuso4k:6000};
// çözünürlük, g katı / 100 g su: [°C, değer]; hidratlar etiketteki hâliyle
const SOLB={naclk:[[0,35.7],[20,35.9],[60,37],[100,39]],cuso4k:[[0,23.1],[20,32],[40,44.6],[60,61.8],[80,83.8],[100,114]],naohk:[[0,42],[10,98],[20,109],[40,129],[60,174]],nahco3:[[0,7],[20,9.6],[40,12.7],[60,16]],kmno4k:[[0,2.8],[20,6.3],[40,12.6],[60,22.1]],kik:[[0,128],[20,144],[40,162],[100,206]],licl:[[0,69],[20,83.5],[60,98.4],[100,128]],srcl2:[[0,104],[20,139],[40,198]],nh4cl:[[0,29.4],[20,37.2],[40,45.8],[60,55.3],[80,65.6],[100,77.3]],baoh2:[[0,3.1],[20,7.4],[40,16.3],[60,46.7]]};
const solub=(k,T)=>{const t=SOLB[k];if(T<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(T<=t[i][0]){const[a,b]=t[i-1],[c,d]=t[i];return b+(d-b)*(T-a)/(c-a)}return t[t.length-1][1]};
function compute(ct){const V=ct.aq/1000,x={...ct.tot},rx=ct.rx||{},o={sT:ct.T,sV:ct.aq,pH:null,q:0,sat:{},sd:{},haoh:0,nh3h:0,baS:0,d:{mg:0,zn:0,co2b:0,co2c:0},ppt:{},CO2:0,co2b:0,co2c:0,nh4d:0,nh4n:0,H2:0,neut:0,naoh:0,mg:0,zn:0,cplx:0,pile:[],obs:[],pptMol:0,dry:ct.aq<=.0001};
 if(o.dry){for(const k in ct.sol)if(ct.solg[k]>1e-6)o.pile.push([k,ct.solg[k]]);o.col=new THREE.Color(1,1,1);o.op=0;o.ocol=new THREE.Color(.95,.97,1);o.oop=.3;return o}
 const endoOn=(ct.sol.baoh2||0)>1e-7&&(ct.sol.nh4cl||0)>1e-7;
 for(const k in ct.sol){if(endoOn&&(k==='baoh2'||k==='nh4cl'))continue;const ch=CHB[k];let m=ct.sol[k];if(SOLB[k]&&k!=='nahco3'){const lim=solub(k,ct.T)*ct.aq/100/ch.M,asit=k==='baoh2'?((ct.tot.H||0)+(ct.tot.HA||0))/2:0,c=Math.min(m,Math.max(lim,asit));if(m-c>1e-7)o.sat[k]=m-c;o.sd[k]=c;m=c}for(const s in ch.c)x[s]=(x[s]||0)+ch.c[s]*m;if(DISS[k])o.q-=DISS[k]*m;if(k==='naohk')o.naoh=m;if(k==='nh4cl')o.nh4d=m}
 let H=x.H||0,OH=x.OH||0,q;const n=Math.min(H,OH);H-=n;OH-=n;o.neut=n;
 // önce asetik asit, sonra amonyum OH⁻ harcar; serbest NH₃ de H⁺ bağlar
 const HAt=(x.HA||0)+(x.Ac||0);o.haoh=Math.min(x.HA||0,OH);let HAf=(x.HA||0)-o.haoh,N4=x.NH4||0,NH3=x.NH3||0;
 q=Math.min(N4,OH-o.haoh);N4-=q;NH3+=q;OH-=q;o.nh4n=q;q=Math.min(NH3,H);NH3-=q;N4+=q;H-=q;o.nh3h=q;
 // gaz çıkaran tepkimeler: H⁺ yetmezse asetik asitten; bağlı NH₄⁺ bu iş için fazla zayıftır
 const gaz=(k,a,per)=>{const m=Math.min(a,(H+HAf)/per);if(!(m>0))return a;const h=Math.min(H,m*per);H-=h;HAf-=m*per-h;Hs+=m*per-h;o.d[k]=m;return a-m};let Hs=0;
 let HCO3=gaz('co2b',x.HCO3||0,1);{const lim=solub('nahco3',ct.T)*ct.aq/100/84.01,e=HCO3-lim;o.sd.nahco3=Math.min(HCO3,lim)+o.d.co2b;if(e>1e-7){o.sat.nahco3=e;HCO3=lim;o.q+=DISS.nahco3*e}}
 const CaCO3=gaz('co2c',x.CaCO3||0,2),Mg=gaz('mg',x.Mg||0,2),Zn=gaz('zn',x.Zn||0,2);
 for(const k in o.d)o[k]=(rx[k]||0)+o.d[k];o.CO2=o.co2b+o.co2c;o.H2=o.mg+o.zn;
 o.q+=57100*o.neut+56200*o.haoh+52200*o.nh3h+3600*o.nh4n+44500*o.naoh+467000*o.d.mg+153900*o.d.zn+15200*o.d.co2c-12700*o.d.co2b;
 let OHp=Math.max(0,OH-o.haoh),used=0;const take=(k,a)=>{if(a>1e-12){o.ppt[k]=(o.ppt[k]||0)+a;o.pptMol+=a}};
 // benzoik asit: çözünürlük 3,4 g/L; OH⁻ ile benzoata dönüşen de çözünür
 q=Math.min(x.BA||0,OHp);OHp-=q;o.baS=q+Math.min((x.BA||0)-q,.0278*V);const BA=(x.BA||0)-o.baS;
 let Fe=x.Fe||0;q=Math.min(Fe,OHp/3);Fe-=q;OHp-=3*q;used+=3*q;take('FeOH3',q);
 q=Math.min(Fe,Math.max(0,NH3-HAf)/3);Fe-=q;NH3-=3*q;N4+=3*q;take('FeOH3',q);
 let Cu=x.Cu||0;q=Math.min(Cu,OHp/2);Cu-=q;OHp-=2*q;used+=2*q;let cuOH=q;
 if(NH3>0&&Cu+cuOH>0){const Ct=Cu+cuOH;if(NH3>=4*Ct){o.cplx=Ct;NH3-=4*Ct;used-=2*cuOH;OHp+=2*cuOH;cuOH=0;Cu=0}else{q=Math.min(Cu,NH3/2);Cu-=q;NH3-=2*q;N4+=2*q;cuOH+=q}}
 take('CuOH2',cuOH);
 let Ag=x.Ag||0,I=x.I||0,Cl=x.Cl||0,Cr=x.CrO4||0,SO4=x.SO4||0,Pb=x.Pb||0,Ba=x.Ba||0;
 q=Math.min(Ag,I);Ag-=q;I-=q;take('AgI',q);
 // Ag⁺ + 2NH₃ ⇌ [Ag(NH₃)₂]⁺: AgCl için K = Kçç·Kol = 1,8e-10 × 1,6e7 = 2,9e-3 (hacim sadeleşir); AgI için K çok küçük, çözünmez
 if(Ag>0&&NH3>1e-12){let a=Math.max(0,Ag-Cl),b=Math.min(Ag,NH3/2);if(a<b){for(let i=0;i<50;i++){const y=(a+b)/2;if(y*(Cl-Ag+y)>2.9e-3*(NH3-2*y)**2)b=y;else a=y}}else a=b;o.agx=a;Ag-=a;NH3-=2*a}
 q=Math.min(Ag,Cl);Ag-=q;Cl-=q;take('AgCl',q);q=Math.min(Ag/2,Cr);Ag-=2*q;Cr-=q;take('Ag2CrO4',q);q=Math.min(Ag/2,OHp/2);Ag-=2*q;OHp-=2*q;used+=2*q;take('Ag2O',q);
 q=Math.min(Pb,I/2);Pb-=q;I-=2*q;take('PbI2',q);q=Math.min(Pb,Cr);Pb-=q;Cr-=q;take('PbCrO4',q);q=Math.min(Ba,SO4);Ba-=q;SO4-=q;take('BaSO4',q);
 q=Math.min(Pb,SO4);Pb-=q;SO4-=q;take('PbSO4',q);q=Math.min(Ba,Cr);Ba-=q;Cr-=q;take('BaCrO4',q);q=Math.min(Pb,OHp/2);Pb-=q;OHp-=2*q;used+=2*q;take('PbOH2',q);
 take('CuI',x.CuI||0);take('MnO2f',x.MnO2f||0);for(const k in KARB)if(x[k]>1e-6)take(k,x[k]);
 o.free={Ag,Cu,Pb,Fe,I,Cl,MnO4:x.MnO4||0,Ba,OH:OHp,asit:H+HAf};
 const Cs=(OH-H-used-N4+Hs)/V,CN=(NH3+N4)/V,CHA=HAt/V,Cac=(x.Ac||0)/V,CBb=HCO3/V,CBz=o.baS/V,CS=SO4/V,CCr=Cr/V,CFe=Fe/V,CM=(Cu+Pb)/V;let lo=-15,hi=1.5;
 for(let i=0;i<64;i++){const m=(lo+hi)/2,h=10**m,F=h+Cs+Cac+CS*h/(h+.012)+CCr*h/(h+3.2e-7)-CFe*6.3e-3/(h+6.3e-3)-CM*1.6e-8/(h+1.6e-8)-CBz*6.3e-5/(6.3e-5+h)+CN*h/(h+5.6e-10)+CBb*(h*h-2.1e-17)/(h*h+4.5e-7*h+2.1e-17)-1e-14/h-CHA*1.8e-5/(1.8e-5+h);if(F>0)hi=m;else lo=m}
 const pH=-(lo+hi)/2;o.pH=pH;if(CN*5.6e-10/(10**-pH+5.6e-10)>.02)o.obs.push(['Keskin amonyak kokusu',0xdfeef2]);
 const A=[0,0,0],ab=(T,c,arr=A)=>{if(c>0)for(let i=0;i<3;i++)arr[i]+=-Math.log(T[i])*c};
 ab([.94,.975,1],1);ab([.45,.78,.97],Cu/V/.1);ab([.1,.3,.95],o.cplx/V/.02);ab([.98,.72,.2],Fe/V/.1);ab([.62,.12,.65],(x.MnO4||0)/V/.002);const dik=1/(1+3.2e-7/10**-pH);ab([1,.9,.1],Cr/V/.05*(1-dik));ab([1,.5,.04],Cr/V/.05*dik);if(Cr>1e-7&&dik>.5)o.obs.push(['Cr₂O₇²⁻ turuncu',0xf07818]);o.dik=dik>.3?Cr*dik:0;ab([.88,.97,.84],Math.max(0,x.Fe2||0)/V/.1);
 const I2=x.I2||0,I2o=ct.org>0?I2*.95:0,I2a=I2-I2o;if((x.starch||0)>0&&I2a>1e-9){ab([.12,.12,.35],Math.min(5,I2a/V/.0004));o.obs.push(['Nişasta + iyot: lacivert',0x1a1f4d])}else ab([.9,.6,.25],I2a/V/.005);
 const ind=k=>(x[k]||0)*.05/ct.aq/.002,fb=(a,b)=>clamp((pH-a)/(b-a),0,1);
 ab([1,.45,.75],ind('php')*fb(8.2,10));ab([.95,.25,.25],ind('mo')*(1-fb(3.1,4.4)));ab([1,.75,.2],ind('mo')*fb(3.1,4.4));ab([1,.95,.3],ind('btb')*(1-fb(6,7.6)));ab([.2,.45,.95],ind('btb')*fb(6,7.6));
 o.col=new THREE.Color(Math.exp(-A[0]),Math.exp(-A[1]),Math.exp(-A[2]));o.op=clamp(.24+.62*(1-(o.col.r+o.col.g+o.col.b)/3),.24,.9);
 const Ao=[0,0,0];ab([.96,.98,1],1,Ao);if(ct.org>0)ab([.75,.35,.85],I2o/(ct.org/1000)/.005,Ao);o.ocol=new THREE.Color(Math.exp(-Ao[0]),Math.exp(-Ao[1]),Math.exp(-Ao[2]));o.oop=clamp(.25+.6*(1-(o.ocol.r+o.ocol.g+o.ocol.b)/3),.25,.88);
 if(o.pptMol>0){const c=new THREE.Color(0,0,0);for(const k in o.ppt){const cc=new THREE.Color(PP[k][2]).convertSRGBToLinear();c.r+=cc.r*o.ppt[k];c.g+=cc.g*o.ppt[k];c.b+=cc.b*o.ppt[k];o.obs.push([PP[k][0]+' ↓ '+PP[k][1],PP[k][2]])}c.multiplyScalar(1/o.pptMol);o.pcol=c}
 if(CaCO3>1e-9)o.pile.push(['caco3',CaCO3*100.09]);if(Zn>1e-9)o.pile.push(['zn',Zn*65.38]);if(Mg>1e-9)o.pile.push(['mg',Mg*24.31]);if(BA>1e-9)o.pile.push(['benzoik',BA*122.12]);if((x.MnO2||0)>1e-9)o.pile.push(['mno2',x.MnO2*86.94]);if((ct.solg.cutel||0)>1e-6)o.pile.push(['cutel',ct.solg.cutel]);if(endoOn){o.pile.push(['baoh2',ct.solg.baoh2]);o.pile.push(['nh4cl',ct.solg.nh4cl])}
 if(ct.dep)for(const k in ct.dep)if(ct.dep[k]>1e-8)o.pile.push(['dep'+k,ct.dep[k]*DEP[k][0]]);
 for(const k in o.sat){o.pile.push([k,o.sat[k]*CHB[k].M]);o.obs.push(['Doygun: dipte '+CHB[k].f.replace(/ \(.*/,''),CHB[k].col])}
 if(o.CO2>0)o.obs.push(['CO₂ gazı',0xffffff]);if(o.H2>0)o.obs.push(['H₂ gazı',0xffffff]);if(o.cplx>0)o.obs.push(['[Cu(NH₃)₄]²⁺ lacivert',0x1a3fb0]);if(o.agx>1e-7)o.obs.push(['[Ag(NH₃)₂]⁺ renksiz',0xeef4f6]);if(ct.org>0)o.obs.push(['İki faz: organik üstte',0xeef6ff]);
 return o}

// gaz çıkaran tepkime geri dönmez: harcanan katı ve asit kaptan düşülür, miktarı ct.rx'te birikir
const RXN={mg:['mg',2,24.31],zn:['zn',2,65.38],co2c:['caco3',2,100.09],co2b:['nahco3',1,84.01]};
function settle(ct,o){let any=0;const t=ct.tot;for(const k in RXN){const m=o.d[k];if(!(m>1e-12))continue;any=1;const[id,per,M]=RXN[k];ct.rx=ct.rx||{};ct.rx[k]=(ct.rx[k]||0)+m;
  ct.sol[id]=Math.max(0,(ct.sol[id]||0)-m);ct.solg[id]=Math.max(0,(ct.solg[id]||0)-m*M);if(k==='co2b')t.Na=(t.Na||0)+m;if(k==='co2c')t.Ca=(t.Ca||0)+m;
  const h=Math.min(m*per,Math.max(0,(t.H||0)-o.neut-o.nh3h)),a=m*per-h;t.H=(t.H||0)-h;if(a>0){t.HA-=a;t.Ac=(t.Ac||0)+a}}
 return any?compute(ct):o}
function mix(ct,fn,label,col,srcT=22,base){const p=compute(ct),m0=ct.aq+ct.org;fn();const m1=ct.aq+ct.org;if(m1>0&&m1>m0)ct.T=(ct.T*m0+srcT*(m1-m0))/m1;
 let spill=false;if(m1>ct.max){const f=ct.max/m1;ct.aq*=f;ct.org*=f;for(const k in ct.tot)ct.tot[k]*=f;spill=true}
 let o=compute(ct);const mass=ct.aq+ct.org;
 if(mass>0){const b=base||{q:0,nh4d:0},dQ=o.q-p.q-b.q-14780*Math.max(0,(o.nh4d||0)-(p.nh4d||0)-b.nh4d);ct.T=clamp(ct.T+dQ/(4.18*mass),-30,100)}
 const dg=Math.max(0,o.CO2-p.CO2)+Math.max(0,o.H2-p.H2);if(o.CO2>p.CO2)ct.co2g=Math.min(Math.max(0,ct.max-ct.aq-ct.org),(ct.co2g||0)+(o.CO2-p.CO2)*GAS*1000);if(dg>0)ct.bub=Math.min(70,ct.bub+dg*60000+6);
 o=settle(ct,o);const dp=o.pptMol-p.pptMol-(base?base.pptMol:0);if(dp<-1e-9&&p.pptMol>0)ct.cloud*=o.pptMol/p.pptMol;if(dp>1e-9&&ct.aq>0)ct.cloud=Math.min(1,ct.cloud+dp/(ct.aq/1000)*90+.3);
 ct.st=o;ct.log.unshift(label);ct.log=ct.log.slice(0,6);
 buildPile(ct);if(spill)toast(`${ct.name} taştı`);const ob=o.obs.filter(a=>!p.obs.some(b=>b[0]===a[0]));if(ob.length)toast(ob.map(a=>a[0]).join(' · '));card();return o}
function addChem(ct,ch,amt){if(!(amt>0))return;if(ALK[ch.id]){spawnAlk(ct,ch.id,amt);ct.log.unshift(`${fmt(amt,amt<1?2:1)} g ${ch.ad}`);ct.log=ct.log.slice(0,6);card();return}
 const o=mix(ct,()=>{if(ch.unit==='g'){ct.sol[ch.id]=(ct.sol[ch.id]||0)+amt/ch.M;ct.solg[ch.id]=(ct.solg[ch.id]||0)+amt}
  else{const vol=ch.unit==='damla'?amt*.05:amt;if(ch.id==='siklo')ct.org+=vol;else ct.aq+=vol;const per=ch.unit==='damla'?amt:amt/1000;for(const k in ch.c)ct.tot[k]=(ct.tot[k]||0)+ch.c[k]*(ch.unit==='damla'||ch.id==='nisasta'||ch.id==='etanol'?amt:per)}},
  `${fmt(amt,amt<1?2:1)} ${ch.unit} ${ch.ad}`,ch.unit==='g'?null:ch.col);
 if(ch.unit==='g'&&!o.dry&&['naclk','cuso4k','naohk','nahco3','kmno4k'].includes(ch.id))dropParts(ct,ch)}
const INSOL=['caco3','zn','mg','benzoik','mno2','cutel'];
function transfer(src,dst,ml){const tot=src.aq+src.org,hasS=Object.values(src.solg).some(v=>v>1e-6);if(tot<=0&&!hasS){toast('Kap boş');return}
 const f=tot>0?Math.min(1,ml/tot):1,aq=src.aq*f,org=src.org*f,col=src.st.col.getHex(),s0=compute(src),base={q:s0.q*f,nh4d:(s0.nh4d||0)*f,pptMol:s0.pptMol*f};
 mix(dst,()=>{dst.aq+=aq;dst.org+=org;for(const k in src.tot){const v=src.tot[k]*f;dst.tot[k]=(dst.tot[k]||0)+v;src.tot[k]-=v}
  for(const k in src.sol){const ff=INSOL.includes(k)?(f>.999?1:k==='benzoik'&&src.sol[k]>0?f*s0.baS/src.sol[k]:0):f<=.999&&s0.sat[k]?f*s0.sd[k]/src.sol[k]:f;if(!ff)continue;const m=src.sol[k]*ff,g=src.solg[k]*ff;dst.sol[k]=(dst.sol[k]||0)+m;dst.solg[k]=(dst.solg[k]||0)+g;src.sol[k]-=m;src.solg[k]-=g}
  if(f>.999&&src.dep){dst.dep=dst.dep||{};for(const k in src.dep)dst.dep[k]=(dst.dep[k]||0)+src.dep[k];src.dep=null}},
  `${fmt(aq+org)} mL ← ${src.name}`,col,src.T,base);
 src.aq-=aq;src.org-=org;src.st=compute(src);buildPile(src)}

function emptyCont(ct){ct.co2g=0;ct.alk.forEach(p=>{p.mesh.geometry.dispose();ct.g.remove(p.mesh)});ct.alk=[];ct.kobs=new Set();ct.h2=ct.o2=0;ct.cuN=null;ct.dep=null;ct.dsp=null;ct.rdx=null;ct.endo=null;ct.rx=null;ct.evap=0;ct.fire=null;ct.burned=0;ct.alkN={};ct.Tmax=22;ct.Tmin=22;ct.tot={};ct.sol={};ct.solg={};ct.aq=0;ct.org=0;ct.T=22;ct.log=[];ct.cloud=0;ct.bub=0;ct.st=compute(ct);buildPile(ct);sinkG.userData.water.visible=true;sinkT=1.6;card()}
let sinkT=0,AKIS=0; // AKIS: bu karede istasyondan akan sıvının sesi
function buildPile(ct){const P=ct.m.pile;while(P.children.length){const c=P.children[0];c.geometry.dispose();P.remove(c)}
 ct.st.pile.forEach(([k,gm])=>{const n=k==='mg'?clamp(Math.ceil(gm/.06),1,8):k==='cutel'||k.startsWith('dep')?clamp(Math.round(gm*(gm<.5?80:5)),3,40):clamp(Math.round(gm*5),2,30),r=ct.r0*.8,mt=k==='depAg'?pileM.ag:k==='depPb'?pileM.zn:k==='cutel'?pileM.cuM:k==='mno2'?pileM.blk:k==='zn'?pileM.zn:k==='mg'?pileM.mg:k==='cuso4k'?pileM.cu:k==='kmno4k'?pileM.mn:pileM.w,s=ct.small?.5:1;
  for(let i=0;i<n;i++){const a=Math.random()*6.28,rr=Math.sqrt(Math.random())*r;let m;
   if(k==='mg'){m=mesh(new THREE.BoxGeometry(.22*s,.006,.035*s),mt);m.rotation.set(Math.random(),Math.random()*3,Math.random()*.3)}
   else if(k.startsWith('dep')){m=mesh(new THREE.BoxGeometry(.075*s,.006*s,.01*s),mt);m.rotation.set(Math.random()*.8,Math.random()*6.28,Math.random()*1.4-.7)}
   else if(k==='zn')m=mesh(new THREE.DodecahedronGeometry(.028*s),mt);
   else if(k==='naohk'){m=mesh(new THREE.SphereGeometry(.03*s,10,6),mt);m.scale.y=.45}
   else{m=mesh(new THREE.BoxGeometry(.025*s,.02*s,.025*s),mt);m.rotation.set(Math.random(),Math.random(),0)}
   m.position.set(Math.cos(a)*rr,ct.y0+.012+(1-rr/r)*.03*Math.min(3,gm),Math.sin(a)*rr);m.castShadow=false;P.add(m)}})}
function dropParts(ct,ch){for(let i=0;i<10;i++){const m=mesh(new THREE.BoxGeometry(.02,.02,.02),ch.id==='cuso4k'?pileM.cu:ch.id==='kmno4k'?pileM.mn:pileM.w);const a=Math.random()*6.28,r=Math.random()*ct.r0*.6;m.position.set(Math.cos(a)*r,ct.rim+.1,Math.sin(a)*r);m.userData.t=-i*.05;m.castShadow=false;ct.g.add(m);ct.parts.push(m)}}
// ================= KİNETİK TEPKİMELER (zamanla ilerleyen) =================
// Alkali metal + su: 2M + 2H2O -> 2MOH + H2 ; ΔH (mol metal başına): Li -222,7  Na -184,3  K -196,6 kJ
// H2O2 ayrışması: 2H2O2 -> 2H2O + O2 ; ΔH -98,2 kJ/mol H2O2 ; I⁻ ve MnO2 katalizör, Arrhenius (Ea≈56 kJ/mol)
const ALK={li:{M:6.94,rho:.53,dH:222700,A:.0016,ign:1e9,exp:1e9,fl:null,col:0xbfc3c6,ion:'Li'},
 na:{M:22.99,rho:.97,dH:184300,A:.0045,ign:.6,exp:2,fl:[1,.72,.22],col:0xc9ccce,ion:'Na'},
 k:{M:39.10,rho:.86,dH:196600,A:.009,ign:0,exp:1.2,fl:[.78,.5,1],col:0xc6c9cc,ion:'K'}};
const alkM={};for(const k in ALK)alkM[k]=M({color:ALK[k].col,roughness:.28,metalness:.85});
const alkLit=M({color:0xfff1c0,emissive:0xffa040,emissiveIntensity:2,roughness:.4});
function spawnAlk(ct,id,g){ct.alk=ct.alk||[];const A=ALK[id],r=Math.cbrt(3*(g/A.rho)/(4*Math.PI))/10*1.25;
 const m=mesh(new THREE.DodecahedronGeometry(r,1),alkM[id]);m.castShadow=false;m.userData.noPick=1;const a=Math.random()*6.28,rr=Math.random()*ct.r0*.3;
 m.position.set(Math.cos(a)*rr,ct.rim+.15,Math.sin(a)*rr);ct.g.add(m);
 ct.alk.push({id,g,g0:g,r,mesh:m,vy:0,vx:0,vz:0,t:0,lit:false,boom:false});ct.kobs=ct.kobs||new Set()}
const wp=(ct,x,y,z)=>ct.g.localToWorld(V3(x,y,z));
function spillCont(ct,f){ct.aq*=1-f;ct.org*=1-f;for(const k in ct.tot)ct.tot[k]*=1-f}
function heatCont(ct,Q){const mass=ct.aq+ct.org;if(mass<=0)return;ct.T+=Q/(4.18*mass);if(ct.T>100){const ex=(ct.T-100)*4.18*mass;ct.T=100;const ev=Math.min(ct.aq,ex/2257);ct.aq-=ev;ct.evap=(ct.evap||0)+ev}}
// ---- yanıcı sıvılar: etanol (p.p. 13 °C, k.n. 78 °C) ve siklohekzan (p.p. −20 °C, k.n. 81 °C)
// etanol–su karışımının parlama noktası hacimce orana göre (literatür değerleri yaklaşık)
const ETFP=[[1,13],[.7,21],[.4,26],[.2,36],[.1,49],[.05,62]];
function etFP(f){if(f<.03)return 999;for(let i=0;i<ETFP.length-1;i++){const[a,ta]=ETFP[i],[b,tb]=ETFP[i+1];if(f<=a&&f>=b)return tb+(ta-tb)*(f-b)/(a-b)}return f>1?13:62+(.05-f)*600}
function fuelOf(ct){if(ct.org>.2)return'siklo';const e=ct.tot.EtOH||0;if(e>.2&&ct.aq>0&&e/ct.aq>=.03)return'etanol';return null}
function tryIgnite(ct){if(ct.fire)return;const f=fuelOf(ct);if(!f)return;const fp=f==='siklo'?-20:etFP((ct.tot.EtOH||0)/ct.aq);if(ct.T<fp+4)return;
 ct.fire={f,t:0,burned:0};const w=wp(ct,0,ct.d.a,0);PFX.burst('fire',w,90,{v:V3(0,2,0),spread:2,c:f==='siklo'?[1,.6,.2,.3]:[.5,.6,1,.3],size:3,jit:.1});PFX.boom(.25);ct.kobs.add('Alev aldı');toast(`${f==='siklo'?'Siklohekzan':'Etanol'} buharı alev aldı! Su ${f==='siklo'?'bu yangını söndürmez':'eklemek alkolü seyreltip söndürebilir'}`)}
function fireUpdate(ct,dt){const F=ct.fire;F.t+=dt;const surf=Math.max(ct.d.a,ct.d.o),rs=Math.max(.02,interp(ct.p,surf)-ct.ins-.01);let dV=.2*dt*Math.min(1,rs/.25+.3);
 if(F.f==='etanol'){const e=ct.tot.EtOH||0,phi=ct.aq>0?e/ct.aq:0;if(e<.05||phi<.03||ct.T<etFP(phi)-8){ct.burned=(ct.burned||0)+F.burned;ct.burnF=F.f;ct.fire=null;ct.kobs.add('Alev söndü');return 0}dV=Math.min(dV,e);ct.tot.EtOH=e-dV;ct.aq-=dV;const n=dV*.789/46.07;F.burned+=n;heatCont(ct,.08*n*1367000)}
 else{if(ct.org<.05){ct.org=0;ct.burned=(ct.burned||0)+F.burned;ct.burnF=F.f;ct.fire=null;ct.kobs.add('Alev söndü');return 0}dV=Math.min(dV,ct.org);ct.org-=dV;const n=dV*.779/84.16;F.burned+=n;heatCont(ct,.05*n*3920000)}
 const np=Math.ceil(dt*(120+rs*700)),ys=surf+.005;
 for(let j=0;j<np;j++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*rs,w=wp(ct,Math.cos(a)*r,ys,Math.sin(a)*r),blue=F.f==='etanol'&&Math.random()<.65;
  PFX.emit('fire',w,{v:V3(0,1.7+Math.random()*1.8,0),spread:.4,c:blue?[.35,.5,1,.42]:[1,.62,.22,F.f==='siklo'?.45:.32],size:1.8+rs*8})}
 if(F.f==='siklo'&&Math.random()<dt*25)PFX.emit('smoke',wp(ct,0,ys+.4,0),{v:V3(0,.9,0),spread:.5,c:[.07,.07,.07,.55],size:1.6,jit:rs});
 PFX.light(wp(ct,0,surf+.5,0),F.f==='etanol'?0x8fa8ff:0xffa040,.5+rs*3,6);return .08}
const lidM=sh(new THREE.MeshPhysicalMaterial({color:0xeaf6fb,roughness:.05,transmission:.9,thickness:.05,transparent:true,depthWrite:false}));
function snuff(ct){const F=ct.fire;if(!F)return;ct.burned=(ct.burned||0)+F.burned;ct.burnF=F.f;ct.fire=null;const r=interp(ct.p,ct.rim)+.02,lid=mesh(new THREE.CylinderGeometry(r,r*.92,.03,40),lidM);lid.castShadow=false;lid.userData.noPick=1;lid.position.y=ct.rim+.4;ct.g.add(lid);ct.lid={m:lid,t:0};
 ct.kobs.delete('Alev aldı');ct.kobs.add('Ağzı kapatılarak söndürüldü');PFX.burst('smoke',wp(ct,0,ct.rim,0),25,{v:V3(0,.5,0),spread:.6,c:F.f==='siklo'?[.1,.1,.1,.5]:[.85,.85,.85,.35],size:1.2,jit:.1});toast('Kabın ağzı saat camıyla kapatıldı: oksijen kesildi, alev söndü');card()}
// metal yer değiştirme: aktif metal, çözeltideki daha az aktif metalin iyonunu indirger. [iyon, iyon/metal, ΔH J/mol metal]
const DEP={Ag:[107.87,'Gümüş'],Pb:[207.2,'Kurşun'],Cu:[63.55,'Bakır']};
const YER={mg:[24.31,'Mg',.09,[['Ag',2,-678100],['Cu',1,-531700],['Pb',1,-465200]]],zn:[65.38,'Zn',.05,[['Ag',2,-365100],['Cu',1,-218700],['Pb',1,-152200]]],cutel:[63.55,'Cu',.05,[['Ag',2,-146400]]]};
function yerDegis(ct,dt){const F=ct.st.free;if(!F)return false;let any=false;
 for(const k in YER){const[M,sy,hiz,L]=YER[k];for(const[iy,per,dH]of L){const n=ct.sol[k]||0,a=F[iy]||0;if(n<1e-9||a<1e-8)continue;
  const kk=hiz*clamp(Math.pow(n*M/.5,2/3),.15,1.6);let d=Math.min(n,Math.min(a,a*(1-Math.exp(-kk*dt))+1e-6*dt)/per);if(!(d>0))continue;any=true;const m=d*per;
  ct.sol[k]=n-d;ct.solg[k]=Math.max(0,(ct.solg[k]||0)-d*M);ct.tot[iy]=(ct.tot[iy]||0)-m;F[iy]=a-m;if(k==='cutel')ct.tot.Cu=(ct.tot.Cu||0)+d;
  if(iy==='Cu'){ct.sol.cutel=(ct.sol.cutel||0)+m;ct.solg.cutel=(ct.solg.cutel||0)+m*63.55}else{ct.dep=ct.dep||{};ct.dep[iy]=(ct.dep[iy]||0)+m}
  ct.dsp=ct.dsp||{};ct.dsp[sy+iy]=(ct.dsp[sy+iy]||0)+d;heatCont(ct,-dH*d);if(m>0)ct.kobs.add(DEP[iy][1]+' metali birikiyor')}}
 return any}
// ---- yükseltgenme–indirgenme. Her satır: [denklem, neden, ΔH J/mol (ilk madde başına), {tüketilen}, {oluşan}]
const RDX={
 mnA:['2MnO₄⁻ + 5H₂O₂ + 6H⁺ → 2Mn²⁺ + 5O₂↑ + 8H₂O','Permanganat güçlü yükseltgendir. Asitli ortamda mor MnO₄⁻, renksiz Mn²⁺’ye indirgenir; hidrojen peroksit burada indirgen davranır ve oksijen gazına yükseltgenir. Mor rengin kaybolması bu yüzdendir.',-344600,{MnO4:1,H2O2:2.5,H:3},{o2:2.5}],
 mnN:['2MnO₄⁻ + 3H₂O₂ → 2MnO₂↓ + 3O₂↑ + 2OH⁻ + 2H₂O','Asit yokken permanganat yalnızca MnO₂’ye kadar indirgenir: kahverengi katı oluşur. MnO₂ kalan hidrojen peroksitin ayrışmasını da hızlandırır.',-207600,{MnO4:1,H2O2:1.5},{MnO2f:1,OH:1,o2:1.5}],
 miA:['2MnO₄⁻ + 10I⁻ + 16H⁺ → 2Mn²⁺ + 5I₂ + 8H₂O','Asitli ortamda permanganat iyodürü iyoda yükseltger: mor renk gider, iyodun kahverengi rengi gelir. Nişasta eklersen lacivert olur.',-490000,{MnO4:1,I:5,H:8},{I2:2.5}],
 miN:['2MnO₄⁻ + 6I⁻ + 4H₂O → 2MnO₂↓ + 3I₂ + 8OH⁻','Nötr ortamda permanganat MnO₂’ye indirgenir, iyodür de iyoda yükseltgenir.',-127500,{MnO4:1,I:3},{MnO2f:1,I2:1.5,OH:4}],
 mc:['2MnO₄⁻ + 10Cl⁻ + 16H⁺ → 2Mn²⁺ + 5Cl₂↑ + 8H₂O','Permanganat, hidroklorik asitteki klorürü zehirli klor gazına (Cl₂) yükseltger. Bu yüzden permanganat titrasyonlarında ortam HCl ile değil, sülfürik asitle asitlendirilir.',13400,{MnO4:1,Cl:5,H:8},{cl2:2.5}],
 fi:['2Fe³⁺ + 2I⁻ → 2Fe²⁺ + I₂','Demir(III), iyodürü iyoda yükseltger ve kendisi demir(II)’ye indirgenir: çözelti koyu kahverengi olur. Nişasta iyodu lacivert gösterir.',25900,{Fe:1,I:1},{Fe2:1,I2:.5}],
 ci:['2Cu²⁺ + 4I⁻ → 2CuI↓ + I₂','Bakır(II) iyodürle bakır(I)’e indirgenir ve kirli beyaz CuI çöker; açığa çıkan iyot karışımı kahverengi gösterir. Bakır miktarı bu iyot titre edilerek bulunur.',-10900,{Cu:1,I:2},{CuI:1,I2:.5}],
 cf:['Cu + 2Fe³⁺ → Cu²⁺ + 2Fe²⁺','Demir(III) bakırı yükseltgeyip çözer. Elektronik devre kartlarındaki fazla bakır bu tepkimeyle aşındırılır.',-16400,{cutel:1,Fe:2},{Cu:1,Fe2:2}],
 zf:['Zn + 2Fe³⁺ → Zn²⁺ + 2Fe²⁺','Çinko, demir(III)’ü demir(II)’ye indirger: sarı-turuncu renk açık yeşile döner.',-235100,{zn:1,Fe:2},{Fe2:2}],
 gf:['Mg + 2Fe³⁺ → Mg²⁺ + 2Fe²⁺','Magnezyum, demir(III)’ü demir(II)’ye indirger: sarı-turuncu renk açık yeşile döner.',-548100,{mg:1,Fe:2},{Fe2:2}],
 kCu:['2Cu²⁺ + 4HCO₃⁻ → Cu₂(OH)₂CO₃↓ + 3CO₂↑ + H₂O','Bakır iyonu bikarbonatla mavi-yeşil bazik bakır karbonat çöktürür; bileşimi doğadaki malakit mineralininkiyle aynıdır. Açığa çıkan CO₂ köpürür.',60000,{Cu:1,HCO3:2},{CuKar:.5,co2:1.5}],
 kBaB:['Ba²⁺ + HCO₃⁻ + OH⁻ → BaCO₃↓ + H₂O','Bazik ortamda bikarbonat karbonata (CO₃²⁻) dönüşür ve baryumla çöker. Gaz çıkmaz.',-39200,{Ba:1,HCO3:1,OH:1},{BaCO3:1}],
 kBa:['Ba²⁺ + 2HCO₃⁻ → BaCO₃↓ + CO₂↑ + H₂O','Baryum karbonat suda çok az çözünür (Kçç = 2,6×10⁻⁹): bikarbonattaki az miktarda CO₃²⁻ bile onu çöktürmeye yeter. Asit eklersen yeniden çözünür; BaSO₄ ise çözünmez.',29300,{Ba:1,HCO3:2},{BaCO3:1,co2:1}],
 kPb:['Pb²⁺ + 2HCO₃⁻ → PbCO₃↓ + CO₂↑ + H₂O','Kurşun karbonat suda çok az çözünür (Kçç = 7,4×10⁻¹⁴) ve beyaz çöker.',7300,{Pb:1,HCO3:2},{PbCO3:1,co2:1}],
 kAg:['2Ag⁺ + 2HCO₃⁻ → Ag₂CO₃↓ + CO₂↑ + H₂O','Gümüş karbonat suda çok az çözünür (Kçç = 8,5×10⁻¹²) ve açık sarı çöker.',-6150,{Ag:1,HCO3:1},{Ag2CO3:.5,co2:.5}],
 kFe:['Fe³⁺ + 3HCO₃⁻ → Fe(OH)₃↓ + 3CO₂↑','Demir(III) çözeltisi asidiktir: bikarbonatı CO₂’ye çevirir, kendisi de karbonat değil kızıl kahve hidroksit olarak çöker.',115000,{Fe:1,HCO3:3},{Fe:1,OH:3,co2:3}],
 aCuKar:['Cu₂(OH)₂CO₃ + 4H⁺ → 2Cu²⁺ + CO₂↑ + 3H₂O','Asit karbonatı CO₂ gazına çevirir: çökelek köpürerek çözünür, çözelti yeniden mavi olur.',-69900,{CuKar:1,asit:4},{Cu:2,co2:1}],
 aBaCO3:['BaCO₃ + 2H⁺ → Ba²⁺ + CO₂↑ + H₂O','Asit karbonatı CO₂ gazına çevirir ve çökelek çözünür. BaSO₄ asitte çözünmediği için iki beyaz çökelek böyle ayırt edilir.',-3900,{BaCO3:1,asit:2},{Ba:1,co2:1}],
 aPbCO3:['PbCO₃ + 2H⁺ → Pb²⁺ + CO₂↑ + H₂O','Asit karbonatı CO₂ gazına çevirir ve çökelek çözünür.',18100,{PbCO3:1,asit:2},{Pb:1,co2:1}],
 aAg2CO3:['Ag₂CO₃ + 2H⁺ → 2Ag⁺ + CO₂↑ + H₂O','Asit karbonatı CO₂ gazına çevirir ve çökelek çözünür.',37700,{Ag2CO3:1,asit:2},{Ag:2,co2:1}]};
function redoks(ct,dt,surf){const F=ct.st.free;if(!F||ct.st.pH==null)return false;const V=ct.aq/1000,h=10**-ct.st.pH,S={...F,H:h*V,H2O2:ct.tot.H2O2||0};for(const k of['cutel','zn','mg'])S[k]=ct.sol[k]||0;let kar=0;for(const k in KARB)kar+=S[k]=ct.tot[k]||0;S.HCO3=Math.min(ct.sol.nahco3||0,ct.st.sd.nahco3||0);
 if(!(S.HCO3>1e-9||kar>1e-9||S.MnO4>1e-9||S.Fe>1e-9||S.Cu>1e-9&&S.I>1e-9))return false;let any=false,gO=0,gC=0,gK=0;
 const alan=k=>clamp(Math.pow((ct.solg[k]||0)/.5,2/3),.15,1.6),yap=(id,k)=>{const[, ,dH,yer,ver]=RDX[id];let L=1e9;for(const a in yer)L=Math.min(L,(S[a]||0)/yer[a]);if(!(L>1e-8))return;const n=Math.min(L,L*(1-Math.exp(-k*dt))+2e-7*dt);any=true;
  for(const a in yer){const m=n*yer[a];S[a]-=m;if(a==='HCO3'){ct.sol.nahco3=Math.max(0,ct.sol.nahco3-m);ct.solg.nahco3=Math.max(0,(ct.solg.nahco3||0)-m*84.01);ct.st.sd.nahco3-=m;ct.tot.Na=(ct.tot.Na||0)+m}
   else if(a==='asit'){F.asit-=m;const h1=Math.min(m,Math.max(0,(ct.tot.H||0)-ct.st.neut-ct.st.nh3h)),w=m-h1;ct.tot.H=(ct.tot.H||0)-h1;if(w>0){ct.tot.HA=(ct.tot.HA||0)-w;ct.tot.Ac=(ct.tot.Ac||0)+w}}
   else if(YER[a]){ct.sol[a]=Math.max(0,ct.sol[a]-m);ct.solg[a]=Math.max(0,(ct.solg[a]||0)-m*YER[a][0])}else{ct.tot[a]=(ct.tot[a]||0)-m;if(a in F)F[a]=Math.max(0,F[a]-m)}}
  for(const a in ver){const m=n*ver[a];if(a==='o2')gO+=m;else if(a==='cl2')gC+=m;else if(a==='co2')gK+=m;else{ct.tot[a]=(ct.tot[a]||0)+m;if(PP[a])ct.cloud=Math.min(1,ct.cloud+m/V*90)}}
  if(id==='kFe')ct.cloud=Math.min(1,ct.cloud+n/V*90);
  ct.rdx=ct.rdx||{};ct.rdx[id]=(ct.rdx[id]||0)+n;heatCont(ct,-dH*n)};
 const asit=h>.01;
 if(S.MnO4>1e-9){if(S.I>1e-9)yap(asit?'miA':'miN',.8);if(S.H2O2>1e-9)yap(asit?'mnA':'mnN',.3);if(h>.3&&S.Cl/V>.3)yap('mc',.02*h)}
 if(S.Fe>1e-9){if(S.I>1e-9)yap('fi',.4);if(S.mg>1e-9)yap('gf',.09*alan('mg'));if(S.zn>1e-9)yap('zf',.06*alan('zn'));if(S.cutel>1e-9)yap('cf',.03*alan('cutel'))}
 if(S.Cu>1e-9&&S.I>1e-9)yap('ci',.7);
 if(S.HCO3>1e-9){if(S.Fe>1e-9)yap('kFe',.6);if(S.Cu>1e-9)yap('kCu',.5);if(S.Pb>1e-9)yap('kPb',.8);if(S.Ag>1e-9)yap('kAg',.8);if(S.Ba>1e-9){yap(S.OH>1e-6?'kBaB':'kBa',S.OH>1e-6?1:.5)}}
 if(kar>1e-9&&S.asit>1e-9)for(const k in KARB)if(S[k]>1e-9)yap('a'+k,.5);
 if(gK>0){const ml=gK*GAS*1000;ct.co2g=Math.min(Math.max(0,ct.max-ct.aq-ct.org),(ct.co2g||0)+ml);if(!(ct.st.CO2>0))ct.kobs.add('CO₂ gazı');ct.bub=Math.min(70,ct.bub+ml/dt*.4+dt*10)}
 if(gO>0){const ml=gO*GAS*1000/dt;ct.kobs.add('O₂ gazı');ct.bub=Math.min(70,ct.bub+ml*.4+dt*20)}
 if(gC>0){ct.kobs.add('Sarı-yeşil Cl₂ gazı');ct.bub=Math.min(20,ct.bub+dt*8);if(Math.random()<dt*14){const a=Math.random()*6.28,q=Math.random()*ct.r0*.7;PFX.emit('smoke',wp(ct,Math.cos(a)*q,surf+.02,Math.sin(a)*q),{v:V3(0,.25,0),spread:.2,c:[.72,.8,.25,.3],size:.8})}}
 return any}
function cuNitric(ct,dt,surf){const V=ct.aq/1000,h=10**-(ct.st.pH??7),no3=(ct.tot.NO3||0);ct.cuHiss=0;if(no3/V<.3||h<.3)return false;
 const cu=ct.sol.cutel,g=cu*63.55,conc=h>=8,TK=ct.T;let dn=Math.min(cu,7.3e-6*Math.pow(g,2/3)*Math.pow(h,1.5)*(1+Math.max(0,TK-22)/25)*dt);
 dn=Math.min(dn,(ct.tot.H||0)/(conc?4:8/3),no3/(conc?2:2/3));if(dn<=0)return false;
 ct.sol.cutel-=dn;ct.solg.cutel-=dn*63.55;ct.tot.Cu=(ct.tot.Cu||0)+dn;const C=ct.cuN=ct.cuN||{cu:0,no2:0,no:0};C.cu+=dn;
 if(conc){ct.tot.H-=4*dn;ct.tot.NO3-=2*dn;C.no2+=2*dn;heatCont(ct,30400*dn)}else{ct.tot.H-=8/3*dn;ct.tot.NO3-=2/3*dn;C.no+=2/3*dn;heatCont(ct,119400*dn)}
 const gml=dn*(conc?2:2/3)*GAS*1e6/dt;ct.bub=Math.min(70,ct.bub+gml*.05);ct.cuHiss=Math.min(.15,gml/3000);ct.kobs.add(conc?'Kahverengi NO₂ gazı':'Renksiz NO gazı (kabın ağzında kahverengileşir)');
 const r0=interp(ct.p,surf)-ct.ins,n=Math.ceil(dt*Math.min(140,gml*(conc?1.4:.4)));for(let j=0;j<n;j++){const a=Math.random()*6.28,r=Math.random()*r0*.8,y=conc?surf+.02:ct.rim;
  PFX.emit('smoke',wp(ct,Math.cos(a)*r,y,Math.sin(a)*r),{v:V3(0,conc?.5:.35,0),spread:.35,c:[.48,.2,.07,conc?.5:.28],size:conc?1.1:.8})}return true}
function endo(ct,dt){const nb=ct.sol.baoh2,nn=ct.sol.nh4cl,lim=Math.min(nb,nn/2);let dn=lim*(1-Math.exp(-.12*dt))+Math.min(lim,2e-5*dt);dn=Math.min(dn,lim);if(dn<=0)return false;
 ct.sol.baoh2-=dn;ct.solg.baoh2-=dn*315.46;ct.sol.nh4cl-=2*dn;ct.solg.nh4cl-=2*dn*53.49;ct.tot.Ba=(ct.tot.Ba||0)+dn;ct.tot.Cl=(ct.tot.Cl||0)+2*dn;ct.tot.NH3=(ct.tot.NH3||0)+dn;ct.aq+=8*18*dn;
 const E=ct.endo=ct.endo||{n:0,nh3:0};E.n+=dn;E.nh3+=dn;let sg=0;for(const k in ct.solg)sg+=ct.solg[k];const C=4.18*ct.aq+1.4*sg+120;ct.T=Math.max(-28,ct.T-164000*dn/C);
 ct.kobs.add('Kap buz gibi soğudu');if(E.n>2e-3)ct.kobs.add('Keskin amonyak kokusu');return true}
const frostM=M({color:0xf4fbff,roughness:.95,transparent:true,opacity:0,depthWrite:false});
function frostUpdate(ct){const f=clamp((4-ct.T)/18,0,.85);if(f<=0&&!ct.frost)return;if(!ct.frost){const h=Math.min(ct.rim*.55,.7),r=interp(ct.p,ct.y0+.05)+.008;const m=mesh(new THREE.CylinderGeometry(r+.004,r,h,36,1,true),frostM.clone());m.position.y=ct.y0+h/2;m.castShadow=false;m.userData.noPick=1;m.renderOrder=4;ct.g.add(m);ct.frost=m}
 ct.frost.material.opacity=f;ct.frost.visible=f>.01}
function bubbleFX(ct,dt){const surf=ct.d.a;if(ct.bub<1.5||ct.aq<.5||surf-ct.y0<.03)return;const r0=Math.max(.02,interp(ct.p,ct.y0+.03)-ct.ins-.02),n=Math.min(28,Math.ceil(dt*ct.bub*3.2)),top=wp(ct,0,surf,0).y;
 for(let j=0;j<n;j++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*r0;PFX.emit('bubble',wp(ct,Math.cos(a)*r,ct.y0+.015,Math.sin(a)*r),{v:V3(0,.15,0),spread:.08,c:[1,1,1,.55],size:.7+Math.random()*.9,ceil:top})}
 if(Math.random()<dt*ct.bub*.8){const a=Math.random()*6.28,r=Math.random()*r0;PFX.emit('splash',wp(ct,Math.cos(a)*r,surf+.004,Math.sin(a)*r),{v:V3(0,.45,0),spread:.5,c:[.95,.97,1,.7],size:.35,floor:top-.01})}}
function kinUpdate(ct,dt){let hiss=0,dirty=false;frostUpdate(ct);bubbleFX(ct,dt);if(ct.co2g)ct.co2g*=Math.exp(-dt/90);if(ct.lid){const L=ct.lid;L.t+=dt;L.m.position.y=ct.rim+.015+Math.max(0,.4-L.t*1.6);if(L.t>4){L.m.geometry.dispose();ct.g.remove(L.m);ct.lid=null}}if(ct.fire){hiss+=fireUpdate(ct,dt);dirty=true}const st=ct.st,surf=ct.d.a,wet=ct.aq>.3;
 // ---- alkali metaller
 if(ct.alk&&ct.alk.length){for(let i=ct.alk.length-1;i>=0;i--){const p=ct.alk[i],A=ALK[p.id],m=p.mesh;p.t+=dt;
   const sc=Math.max(.05,Math.cbrt(p.g/p.g0)),r=p.r*sc;m.scale.setScalar(sc);
   const floorY=wet?surf+r*.25:ct.y0+r;
   if(m.position.y>floorY+.001){p.vy-=9.8*dt;m.position.y+=p.vy*dt;if(m.position.y<=floorY){if(wet&&p.vy<-1.5){const w=wp(ct,m.position.x,surf,m.position.z);PFX.burst('splash',w,10,{v:V3(0,1.2,0),spread:1.4,c:[.8,.9,1,.9],size:.8,floor:w.y-.1})}m.position.y=floorY;p.vy=0}}
   else if(m.position.y<floorY-.002){m.position.y+=(floorY-m.position.y)*Math.min(1,dt*6)}
   else m.position.y=floorY;
   if(!wet||m.position.y>floorY+.01)continue;
   // tepkime hızı (yüzey alanı ∝ kütle^(2/3)); asitte daha hızlı
   const acid=st&&st.pH!=null&&st.pH<2?2.5:1,rate=A.A*Math.pow(p.g,2/3)*acid*(p.lit?1.6:1)*(1+Math.max(0,ct.T-22)/60);
   let dn=Math.min(p.g/A.M,rate*dt);
   // patlama: büyük parçada eriyen metal + H2 birikip aniden tutuşur
   if(!p.boom&&p.g0>=A.exp&&p.t>1.2+((p.g0*7)%1)*.8){p.boom=true;dn=p.g/A.M;const w=wp(ct,m.position.x,surf,m.position.z);
    PFX.burst('flash',w,2,{c:[1,.7,.35,.8]});PFX.burst('fire',w,340,{v:V3(0,3.6,0),spread:6,c:[A.fl[0],A.fl[1]*.75,A.fl[2]*.6,.16],size:5,jit:.15});PFX.burst('spark',w,220,{v:V3(0,4,0),spread:9,c:[1,.75,.35,1],floor:ct.g.getWorldPosition(V3()).y+.01});
    PFX.burst('splash',w,320,{v:V3(0,3,0),spread:6,c:[st.col.r,st.col.g,st.col.b,.9],size:1.2,floor:ct.g.getWorldPosition(V3()).y});PFX.burst('smoke',w,50,{v:V3(0,.8,0),spread:1.2,c:[.92,.92,.9,.55],jit:.2,size:1.4});
    PFX.light(w,0xffc060,9,2);PFX.shake(.22);PFX.boom(Math.min(1.5,p.g0/2));spillCont(ct,.3);ct.kobs.add('Patlama!');toast(`${CHB[p.id].ad}: patlama — sıvının bir kısmı sıçradı`)}
   p.g-=dn*A.M;ct.alkN=ct.alkN||{};ct.alkN[p.id]=(ct.alkN[p.id]||0)+dn;ct.tot.OH=(ct.tot.OH||0)+dn;ct.tot[A.ion]=(ct.tot[A.ion]||0)+dn;ct.h2=(ct.h2||0)+dn/2;heatCont(ct,A.dH*dn);dirty=true;
   ct.kobs.add('H₂ gazı');ct.kobs.add(`${A.ion}OH oluştu (bazik)`);
   // yüzeyde dönerek kayma
   p.vx+=(Math.random()-.5)*dt*3;p.vz+=(Math.random()-.5)*dt*3;const sp=Math.hypot(p.vx,p.vz),mx=.35+rate*60;if(sp>mx){p.vx*=mx/sp;p.vz*=mx/sp}
   m.position.x+=p.vx*dt;m.position.z+=p.vz*dt;const R=Math.max(.01,interp(ct.p,surf)-ct.ins-r),d=Math.hypot(m.position.x,m.position.z);if(d>R){m.position.x*=R/d;m.position.z*=R/d;p.vx*=-.8;p.vz*=-.8}
   m.rotation.y+=dt*(4+sp*20);m.rotation.x+=dt*2;
   const w=wp(ct,m.position.x,m.position.y+r*.5,m.position.z),gas=rate/A.A;hiss+=Math.min(.25,rate*40);
   if(Math.random()<dt*30*gas)PFX.emit('steam',w,{v:V3(0,.5,0),spread:.3,c:[.95,.96,1,.45],size:.5+r*6});
   if(Math.random()<dt*20)PFX.emit('splash',w,{v:V3(0,.7,0),spread:1,c:[.85,.92,1,.8],size:.5,floor:w.y-.03});
   // tutuşma
   const wasLit=p.lit;p.lit=A.fl&&p.g>=Math.max(A.ign,.02)&&(p.t>.4||A.ign===0);
   if(p.lit){if(!wasLit){PFX.pop(.6);ct.kobs.add(p.id==='k'?'Lila alev':'Sarı-turuncu alev')}m.material=alkLit;
    const n=Math.ceil(dt*(160+r*1800));for(let j=0;j<n;j++)PFX.emit('fire',w,{v:V3(0,1.1+r*9,0),spread:.4+r*3,c:[...A.fl,.42],size:1.6+r*26,jit:r*.8});
    if(Math.random()<dt*12)PFX.emit('spark',w,{v:V3(0,1.6,0),spread:2.5,c:[1,.8,.4,1],floor:w.y-.05});
    if(Math.random()<dt*6)PFX.emit('smoke',w,{v:V3(0,.4,0),spread:.3,c:[.9,.9,.88,.4],size:.8});PFX.light(w.clone().add(V3(0,.25,0)),p.id==='k'?0xc890ff:0xffa040,.45+r*6,8)}
   else m.material=alkM[p.id];
   if(p.g<=p.g0*.002||p.g<1e-4){if(wasLit||p.id!=='li'){PFX.burst('spark',w,p.id==='li'?4:24,{v:V3(0,1.5,0),spread:3,c:[1,.85,.5,1],floor:w.y-.05});PFX.pop(p.id==='k'?1.2:.7)}
    m.geometry.dispose();ct.g.remove(m);ct.alk.splice(i,1)}}}
 // ---- bakır + nitrik asit
 const dk=dt*(1+(ct.mix||0)*1.2); // karıştırma: katı yüzeyine taze iyon taşınır
 if((ct.sol.cutel||0)>1e-7&&wet){dirty=cuNitric(ct,dk,surf)||dirty;hiss+=ct.cuHiss||0}
 // ---- metal yer değiştirme (Zn + Cu²⁺, Cu + Ag⁺ …)
 if(wet&&((ct.sol.zn||0)>1e-9||(ct.sol.mg||0)>1e-9||(ct.sol.cutel||0)>1e-9))dirty=yerDegis(ct,dk)||dirty;
 // ---- yükseltgenme–indirgenme (MnO₄⁻, Fe³⁺, Cu²⁺ + I⁻)
 if(wet)dirty=redoks(ct,dk,surf)||dirty;
 // ---- Ba(OH)₂·8H₂O + 2NH₄Cl (katı–katı, endotermik)
 if((ct.sol.baoh2||0)>1e-7&&(ct.sol.nh4cl||0)>1e-7){dirty=endo(ct,dk)||dirty}
 // ---- H2O2 ayrışması
 const n2=ct.tot.H2O2||0;if(n2>1e-6&&wet){const V=ct.aq/1000;let I=ct.tot.I||0;for(const k in ct.sol){const c=CHB[k].c;if(c&&c.I)I+=ct.sol[k]*c.I}
  const Mn=(ct.solg.mno2||0)+(ct.tot.MnO2f||0)*870,TK=ct.T+273.15,arr=Math.exp(-56000/8.314*(1/TK-1/298.15));
  const k1=(1e-6+.017*I/V+.05*Mn)*arr,dn=Math.min(n2,n2*(1-Math.exp(-k1*dt)));
  if(dn>0){ct.tot.H2O2=n2-dn;ct.o2=(ct.o2||0)+dn/2;heatCont(ct,98200*dn);dirty=true;
   const gasML=dn/2*24465*(TK/298.15)/dt;   // mL/s O2
   if(gasML>.5){ct.kobs.add('O₂ gazı');ct.bub=Math.min(70,ct.bub+gasML*.2)}hiss+=Math.min(.3,gasML/4000);
   const soap=ct.tot.soap||0;
   if(soap>0&&gasML>2){ct.kobs.add('Köpük');const base=ct.g.getWorldPosition(V3()),n=Math.min(Math.ceil(dt*gasML/3.5),140),vel=Math.min(4.6,.3+gasML/700),cI=I>1e-5?[1,.86,.55,1]:[.95,.95,.93,1];
    for(let j=0;j<n;j++){const a=Math.random()*6.28,rr=Math.random()*ct.r0*.8;PFX.emit('foam',wp(ct,Math.cos(a)*rr,Math.max(surf,ct.rim-.05),Math.sin(a)*rr),{v:V3(0,vel*(.7+Math.random()*.5),0),spread:vel*.45,c:[cI[0]*(.9+Math.random()*.1),cI[1]*(.9+Math.random()*.1),cI[2]*(.88+Math.random()*.12),1],size:1+Math.random()*.9,floor:base.y+.05+Math.random()*Math.random()*.5})}}}
 }
 // ---- kaynama / buhar
 if(wet&&ct.T>=92&&Math.random()<dt*(ct.T>=99.5?40:10)){const a=Math.random()*6.28,rr=Math.random()*ct.r0*.6;PFX.emit('steam',wp(ct,Math.cos(a)*rr,surf,Math.sin(a)*rr),{v:V3(0,.7,0),spread:.3,c:[.96,.97,1,.5],size:1.2});ct.kobs&&ct.kobs.add('Buhar')}
 if(dirty){ct.kt=(ct.kt||0)+dt;if(ct.kt>.15){ct.kt=0;ct.st=compute(ct);buildPileLazy(ct);if(ACTC===ct&&!KBAS)card()}}
 else if(ct.kt){ct.kt=0;ct.st=compute(ct);if(ACTC===ct)card()}
 return hiss}
let KBAS=false;$('card').addEventListener('pointerdown',()=>{KBAS=true});
// parmakla kaydırmada pointercancel erken gelir: dokunmada parmağın kalkması beklenir
for(const t of['pointerup','pointercancel','touchend','touchcancel'])addEventListener(t,e=>{if(e.type==='pointercancel'&&e.pointerType==='touch')return;setTimeout(()=>{KBAS=false},30)},true);
function buildPileLazy(ct){const k=ct.st.pile.map(a=>a[0]+Math.round(a[1]*20)).join();if(k!==ct.pk){ct.pk=k;buildPile(ct)}}

// sıcaklık ya da su miktarı değişince doygunluk yenilenir: soğuyunca kristallenir, ısınınca çözünür
function satUpdate(ct){if(ct.aq<.05)return;if(Math.abs(ct.T-ct.st.sT)<.4&&Math.abs(ct.aq-ct.st.sV)<.25)return;let v=0;for(const k in ct.sol)if(SOLB[k]&&ct.sol[k]>1e-6)v=1;if(!v)return;
 const a=Object.keys(ct.st.sat||{}).join();ct.st=compute(ct);buildPileLazy(ct);if(ACTC===ct&&a!==Object.keys(ct.st.sat).join())card()}
function contUpdate(ct,dt){satUpdate(ct);const s=ct.st,d=ct.d,m=ct.m,k=1-Math.exp(-dt*3.5);if(ct.T>(ct.Tmax||22))ct.Tmax=ct.T;if(ct.T<(ct.Tmin??22))ct.Tmin=ct.T;
 ct.T+=(22-ct.T)*(1-Math.exp(-dt/140));ct.cloud*=Math.exp(-dt/7);ct.bub*=Math.exp(-dt/(ct.st.mg>0?2.5:5));
 mixUpdate(ct,dt);const yA=ct.hFor(ct.aq),yO=ct.hFor(ct.aq+ct.org),yQ=ct.y0+(Math.min(ct.hFor(s.pptMol*4000),ct.y0+(yA-ct.y0)*.6)-ct.y0)*(ct.mixed?1-ct.cloud*.95:1);
 const up=(key,tg,mesh,a,b,ins)=>{const dip=key==='a'&&ct.org<.05?(ct.dip||0):0;if(Math.abs(d[key]-tg)<.0006&&mesh.userData.ok&&Math.abs(dip-(mesh.userData.dip||0))<.002)return;mesh.userData.dip=dip;d[key]+=(tg-d[key])*k;if(Math.abs(d[key]-tg)<.0006)d[key]=tg;mesh.userData.ok=1;mesh.geometry.dispose();const lo=a(),hi=b();mesh.visible=hi-lo>.003;mesh.geometry=fillG(ct.p,lo,Math.max(hi,lo+.002),ins,Math.min(dip,(hi-lo)*.8))};
 up('a',yA,m.aq,()=>ct.y0,()=>d.a,ct.ins);up('o',yO,m.og,()=>d.a,()=>d.o,ct.ins);up('q',s.pptMol>0?yQ:ct.y0,m.pq,()=>ct.y0,()=>d.q,ct.ins+.003);
 const c=s.col.clone();let op=s.op;if(s.pcol&&ct.cloud>.01){c.lerp(s.pcol.clone().multiply(s.col),ct.cloud*.85);op=op+(.92-op)*ct.cloud}m.aM.color.copy(c);m.aM.opacity=op;{const b=s.pcol?ct.cloud:0;m.aM.roughness=.15+.6*b;m.aM.envMapIntensity=1-.6*b}m.oM.color.copy(s.ocol);m.oM.opacity=s.oop;if(s.pcol)m.qM.color.copy(s.pcol);
 m.bubs.forEach(b=>{if(ct.bub>.5&&ct.aq>0){b.visible=true;b.userData.t+=dt*(.8+ct.bub/40);if(b.userData.t>1){b.userData.t=0;const a=Math.random()*6.28,r=Math.random()*ct.r0*.7;b.userData.x=Math.cos(a)*r;b.userData.z=Math.sin(a)*r}
  b.position.set(b.userData.x||0,ct.y0+.02+b.userData.t*(d.a-ct.y0-.02),b.userData.z||0)}else b.visible=false});
 if(m.stT>0){m.stT-=dt;m.stm.visible=m.stT>0;m.stm.position.y=d.a;m.stm.scale.y=Math.max(.01,ct.rim+.9-d.a)}
 for(let i=ct.parts.length-1;i>=0;i--){const pp=ct.parts[i];pp.userData.t+=dt;const t=pp.userData.t;if(t<0)continue;const yb=ct.y0+.02;pp.position.y=Math.max(yb,ct.rim+.1-t*2.2);if(pp.position.y<=yb)pp.scale.setScalar(Math.max(.01,1-(t-(ct.rim+.1-yb)/2.2)/1.6));
  if(t>3){pp.geometry.dispose();ct.g.remove(pp);ct.parts.splice(i,1)}}}

// çalışma alanı kapları
mkCont('A','Beher A','b250',-14.6,9,3.4);mkCont('B','Beher B','b250',-13.2,9,3.4);mkCont('C','Beher 1 L','b1000',-11.4,9,3.2);mkCont('D','Erlenmayer','erl',-9.4,9,3.4);
{const r=new THREE.Group();r.position.set(-6.8,9,3.4);scene.add(r);boxAt(3.4,.1,.9,wood,0,1.05,0,r);boxAt(3.4,.1,.9,wood,0,.05,0,r);boxAt(.1,1.1,.9,wood,-1.65,.55,0,r);boxAt(.1,1.1,.9,wood,1.65,.55,0,r);
 [1,2,3,4].forEach(i=>mkCont('T'+i,'Tüp '+i,'tup',-6.8-1.2+(i-1)*.8,9.06,3.4))}
{TG=scene;const pi=put('piset',-4.3,9,3.6);const sp=put('spatul',-4.2,9,4.6);sp.rotation.y=.5;const bg=put('baget',-3.2,9,4.2);bg.rotation.z=Math.PI/2;bg.position.y=9.02;bg.userData.placed='baget0';bg.userData.pid='baget';PICK.push(bg);TG=null}
const selRing=mesh(new THREE.TorusGeometry(1,.035,8,48),sh(new THREE.MeshBasicMaterial({color:0xff4f8f})));selRing.rotation.x=Math.PI/2;selRing.visible=false;selRing.userData.noPick=1;scene.add(selRing);
function selectCont(id){ACTC=CB[id];const ct=ACTC;if(!ct)return;selRing.scale.setScalar(ct.p.reduce((a,q)=>Math.max(a,q[0]),0)+.08);card()}


// ================= VİTRİN =================
{const n0=scene.children.length;const x0=34.2,x1=40,z0=-18,z1=18,cx=(x0+x1)/2;bench(x0,x1,z0,z1);
 boxAt(.2,13.9,35.9,M({color:0x22303a,roughness:.7}),x1-.1,16,0,scene,false);boxAt(5.7,14,.3,whiteP,cx+.05,16,z0+.15);boxAt(5.7,14,.3,whiteP,cx+.05,16,z1-.15);boxAt(6,.6,36.4,blackM,cx,23.2,0);
 const led=sh(new THREE.MeshBasicMaterial({color:0xfff8ee}));const ly=[12.6,16.1,19.6];ly.forEach(y=>{boxAt(5.4,.15,35.4,whiteP,cx,y,0,scene,false)});
 [22.8,16.0+3.4,16.0-.1].forEach(y=>{const l=mesh(new THREE.BoxGeometry(.15,.08,35),led);l.position.set(x0+.5,y,0);scene.add(l)});
 const pl=new THREE.PointLight(0xfff4e6,.5,30,1.2);pl.position.set(36,20,0);scene.add(pl);
 const fg=mesh(new THREE.PlaneGeometry(36,14),paneM);fg.rotation.y=-Math.PI/2;fg.position.set(x0+.1,16,0);fg.userData.noPick=1;scene.add(fg);[-9,0,9].forEach(z=>boxAt(.2,14,.2,chrome,x0+.1,16,z*2,scene,false));
 tagNew(n0,'mdolap');
 const SZ=D.map(d=>{const g=make(d.id),s=new THREE.Box3().setFromObject(g).getSize(V3());dispose(g);const k=Math.min(2.75/s.y,2.3/Math.max(s.x,s.z),6);return[d,k,s.y*k]}).sort((a,b)=>b[2]-a[2]);
 // uzunlar üstte, yassılar göz hizasının altındaki raflarda: üstten bakınca seçilir. Küçük parçalar vitrinde büyütülmüş durur.
 const rows=[19.7,16.2,9.02,12.7];SZ.forEach(([d,olc],i)=>{const r=Math.floor(i/11),j=i%11,g=make(d.id),b=new THREE.Box3().setFromObject(g),c=b.getCenter(V3());
  const h=new THREE.Group();h.add(g);g.position.set(-c.x,-b.min.y,-c.z);h.scale.setScalar(olc);h.rotation.y=-Math.PI/2;h.position.set(cx-.2,rows[r],z0+1.6+j*3.28);h.userData.vit=d.id;scene.add(h);PICK.push(h)});
 OB.push([x0,x1,z0,z1])}

// ---- boş deney masası
{const n0=scene.children.length,x=24,z=24.2,W=14,Dd=7.2;boxAt(W,.6,Dd,epoxyM,x,8.7,z);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>boxAt(.5,8.4,.5,steel,x+a*(W/2-.6),4.2,z+b*(Dd/2-.6)));
 boxAt(W-1.2,.3,Dd-1.2,whiteP,x,2.2,z);boxAt(W-1.2,.3,.3,steel,x,7.9,z-Dd/2+.6);boxAt(W-1.2,.3,.3,steel,x,7.9,z+Dd/2-.6);tagNew(n0,'masa');OB.push([x-W/2,x+W/2,z-Dd/2,z+Dd/2]);mkCont('M1','Masa beheri','b250',x-3.2,9,z-1.2);mkCont('M2','Büyük beher','b1000',x-1.2,9,z-1.4)}
// ---- Bunsen beki + sacayağı + tel kafes (masada sabit ısıtma yeri)
const BURN={on:false,P:400,t:0};
{const G=new THREE.Group();G.position.set(27.6,9,23.4);G.userData.burner=1;scene.add(G);PICK.push(G);
 const bn=make('bunsen',{on:1});G.add(bn);BURN.flame=bn.userData.flame;BURN.anim=bn.userData.anim;BURN.flame.visible=false;
 const tr=make('sacayagi');tr.scale.set(1.2,1.92,1.2);G.add(tr);
 const gz=mesh(new THREE.BoxGeometry(.66,.01,.66),M({color:0x555a5e,roughness:.6,metalness:.6}));gz.position.y=1.16;G.add(gz);
 const cer=mesh(new THREE.CylinderGeometry(.16,.16,.012,32),M({color:0xe9e4da,roughness:.95}));cer.position.y=1.161;G.add(cer);BURN.cer=cer;
 const hose=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.35,.06,0),V3(.7,.05,.2),V3(1.1,.04,.9),V3(1.3,.02,1.6)]),24,.03,8),M({color:0xc2491f,roughness:.7}));G.add(hose);
 BURN.G=G;BURN.top=9+1.166;OB.length;}
const FT={Na:[[1,.72,.12],'sarı-turuncu','589 nm'],K:[[.78,.5,1],'lila','766 nm; Na varsa kobalt camıyla bakılır'],Li:[[1,.12,.22],'kızıl kırmızı','671 nm'],
 Sr:[[1,.1,.08],'parlak kırmızı','≈ 650 nm'],Ca:[[1,.42,.12],'turuncu-kırmızı','622 nm'],Cu:[[.2,1,.6],'yeşil-mavi','≈ 515 nm'],Ba:[[.7,1,.35],'açık yeşil','524 nm']};
function ionsOf(id){const ch=CHB[id],o=new Set(Object.keys(ch.c||{}).filter(k=>FT[k]));({li:'Li',na:'Na',k:'K',cutel:'Cu',caco3:'Ca'})[id]&&o.add(({li:'Li',na:'Na',k:'K',cutel:'Cu',caco3:'Ca'})[id]);return[...o]}
function flameTest(id){if(!BURN.on){toast('Önce Bunsen bekini yak');return}const I=ionsOf(id),ch=CHB[id];
 if(!I.length){toast(`${ch.ad}: alev rengi değişmedi (alevi boyayan metal iyonu yok)`);return}
 const main=I.includes('Na')?'Na':I[0],c=FT[main][0];BURN.ft={c,t:0};
 toast(`Alev testi · ${ch.ad}: ${I.map(k=>k+({Na:'⁺',K:'⁺',Li:'⁺'}[k]||'²⁺')+' '+FT[k][1]+' ('+FT[k][2]+')').join(' · ')}${I.includes('Na')&&I.length>1?' — sodyumun sarısı diğer renkleri bastırır':''}`);
 showInfo('alevtesti',BURN.G)}
// ---- mum (CO₂ havadan ağırdır: CO₂ dolu kabı mumun üstüne "dökünce" alev söner)
const CANDLE={lit:true,t:0,out:0};
{const G=new THREE.Group();G.position.set(24.8,9,25.4);G.userData.candle=1;scene.add(G);PICK.push(G);
 const dish=mesh(new THREE.CylinderGeometry(.26,.22,.05,32),M({color:0xd9d4c8,roughness:.6}));dish.position.y=.025;G.add(dish);
 const wax=mesh(new THREE.CylinderGeometry(.1,.1,.55,28),M({color:0xf7f1e3,roughness:.55}));wax.position.y=.33;G.add(wax);
 const wick=mesh(new THREE.CylinderGeometry(.008,.008,.06,6),M({color:0x222222}));wick.position.y=.63;G.add(wick);
 const fl=new THREE.Group();fl.position.y=.64;G.add(fl);const cone=(r,h,c,o)=>{const g=new THREE.SphereGeometry(r,16,12);g.scale(1,h/r,1);g.translate(0,h*.8,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));m.userData.noPick=1;fl.add(m);return m};
 cone(.035,.09,0xff9a2a,.9);cone(.02,.05,0xfff0b0,.9);cone(.018,.02,0x4060ff,.5);
 const pl=new THREE.PointLight(0xffa64d,.6,4,2);pl.position.y=.8;G.add(pl);Object.assign(CANDLE,{G,fl,pl})}
function candleUpdate(dt){const C=CANDLE;C.t+=dt;C.fl.visible=C.lit;C.pl.intensity=C.lit?.5+Math.random()*.15:0;if(C.lit){const k=1+Math.sin(C.t*13)*.05+Math.random()*.06;C.fl.scale.set(1,k,1);C.fl.rotation.z=Math.sin(C.t*3.1)*.05}
 else if(C.out>0){C.out-=dt;if(Math.random()<dt*14)PFX.emit('smoke',C.G.localToWorld(V3(0,.7,0)),{v:V3(0,.35,0),spread:.08,c:[.8,.8,.8,.35],size:.5})}}
function pourGas(ct){const C=CANDLE;if(!C.lit){toast('Mum zaten sönük. Elin boşken muma tıklayarak yakabilirsin.');return}const v=ct.co2g||0;
 if(v>=40){C.lit=false;C.out=4;ct.co2g=v*.3;ct.kobs.add('CO₂ mumu söndürdü');toast(`Kaptaki ${fmt(v,0)} mL CO₂ muma döküldü: havadan ağır olduğu için aşağı aktı, oksijeni uzaklaştırdı ve alev söndü`);PFX.pop(.3)}
 else toast(v>1?`Kapta yeterli CO₂ yok (${fmt(v,0)} mL). Daha çok gaz üret: örneğin sodyum bikarbonat + asetik asit`:'Kapta CO₂ yok; içi yalnızca hava');card()}
function burnerToggle(){BURN.on=!BURN.on;BURN.flame.visible=BURN.on;PFX.pop(BURN.on?.5:.2);toast(BURN.on?'Bunsen beki yandı: üstüne konan kap ısınır':'Bunsen beki söndürüldü')}
function burnerUpdate(dt){BURN.t+=dt;if(!BURN.on){for(const c of CONTS)c.onFlame=0;BURN.ft=null;return 0}BURN.anim(BURN.t);const c=BURN.G.position;
 {const [fo,fi]=BURN.flame.children;if(!BURN.c0)BURN.c0=[fo.material.color.clone(),fi.material.color.clone(),fo.material.opacity];const F=BURN.ft;
  if(F){F.t+=dt;const k=F.t<.3?F.t/.3:F.t>3.2?Math.max(0,1-(F.t-3.2)/.8):1;fo.material.color.copy(BURN.c0[0]).lerp(new THREE.Color(...F.c),k);fi.material.color.copy(BURN.c0[1]).lerp(new THREE.Color(...F.c),k*.6);fo.material.opacity=Math.min(1,BURN.c0[2]+.4*k);BURN.flame.scale.set(1+k*.8,1+k*.25,1+k*.8);
   for(let j=0;j<Math.ceil(dt*140*k);j++){const a=Math.random()*6.28;PFX.emit('fire',V3(c.x+Math.cos(a)*.05,c.y+.78+Math.random()*.25,c.z+Math.sin(a)*.05),{v:V3(Math.cos(a)*.35,.9,Math.sin(a)*.35),spread:.3,c:[...F.c,.5],size:1.4})}PFX.light(V3(c.x,c.y+1,c.z),new THREE.Color(...F.c),1.2*k,10);if(F.t>4)BURN.ft=null}
  else{fo.material.color.copy(BURN.c0[0]);fi.material.color.copy(BURN.c0[1]);fo.material.opacity=BURN.c0[2];BURN.flame.scale.set(1,1,1)}}
 PFX.light(V3(c.x,c.y+1,c.z),0x6f8cff,.35,10);BURN.cer.material.emissive=BURN.cer.material.emissive||new THREE.Color();
 let warm=0;for(const ct of CONTS){if(ct.g.userData.held||ct.g.parent!==scene)continue;const p=ct.g.position;
  if(Math.hypot(p.x-c.x,p.z-c.z)<.4&&Math.abs(p.y-BURN.top)<.15){ct.onFlame=1;warm=1;if(ct.aq+ct.org>0){heatCont(ct,BURN.P*dt);if(ct.T>=99.5)ct.bub=Math.max(ct.bub,30);tryIgnite(ct);ct.ht=(ct.ht||0)+dt;if(ct.ht>.5){ct.ht=0;if(ACTC===ct&&$('cs'))$('cs').textContent=statT(ct)}}}else ct.onFlame=0}
 return .05}

// ---- ısıtıcılı manyetik karıştırıcı (ana tezgâhta çalışır) ve cam bagetle karıştırma
const HOT={isi:0,hiz:0,T:22,ct:null,TS:[0,100,200,300],HS:[0,200,600,1000]};
{const S=2,G=new THREE.Group();G.position.set(0,9,3.6);G.userData.hot=1;scene.add(G);PICK.push(G);HOT.G=G;HOT.top=9+.19*S;
 const k=make('karistirici');k.scale.setScalar(S);k.children.forEach(o=>{if(o.position.z>.365)o.visible=false});G.add(k);
 const cv2=document.createElement('canvas');cv2.width=256;cv2.height=128;const tx=new THREE.CanvasTexture(cv2);HOT.cv=cv2;HOT.tx=tx;
 const ek=mesh(new THREE.PlaneGeometry(.36,.18),sh(new THREE.MeshBasicMaterial({map:tx})));ek.position.set(0,.15,.745);ek.castShadow=false;G.add(ek);
 HOT.kn=[-.4,.4].map(x=>{const g=new THREE.Group();g.position.set(x,.15,.77);const a=mesh(new THREE.CylinderGeometry(.085,.095,.09,28),M({color:0x2b3034,roughness:.5}));a.rotation.x=Math.PI/2;g.add(a);const c=mesh(new THREE.BoxGeometry(.016,.07,.01),M({color:0xffffff}));c.position.set(0,.045,.047);g.add(c);G.add(g);return g});
 HOT.led=mesh(new THREE.SphereGeometry(.026,12,8),M({color:0x2a2a2a,roughness:.4,emissive:0xff2a00,emissiveIntensity:0}));HOT.led.position.set(-.24,.2,.745);G.add(HOT.led)}
function hotDraw(){const x=HOT.cv.getContext('2d'),y=[HOT.isi?HOT.TS[HOT.isi]+' °C':'kapalı',HOT.hiz?HOT.HS[HOT.hiz]+' /dk':'kapalı',Math.round(HOT.T/5)*5].join('|');if(HOT.yz===y)return;HOT.yz=y;const[a,b]=y.split('|');
 x.fillStyle='#07161c';x.fillRect(0,0,256,128);x.font='600 22px system-ui,sans-serif';x.fillStyle='#8fb6c2';x.textAlign='left';x.fillText('ISI',12,42);x.fillText('HIZ',12,104);x.font='700 40px system-ui,sans-serif';x.textAlign='right';x.fillStyle=HOT.isi?'#ffb070':'#5f7f8a';x.fillText(a,246,48);x.fillStyle=HOT.hiz?'#7df0ff':'#5f7f8a';x.fillText(b,246,110);HOT.tx.needsUpdate=true}
const hotYan=R=>R.point&&HOT.G.worldToLocal(R.point.clone()).x<0?'isi':'hiz'; // sol yarı ısı, sağ yarı karıştırma düğmesi
const hotSicak=()=>HOT.T>=50;
function hotAd(R){return hotYan(R)==='isi'?`Isıtma düğmesi · ${HOT.isi?'tabla '+HOT.TS[HOT.isi]+' °C':'kapalı'}${!HOT.isi&&hotSicak()?' (tabla hâlâ sıcak: '+fmt(HOT.T,0)+' °C)':''}`:`Karıştırma düğmesi · ${HOT.hiz?HOT.HS[HOT.hiz]+' devir/dk':'kapalı'}`}
function hotEylem(R){const y=hotYan(R),n=(HOT[y]+1)%4;return n?(y==='isi'?HOT.TS[n]+' °C yap':HOT.HS[n]+' devir/dk yap'):'Kapat'}
function hotCevir(R){const y=hotYan(R);HOT[y]=(HOT[y]+1)%4;PFX.pop(.25);const v=HOT[y],c=HOT.ct;
 toast(y==='isi'?(v?`Tabla ${HOT.TS[v]} °C’ye ayarlandı${c?'':': ısıtmak için üstüne beher ya da erlenmayer koy'}`:'Isıtma kapandı. Tabla bir süre daha sıcak kalır'):(v?`Karıştırma ${HOT.HS[v]} devir/dk${c?'':': üstüne beher ya da erlenmayer koy'}`:'Karıştırma durdu'));showInfo('karistirici',HOT.G)}
// kabı tablaya koyar; ısıtılmayan ya da düz durmayan kapları nedeniyle reddeder
function hotKoy(ct){const n={tup:'Deney tüpü tablada dik durmaz: tüplükte ya da maşayla bekte ısıtılır',mezur:'Mezür ısıtılmaz: cam genleşir, ölçüsü bozulur ve çatlayabilir',balonjoje:'Balon joje ısıtılmaz: hacim çizgisi belli bir sıcaklığa göre ayarlıdır',balon:'Yuvarlak dipli balon düz tablada durmaz: ısıtma mantosu kullanılır'}[ct.pid];
 if(n){toast(n);return}if(HOT.ct){toast('Tablada zaten bir kap var');return}const G=HOT.G.position;placeHand(V3(G.x,HOT.top,G.z));toast(HOT.hiz||HOT.isi?'Kap tablada: manyetik balık içine bırakıldı':'Kap tablada, manyetik balık içinde. Sol düğme ısıtır, sağ düğme karıştırır')}
// etanol–su karışımının yaklaşık kaynama noktası (hacim oranı → °C)
const ETKN=[[0,100],[.05,95.5],[.1,92.5],[.2,88],[.4,83.5],[.7,80],[1,78.2]];
const kaynama=ct=>{if(ct.org>.05)return 81;const f=ct.aq>0?(ct.tot.EtOH||0)/ct.aq:0;for(let i=1;i<ETKN.length;i++)if(f<=ETKN[i][0]){const[a,b]=ETKN[i-1],[c,d]=ETKN[i];return b+(d-b)*(f-a)/(c-a)}return 78.2};
function tablaIsit(ct,Q){heatCont(ct,Q);const kn=kaynama(ct),et=ct.tot.EtOH||0;if(kn<99.9&&ct.T>kn){const J=(ct.T-kn)*4.18*(ct.aq+ct.org);ct.T=kn;ct.bub=Math.max(ct.bub,25);
  if(ct.org>.05){ct.org=Math.max(0,ct.org-J/278);if(ct.org<.05)ct.org=0;ct.kobs.add('Siklohekzan 81 °C’de kaynıyor')}else{const v=Math.min(et,J/667);ct.tot.EtOH=et-v;ct.aq=Math.max(0,ct.aq-v);ct.kobs.add('Etanol sudan önce buharlaşıyor')}}
 if(ct.T>=99.5&&ct.aq>.05)ct.bub=Math.max(ct.bub,30)}
function hotUpdate(dt){const H=HOT,hedef=H.isi?H.TS[H.isi]:22;H.T+=(hedef-H.T)*(1-Math.exp(-dt/(hedef>H.T?7:45)));hotDraw();H.kn[0].rotation.z=-H.isi*Math.PI/2.4;H.kn[1].rotation.z=-H.hiz*Math.PI/2.4;H.led.material.emissiveIntensity=hotSicak()?2.5:0;
 const c=H.G.position;H.ct=null;for(const ct of CONTS){const p=ct.g.position,ust=!ct.g.userData.held&&ct.g.parent===scene&&Math.hypot(p.x-c.x,p.z-c.z)<.3&&Math.abs(p.y-H.top)<.1;ct.onHot=ust?1:0;if(!ust){ct.dev=0;continue}
  H.ct=ct;ct.dev=H.HS[H.hiz];const m=ct.aq+ct.org;if(m>0&&H.T>ct.T)tablaIsit(ct,1.6*(1+(ct.mix||0)*.25)*(H.T-ct.T)*dt)}
 if(H.isi&&H.ct&&H.ct!==H.uy&&fuelOf(H.ct)){H.uy=H.ct;toast('Yanıcı sıvı: açık alevsiz ısıtma doğru seçim. Yine de buharı yakındaki aleve ulaşırsa tutuşur')}if(!H.ct)H.uy=null;
 else if(H.ct===ACTC&&!KBAS&&(H.isi||H.hiz||H.kt>0)&&(H.kt=(H.kt||0)+dt)>1.5){H.kt=0;card()}}
// kabın karışma durumu: mix 0–1 (yumuşar), dip = girdabın derinliği
function mixUpdate(ct,dt){const m=ct.m;if(ct.bagT>0){ct.bagT-=dt;if(ct.bagT<=0||ct.g.userData.held){ct.bagT=0;if(m.bag){dispose(m.bag);m.bag=null}if(HAND)HAND.obj.visible=true}}
 const sivi=ct.aq+ct.org>.5,dev=ct.dev||0,hdf=sivi?Math.max(dev/1000,ct.bagT>0?.45:0):0;if(!ct.onHot&&!ct.mix&&!hdf&&!m.bar)return;
 ct.mix=(ct.mix||0)+(hdf-(ct.mix||0))*(1-Math.exp(-dt*1.8));if(ct.mix<.004&&!hdf)ct.mix=0;const derin=ct.d.a-ct.y0;ct.dip=ct.org<.05?Math.min(derin*.75,.42)*Math.pow(ct.mix,1.6):0;
 if(ct.onHot&&!m.bar){m.bar=make('balik');m.bar.scale.setScalar(Math.min(1.9,ct.r0*1.1/.144));m.bar.position.y=ct.y0;m.bar.traverse(o=>{o.userData.noPick=1});ct.g.add(m.bar)}else if(!ct.onHot&&m.bar){dispose(m.bar);m.bar=null}
 const w=ct.mix*26*dt;if(m.bar)m.bar.rotation.y+=dev?dt*(4+dev*.022):w;if(sivi)m.pile.rotation.y+=w*.4;
 if(m.bag){const a=(3-ct.bagT)*8,q=ct.r0*.55;m.bag.position.set(Math.cos(a)*q,ct.y0+.02,Math.sin(a)*q);m.bag.rotation.set(Math.sin(a)*.12,0,-Math.cos(a)*.12)}
 if(ct.mix>.1&&ct.st.pptMol>1e-9&&ct.aq>.5){ct.mixed=1;const t=Math.min(1,ct.st.pptMol/(ct.aq/1000)*90+.25)*Math.min(1,ct.mix*2.2);if(t>ct.cloud)ct.cloud+=(t-ct.cloud)*(1-Math.exp(-dt*2.5))}}
function bagetle(ct){if(ct.bagT>0)return;if(ct.aq+ct.org<=.5){toast('Kapta karıştırılacak sıvı yok');return}if(ct.small||ct.pid==='balonjoje'){toast(ct.pid==='tup'?'Tüp bagetle karıştırılmaz: dibi kırılabilir. Tüpe hafifçe vurularak çalkalanır':'Bu kap bagetle karıştırılmaz: ağzı kapatılıp ters çevrilerek çalkalanır');return}
 const b=make('baget');b.scale.set(1.4,Math.max(1,ct.rim+.6),1.4);b.traverse(o=>{o.userData.noPick=1});ct.g.add(b);ct.m.bag=b;ct.bagT=3;HAND.obj.visible=false;PFX.clink('cam',.5);toast(ct.st.pptMol>1e-7?'Karıştırılıyor: çökelek dipten kalkıp sıvıya dağıldı':'Bagetle karıştırılıyor');selectCont(ct.id)}

// ================= DENEY İSTASYONLARI =================
const ST_POS={titr:[9,9,3.2,0],basit:[-25,9,-26.2,0],frak:[21,9,-26.4,0],ekstr:[-12,9,-26.4,0],krist:[0,9,-3.4,Math.PI]};
const STN={};let ACT=null;
const L2W=(G,a)=>G.localToWorld(V3(a[0],a[1],a[2]));
function camLocal(G,p,t){camGo(L2W(G,p),L2W(G,t))}
function camObj(G,obj,d){G.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(obj),c=bb.getCenter(V3());const f=V3(0,0,1).applyQuaternion(G.quaternion);camGo(c.clone().add(f.multiplyScalar(d)).add(V3(0,d*.35,0)),c)}
const live=G=>ACT&&ACT.kind==='st'&&STN[ACT.ref]&&STN[ACT.ref].G===G;
const EX={
titr:{ad:'Titrasyon',ilke:'Derişimi bilinen NaOH (büret) ile HCl (erlenmayer) tepkimeye girer; dönüm noktasını fenolftaleinin pembeye dönmesi gösterir.',act:{buret:'c1'},view:{p:[.55,1.85,3.3],t:[0,1.2,.1]},
 steps:[['Büreti hazırla','Büret saf su ve NaOH ile çalkalanır, doldurulur; uçtaki hava çıkarılıp 0,00 çizgisine ayarlanır.'],['Analiti al','Pipet ve puarla 20,0 mL HCl erlenmayere alınır, 2–3 damla fenolftalein eklenir; altına beyaz kâğıt konur.'],['Titre et','Musluk bir elle açılır, diğer elle erlenmayer çalkalanır.'],['Dönüm noktası','Açık pembe renk ~30 s kalıcı olunca musluk kapatılır; hacim menisküsün altından okunur.'],['Hesapla','Ma·Va = Mb·Vb → Ma × 20,0 = 0,10 × 20,0 → Ma = 0,10 M.']],
 ctrl:`<div class="row"><div class="ro"><span>Eklenen NaOH</span><b id="r1">0,00 mL</b></div><div class="ro"><span>pH</span><b id="r2">1,00</b></div><button class="pri" id="c1">Musluğu aç</button><button id="c2" class="on">Hızlı</button><button id="c3">Damla damla</button><button id="c4">Sıfırla</button></div><div class="msg" id="msg"></div>`,
 run(G){const sp=put('spor',-.4,0,-.2,{bare:1,h:2.4,bw:1,bd:.6,bx:.4,bz:.1});clampTo(sp,V3(0,2.1,0),V3(.4,2.1,.2),.065);at(sp,box(.5,.004,.5,white),.4,.052,.2);
  const er=put('erlen',0,.05,0,{f:.18,c:0xeaf5ff,o:.4}),bu=put('buret',0,.9,0);bu.userData.setV(0);put('beher',.95,0,.5,{r:.22,h:.5,f:.22,c:0xdcefff});
  const pp=put('pipet',-1.75,.07,.55);pp.rotation.z=-Math.PI/2;put('puar',-1.9,0,.15);put('piset',1.55,0,-.3);
  // damla (0,05 mL), hızlı akışta ince sıvı şeridi ve damlanın düştüğü yerde dağılan geçici pembelik
  const TIP=.895,DV=.05,V0=19.5,V1=20.5,dr=at(G,sph(.02,bu.userData.lm,12),0,TIP,0),st=at(G,mesh(cylBG(.007,1,8),bu.userData.lm),0,.3,0),clM=new THREE.SpriteMaterial({map:ctex(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),color:0xff4fa0,transparent:true,opacity:0,depthWrite:false}),cl=at(G,new THREE.Sprite(clM),0,.25,0);cl.raycast=()=>{};
  [dr,st,cl].forEach(o=>{o.userData.noPick=1;o.visible=false;o.castShadow=false});cl.renderOrder=3;
  const S={open:false,v:0,rate:1.5,h:0,fy:null,vy:0,c:0,cl0:1,zoom:false},cA=new THREE.Color(0xeaf5ff),cB=new THREE.Color(0xff8cc0),cC=new THREE.Color(0xd1006f);
  const surf=()=>.05+er.userData.lv,near=()=>S.v>=V0-1e-6&&S.v<V1-1e-6;
  // 20,0 mL 0,10 M HCl + v mL 0,10 M NaOH (kuvvetli asit–kuvvetli baz, Kw=1e-14)
  function pH(v){const d=(2-.1*v)/(20+v),q=Math.sqrt(d*d+4e-14);return d>=0?-Math.log10((d+q)/2):14+Math.log10((q-d)/2)}
  function vis(){const v=S.v,e=v-20;let s,c,o;
   if(e<.02){s=v<=0?'':near()?'Dönüm noktası yakın: damla damla akıyor. Pembelik kalıcı olunca musluğu kapat.':'Pembelik çalkalayınca kayboluyor, devam et.';c=cA;o=.4}
   else if(e<.12){s=S.open?'Kalıcı açık pembe: dönüm noktası! Musluğu kapat.':'Dönüm noktası: '+fmt(v,2)+' mL. Asit derişimi = 0,10 × '+fmt(v,2)+' / 20,0 = '+fmt(.1*v/20,3)+' M';c=cB;o=.6}
   else if(e<1.5){s='Dönüm noktası '+fmt(e,2)+' mL aşıldı: sonuç olduğundan büyük çıkar.';c=cB.clone().lerp(cC,e/1.5);o=.7}
   else{s='Fazla baz eklendi, sıfırla.';c=cC;o=.75}
   er.userData.liq.material.color.copy(c);er.userData.liq.material.opacity=o;bu.userData.setV(v);setLevel(er,.18+v/40*.1);if(live(G)){$('r1').textContent=fmt(v,2)+' mL';$('r2').textContent=fmt(pH(v),2);$('msg').textContent=s}}
  function tap(o){S.open=o;st.visible=false;if(!o){S.h=0;if(S.fy==null)dr.visible=false}if(bu.userData.handle)bu.userData.handle.rotation.x=o?0:Math.PI/2;if(live(G))$('c1').textContent=o?'Musluğu kapat':'Musluğu aç'}
  function pink(k){S.c=S.cl0=k}
  function land(){if(live(G))PFX.drip(.6);S.fy=null;dr.visible=false;S.v=Math.min(50,Math.round((S.v+DV)/DV)*DV);if(S.v<20.02)pink(S.v>=V0?1.1:.45);const p=G.localToWorld(V3(0,surf(),0));for(let i=0;i<4;i++)PFX.emit('splash',p,{v:V3(0,.5,0),spread:.5,c:[.86,.93,1,.8],size:.6,floor:p.y-.02});vis();if(S.v>=50)tap(false)}
  function reset(){tap(false);S.v=0;S.fy=null;S.c=0;dr.visible=cl.visible=false;vis();if(S.zoom){S.zoom=false;if(live(G))camLocal(G,EX.titr.view.p,EX.titr.view.t)}}
  return{bind(){$('c1').onclick=()=>{tap(!S.open&&S.v<50);vis()};const m=f=>{S.rate=f?1.5:.12;$('c2').classList.toggle('on',f);$('c3').classList.toggle('on',!f)};$('c2').onclick=()=>m(true);$('c3').onclick=()=>m(false);m(S.rate>1);
    $('c4').onclick=reset;tap(S.open);vis()},
   go(i){if(i===0)camObj(G,bu,3.2);if(i===1||i===3)camObj(G,er,3.2)},
   update(dt){
    if(S.c>0){S.c=Math.max(0,S.c-dt);const k=S.c/S.cl0,r=.16+.4*(1-k);cl.visible=S.c>0;cl.scale.set(r,r*.5,1);cl.position.y=surf()-r*.2;clM.opacity=.95*k}
    if(S.fy!=null){const g=near()?2.2:9;S.vy+=g*dt;S.fy-=S.vy*dt;dr.position.y=S.fy;dr.scale.set(1,1.25,1);if(S.fy<=surf())land()}
    if(!S.open)return;
    if(near()&&!S.zoom&&live(G)){S.zoom=true;camLocal(G,[.28,.95,1.75],[0,.5,0])}
    if(S.rate>1&&!near()){st.visible=true;if(live(G))AKIS=.07;st.position.y=surf();st.scale.y=TIP-surf();const v=S.v;S.v=Math.min(50,v+S.rate*dt);if(v<V0&&S.v>=V0){S.v=V0;st.visible=false}if(S.v<V0)pink(.3);vis();if(S.v>=50)tap(false);return}
    st.visible=false;if(S.fy!=null)return;
    S.h+=dt*(near()?1.5:3.2);dr.visible=true;const k=Math.min(1,S.h);dr.scale.setScalar(.3+.7*k);dr.position.y=TIP-.018*k;if(S.h>=1){S.h=0;S.vy=0;S.fy=dr.position.y}}}}},
basit:{ad:'Basit destilasyon',ilke:'Kaynama noktaları çok farklı bileşenler ayrılır. Burada tuzlu sudan saf su elde edilir; tuz balonda kalır.',act:{ceper:'c1',musluk:'c2'},view:{p:[0,2.1,4.4],t:[0,1.25,0]},
 steps:[['Düzeneği kur','Balon en fazla yarısına kadar doldurulur, kaynama taşı eklenir; balon ısıtıcı mantoya oturtulur ve kıskaçla spora bağlanır.'],['Termometre','Hazne başlığın yan kolu hizasında olmalı; buharın sıcaklığı okunur.'],['Soğutma suyu','Su soğutucuya alttan girer, üstten çıkar; ısıtmadan önce açılır.'],['Isıt','Termometre kaynama noktasında (~100 °C) sabitlenir.'],['Topla','Yoğunlaşan su toplama kabına damlar. Balon asla kuruya kadar kaynatılmaz.']],
 ctrl:`<div class="row"><div class="ro"><span>Sıcaklık</span><b id="r1">20 °C</b></div><div class="ro"><span>Distilat</span><b id="r2">0 mL</b></div><div class="ro"><span>Balonda</span><b id="r3">100 mL</b></div><button id="c2">Su: kapalı</button><button class="pri" id="c1">Isıtıcıyı aç</button><button id="c3">Sıfırla</button></div><div class="msg" id="msg"></div>`,run:G=>distill(G,false)},
frak:{ad:'Fraksiyonlu destilasyon',ilke:'Kaynama noktaları yakın sıvılar, Vigreux kolonunda tekrar tekrar buharlaşıp yoğunlaşarak ayrılır. Etanol (78 °C) – su (100 °C). Etanol–su en fazla ~%95,6’ya kadar saflaşır (azeotrop).',act:{ceper:'c1',musluk:'c2',erlen:'c4'},view:{p:[0,2.05,4.6],t:[0,1.6,0]},
 steps:[['Düzeneği kur','Balon ile başlık arasına Vigreux kolonu takılır; kolon dik durur.'],['Soğutma suyu','Su alttan girer, üstten çıkar.'],['Yavaşça ısıt','Termometre ~78 °C’de sabitlenir: etanolce zengin buhar.'],['1. fraksiyon','Sıcaklık yükselmeye başlayınca toplama kabını değiştir.'],['2. fraksiyon','~100 °C’de su toplanır.']],
 ctrl:`<div class="row"><div class="ro"><span>Sıcaklık</span><b id="r1">20 °C</b></div><div class="ro"><span>Distilat</span><b id="r2">0 mL</b></div><div class="ro"><span>Balonda</span><b id="r3">100 mL</b></div><button id="c2">Su: kapalı</button><button class="pri" id="c1">Isıtıcıyı aç</button><button id="c4">Kabı değiştir</button><button id="c3">Sıfırla</button></div><div class="msg" id="msg"></div><div class="row" style="align-items:flex-start"><div id="ch" style="flex:1 1 240px"></div><div id="frs" class="bd" style="flex:1 1 160px;margin:0"></div></div>`,run:G=>distill(G,true)},
ekstr:{ad:'Ekstraksiyon',ilke:'İyot, suyla karışmayan siklohekzanda daha iyi çözündüğü için sulu fazdan organik faza geçer. Birkaç küçük ekstraksiyon, tek büyük ekstraksiyondan daha verimlidir.',act:{ayirma:'bx'},view:{p:[.4,1.7,3.1],t:[0,.85,0]},
 steps:[['Sulu çözelti','Musluk kapalıyken iyotlu su ayırma hunisine dökülür.'],['Organik çözücü','Siklohekzan eklenir; sudan hafif olduğu için üstte kalır.'],['Çalkala','Kapak takılır, huni ters çevrilip çalkalanır; musluk açılarak gaz boşaltılır.'],['Bekle','Fazlar ayrılır: üst faz mor (iyot), alt faz açık renkli.'],['Ayır','Kapak çıkarılır, alt faz musluktan behere alınır.']],
 ctrl:`<div class="row"><button id="c1">Adımı tekrar oynat</button></div><div class="msg" id="msg"></div>`,
 run(G){put('spor',-.65,0,-.35,{bare:1,h:1.7});put('halka',0,1.2,0,{to:V3(-.65,0,-.35)});
  const pv=new THREE.Group();pv.position.set(0,1.2,0);G.add(pv);const fu=make('ayirma');fu.position.y=-.44;pv.add(fu);fu.userData.stopper.visible=false;
  const bk=put('beher',0,0,0,{f:.012,c:0xf0e6b0,o:.5});put('beher',-1.15,0,.4,{r:.25,h:.55,f:.3,c:0xa0521d,o:.65});put('sise',1.05,0,.3);put('mezur',1.6,0,-.25,{f:.5,c:0xf4f6ff});
  const stream=at(G,mesh(cylBG(.008,1,8),liq(0xf0e6b0,.7)),0,0,0);stream.userData.noPick=1;stream.visible=false;
  const C=c=>new THREE.Color(c),brown=C(0xa0521d),clear=C(0xf4f8ff),mix=C(0x9c4a3a),purple=C(0x7b2d8e),pale=C(0xf0e6b0);const S={s:-1,t:0};let key='';
  function layers(arr){const k=arr.map(a=>a[0].toFixed(3)+a[1].toFixed(3)+a[2].getHexString()).join();if(k===key)return;key=k;fu.userData.setLayers(arr.map(([a,b,c,o])=>[a,b,c.getHex(),o]))}
  const msgs=['Kahverengi: iyot suda çözünmüş.','İki faz üst üste; iyot henüz sulu fazda.','Çalkalama: temas yüzeyi büyür, iyot organik faza geçer.','Damlacıklar birleşiyor: hafif siklohekzan yükselir, su dibe iner.','Musluk açık: alt (sulu) faz behere akıyor.'];
  const LO=.31,HI=.85,MID=.6,TOP=1.1,hd=fu.children.find(c=>c.material===blue),lerp=(p,q,k)=>p+(q-p)*k,ease=k=>k*k*(3-2*k);
  // huni ters çevrilince aynı hacim kapağın tarafında toplanır
  const vol=(p,q)=>{let v=0;for(let m=0;m<60;m++){const r=interp(AY,p+(q-p)*(m+.5)/60);v+=r*r*(q-p)/60}return v};
  const LOT=(()=>{const V=vol(LO,HI);let p=LO,q=TOP;for(let m=0;m<24;m++){const c=(p+q)/2;if(vol(c,TOP)>V)p=c;else q=c}return p})();
  const VO=vol(MID,HI),orgTop=y=>{let p=y,q=TOP;for(let m=0;m<16;m++){const c=(p+q)/2;if(vol(y,c)<VO)p=c;else q=c}return p};
  // emülsiyon damlacıkları: çift numaralılar organik (yükselir), tekler sulu (çöker)
  const ND=70,dq=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3}),ND),o3=new THREE.Object3D();
  const ds=Array.from({length:ND},()=>({a:Math.random()*6.28,r:Math.sqrt(Math.random())*.85,u:Math.random(),v:.05+Math.random()*.07,z:.008+Math.random()*.011}));
  for(let m=0;m<ND;m++)dq.setColorAt(m,m%2?pale:purple);dq.raycast=()=>{};dq.userData.noPick=1;dq.frustumCulled=false;dq.visible=false;fu.add(dq);
  function drops(fn){dq.visible=true;ds.forEach((d,m)=>{const y=fn(d,m);if(y==null)o3.scale.setScalar(0);else{const r=Math.max(0,interp(AY,y)-.03)*d.r;o3.position.set(Math.cos(d.a)*r,y,Math.sin(d.a)*r);o3.scale.setScalar(d.z)}o3.updateMatrix();dq.setMatrixAt(m,o3.matrix)});dq.instanceMatrix.needsUpdate=true}
  const P={lift:0,flip:0};let said='';
  const tapO=o=>{if(hd)hd.rotation.z=o?Math.PI/2:0},say=m=>{if(m!==said){said=m;if(live(G))$('msg').textContent=m}};
  const self={bind(){$('c1').onclick=()=>{if(S.s>=0)self.go(S.s)};if(S.s>=0)$('msg').textContent=said||msgs[S.s]},
   go(i){S.s=i;S.t=0;said='';say(msgs[i]);fu.userData.stopper.visible=i===2||i===3;tapO(false);dq.visible=false;stream.visible=false;if(i!==4)setLevel(bk,.012)},
   update(dt){const s=S.s;if(s!==3||P.flip<.04)S.t+=dt;const t=S.t,q=1-Math.exp(-dt*7),L=s===2&&t>.2&&t<5?1:0,F=s===2&&t>.8&&t<4.5?1:0;
    P.lift+=(L-P.lift)*q;P.flip+=(F-P.flip)*q;const shk=s===2&&t>1.4&&t<3.6?Math.sin((t-1.4)*17):0;
    pv.position.set(shk*.05,1.2+.28*P.lift+Math.abs(shk)*.06,.5*P.lift);pv.rotation.z=P.flip*2.35+shk*.16;
    if(s<0)layers([]);else if(s===0)layers([[LO,LO+.29*Math.min(1,t/1.5),brown,.7]]);else if(s===1)layers([[LO,MID,brown,.7],[MID,MID+.25*Math.min(1,t/1.5),clear,.35]]);
    else if(s===2){const lo=lerp(LO,LOT,P.flip),hi=lerp(HI,TOP,P.flip);
     if(t<1.4&&P.flip<.3)layers([[LO,MID,brown,.7],[MID,HI,clear,.35]]);
     else{layers([[lo,hi,brown.clone().lerp(mix,Math.min(1,Math.max(0,t-1)/2)),.6]]);drops((d,m)=>lerp(lo+.02,hi-.02,(d.u+(shk?Math.sin(t*23+m*2.1)*.12:0)+1)%1))}
     const gz=t>3.7&&t<4.35;tapO(gz);if(gz){say('Gaz boşaltılıyor: huni ters, musluk yukarıda ve kimseye dönük değil.');fu.updateMatrixWorld(true);const tip=fu.localToWorld(V3(0,-.01,0)),up=fu.localToWorld(V3(0,-1,0)).sub(tip).normalize();if(Math.random()<dt*45)PFX.emit('steam',tip,{v:up.multiplyScalar(1.6),spread:.3,c:[.95,.93,1,.55],size:.55})}
     else if(t>=4.35)say('Huni halkaya geri konur; karışım bulanık (emülsiyon).')}
    else if(s===3){const k=ease(Math.min(1,t/6)),c=Math.min(1,t/4.5),lo=LO+.29*k,hi=HI-.25*k,w=mix.clone().lerp(pale,c),u=mix.clone().lerp(purple,c);
     layers([[LO,lo,w,.6-.15*c],[lo,hi,mix,.65],[hi,HI,u,.75]]);
     if(k<1)drops((d,m)=>{const y=LO+.02+(HI-LO-.04)*d.u+(m%2?-1:1)*d.v*t;return y>lo&&y<hi?y:null});else{dq.visible=false;say('Fazlar ayrıldı: üstte mor siklohekzan (iyot), altta açık renkli su.')}}
    else if(s===4){const x=Math.min(1,t/6),d=1-Math.pow(1-x,1.7),y=MID-(MID-LO)*d;layers([[LO,y,pale,.45],[y,orgTop(y),purple,.75]]);const lv=.012+d*.14;setLevel(bk,lv);tapO(x<1);
     stream.visible=x<1&&t>.15;stream.position.y=lv;stream.scale.set(1.5-.8*x,.76-lv,1.5-.8*x);
     if(stream.visible&&Math.random()<dt*22){const p=G.localToWorld(V3(0,lv,0));PFX.emit('splash',p,{v:V3(0,.7,0),spread:.7,c:[pale.r,pale.g,pale.b,.8],size:.55,floor:p.y-.02})}
     if(x>=1)say('Ara yüzey musluğa gelince kapatıldı: mor organik faz hunide kaldı.');else if(x>.6)say('Ara yüzey yaklaşıyor: musluk kısılıyor.')}}};return self}},
krist:{ad:'Yeniden kristallendirme',ilke:'Katı sıcak çözücüde çok, soğukta az çözünür. Çözünmeyen safsızlıklar sıcak süzmede, çözünenler soğuk çözeltide kalır. Örnek: ham benzoik asit, su.',act:{},view:{p:[0,2.1,4.8],t:[0,.55,0]},
 steps:[['Sıcakta çöz','Ham benzoik asit en az miktarda kaynar suda ısıtılarak çözülür.'],['Sıcak süzme','Çözünmeyen koyu safsızlıklar katlı süzgeç kâğıdında kalır.'],['Soğut','Önce oda sıcaklığında yavaşça, sonra buz banyosunda: kristaller oluşur.'],['Vakumla süz','Kristaller Büchner hunisinde toplanır, soğuk suyla yıkanır.'],['Kurut','Kristaller saat camında kurutulur; saflık erime noktasıyla (~122 °C) kontrol edilir.']],
 ctrl:`<div class="row" id="kr" hidden><div class="ro"><span>Sıcaklık</span><b id="r1">95 °C</b></div><div class="ro"><span>Çözünürlük</span><b id="r2">–</b></div><div class="ro"><span>Kristal</span><b id="r3">0,00 g</b></div><button id="c1">Yeniden soğut</button></div><div class="msg" id="msg">Adımlarla ilerle; kamera ilgili kısma gider.</div>`,
 run(G){const xs=[-2.2,-1.1,0,1.1,2.2];const ka=put('karistirici',xs[0],0,0),ea=put('erlen',xs[0],.19,0,{f:.08,c:0xf2ecd8,o:.5});const ba=make('balik');ba.position.y=.015;ea.add(ba);
  const rnd=(n,f)=>Array.from({length:n},(_,i)=>f(i));const pa=new THREE.Group();ea.add(pa);rnd(18,i=>{const a=i*2.4,r=.05+(i%5)*.05;const m=at(pa,box(.045,.03,.04,solid),Math.cos(a)*r,.03,Math.sin(a)*r);m.rotation.y=i});
  const ia=new THREE.Group();ea.add(ia);rnd(5,i=>{const a=i*1.3+.4;at(ia,box(.03,.025,.03,imp),Math.cos(a)*.2,.03,Math.sin(a)*.2)});
  const eb=put('erlen',xs[1],0,0,{f:.012,c:0xf2ecd8,o:.45}),hu=put('huni',xs[1],.72,0,{paper:1});const ip=new THREE.Group();ip.position.set(xs[1],.72,0);G.add(ip);rnd(5,i=>{const a=i*1.3;at(ip,box(.025,.02,.025,imp),Math.cos(a)*.06,.38,Math.sin(a)*.06)});ip.userData.id='huni';ip.visible=false;
  // soğurken büyüyen iğne kristaller: her iğnenin çekirdeklenme anı farklı, boyu çöken kütleyle uzar
  const NK=120,cb=new THREE.InstancedMesh(cylBG(1,1,6),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.18,emissive:0xdfeaf2,emissiveIntensity:.18}),NK),o3=new THREE.Object3D(),UP=V3(0,1,0);cb.raycast=()=>{};cb.userData.noPick=1;cb.frustumCulled=false;cb.visible=false;eb.add(cb);
  const ks=rnd(NK,i=>{const a=i*2.4,r=.3*Math.sqrt((i+.5)/NK),e=.25+Math.random()*1.1,b=a+Math.PI+(Math.random()-.5)*2.6;return{p:V3(Math.cos(a)*r,.016,Math.sin(a)*r),q:new THREE.Quaternion().setFromUnitVectors(UP,V3(Math.cos(b)*Math.cos(e),Math.sin(e),Math.sin(b)*Math.cos(e))),n:Math.pow(Math.random(),1.6)*.75,l:.08+Math.random()*.09,w:.0035+Math.random()*.0035}});
  let kf=-1;function grow(F){if(Math.abs(F-kf)<.0015)return;kf=F;cb.visible=F>.001;ks.forEach((c,i)=>{const g=clamp((F-c.n)/(1-c.n),0,1);o3.position.copy(c.p);o3.quaternion.copy(c.q);if(g<=0)o3.scale.setScalar(0);else o3.scale.set(c.w*Math.cbrt(g),c.l*Math.sqrt(g),c.w*Math.cbrt(g));o3.updateMatrix();cb.setMatrixAt(i,o3.matrix)});cb.instanceMatrix.needsUpdate=true}
  // benzoik asidin sudaki çözünürlüğü (g/L); örnek: 100 mL suda 2,0 g
  const SOL=[[0,1.7],[18,2.7],[25,3.44],[40,5.51],[75,21.45],[100,56.31]],M0=2;
  const solub=T=>{for(let i=0;i<SOL.length-1;i++){const[a,x]=SOL[i],[b,y]=SOL[i+1];if(T<=b)return x*Math.pow(y/x,(T-a)/(b-a))}return 56.31};
  const COOL=9,ICE=15,tempAt=t=>t<COOL?95-71*(1-Math.pow(1-t/COOL,1.7)):24-20*Math.min(1,(t-COOL)/(ICE-COOL));let kt=0,iced=false;
  put('kristalizuvar',xs[2],0,0,{ice:1,r:.62});const nu=put('nuce',xs[3],0,0,{f:.013}),bu=put('buchner',xs[3],.95,0);
  const hp=V3(xs[3]+.32,.92,0),ho=tubeC([hp,V3(hp.x+.2,.9,-.2),V3(hp.x+.3,.4,-1.2),V3(hp.x+.3,.9,-1.9)],.02,hoseM);ho.userData.id='vakum';G.add(ho);
  const cu=new THREE.Group();cu.position.y=.285;bu.add(cu);rnd(34,i=>{const a=i*2.4,r=(i%7)*.022;const m=at(cu,box(.03,.012,.02,cryst),Math.cos(a)*r,(i%3)*.006,Math.sin(a)*r);m.rotation.y=i});
  const sc=put('saat',xs[4],0,0),cw=new THREE.Group();cw.position.y=.02;sc.add(cw);rnd(24,i=>{const a=i*2.4,r=(i%6)*.035;const m=at(cw,box(.03,.012,.02,cryst),Math.cos(a)*r,.004+r*r*.6,Math.sin(a)*r);m.rotation.y=i});
  const sp=put('spatul',xs[4]+.15,0,.5);sp.rotation.y=.4;
  const T=[{a:.25,p:0,h:1,b:.012,ip:0,c:0,f:1,cr:0,bu:0,nu:.013,w:0},{a:.03,p:0,h:1,b:.25,ip:1,c:0,f:1,cr:0,bu:0,nu:.013,w:0},{a:.03,p:0,h:0,b:.25,ip:1,c:1,f:0,cr:1,bu:0,nu:.013,w:0},{a:.03,p:0,h:0,b:.012,ip:1,c:1,f:0,cr:0,bu:1,nu:.22,w:0},{a:.03,p:0,h:0,b:.012,ip:1,c:1,f:0,cr:0,bu:0,nu:.22,w:1}];
  const S={a:.08,p:1,b:.012,c:0,cr:0,bu:0,nu:.013,w:0},st={a:.08,p:1,h:0,b:.012,ip:0,c:0,f:1,cr:0,bu:0,nu:.013,w:0},sv=e=>Math.max(.001,e);
  const msgs=['Katı çözünüyor; koyu parçalar çözünmüyor.','Berrak sıcak çözelti süzüldü, safsızlık kâğıtta.','Çözünürlük azaldıkça iğne kristaller oluşuyor.','Kristaller hunide, ana çözelti nuçe erleninde.','Kuru, saf kristaller saat camında.'];let cur=-1;
  const say=m=>{if(live(G)&&$('msg').textContent!==m)$('msg').textContent=m};
  const self={bind(){$('c1').onclick=()=>self.go(2);$('kr').hidden=cur!==2;if(cur>=0)$('msg').textContent=msgs[cur]},go(i){cur=i;kt=0;iced=false;if(live(G))$('kr').hidden=i!==2;Object.assign(st,T[i]);if(live(G))$('msg').textContent=msgs[i];ka.userData.glow(!!st.h);hu.visible=!!st.f;ip.visible=!!st.ip&&!!st.f;ia.visible=!st.ip;if(i===2){st.c=0;S.cr=1;grow(0);if(live(G))camLocal(G,[xs[1]+.25,.95,1.7],[xs[1],.28,0])}else camLocal(G,[xs[i]+.5,1.5,2.3],[xs[i],.5,0])},
   update(dt){if(st.h)ba.rotation.y+=dt*14;const k=Math.min(1,dt*1.3);['a','p','b','c','cr','bu','nu','w'].forEach(n=>S[n]+=(st[n]-S[n])*k);pa.scale.setScalar(sv(S.p));setLevel(ea,.012+S.a);setLevel(eb,S.b);eb.position.x=xs[1]+(xs[2]-xs[1])*S.c;eb.position.y=.012*S.c;
    if(cur===2){kt+=dt;const T=tempAt(kt),sl=solub(T),cr=Math.max(0,M0-sl*.1);grow(cr/(M0-solub(4)*.1));
     if(kt>COOL&&!iced){iced=true;st.c=1;if(live(G)&&ACT)camLocal(G,[xs[2]+.25,1.05,1.75],[xs[2],.28,0])}
     if(T>60&&Math.random()<dt*9)PFX.emit('steam',eb.localToWorld(V3(0,1,0)),{v:V3(0,.5,0),spread:.2,c:[1,1,1,.3],size:.8});
     if(live(G)){$('r1').textContent=fmt(T,0)+' °C';$('r2').textContent=fmt(sl,1)+' g/L';$('r3').textContent=fmt(cr,2)+' g'}
     say(cr<=0?'Yavaşça soğuyor: çözelti henüz doymamış, kristal yok.':kt<COOL?'Doygunluk aşıldı: çekirdekler oluştu, iğneler yavaşça büyüyor.':kt<ICE?'Buz banyosu: çözünürlük daha da düşer, kalan madde de kristallenir.':'Bitti: 2,00 g maddenin '+fmt(cr,2)+' gramı kristallendi (verim %'+fmt(cr/M0*100,0)+').')}
    else grow(cur===3?S.cr:0);cu.scale.setScalar(sv(S.bu));setLevel(nu,S.nu);cw.scale.setScalar(sv(S.w))}};return self}}
};
function distill(G,frac){const a=-.26,dx=Math.cos(a),dy=Math.sin(a),x0=-1.15,hj=frac?0:.45;
 if(hj)put('kriko',x0,0,0,{h:hj});const ce=put('ceper',x0,hj,0,{light:1}),bl=put('balon',x0,hj+.03,0,{stones:1,f:.33,c:frac?0xe9f1ff:0xcfe6f7});
 let y=hj+.03+.85;if(frac){put('vigreux',x0,y,0);y+=.8}put('baslik',x0,y,0);
 const aS=V3(x0,y+.33,0),aE=aS.clone().add(V3(dx*.44,dy*.44,0)),O=aE.clone().add(V3(-dx*.05,-dy*.05,0));const li=put('liebig',O.x,O.y,0);li.rotation.z=a-Math.PI/2;
 const E=O.clone().add(V3(dx*1.7,dy*1.7,0)),ap=E.clone().add(V3(-dx*.06,-dy*.06,0));put('alonj',ap.x,ap.y,0);
 const tip=ap.clone().add(V3(.33,-.42,0)),rb=Math.max(0,tip.y+.22-.97);if(rb>.02)put('kriko',tip.x,0,0,{h:rb});
 const rc=put('erlen',tip.x,rb>.02?rb:0,0,{f:.013,c:0xe6f4ff,o:.45}),th=put('termometre',x0,aS.y-.045,0);
 const s1=put('spor',x0-.45,0,-.45,{bare:1,h:frac?y+.2:hj+1.2});clampTo(s1,V3(0,hj+.78,0),V3(.45,hj+.78,.45),.075);if(frac)clampTo(s1,V3(0,y-.2,0),V3(.45,y-.2,.45),.065);
 const mid=O.clone().add(V3(dx*.85,dy*.85,0)),s2=put('spor',mid.x,0,-.5,{bare:1,h:mid.y+.35});clampTo(s2,V3(0,mid.y,0),V3(0,mid.y,.5),.09);
 li.updateMatrix();const pin=V3(.19,1.42,0).applyMatrix4(li.matrix),pout=V3(.19,.28,0).applyMatrix4(li.matrix);
 const mu=put('musluk',pin.x+.4,0,.95),gx=pout.x-.15;put('gider',gx,0,.95);const tp=V3(pin.x+.4,.5,.79);
 const hIn=hose(G,[tp,V3(tp.x,.3,.7),V3(pin.x+.15,.2,.45),pin.clone().add(V3(0,-.14,.02)),pin],'hortum'),hOut=hose(G,[pout,pout.clone().add(V3(0,-.14,.02)),V3(gx,.45,.45),V3(gx,.3,.9),V3(gx,.17,.95)],'hortum');
 const drip=at(G,mesh(cylBG(.012,.15,8),flowM),gx,.02,.95);drip.visible=false;drip.userData.noPick=1;const wI=icon('su',G,tp.x,.98,tp.z),hI=icon('isi',G,x0+.5,hj+.6,.35);
 const vm=liq(0xffffff,0),vap=at(G,mesh(cylBG(.036,aS.y-(hj+.6)),vm),x0,hj+.6,0);vap.userData.noPick=1;
 const bub=[];for(let i=0;i<12;i++){const b=at(G,sph(.012,bubM,8),0,0,0);b.userData.noPick=1;Object.assign(b.userData,{ph:Math.random(),a:Math.random()*6.28,r:Math.random()*.17});bub.push(b)}
 const dr=at(G,sph(.014,liq(0xdff0ff,.8),8),tip.x,tip.y,0);dr.userData.noPick=1;dr.visible=false;const puff=at(G,sph(.06,liq(0xffffff,0),10),tip.x+.05,tip.y+.2,0);puff.userData.noPick=1;
 const S={heat:0,water:0,wf:0,T:20,D:0,rD:0,F:100,fr:[],tmin:null,tmax:null,pts:[[0,20]],msg:'',t:0};let lastShow=0;const gW=V3(gx,.17,.95);
 const bp=()=>frac?(S.D<44?78+S.D*.05:S.D<52?80.2+(S.D-44)*2.47:100):100;
 function chart(){const w=300,h=110,px=v=>10+v/70*280,py=T=>h-16-(T-20)/90*(h-26);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Sıcaklık ve toplanan hacim"><line x1="10" y1="${py(78)}" x2="290" y2="${py(78)}" stroke="#fff" opacity=".2"/><line x1="10" y1="${py(100)}" x2="290" y2="${py(100)}" stroke="#fff" opacity=".2"/><text x="290" y="${py(78)+13}" font-size="11" text-anchor="end" fill="#a9b8b6">78 °C</text><text x="290" y="${py(100)-4}" font-size="11" text-anchor="end" fill="#a9b8b6">100 °C</text><polyline fill="none" stroke="#ff4f8f" stroke-width="2.5" points="${S.pts.map(([d,T])=>px(d).toFixed(1)+','+py(T).toFixed(1)).join(' ')}"/><text x="10" y="${h-2}" font-size="11" fill="#a9b8b6">toplanan mL →</text></svg>`}
 function show(){if(!live(G))return;$('r1').textContent=fmt(S.T,0)+' °C';$('r2').textContent=fmt(S.D)+' mL';$('r3').textContent=fmt(Math.max(0,S.F),0)+' mL';$('msg').textContent=S.msg;
  if(frac){$('ch').innerHTML=chart();$('frs').innerHTML=S.fr.map((f,i)=>`<div>${i+1}. kap: ${fmt(f.v)} mL, ${f.a}–${f.b} °C</div>`).join('')+`<div><b>${S.fr.length+1}. kap:</b> ${fmt(S.rD)} mL${S.tmin!=null?`, ${Math.round(S.tmin)}–${Math.round(S.tmax)} °C`:''}</div>`}}
 function setHeat(v){S.heat=v;ce.userData.glow(v);hI.visible=!!v;if(live(G)){$('c1').textContent=v?'Isıtıcıyı kapat':'Isıtıcıyı aç';$('c1').classList.toggle('pri',!v)}}
 function setWater(v){if(!!v!==!!S.water)PFX.pop(.35);S.water=v;wI.visible=!!v;mu.userData.set(!!v);if(live(G)){$('c2').textContent='Su: '+(v?'açık':'kapalı');$('c2').classList.toggle('on',!!v)}}
 return{bind(){$('c1').onclick=()=>setHeat(!S.heat);$('c2').onclick=()=>setWater(!S.water);$('c3').onclick=()=>rebuild(frac?'frak':'basit');
   if(frac)$('c4').onclick=()=>{if(S.rD<.5)return;S.fr.push({v:S.rD,a:Math.round(S.tmin),b:Math.round(S.tmax)});S.rD=0;S.tmin=S.tmax=null;show()};setHeat(S.heat);setWater(S.water);show()},
  go(i){const w=frac?[0,1,2,0,0]:[0,0,1,2,0];if(i===0)camObj(G,bl,4);if(!frac&&i===1)camObj(G,th,2.5);if(w[i]===1)setWater(1);if(w[i]===2){setWater(1);setHeat(1)}if(i===4)camObj(G,rc,3.5)},
  update(dt){S.t+=dt;[wI,hI].forEach(sp=>{if(sp.visible){const k=sp.userData.s*(1+.14*Math.sin(S.t*5));sp.scale.set(k,k,1)}});S.wf=clamp(S.wf+(S.water?1:-1.4)*dt*.9,0,3);{const cl=v=>clamp(v,0,1);hIn.geometry.setDrawRange(0,Math.floor(hIn.userData.n*cl(S.wf)/6)*6);li.userData.water.scale.y=Math.max(.001,cl(S.wf-1));li.userData.water.visible=S.wf>1;hOut.geometry.setDrawRange(0,Math.floor(hOut.userData.n*cl(S.wf-2)/6)*6);drip.visible=S.wf>2.95;if(drip.visible&&Math.random()<dt*16){const w=G.localToWorld(gW.clone());PFX.emit('splash',w,{v:V3(0,.6,0),spread:1,c:[.75,.88,1,.9],size:.6,floor:w.y-.06})}}const b=bp();if(S.heat)S.T=Math.min(b,S.T+9*dt);else S.T=Math.max(20,S.T-5*dt);const boil=S.heat&&S.T>=b-.05&&S.F>12;
   if(boil){const r=(frac?1.4:2.2)*dt;S.F-=r;if(S.water&&S.wf>=2){S.D+=r;S.rD+=r;S.tmin=S.tmin==null?S.T:Math.min(S.tmin,S.T);S.tmax=S.tmax==null?S.T:Math.max(S.tmax,S.T);S.msg=frac?(S.D<44?'Etanolce zengin distilat; sıcaklık ~78 °C’de sabit.':S.D<52?'Sıcaklık yükseliyor: kabı değiştir.':'~100 °C: su toplanıyor.'):'Su buharı yoğunlaşıyor; tuz balonda kalıyor.'}else S.msg='Soğutma suyu kapalı! Buhar dışarı kaçıyor.'}
   else if(S.heat&&S.F>12)S.msg='Isınıyor…';
   else if(!S.heat&&S.F>12)S.msg=S.T>21?'Isıtıcı kapalı: balon soğuyor.':'Isıtıcı kapalı.';
   if(S.F<=12&&S.heat){setHeat(0);S.msg='Balonda az sıvı kaldı; ısıtma durdu (kuruya kadar ısıtılmaz).'}
   if(frac&&S.D-S.pts[S.pts.length-1][0]>=.5)S.pts.push([S.D,S.T]);
   th.userData.setT(S.T);setLevel(bl,.02+Math.max(S.F,0)/100*.31);setLevel(rc,.013+Math.min(S.rD,90)/100*.36);vm.opacity+=((boil?.16+.05*Math.sin(S.t*6):0)-vm.opacity)*Math.min(1,dt*3);
   bub.forEach(m=>{m.visible=boil;if(!boil)return;const u=m.userData;u.ph+=dt*1.6;if(u.ph>1){u.ph=0;u.a=Math.random()*6.28;u.r=Math.random()*.17}const top=hj+.05+Math.max(S.F,0)/100*.31;m.position.set(x0+Math.cos(u.a)*u.r,hj+.06+u.ph*(top-hj-.06),Math.sin(u.a)*u.r)});
   dr.visible=boil&&S.water&&S.wf>=2;if(dr.visible){const lv=(rb>.02?rb:0)+.013+Math.min(S.rD,90)/100*.36;dr.position.y=tip.y-((S.t*1.8)%1)*(tip.y-lv)}
   puff.material.opacity=boil&&!(S.water&&S.wf>=2)?.25+.1*Math.sin(S.t*5):0;puff.position.y=tip.y+.15+((S.t*.6)%1)*.5;if(S.t-lastShow>.15){lastShow=S.t;show()}}}}
function buildStation(k){const P=ST_POS[k],G=new THREE.Group();G.position.set(P[0],P[1],P[2]);G.rotation.y=P[3];G.scale.setScalar(1.7);G.userData.st=k;scene.add(G);TG=G;const c=EX[k].run(G);TG=null;G.updateMatrixWorld(true);STN[k]={G,c,step:-1};PICK.push(G);return STN[k]}
function rebuild(k){const o=STN[k];const i=PICK.indexOf(o.G);if(i>=0)PICK.splice(i,1);dispose(o.G);buildStation(k);renderer.shadowMap.needsUpdate=true;if(ACT&&ACT.kind==='st'&&ACT.ref===k)barSt(k)}
Object.keys(EX).forEach(k=>buildStation(k));

// ================= KAMERA =================
const cam={p:V3(0,16,27),yaw:0,pitch:-.12},GO={p:null,yaw:0,pitch:0};let anim=false,MODE='walk',walkT=null;
function camGo(p,t){GO.p=p.clone();const d=t.clone().sub(p);GO.yaw=Math.atan2(-d.x,-d.z);GO.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));while(GO.yaw-cam.yaw>Math.PI)GO.yaw-=Math.PI*2;while(GO.yaw-cam.yaw<-Math.PI)GO.yaw+=Math.PI*2;anim=true;walkT=null}
function free(x,z){if(x<-37.5||x>37.5||z<-27.5||z>27.5)return false;for(const o of OB)if(x>o[0]-2.3&&x<o[1]+2.3&&z>o[2]-2.3&&z<o[3]+2.3)return false;return true}
function moveBy(dx,dz){const p=cam.p;if(!free(p.x,p.z)){p.x=clamp(p.x+dx,-37.5,37.5);p.z=clamp(p.z+dz,-27.5,27.5);return true}let m=false;if(free(p.x+dx,p.z)){p.x+=dx;m=true}if(free(p.x,p.z+dz)){p.z+=dz;m=true}return m}

// ================= ARAYÜZ =================
let toastT=0;function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;toastT=2.8}
const VQ={on:false,q:[],ok:0,n:0,y:0,kac:[]};
// istasyon adımlarının "Neden?" açıklamaları
const WHY={
 "titr": [
  "Bürette kalan su NaOH’yi seyreltir, uçtaki hava kabarcığı da hacmi yanlış okutur. İkisi de sonucu olduğundan büyük gösterir.",
  "Erlenmayere önceden biraz su koymak sonucu değiştirmez: asidin mol sayısı aynı kalır. Beyaz kâğıt soluk pembeyi seçmeyi kolaylaştırır.",
  "Damlanın düştüğü yer bir an bazik olur ve pembeleşir. Çalkalayınca ortamdaki asit bunu nötrleştirir, renk kaybolur.",
  "Eşdeğerlikte pH 7’dir. Tek bir damla pH’ı 10’a sıçratır; fenolftalein (pH 8,2–10) bu yüzden uygundur.",
  "Eşdeğerlik 20,00 mL’dedir, renk bir sonraki damlada görünür. Aradaki 0,05 mL titrasyon hatasıdır (yaklaşık %0,25)."
 ],
 "basit": [
  "Kaynama taşı küçük kabarcıklar oluşturarak kaynamayı düzenler. Sıcak sıvıya eklenmez, sıvı aniden taşabilir.",
  "Hazne yukarıda kalırsa buhara tam değmez ve sıcaklık düşük okunur.",
  "Alttan giren su soğutucuyu tamamen doldurur. Üstten girseydi içeride hava kalır, soğutma zayıflardı.",
  "Saf sıvı kaynarken verilen ısı buharlaşmaya gider, buharın sıcaklığı sabit kalır. Tuz uçucu olmadığı için balonda kalır.",
  "Kuruyan balon aşırı ısınıp çatlayabilir. Sıvı tamamen bitmeden ısıtma durdurulur."
 ],
 "frak": [
  "Kolonun girintileri yüzeyi artırır. Buhar burada defalarca yoğunlaşıp yeniden buharlaşır, her seferinde etanolce zenginleşir.",
  "Isıtmadan önce açılır: soğutulmayan etanol buharı odaya kaçar ve alev alabilir.",
  "Hızlı ısıtma kolondaki sıcaklık farkını bozar, su buharı da yukarı çıkar ve ayrım kötüleşir.",
  "Sıcaklığın yükselmesi etanolün azaldığını, buhara daha çok su karıştığını gösterir.",
  "Etanol–su yaklaşık %95,6 etanolde azeotrop oluşturur: buhar ve sıvı aynı bileşimdedir, damıtmayla daha fazla ayrılmaz."
 ],
 "ekstr": [
  "İyot suda az çözünür. İyodür (I⁻) ile I₃⁻ oluşturarak çözünür, kahverengi renk bundan gelir.",
  "Siklohekzan apolardır ve suyla karışmaz. Yoğunluğu 0,78 g/mL olduğu için üstte kalır.",
  "Çalkalama sıvıları damlacıklara böler, temas yüzeyi büyür ve geçiş hızlanır. Çözücü buharı basınç yaptığı için gaz boşaltılır.",
  "İyot apolar çözücüde daha iyi çözünür. Orada I₂ molekülü olarak bulunduğu için renk mordur.",
  "Kapak kapalı kalırsa içeride vakum oluşur, akış yavaşlar. Üst faz, musluktan kirlenmesin diye ağızdan boşaltılır."
 ],
 "krist": [
  "Fazla çözücü kullanılırsa soğuyunca maddenin çoğu çözeltide kalır ve verim düşer.",
  "Huni ve kâğıt sıcak tutulur. Soğuk huni, kristallerin daha süzerken oluşup kâğıtta kalmasına yol açar.",
  "Yavaş soğumada moleküller düzenli dizilir, iri ve saf kristal oluşur. Hızlı soğuma safsızlıkları içine hapseder.",
  "Vakum süzmeyi hızlandırır. Yıkama suyu soğuk olmalı: sıcak su kristalleri yeniden çözer.",
  "Nemli ya da saf olmayan katı daha düşük ve geniş bir aralıkta erir. Dar aralık saflığı gösterir."
 ]
};
let WHYON=false;
function barSt(k){const e=EX[k],s=STN[k];$('bar').hidden=false;
 $('bar').innerHTML=`<div class="bh"><b>${e.ad}</b><div class="pg"><button class="ic" id="bp" data-k="Q" aria-label="Önceki adım">‹</button><span id="bs"></span><button class="ic" id="bx" data-k="E" aria-label="Sonraki adım">›</button></div><button class="ic" id="bc" aria-label="Kapat">✕</button></div><div class="sd"><span id="sd"></span><button id="wy" data-k="H">Neden?</button></div><div class="wyt" id="wt" hidden></div>${e.ctrl}`;
 for(let i=1;i<=4;i++){const b=$('c'+i);if(b)b.dataset.k=i}
 const upd=()=>{const i=s.step;$('bs').textContent=i<0?`0/${e.steps.length}`:`${i+1}/${e.steps.length} · ${e.steps[i][0]}`;$('sd').textContent=i<0?e.ilke:e.steps[i][1];$('wy').hidden=i<0;$('wy').classList.toggle('on',WHYON);$('wy').setAttribute('aria-expanded',WHYON);$('wt').hidden=i<0||!WHYON;$('wt').textContent=i<0?'':WHY[k][i]};
 $('wy').onclick=()=>{WHYON=!WHYON;upd()};
 const go=i=>{s.step=clamp(i,0,e.steps.length-1);upd();s.c.go&&s.c.go(s.step)};
 $('bp').onclick=()=>go(s.step-1);$('bx').onclick=()=>go(s.step+1);$('bc').onclick=leaveGo;upd();s.c.bind&&s.c.bind()}
function barSimple(title,extra){$('bar').hidden=false;$('bar').innerHTML=`<div class="bh"><b>${title}</b>${extra||''}<button class="ic" id="bc" aria-label="Kapat">✕</button></div>`;$('bc').onclick=leaveGo}
// malzeme sınavı: adı verilen parçayı dolapta bul (10 soru, soru başına iki deneme; puan ilk denemeye)
function vitBar(){barSimple('Malzeme sınavı',`<span class="pg"><span id="vq">${VQ.n+1}/${VQ.q.length} · Bul: <b>${byId[VQ.q[VQ.n]].ad}</b></span></span>`);if(VQ.son){const p=document.createElement('p');p.className='vqs';p.innerHTML=`<b>${byId[VQ.son].ad}:</b> ${byId[VQ.son].amac}`;$('bar').appendChild(p)}}
function sinavAc(){const q=D.map(d=>d.id);for(let i=q.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[q[i],q[j]]=[q[j],q[i]]}leave();if(HAND)birak();Object.assign(VQ,{on:true,q:q.slice(0,10),n:0,ok:0,y:0,kac:[],son:null});$('sel').hidden=true;openView('vit')}
const vitObj=id=>PICK.find(o=>o.userData.vit===id);
// parçalar seçilebilsin diye yakından bakılır, dolabın tamamı sığmaz: aranan parçanın bulunduğu bölüme bakılır, parça ortaya denk getirilmez
function vitCam(){const bl=$('bar').getBoundingClientRect().left,gen=bl>innerWidth*.4?bl:innerWidth; // yatay telefonda çubuk sağdadır
 const hw=Math.tan(fovHedef()*Math.PI/360)*gen/innerHeight*11.5;const o=vitObj(VQ.q[VQ.n]),y=Math.min(21.6,o.position.y+1.4+Math.random()*1.8);let z=0;if(hw<17.5){z=clamp(o.position.z+(Math.random()*2-1)*hw*.6,-18+hw,18-hw)}camGo(V3(25,y,z),V3(37,Math.max(12.6,y-1.8),z))}
function sinavSec(id,obj){const hedef=VQ.q[VQ.n],dogru=id===hedef;if(dogru){if(!VQ.y)VQ.ok++;toast((VQ.y?'Buldun: ':'Doğru: ')+byId[id].ad)}
 else{if(!VQ.y)VQ.kac.push(hedef);if(++VQ.y<2){toast('Bu, '+byId[id].ad+'. Bir kez daha dene');return}toast('Aranan parça çerçeve içinde: '+byId[hedef].ad);obj=vitObj(hedef)}
 showInfo(hedef,obj);$('sel').hidden=true;VQ.y=0;VQ.son=hedef;if(++VQ.n<VQ.q.length){vitBar();const n=VQ.n;setTimeout(()=>{if(VQ.on&&VQ.n===n)vitCam()},dogru?700:1800)}else sinavBit()}
function sinavBit(){const n=VQ.q.length,k=VQ.kac;leave();AMT='sinav';dlgOpen(`<h3>Sınav bitti</h3><p class="dsc">İlk denemede bulunan: <b>${VQ.ok} / ${n}</b></p>${k.length?'<p class="dsc">Tekrar bak: '+k.map(i=>byId[i].ad).join(' · ')+'</p>':''}<div class="row"><button id="an">Kapat</button><button class="pri" id="sy">Yeni sınav</button></div>`);$('an').onclick=()=>closeAmt(true);$('sy').onclick=()=>{closeAmt();sinavAc()}}
// bilgi sınavı: pencerede 10 soru, üç seçenek; yanıttan sonra açıklama
const BQ={q:[],n:0,ok:0,kac:[],sec:null};
const kar=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function bilgiAc(){leave();Object.assign(BQ,{q:kar(BILGI).slice(0,10),n:0,ok:0,kac:[]});bilgiSor()}
function bilgiSor(){const[so,se]=BQ.q[BQ.n];BQ.sec=null;AMT='bilgi';dlgOpen(`<h3><span>Bilgi sınavı</span><span class="bqn">${BQ.n+1}/${BQ.q.length}</span></h3><p class="bqs">${so}</p><div class="mn bq">${kar(se).map((t,i)=>`<button data-k="${i+1}" data-c="${t===se[0]?1:0}">${t}</button>`).join('')}</div><div id="bqa" role="status"></div><div class="row"><button id="an">Bitir</button></div>`);
 $('an').onclick=()=>closeAmt(true);$('amt').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>bilgiSec(b))}
function bilgiSec(b){if(BQ.sec)return;BQ.sec=b;const[so,se,ac]=BQ.q[BQ.n],iyi=b.dataset.c==='1';if(iyi)BQ.ok++;else BQ.kac.push([so,se[0]]);
 $('amt').querySelectorAll('[data-c]').forEach(x=>{x.disabled=true;if(x.dataset.c==='1')x.classList.add('dg');else if(x===b)x.classList.add('yn')});
 $('bqa').innerHTML=`<p class="dsc"><b>${iyi?'Doğru.':'Yanlış.'}</b> ${ac}</p>`;const son=BQ.n+1>=BQ.q.length,g=document.createElement('button');g.className='pri';g.id='bqg';g.textContent=son?'Sonucu gör':'Sonraki';g.onclick=()=>{BQ.n++;son?bilgiBit():bilgiSor()};$('an').after(g);g.focus()}
function bilgiBit(){dlgOpen(`<h3>Sınav bitti</h3><p class="dsc">Doğru yanıt: <b>${BQ.ok} / ${BQ.q.length}</b></p>${BQ.kac.map(k=>`<p class="dsc bqk">${k[0]}<br><b>${k[1]}</b></p>`).join('')}<div class="row"><button id="an">Kapat</button><button class="pri" id="sy">Yeni sınav</button></div>`);$('an').onclick=()=>closeAmt(true);$('sy').onclick=bilgiAc}
function openView(kind,ref){closeView();ACT={kind,ref};unlock();MODE='focus';walkT=null;hideTag();
 if(kind==='st'){barSt(ref);const v=EX[ref].view;camLocal(STN[ref].G,v.p,v.t)}
 else if(kind==='cab'){cab.open=1;barSimple('Kimyasal dolabı','<span class="pg"><span>Bir şişeye tıkla</span></span>');camGo(V3(-25.5,14.4,2),V3(-37,10.8,2))}
 else if(kind==='vit'){vitBar();vitCam()}
 else if(kind==='work'){barSimple('Çalışma alanı','<span class="pg"><span>Kap seç, dolaptan madde ekle</span></span><button id="gc">Dolaba git</button>');$('gc').onclick=()=>openView('cab');camGo(V3(-10,13.3,9.8),V3(-10,9.6,3.3))}}
function closeView(){if(!ACT)return;if(ACT.kind==='cab')cab.open=0;if(ACT.kind==='vit')VQ.on=false;ACT=null;$('bar').hidden=true}
function leave(){closeView();MODE='walk';anim=false}
function leaveGo(){leave();relock()} // görünümden çık ve doğrudan bakış moduna dön
// ================= TEPKİME RAPORU (seçili kapta ne oldu?) =================
const GAS=24.465; // L/mol, 25 °C ve 1 atm
const PPX={AgCl:['Ag⁺ + Cl⁻ → AgCl↓',143.32,'1,8×10⁻¹⁰'],AgI:['Ag⁺ + I⁻ → AgI↓',234.77,'8,5×10⁻¹⁷'],Ag2CrO4:['2Ag⁺ + CrO₄²⁻ → Ag₂CrO₄↓',331.73,'1,1×10⁻¹²'],
 Ag2O:['2Ag⁺ + 2OH⁻ → Ag₂O↓ + H₂O',231.74,'≈2×10⁻⁸ (AgOH)'],PbI2:['Pb²⁺ + 2I⁻ → PbI₂↓',461.01,'9,8×10⁻⁹'],PbCrO4:['Pb²⁺ + CrO₄²⁻ → PbCrO₄↓',323.19,'2,8×10⁻¹³'],
 BaSO4:['Ba²⁺ + SO₄²⁻ → BaSO₄↓',233.39,'1,1×10⁻¹⁰'],PbSO4:['Pb²⁺ + SO₄²⁻ → PbSO₄↓',303.26,'2,5×10⁻⁸'],BaCrO4:['Ba²⁺ + CrO₄²⁻ → BaCrO₄↓',253.32,'1,2×10⁻¹⁰'],
 PbOH2:['Pb²⁺ + 2OH⁻ → Pb(OH)₂↓',241.21,'1,4×10⁻²⁰'],CuOH2:['Cu²⁺ + 2OH⁻ → Cu(OH)₂↓',97.56,'2,2×10⁻²⁰'],FeOH3:['Fe³⁺ + 3OH⁻ → Fe(OH)₃↓',106.87,'2,8×10⁻³⁹']};
const ALKX={li:['2Li + 2H₂O → 2LiOH + H₂↑','Lityum en küçük alkali metaldir; değerlik elektronunu daha zor verir, bu yüzden sakin köpürür ve genellikle alev almaz.'],
 na:['2Na + 2H₂O → 2NaOH + H₂↑','Sodyum değerlik elektronunu suya verir. Açığa çıkan ısı metali eritir (erime noktası 98 °C) ve H₂ gazı yüzeyde tutuşabilir: sarı alev sodyum ışımasıdır (589 nm).'],
 k:['2K + 2H₂O → 2KOH + H₂↑','Potasyumun değerlik elektronu çekirdekten daha uzaktır, daha kolay verilir: tepkime sodyumdan hızlıdır, H₂ hemen tutuşur ve lila alev K ışımasıdır.']};
const n3=v=>v>=.1?fmt(v,3):v>=.001?fmt(v*1000,1)+' m':fmt(v*1e6,1)+' µ';
function rxList(ct){const s=ct.st,R=[],add=(eq,why,num)=>R.push({eq,why,num});if(!s)return R;
 if(s.neut>1e-7)add('H⁺ + OH⁻ → H₂O','Asidin H⁺ iyonu ile bazın OH⁻ iyonu birleşip su oluşturur (nötrleşme). Kuvvetli asit–kuvvetli baz için ΔH = −57,1 kJ/mol.',`${n3(s.neut)}mol · ${fmt(s.neut*57.1,2)} kJ ısı`);
 for(const k in s.sat||{}){const ch=CHB[k],M=ch.M;add(ch.f.replace(/ \(.*/,'')+'(k) ⇌ doygun çözelti','Su bu sıcaklıkta daha fazlasını çözemez: dipteki katı ile çözelti dengededir, birim zamanda çözünen kadar kristallenir. Isıtınca ya da su ekleyince biraz daha çözünür, soğuyunca kristaller geri gelir.',`çözünen ${fmt(s.sd[k]*M,2)} g · dipte ${fmt(s.sat[k]*M,2)} g · sınır ${fmt(solub(k,ct.T),1)} g / 100 g su`)}
 if(s.haoh>1e-7)add('CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O','Zayıf asit de kuvvetli bazla tamamen nötrleşir. Oluşan asetat zayıf bir baz olduğu için eşdeğerlikte pH 7’nin üstündedir.',`${n3(s.haoh)}mol · ${fmt(s.haoh*56.2,2)} kJ ısı`);
 if(s.nh3h>1e-7)add('NH₃ + H⁺ → NH₄⁺','Amonyak asidin protonunu bağlar. Oluşan amonyum zayıf bir asit olduğu için eşdeğerlikte pH 7’nin altındadır.',`${n3(s.nh3h)}mol · ${fmt(s.nh3h*52.2,2)} kJ ısı`);
 if(s.naoh>1e-7)add('NaOH(k) → Na⁺(aq) + OH⁻(aq)','Katı NaOH suda çözünürken çok ısı verir (ΔH = −44,5 kJ/mol); çözelti bu yüzden ısınır.',`${n3(s.naoh)}mol · ${fmt(s.naoh*44.5,2)} kJ`);
 if(s.co2b>1e-7)add('HCO₃⁻ + H⁺ → H₂O + CO₂↑','Bikarbonat asitle karbonik aside dönüşür, o da hemen su ve CO₂ gazına ayrışır: köpürme bu gazdır.',`${n3(s.co2b)}mol CO₂ ≈ ${fmt(s.co2b*GAS*1000,0)} mL gaz`);
 if((ct.co2g||0)>5)add('Kabın üst boşluğunda CO₂','Karbondioksit havadan yaklaşık 1,5 kat yoğundur (oda sıcaklığında 1,8 g/L, hava 1,2 g/L): kabın içinde birikir, bir süre dökülebilir. Yanmayı desteklemez.',`≈ ${fmt(ct.co2g,0)} mL CO₂ kapta`);
 if(s.co2c>1e-7)add('CaCO₃ + 2H⁺ → Ca²⁺ + H₂O + CO₂↑','Kireç taşı asitte çözünür; karbonat iyonu iki H⁺ alıp CO₂ gazı olarak çıkar.',`${n3(s.co2c)}mol CO₂ ≈ ${fmt(s.co2c*GAS*1000,0)} mL gaz`);
 if(s.mg>1e-7)add('Mg + 2H⁺ → Mg²⁺ + H₂↑','Magnezyum hidrojenden aktif bir metaldir; asidin H⁺ iyonlarını H₂ gazına indirger, kendisi Mg²⁺ olur. Çok ekzotermiktir (−467 kJ/mol).',`${n3(s.mg)}mol H₂ ≈ ${fmt(s.mg*GAS*1000,0)} mL`);
 if(s.zn>1e-7)add('Zn + 2H⁺ → Zn²⁺ + H₂↑','Çinko asitle hidrojen gazı verir; magnezyumdan daha yavaş ve daha az ısı açığa çıkarır (−154 kJ/mol).',`${n3(s.zn)}mol H₂ ≈ ${fmt(s.zn*GAS*1000,0)} mL`);
 for(const k in s.ppt){const p=PPX[k];if(!p)continue;const n=s.ppt[k];add(p[0],`${PP[k][0]} suda çok az çözünür (Kçç = ${p[2]}). İyon derişimlerinin (denklem katsayıları üs alınarak) çarpımı bu değeri aşınca katı ${PP[k][1]} çökelek oluşur.`,`${n3(n)}mol · ${fmt(n*p[1],n*p[1]<.1?3:2)} g çökelek`)}
 if(s.agx>1e-7)add('Ag⁺ + 2NH₃ ⇌ [Ag(NH₃)₂]⁺','Amonyak gümüş iyonunu renksiz, çözünen bir komplekse bağlar. Ag⁺ azalınca AgCl yeniden çözünür; AgI’nin çözünürlüğü çok daha düşüktür, bu yüzden katı kalır. Asit eklenirse NH₃ tükenir ve AgCl geri çöker.',`${n3(s.agx)}mol kompleks`);
 if(s.cplx>1e-7)add('Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺','Amonyak bakır iyonuna bağlanarak koyu lacivert tetraamminbakır(II) kompleksi oluşturur; önce çöken Cu(OH)₂ fazla NH₃ ile yeniden çözünür.',`${n3(s.cplx)}mol kompleks`);
 if(s.obs.some(o=>o[0].startsWith('Nişasta')))add('I₂ + I⁻ + nişasta → lacivert kompleks','İyot, iyodürle I₃⁻ ve I₅⁻ iyonlarını oluşturur; bunlar nişastanın sarmal amiloz zincirinin içine girer, ışığı soğurarak koyu lacivert renk verir; iyodun çok hassas belirtecidir.','');
 for(const id in ct.alkN||{}){const n=ct.alkN[id];if(n<1e-7)continue;const A=ALK[id],x=ALKX[id];add(x[0],x[1]+` ΔH = −${fmt(A.dH/1000,1)} kJ/mol ${CHB[id].f}.`,`${fmt(n*A.M,3)} g tepkimeye girdi · ${fmt(n/2*GAS*1000,0)} mL H₂ · ${fmt(n*A.dH/1000,1)} kJ`)}
 if((ct.o2||0)>1e-7){const n=ct.o2*2;add('2H₂O₂ → 2H₂O + O₂↑',`Hidrojen peroksit kendiliğinden çok yavaş ayrışır; ${(ct.sol.mno2||ct.tot.MnO2f>1e-9?'MnO₂ ':'')+((ct.sol.kik||ct.tot.I)?'I⁻ ':'')}katalizörü, aktivasyon enerjisi daha düşük bir yol açar. Isı açığa çıktıkça tepkime hızlanır (Arrhenius, katalizörlü tepkimede Ea ≈ 56 kJ/mol); deterjan varsa oksijen köpüğe hapsolur.`,`${n3(n)}mol H₂O₂ ayrıştı · ${fmt(ct.o2*GAS*1000,0)} mL O₂ · ${fmt(n*98.2,1)} kJ`)}
 if(ct.fire||(ct.burned||0)>0){const et=ct.fire?ct.fire.f==='etanol':ct.burnF==='etanol';const b=(ct.burned||0)+(ct.fire?ct.fire.burned:0);
  add(et?'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O':'C₆H₁₂ + 9O₂ → 6CO₂ + 6H₂O',et?'Etanol buharı havadaki oksijenle yanar (ΔH = −1367 kJ/mol). Parlama noktası 13 °C’dir: suyla seyreltildikçe yükselir, yeterince seyreltilen çözelti oda sıcaklığında yanmaz. Alevi soluk mavidir, gün ışığında zor görülür.':'Siklohekzan buharı sarı, isli bir alevle yanar (ΔH = −3920 kJ/mol). Sudan hafiftir ve suyun üstünde yüzer: su dökmek yangını söndürmez, yayar. Kabın ağzını kapatarak oksijeni kesmek gerekir.',`${ct.fire?'yanıyor':'söndü'} · ${fmt(b*1000,1)} mmol yandı`)}
 for(const k in ct.rdx||{}){const n=ct.rdx[k],[eq,ned,dH,y,v]=RDX[k];if(n<1e-7)continue;const MK={I2:253.8,MnO2f:86.94,CuI:190.45,...KARB},u=Object.keys(MK).filter(a=>v[a]).map(a=>fmt(n*v[a]*MK[a],3)+' g '+(a==='I2'?'I₂':PP[a][0]));if(v.co2)u.unshift(fmt(n*v.co2*GAS*1000,1)+' mL CO₂');if(v.o2)u.unshift(fmt(n*v.o2*GAS*1000,1)+' mL O₂');if(v.cl2)u.unshift(fmt(n*v.cl2*GAS*1000,1)+' mL Cl₂');
  const ilk=Object.keys(y)[0];add(eq,ned,n3(n)+'mol '+({MnO4:'MnO₄⁻',Fe:'Fe³⁺',Cu:'Cu²⁺',cutel:'Cu',zn:'Zn',mg:'Mg',Ba:'Ba²⁺',Pb:'Pb²⁺',Ag:'Ag⁺'}[ilk]||PP[ilk][0])+' harcandı'+(u.length?' · '+u.join(' · '):''))}
 if((s.dik||0)>1e-7)add('2CrO₄²⁻ + 2H⁺ ⇌ Cr₂O₇²⁻ + H₂O','Asit eklenince sarı kromat, turuncu dikromata dönüşür. Tepkime tersinirdir: baz eklersen denge sola kayar ve renk yeniden sarı olur (Le Chatelier).',n3(s.dik/2)+'mol Cr₂O₇²⁻');
 for(const k in ct.dsp||{}){const sy=k.slice(0,2),iy=k.slice(2),n=ct.dsp[k];if(n<1e-7)continue;const Y=YER[{Mg:'mg',Zn:'zn',Cu:'cutel'}[sy]][3].find(a=>a[0]===iy),per=Y[1],AD={Mg:'Magnezyum',Zn:'Çinko',Cu:'Bakır'}[sy];
  add(sy+' + '+(per>1?'2Ag⁺':iy+'²⁺')+' → '+sy+'²⁺ + '+(per>1?'2Ag':iy)+'↓',AD+', '+{Ag:'gümüşten',Pb:'kurşundan',Cu:'bakırdan'}[iy]+' daha aktiftir: elektronlarını '+(per>1?'Ag⁺':iy+'²⁺')+' iyonuna verip çözeltiye geçer (yükseltgenir), iyon da metale indirgenip dibe çöker.'+(iy==='Cu'?' Cu²⁺ azaldıkça mavi renk solar.':sy==='Cu'?' Oluşan Cu²⁺ çözeltiyi maviye boyar.':''),n3(n)+'mol '+sy+' çözündü · '+fmt(n*per*DEP[iy][0],2)+' g '+iy+' · '+fmt(-Y[2]*n/1000,2)+' kJ ısı')}
 if(ct.cuN&&ct.cuN.no2>1e-7)add('Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O','Derişik nitrik asitte nitrat iyonu güçlü yükseltgendir: bakırı Cu²⁺’ya yükseltger (çözelti maviye/yeşile döner), kendisi zehirli kahverengi NO₂ gazına indirgenir. Bu yüzden çeker ocakta yapılır.',`${fmt(ct.cuN.no2/2*63.55,3)} g Cu çözündü · ${fmt(ct.cuN.no2*GAS*1000,0)} mL NO₂`);
 if(ct.cuN&&ct.cuN.no>1e-7)add('3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 2NO↑ + 4H₂O','Seyreltik nitrik asitte nitrat daha çok indirgenir (azot +5’ten +2’ye): renksiz NO gazı çıkar; kabın ağzında havadaki oksijenle 2NO + O₂ → 2NO₂ olur ve kahverengileşir.',`${fmt(ct.cuN.no*1.5*63.55,3)} g Cu çözündü · ${fmt(ct.cuN.no*GAS*1000,0)} mL NO`);
 if(!(ct.rdx&&ct.rdx.cf)&&(ct.sol.cutel||0)>1e-6&&ct.aq>.5&&s.pH!=null&&s.pH<2&&(ct.tot.NO3||0)/(ct.aq/1000)<.3)add('Cu + HCl → tepkime yok','Bakır aktiflik sırasında hidrojenin altındadır: H⁺ iyonlarını H₂’ye indirgeyemez. Bakırı çözmek için nitrik asit gibi yükseltgen bir asit gerekir.','');
 if(ct.endo&&ct.endo.n>1e-7)add('Ba(OH)₂·8H₂O + 2NH₄Cl → BaCl₂·2H₂O + 2NH₃↑ + 8H₂O','İki katı karıştırılınca ısı SOĞURAN (endotermik) bir tepkime olur (ΔH ≈ +164 kJ/mol). Kendiliğinden yürümesinin nedeni entropi artışıdır: düzenli kristallerden sıvı su ve gaz oluşur (ΔG = ΔH − TΔS < 0). Kabın dışındaki nem donar.',`${n3(ct.endo.n)}mol · ${fmt(ct.endo.n*164,2)} kJ ısı soğuruldu · en düşük ${fmt(ct.Tmin??ct.T,0)} °C`);
 if((s.nh4n||0)>1e-7)add('NH₄⁺ + OH⁻ → NH₃ + H₂O','Amonyum iyonu zayıf bir asittir (Ka = 5,6×10⁻¹⁰): kuvvetli bazla proton vererek amonyağa dönüşür. Kabın ağzında keskin amonyak kokusu duyulur.',`${n3(s.nh4n)}mol NH₃`);
 if((s.nh4d||0)>1e-7)add('NH₄Cl(k) → NH₄⁺(aq) + Cl⁻(aq)','Amonyum klorür suda çözünürken ortamdan ısı çeker (ΔH = +14,8 kJ/mol): çözelti soğur. Hazır soğuk kompreslerin çalışma ilkesi budur.',`${n3(s.nh4d)}mol · ${fmt(s.nh4d*14.78,2)} kJ soğuruldu`);
 if(ct.onFlame&&ct.aq+ct.org>0)add('Isıtma (Bunsen beki)',`Alevin ısısı tel kafes ve cam üzerinden sıvıya geçer. Suyun öz ısısı 4,18 J/(g·°C): 100 mL suyu 1 °C ısıtmak için 418 J gerekir.`,`şimdi ${fmt(ct.T,1)} °C`);
 if(ct.onHot&&HOT.T>ct.T+3&&ct.aq+ct.org>0)add('Isıtma (ısıtıcı tabla)','Isı, sıcak tabladan cama ve sıvıya iletimle geçer; tabla ile sıvı arasındaki sıcaklık farkı büyüdükçe ısınma hızlanır. Sıvı aynı anda havaya ısı kaybettiği için tabladan daha düşük bir sıcaklıkta dengelenir.',`tabla ${fmt(HOT.T,0)} °C · sıvı ${fmt(ct.T,1)} °C`);
 if((ct.mix||0)>.1)add('Karıştırma','Karıştırma derişimi ve sıcaklığı her yerde eşitler, çökeleği askıda tutar. Katı ile çözelti arasındaki tepkimeler hızlanır, çünkü katının yüzeyine sürekli taze iyon gelir. Dengenin yerini değiştirmez.',ct.dev?ct.dev+' devir/dk':'cam baget');
 if((ct.evap||0)>.05)add('H₂O(s) → H₂O(g)','Su 100 °C’de kaynar: verilen ısı artık sıcaklığı yükseltmez, suyu buhara çevirir (buharlaşma ısısı 2257 J/g). Çözünmüş maddeler kapta kalır ve derişir.',`${fmt(ct.evap,1)} mL su buharlaştı`);
 return R}
function indTxt(ct){const x=ct.tot,s=ct.st,o=[];if(s.pH==null||ct.aq<=.5)return o;const pH=s.pH;
 if(x.php)o.push(`Fenolftalein: pH 8,2’nin altında renksiz, 10’un üstünde pembe → şimdi ${pH>=10?'pembe':pH>=8.2?'açık pembe':'renksiz'}`);
 if(x.mo)o.push(`Metil oranj: pH 3,1’in altında kırmızı, 4,4’ün üstünde sarı → şimdi ${pH<3.1?'kırmızı':pH<4.4?'turuncu':'sarı'}`);
 if(x.btb)o.push(`Bromtimol mavisi: pH 6’nın altında sarı, 7,6’nın üstünde mavi → şimdi ${pH<6?'sarı':pH<7.6?'yeşil':'mavi'}`);return o}
let RXOPEN=true;
// en son eklemede değişen tepkime üste gelir ve açık durur; ötekiler tek satır
let RXALL=false,RXSEQ=0;
function rxSort(ct,L){if(!L.length){ct.rk=null;ct.rkLog=ct.log;return L}const K=ct.rk=ct.rk||{},yeni=ct.rkLog!==ct.log;ct.rkLog=ct.log;const t=++RXSEQ;
 for(const r of L){const k=K[r.eq];if(!k)K[r.eq]={num:r.num,t};else if(yeni&&k.num!==r.num){k.num=r.num;k.t=t;k.open=undefined}}
 const y=r=>r.eq.startsWith('Kabın')?.5:0;return L.sort((a,b)=>K[b.eq].t-y(b)-K[a.eq].t+y(a))}
let KDAR=true; // telefonda kart özet hâlinde açılır; "Ayrıntı" büyütür
function card(){const ct=ACTC,e=$('card');if(!ct){e.hidden=true;return}e.hidden=false;e.classList.toggle('dar',KDAR);const s=ct.st,od=e.contains(document.activeElement)?document.activeElement:null,odS=od&&(od.id?'#'+od.id:od.dataset.i!=null?`.eq[data-i="${od.dataset.i}"]`:od.tagName==='SUMMARY'?'summary':null);
 e.innerHTML=`<h3><span>${ct.name}</span><button id="kd" aria-expanded="${!KDAR}">${KDAR?'Ayrıntı':'Küçült'}</button><button class="ic" id="cx" aria-label="Kapat">✕</button></h3><div class="stat" id="cs">${statT(ct)}</div>
 <div class="chips">${s.obs.map(([t,c])=>`<span class="chip"><span class="sw" style="background:#${new THREE.Color(c).getHexString()}"></span>${t}</span>`).join('')}${[...ct.kobs].filter(t=>!s.obs.some(o=>o[0]===t)).map(t=>`<span class="chip">${t}</span>`).join('')}</div>${(()=>{const L=rxSort(ct,rxList(ct)),I=indTxt(ct);if(!L.length&&!I.length&&!ct.log.length)return '';
  return `<details class="rx" id="rxd" ${RXOPEN?'open':''}><summary>Ne oldu? ${L.length?`<b>${L.length}</b>`:''}</summary>
  ${L.map((r,i)=>{const o=RXALL||(ct.rk[r.eq].open??i===0);return `<div class="rq${o?'':' kp'}"><button class="eq" data-i="${i}" aria-expanded="${o}">${r.eq}</button>${r.num?`<div class="nm">${r.num}</div>`:''}${o?`<div class="why">${r.why}</div>`:''}</div>`}).join('')}${L.length>1?`<button id="rxa" data-k="T">${RXALL?'Yalnız sonuncuyu göster':'Bütün açıklamaları göster'}</button>`:''}
  ${!L.length&&ct.aq+ct.org>0?'<div class="why">Henüz bir tepkime olmadı: maddeler yalnızca karıştı ya da seyreldi.</div>':''}
  ${I.map(t=>`<div class="why ind">${t}</div>`).join('')}
  ${(ct.Tmax||22)>=26?`<div class="why">En yüksek sıcaklık: <b>${fmt(ct.Tmax,0)} °C</b> (oda 22 °C)</div>`:''}${(ct.Tmin??22)<=18?`<div class="why">En düşük sıcaklık: <b>${fmt(ct.Tmin,0)} °C</b> (oda 22 °C)</div>`:''}
  ${ct.log.length?`<div class="lg">Eklenenler: ${ct.log.slice().reverse().join(' → ')}</div>`:''}</details>`})()}${TOUCH?'<div class="row"><button id="ce">Boşalt</button></div>':''}`;
 $('kd').onclick=()=>{KDAR=!KDAR;card()};$('cx').onclick=()=>{ACTC=null;card()};e.querySelectorAll('.eq').forEach(b=>b.onclick=()=>{const k=ct.rk[b.textContent],i=b.dataset.i;if(!k)return;k.open=b.getAttribute('aria-expanded')!=='true';RXALL=false;card();e.querySelector(`.eq[data-i="${i}"]`)?.focus()});if($('rxa'))$('rxa').onclick=()=>{RXALL=!RXALL;for(const k in ct.rk)ct.rk[k].open=undefined;card()};if($('rxd'))$('rxd').ontoggle=e=>{if(e.target.isConnected)RXOPEN=e.target.open};if($('ce'))$('ce').onclick=()=>emptyCont(ct);if(odS)e.querySelector(odS)?.focus({preventScroll:true})}
function statT(ct){const s=ct.st,v=ct.aq+ct.org;return `${v>0?fmt(v)+' mL':'Boş'}${s.pH!=null&&ct.aq>.5?' · pH '+fmt(s.pH,2):''} · ${fmt(ct.T,0)} °C`}
let AMT=null;
function dlgOpen(html){unlock();const e=$('amt');e.hidden=false;e.innerHTML=html;setTimeout(()=>{const i=$('av');if(i){i.focus();i.select()}else{const b=e.querySelector('button');if(b)b.focus()}},40)}
function dlgBind(go){$('amt').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>$('av').value=b.dataset.q);$('aa').onclick=go;$('an').onclick=()=>closeAmt(true);
 $('av').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();go()}else if(ev.key==='Escape'){ev.stopPropagation();closeAmt(true)}}}
const num=()=>parseFloat(String($('av').value).replace(',','.'));
function openAmt(id,tgt){const ch=CHB[id];if(!tgt)return;AMT=id;selectCont(tgt.id);const def=ch.unit==='g'?1:ch.unit==='damla'?3:10,qs=ch.unit==='g'?[.1,.5,1,5,10,50]:ch.unit==='damla'?[1,2,3,5,10,20]:[1,5,10,25,50,100];
 dlgOpen(`<h3>${ch.ad} <span class="f">→ ${tgt.name}</span></h3><div class="f">${ch.f}${ch.hz?' · <span style="color:#ff9bbb">tehlikeli</span>':''}</div><p class="dsc">${ch.ac}</p>${hazHTML(hazards(hzCt(tgt),hzCh(ch),ch.id==='etanol'||ch.id==='siklo'),ch.hz)}
 <div class="inp"><input id="av" type="number" inputmode="decimal" min="0" step="any" value="${def}" aria-label="Miktar"><span>${ch.unit}</span></div>
 <div class="q">${qs.map(q=>`<button data-q="${q}">${fmt(q,q<1?1:0)}</button>`).join('')}</div><div class="row"><button class="pri" id="aa" style="flex:1">Ekle</button><button id="an">İptal</button></div>`);
 dlgBind(()=>{const v=num();if(!(v>0))return;pourFX(tgt,ch.col,v,ch.unit==='g'?'sol':ch.unit==='damla'?'drop':'liq');addChem(tgt,ch,v);tilt();closeAmt(true)});bindPPE()}
function pourDlg(src,dst){AMT='pour';selectCont(dst.id);const tot=src.aq+src.org,r=v=>Math.round(v*10)/10;
 dlgOpen(`<h3>${src.name} <span class="f">→ ${dst.name}</span></h3><div class="f">İçinde ${fmt(tot)} mL</div>
 ${hazHTML(hazards(hzCt(src),hzCt(dst),src.org>.2||(src.tot.EtOH||0)>.2),false)}<div class="inp"><input id="av" type="number" inputmode="decimal" min="0" step="any" value="${r(Math.min(tot,25))}" aria-label="Dökülecek mL"><span>mL</span></div>
 <div class="q">${[5,10,25,50].map(q=>`<button data-q="${q}">${q}</button>`).join('')}<button data-q="${r(tot/2)}">Yarısı</button><button data-q="${r(tot)}">Hepsi</button></div><div class="row"><button class="pri" id="aa" style="flex:1">Dök</button><button id="an">İptal</button></div>`);
 dlgBind(()=>{const v=num();if(!(v>=0))return;if(tot>0)pourFX(dst,src.st.col.getHex(),v,'liq');transfer(src,dst,tot>0?v:1);tilt();closeAmt(true)});bindPPE()}
function closeAmt(re){if($('amt').contains(document.activeElement))document.activeElement.blur();$('amt').hidden=true;AMT=null;if(re)relock()}


// ---- inceleme
const iScene=new THREE.Scene();iScene.environment=scene.environment;iScene.add(new THREE.HemisphereLight(0xffffff,0x555555,.6));{const d=new THREE.DirectionalLight(0xffffff,1);d.position.set(2,4,3);iScene.add(d)}
const iCam=new THREE.PerspectiveCamera(35,1,.01,50);iCam.position.set(0,.35,4);iCam.lookAt(0,.2,0);
const dimS=new THREE.Scene(),dimC=new THREE.OrthographicCamera(-1,1,1,-1,0,2);{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0x05080a,transparent:true,opacity:.7,depthTest:false}));q.position.z=-1;dimS.add(q)}
let INS=null,iZ=1;
function inspect(id){if(!B[id])return;closeInspect();unlock();const d=infoOf(id)||{ad:'',amac:'',dikkat:''},g=make(id,{on:1}),h=new THREE.Group();h.add(g);const b=new THREE.Box3().setFromObject(g),c=b.getCenter(V3()),r=b.getSize(V3()).length()/2;
 g.position.sub(c);h.scale.setScalar(1/r);h.position.y=.25;h.rotation.set(.25,-.6,0);iScene.add(h);INS=h;iZ=1;hideTag();
 $('insp').hidden=false;$('insp').innerHTML=`<h3><span>${d.ad}</span><button class="ic" id="ic" aria-label="Kapat">✕</button></h3><p>${d.amac}</p><p class="w">${d.dikkat}</p>`;$('ic').onclick=()=>{closeInspect();relock()}}
function closeInspect(){if(INS){dispose(INS);INS=null}$('insp').hidden=true}

// ---- seçme
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();ray.layers.enable(1); // 1. katman: birleştirilmiş çizimin asılları (yalnızca seçim için)
const vis=o=>{while(o){if(!o.visible||o.userData.held)return false;o=o.parent}return true};
function resolve(o){let part=null,po=null;while(o){const u=o.userData;if(u.chem)return{t:'chem',id:u.chem,obj:o};if(u.cont)return{t:'cont',id:u.cont,obj:o};if(u.burner)return{t:'burner',obj:o};if(u.hot)return{t:'hot',obj:o};if(u.candle)return{t:'candle',obj:o};if(u.placed)return{t:'placed',id:u.pid,obj:o};if(u.vit)return{t:'vit',id:u.vit,obj:o};
 if(u.st)return{t:'st',id:u.st,part,obj:po||o};if(u.cab)return{t:'cab',obj:o};if(u.sink)return{t:'sink',obj:o};if(u.fix)return{t:'fix',id:u.fix,obj:o};if(u.floor)return{t:'floor'};if(u.id&&!part){part=u.id;po=o}o=o.parent}return{t:'none'}}
function pick(cx,cy){const r=cv.getBoundingClientRect();ptr.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(ptr,camera);
 let base=null;// tezgâh yüzeyi kabın tabanıyla aynı hizadaysa (eşit uzaklık) nesne seçilsin
 for(const h of ray.intersectObjects(scene.children,true)){if(base&&h.distance>base.d+.05)break;const o=h.object;if(o.userData.noPick||o.isSprite||o.isLine||!vis(o))continue;const R=resolve(o);R.point=h.point;R.n=h.face?h.face.normal.clone().transformDirection(o.matrixWorld):V3(0,1,0);if(base&&(R.t==='none'||R.t==='floor'))continue;if(R.t==='none'&&!HAND){base={R,d:h.distance};continue}return R}return base&&base.R}
const canPlace=R=>HAND&&R&&R.t!=='floor'&&R.t!=='chem'&&R.t!=='vit'&&R.t!=='hot'&&!(R.t==='cont'&&HAND.obj.userData.pid==='baget')&&R.n&&R.n.y>.7;
function nameOf(R){if(!R)return'';if(canPlace(R))return'Buraya koy';if(R.t==='chem')return CHB[R.id].ad;if(R.t==='cont')return CB[R.id].name;if(R.t==='placed')return(infoOf(R.id)||{}).ad||'';if(R.t==='vit')return VQ.on?'':byId[R.id].ad;
 if(R.t==='hot')return HAND?'Isıtıcılı manyetik karıştırıcı':hotAd(R);if(R.t==='cab')return'Kimyasal dolabı';if(R.t==='burner')return'Bunsen beki'+(BURN.on?' · yanıyor':'');if(R.t==='candle')return'Mum'+(CANDLE.lit?' · yanıyor':' · sönük');if(R.t==='sink')return'Lavabo';if(R.t==='fix')return(infoOf(R.id)||{}).ad||'';
 if(R.t==='st')return ACT&&ACT.kind==='st'&&ACT.ref===R.id&&R.part&&infoOf(R.part)?infoOf(R.part).ad:EX[R.id].ad;return''}
function hideTag(){$('tag').style.display='none'}
const selBox=new THREE.Box3Helper(new THREE.Box3(),0xff4f8f);selBox.userData.noPick=1;selBox.visible=false;selBox.material.depthTest=false;selBox.material.transparent=true;selBox.renderOrder=10;scene.add(selBox);
let SEL=null,HAND=null,PUID=0;
const pidOf=o=>o.userData.cont?CB[o.userData.cont].pid:o.userData.pid;
function showInfo(id,obj,opt={}){SEL={id,obj,opt};selHide=opt.hand?0:7;if(obj){obj.updateMatrixWorld(true);selBox.box.setFromObject(obj);selBox.visible=true}const e=$('sel'),d=infoOf(id);if(!d){e.hidden=true;return}e.hidden=false;e.classList.toggle('eld',!!opt.hand);
 const eo=opt.hand?HAND&&HAND.obj:obj,don=opt.hand&&eo&&eo.userData.geldi&&!eo.userData.bottle&&!eo.userData.ext,it=(opt.item||opt.hand)&&(don||!eo||!demirbas(eo)),btn=[];if(TOUCH){if(opt.item&&!HAND)btn.push('<button class="pri" data-a="take">Eline al</button>');if(B[id])btn.push('<button data-a="ins">İncele</button>');if(it)btn.push('<button data-a="del">'+(don?'Yerine koy':'Dolaba koy')+'</button>')}
 const keysl=TOUCH?'':`${B[id]?'<kbd>F</kbd> incele ':''}${it?'<kbd>R</kbd> '+(don?'yerine koy':'dolaba koy'):''}`;
 const chip=opt.hand?'Elinde':opt.part?'Düzenek parçası':d.kat?KAT0[d.kat]:'';
 e.innerHTML=`<h3><span>${d.ad}</span><button class="ic" id="sx" aria-label="Kapat">✕</button></h3>${chip?`<div class="chip">${chip}</div>`:''}<p>${d.amac}</p>${d.veri?`<div class="veri">${d.veri}</div>`:''}${d.ghs&&d.ghs.length?`<div class="ghs">${d.ghs.map(g=>`<span title="${g}"><i><b>${GHS[g][1]}</b></i>${GHS[g][0]}</span>`).join('')}</div>`:''}${d.dikkat?`<p class="w">${d.dikkat}</p>`:''}${btn.length?`<div class="row">${btn.join('')}</div>`:''}${keysl?`<div class="keysl">${keysl}</div>`:''}`;
 $('sx').onclick=()=>{e.hidden=true;selBox.visible=false;SEL=null};
 e.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==='take')pickUp(obj);else if(a==='ins')inspect(id);else if(a==='del'){if(opt.hand)birak();else removeItem(obj)}})}

// nesnenin sesini malzemesinden seç
function tini(o){let c=0,p=0,m=0;o.traverse(x=>{if(!x.isMesh||Array.isArray(x.material))return;const t=x.material;if(t.transmission>0||t===amber)c++;else if(t.metalness>.5)m++;else p++});return c?'cam':m>=p?'metal':'plastik'}
function toHand(o){PFX.clink(tini(o),.5);o.userData.geldi=o.parent===scene&&o.position.lengthSq()>0?{p:o.position.clone(),r:o.rotation.clone()}:null;if(o.parent)o.parent.remove(o);o.userData.held=1;o.userData.ps=o.scale.x;o.position.set(0,0,0);o.rotation.set(0,0,0);o.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(o).getSize(V3()),mx=Math.max(s.x,s.y,s.z)||1;
 o.scale.multiplyScalar(Math.min(1,1.6/mx));camera.add(o);o.position.set(1.15,-1.3,-3.1);o.rotation.set(.12,-.6,0);o.traverse(m=>{if(m.isMesh)m.castShadow=false});HAND={obj:o};selBox.visible=false;showInfo(pidOf(o),null,{hand:1});hideTag()}
function placeHand(p){const o=HAND.obj;o.visible=true;PFX.clink(tini(o),.9);PFX.pop(.12);camera.remove(o);o.userData.held=0;o.scale.setScalar(o.userData.ps);o.position.copy(p);o.rotation.set(0,cam.yaw,0);if(o.userData.pid==='baget'){o.rotation.z=Math.PI/2;o.position.y+=.02*o.scale.x}scene.add(o);o.traverse(m=>{if(m.isMesh)m.castShadow=!(m.material.transparent||m.material.transmission>0)});HAND=null;renderer.shadowMap.needsUpdate=true;
 const ct=o.userData.cont?CB[o.userData.cont]:null;showInfo(pidOf(o),o,{item:1,ct})}
// R / "Yerine koy": tezgâhtan alınan kap ya da malzeme içindekilerle birlikte alındığı yere döner; dolaptan yeni gelen dolaba kalkar
function birak(){const o=HAND&&HAND.obj;if(!o)return;const g=o.userData.geldi;if(g&&!o.userData.ext&&!o.userData.bottle){placeHand(g.p);o.rotation.copy(g.r);toast('Alındığı yere kondu')}else removeItem(o)}
const demirbas=o=>o.userData.cont&&!/^P\d/.test(o.userData.cont);
function pickUp(o){if(!o)return;if(HAND){toast('Elin dolu: önce elindekini bir yere koy');return}toHand(o)}
function takeFromCab(id){if(HAND){toast('Elin dolu: önce elindekini bir yere koy');return}let o;const k=CKIND[id];
 if(k){const n=++PUID,ct=mkCont('P'+n,CDEF[k].n+' '+n,k,0,0,0);o=ct.g}else{o=make(id);o.scale.setScalar(S14);o.userData.placed='P'+(++PUID);o.userData.pid=id;PICK.push(o)}toHand(o)}
function removeItem(o){if(!o)return;if(HAND&&HAND.obj===o){camera.remove(o);HAND=null}const id=o.userData.cont;if(id&&CB[id]){const ct=CB[id];CONTS.splice(CONTS.indexOf(ct),1);delete CB[id];if(ACTC===ct){ACTC=null;card()}}
 if(o.userData.ext){extShow(true);EXT.sp=null}
 {const i=PICK.indexOf(o);if(i>=0)PICK.splice(i,1)} dispose(o);$('sel').hidden=true;selBox.visible=false;SEL=null}
function focusObj(o){o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),c=b.getCenter(V3()),s=b.getSize(V3()).length(),d=Math.max(4.5,s*2.6);const dir=cam.p.clone().sub(c);dir.y=0;if(dir.lengthSq()<1e-4)dir.set(0,0,1);dir.normalize();
 MODE='focus';camGo(c.clone().add(dir.multiplyScalar(d)).add(V3(0,d*.55,0)),c)}
const TOUCH=matchMedia('(pointer:coarse)').matches;
let KB=false,KBT=0; // KB: klavyeyle nişan alınıyor (fare kilidi olmadan da nişangâh görünür)
let LOCK=false,NOLOCK=TOUCH,LOCKED1=false,AIM=null,started=false,selHide=0;
let RLT=0; // Esc'ten hemen sonra tarayıcı kilidi kısa süre reddeder: bir kez daha dene
function relock(tekrar){if(NOLOCK||LOCK||INS||AMT||ACT||!started)return;clearTimeout(RLT);try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{if(!LOCKED1)NOLOCK=true;else if(tekrar!==1)RLT=setTimeout(()=>relock(1),1300);updCross()})}catch(e){if(!LOCKED1)NOLOCK=true;updCross()}}
function unlock(){if(LOCK)document.exitPointerLock()}
function setKB(v){if(TOUCH)v=false;if(KB===v)return;KB=v;if(v)hideTag();updCross()}
function updCross(){const v=LOCK||KB;$('ch').hidden=!v;if(!v){$('aim').hidden=true;hovBox.visible=false}}
document.addEventListener('pointerlockchange',()=>{LOCK=document.pointerLockElement===cv;if(LOCK){LOCKED1=true;hideTag();lastE=null;pd=null;if(ACT||AMT||INS)unlock()}updCross()});
document.addEventListener('pointerlockerror',()=>{if(!LOCKED1)NOLOCK=true;updCross()});
const hovBox=new THREE.Box3Helper(new THREE.Box3(),0xffffff);hovBox.userData.noPick=1;hovBox.visible=false;hovBox.material.depthTest=false;hovBox.material.transparent=true;hovBox.material.opacity=.75;hovBox.renderOrder=10;scene.add(hovBox);
function interRoots(){const a=[];scene.children.forEach(o=>{const u=o.userData;if(u.chem||u.cont||u.placed||u.vit||u.hot)a.push(o);else if(u.st)o.children.forEach(c=>{if(c.userData.id)a.push(c)})});return a}
const pv2=V3(0,0,0),bbT=new THREE.Box3();
function assist(cx,cy,R){const H=HAND&&HAND.obj,pour=H&&(H.userData.bottle||H.userData.cont);
 if(R&&!['none','floor','fix'].includes(R.t)&&!(pour&&R.t!=='cont'&&canPlace(R)))return R;
 const r=cv.getBoundingClientRect();let best=null,bd=50;
 for(const o of interRoots()){if(!vis(o)||o===H)continue;if(pour&&R&&canPlace(R)&&!o.userData.cont)continue;bbT.setFromObject(o);bbT.getCenter(pv2);if(pv2.distanceTo(cam.p)>32)continue;pv2.project(camera);if(pv2.z>1)continue;
  const d=Math.hypot((pv2.x*.5+.5)*r.width+r.left-cx,(-pv2.y*.5+.5)*r.height+r.top-cy);if(d<bd){bd=d;best=o}}
 if(!best)return R;const Q=resolve(best);Q.point=R&&R.point;Q.n=R&&R.n;return Q}
function actOf(R){if(!R)return'';const H=HAND&&HAND.obj,hb=H&&H.userData.bottle,hc=H&&H.userData.cont;
 if(R.t==='fix'&&R.id==='gozdusu')return EYE.t>0?'Kapat':'Aç';if(H&&H.userData.ext&&extHome(R))return'Yerine as';if(R.t==='fix'&&R.id==='yangin')return!H&&EXT.wall[0].visible?'Al':'';if(H&&H.userData.ext&&extTarget(R))return'Püskürt';
 if(R.t==='cont'&&!H&&CB[R.id]&&CB[R.id].fire)return'Ağzını kapat (söndür)';
 if(R.t==='cont'&&(hb||hc)&&CB[R.id]&&CB[R.id].g!==H)return hb?'Ekle':'Dök';
 if(hc&&(R.t==='chem'||(R.t==='placed'&&R.obj.userData.bottle)))return'Ekle';
 if(R.t==='hot')return hc?'Üstüne koy':H?'':hotEylem(R);if(R.t==='cont'&&H&&H.userData.pid==='baget')return'Karıştır';
 if(R.t==='sink'&&hc)return'Boşalt';if(canPlace(R))return'Koy';
 if(VQ.on)return'';if(['chem','cont','placed','vit'].includes(R.t))return H?'':'Al';
 if(R.t==='st')return ACT&&ACT.kind==='st'&&ACT.ref===R.id?(R.part&&EX[R.id].act[R.part]?'Aç / kapat':''):'Yaklaş';
 if(R.t==='cab')return cab.open?'Kapat':'Aç';if(R.t==='burner'&&hb)return'Alev testi';if(R.t==='candle')return hc?'Gazı muma dök':!HAND&&!CANDLE.lit?'Yak':'';if(R.t==='burner'&&!HAND)return BURN.on?'Söndür':'Yak';return''}
function hov(R){if(R&&R.t==='hot'&&!HAND){hovBox.box.setFromObject(HOT.kn[hotYan(R)==='isi'?0:1]);hovBox.visible=true}else if(R&&R.obj&&!['floor','none','fix','cab','sink'].includes(R.t)&&!(R.t==='st'&&!R.part)){hovBox.box.setFromObject(R.obj);hovBox.visible=true}else hovBox.visible=false}
// ---- bağlama duyarlı kısa ipucu (yalnızca durum değişince birkaç saniye görünür)
const HINT={el:null,txt:'',t:0,start:0};
function hintText(){const H=HAND&&HAND.obj,barOn=$('bar')&&!$('bar').hidden;if(TOUCH)return'';
 if(INS)return'Fareyle sürükle: döndür · F ya da Esc: kapat';
 if(H&&H.userData.bottle)return'<b>Sol tık</b> bir kaba: ekle · yanan beke: alev testi · <b>R</b>: şişeyi bırak';
 if(H&&H.userData.cont)return'<b>Sol tık</b> başka kaba: dök · masaya: koy · lavaboya: boşalt · <b>R</b>: yerine koy';
 if(H&&H.userData.ext)return'<b>Sol tık</b> aleve: püskürt · masaya: koy · <b>R</b>: yerine as';
 if(H&&H.userData.pid==='baget')return'<b>Sol tık</b> bir kaba: karıştır · masaya: koy · <b>R</b>: kaldır';
 if(H)return'<b>Sol tık</b> masaya: koy · <b>F</b>: incele · <b>R</b>: kaldır';
 if(VQ.on)return'<b>'+(TOUCH?'Dokun':'Tıkla')+'</b>: adı verilen parça'+(TOUCH?'':' · <b>Esc</b>: çık');
 if(barOn)return'<b>1–4</b>: düğmeler · <b>Q/E</b>: adım · <b>H</b>: neden? · <b>W A S D</b> ya da <b>Esc</b>: çık';
 if(!LOCK&&!NOLOCK&&!AMT&&!KB)return'<b>Tıkla</b>: bakışa dön';
 if(HINT.start<9)return'<b>W A S D</b> yürü · <b>Shift</b> koş · fare ya da <b>oklar</b>: bak · <b>Sol tık</b> ya da <b>Enter</b>: kullan · <b>M</b>: deneyler';
 return''}
function hintUpdate(dt){if(!started)return;if(!HINT.el){HINT.el=document.createElement('div');HINT.el.id='hint';document.body.appendChild(HINT.el)}HINT.start+=dt;
 const t=hintText();if(t!==HINT.txt){HINT.txt=t;HINT.t=0;if(t)HINT.el.innerHTML=t}HINT.t+=dt;HINT.el.style.opacity=t&&HINT.t<6?1:0;const hb=$('bar').hidden?'':$('bar').offsetHeight+22+'px';if(HINT.bot!==hb){HINT.bot=hb;HINT.el.style.bottom=hb}}
function setAim(R){const a=$('aim');hov(R);const ac=actOf(R),n=canPlace(R)?'':nameOf(R);if(!n&&!ac){a.hidden=true;return}let s='';
 if(R.t==='cont'&&CB[R.id]){const ct=CB[R.id];if(ct.aq+ct.org>0||Object.values(ct.solg).some(v=>v>0))s=statT(ct)}
 a.hidden=false;a.innerHTML=`${n}${ac?`<span class="a"><i class="ms"></i>${ac}</span>`:''}${s?`<span class="s">${s}</span>`:''}`}
function takeBottle(id){const o=bottle(CHB[id]);delete o.userData.chem;o.userData.bottle=id;o.userData.placed='K'+(++PUID);o.userData.pid='chem:'+id;toHand(o)}
function tilt(){if(HAND)HAND.tilt=1}
// ---- dökme animasyonu: şişeden/kaptan hedef kaba akan sıvı, damla ya da katı tanecikler
const POURS=[];
function srcPt(){if(!HAND)return null;const b=new THREE.Box3().setFromObject(HAND.obj),c=b.getCenter(V3());return V3(c.x,b.max.y,c.z)}
function aimV(S,T,tf){const v=T.clone().sub(S).multiplyScalar(1/tf);v.y+=.5*9.8*tf;return v}
function pourFX(ct,col,amt,kind){const S=srcPt();if(!S)return;const c=new THREE.Color(col),T=wp(ct,0,ct.hFor(ct.aq+ct.org),0),dur=kind==='liq'?clamp(.55+amt/70,.55,2.2):kind==='drop'?Math.min(8,Math.max(1,Math.round(amt)))*.16+.2:.6;
 const P={ct,S,T,c,kind,t:0,dur,amt,n:0};if(kind==='liq'){P.m=mesh(new THREE.BufferGeometry(),sh(new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.45,envMapIntensity:.25,transparent:true,opacity:.8,roughness:.35,metalness:0,depthWrite:false})));P.m.castShadow=false;P.m.userData.noPick=1;scene.add(P.m)}POURS.push(P)}
function pourUpdate(dt){{let v=Math.max(AKIS,sinkT>0?.12*Math.min(1,sinkT):0),d=0;AKIS=0;for(const P of POURS)if(P.kind==='liq'&&P.t<P.dur){v=Math.max(v,.1+Math.min(.12,P.amt/500));d=Math.min(1,P.ct.d.a/(P.ct.rim||1))}PFX.pour(v,d)}
 for(let i=POURS.length-1;i>=0;i--){const P=POURS[i];P.t+=dt;const T=P.ct.g.parent?wp(P.ct,0,P.ct.d.a,0):P.T,S=srcPt()||P.S;
  if(P.kind==='liq'){const g0=Math.min(1,P.t/.18),g1=Math.max(0,(P.t-(P.dur-.2))/.2);const rimY=wp(P.ct,0,P.ct.rim,0).y,top=Math.max(S.y,rimY)+.1,curve=new THREE.CatmullRomCurve3([S,V3(S.x+(T.x-S.x)*.4,top+.04,S.z+(T.z-S.z)*.4),V3(T.x,top,T.z),V3(T.x,(top+T.y)/2,T.z),T],false,'centripetal');
   const k0=g1,k1=g0;if(k1-k0>.02){const pts=[];for(let j=0;j<=14;j++)pts.push(curve.getPoint(k0+(k1-k0)*j/14));P.m.geometry.dispose();P.m.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.016*(1+Math.min(1,P.amt/50)*.6),6,false);P.m.visible=true}else P.m.visible=false;
   if(g0>=1&&g1<1&&Math.random()<dt*40)PFX.emit('splash',T,{v:V3(0,.5,0),spread:.8,c:[P.c.r,P.c.g,P.c.b,.8],size:.5,floor:T.y-.02});
   if(P.t>=P.dur){P.m.geometry.dispose();scene.remove(P.m);POURS.splice(i,1)}}
  else if(P.kind==='drop'){const N=Math.min(8,Math.max(1,Math.round(P.amt)));while(P.n<N&&P.t>=P.n*.16){P.n++;PFX.drip(.8);PFX.emit('splash',S,{v:aimV(S,T,.32),c:[P.c.r,P.c.g,P.c.b,.95],size:1.3,floor:T.y})}if(P.t>=P.dur)POURS.splice(i,1)}
  else{const n=Math.ceil(dt*90);if(P.t<P.dur-.2&&(P.ses=(P.ses||0)-dt)<=0){P.ses=.05+Math.random()*.05;PFX.pop(.22)}if(P.t<P.dur-.2)for(let j=0;j<n;j++)PFX.emit('splash',S,{v:aimV(S,T,.3+Math.random()*.08),spread:.12,c:[P.c.r,P.c.g,P.c.b,1],size:.9,floor:T.y});if(P.t>=P.dur)POURS.splice(i,1)}}}
function use(R){if(VQ.on){if(R&&R.t==='vit')sinavSec(R.id,R.obj);return}if(!R)return;const t=R.t,H=HAND&&HAND.obj,hb=H&&H.userData.bottle,hc=H&&H.userData.cont&&CB[H.userData.cont];
 if(t==='fix'&&R.id==='gozdusu'){eyeUse();showInfo('gozdusu',R.obj);return}
 if(H&&H.userData.ext&&extHome(R)){removeItem(H);toast('Yangın tüpü yerine asıldı');return}
 if(t==='fix'&&R.id==='yangin'&&!H){if(EXT.wall[0].visible)takeExt();else toast('Yangın tüpü yerinde değil: bıraktığın yerden al');return}
 if(H&&H.userData.ext){const T=extTarget(R);if(T){spray(T);return}}
 if(t==='cont'&&CB[R.id]&&(hb||hc)&&CB[R.id].g!==H){const dst=CB[R.id];if(hb)openAmt(hb,dst);else pourDlg(hc,dst);return}
 if(hc&&(t==='chem'||(t==='placed'&&R.obj.userData.bottle))){openAmt(t==='chem'?R.id:R.obj.userData.bottle,hc);return}
 if(t==='hot'){if(hc)hotKoy(hc);else if(H)toast('Tablaya yalnızca beher ya da erlenmayer gibi düz dipli kap konur');else hotCevir(R);return}
 if(t==='cont'&&CB[R.id]&&H&&H.userData.pid==='baget'){bagetle(CB[R.id]);return}
 if(t==='sink'&&hc){emptyCont(hc);tilt();return}
 if(t==='burner'&&hb){flameTest(hb);return}
 if(t==='candle'){if(hc){pourGas(hc);tilt();return}if(H){toast('Elin dolu');return}if(!CANDLE.lit){CANDLE.lit=true;toast('Mum yakıldı')}else toast('Mum yanıyor: CO₂ dolu bir kabı eline alıp muma tıklarsan gazı üstüne dökersin');return}
 if(canPlace(R)){placeHand(R.point);return}
 if(t==='floor'){if(!LOCK){if(MODE==='focus')leave();walkT=V3(R.point.x,16,R.point.z);anim=false}return}
 if(t==='chem'){if(H){toast('Elin dolu');return}takeBottle(R.id);return}
 if(t==='cont'&&CB[R.id]&&CB[R.id].fire&&!H){snuff(CB[R.id]);return}
 if(t==='cont'||t==='placed'){if(H){toast('Elin dolu');return}if(t==='cont')selectCont(R.id);toHand(R.obj);return}
 if(t==='vit'){if(H){toast('Elin dolu');return}if(R.id==='karistirici'){toast('Çalışan karıştırıcı ana tezgâhın ortasında kurulu: üstüne bir beher koy');showInfo(R.id,R.obj);return}takeFromCab(R.id);return}
 if(t==='cab'){cab.open=cab.open?0:1;showInfo('kdolap',R.obj);return}
 if(t==='st'){const here=ACT&&ACT.kind==='st'&&ACT.ref===R.id;if(!here)openView('st',R.id);if(R.part){if(here){const a=EX[R.id].act[R.part],b=a&&$(a);if(b)b.click()}showInfo(R.part,R.obj,{part:1})}return}
 if(t==='sink'){showInfo('lavabo',R.obj);return}
 if(t==='fix'){showInfo(R.id,R.obj);return}
 if(t==='burner'){if(hb){flameTest(hb);return}if(H){toast('Elin dolu');return}burnerToggle();showInfo('bunsen',R.obj);return}}
function aimPick(){const r=cv.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;return assist(cx,cy,pick(cx,cy))}
let pd=null,hovT=0,lastE=null;
const PAR=new Map();let kis=0;const parmakAra=()=>{const[a,b]=[...PAR.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
function yaklas(a){if(INS){iZ=clamp(iZ*(1-a*.08),.45,2.2);return}
 const f=V3(-Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),-Math.cos(cam.yaw)*Math.cos(cam.pitch));anim=false;if(MODE==='focus'){cam.p.addScaledVector(f,a*.6)}else{walkT=null;moveBy(f.x*a*1.4,f.z*a*1.4)}}
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){PAR.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PAR.size>1){pd=null;kis=parmakAra();return}}if(LOCK){if(e.button===0&&!INS&&!AMT)use(aimPick());return}pd={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,drag:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(LOCK)return;const pr=PAR.get(e.pointerId);if(pr){pr.x=e.clientX;pr.y=e.clientY;if(PAR.size>1){const m=parmakAra();yaklas(clamp((m-kis)*.035,-3,3));kis=m;return}}if(e.movementX||e.movementY)setKB(false);if(pd){const dx=e.clientX-pd.lx,dy=e.clientY-pd.ly;pd.lx=e.clientX;pd.ly=e.clientY;if(!pd.drag&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>6)pd.drag=true;
  if(pd.drag){hideTag();if(INS){INS.rotation.y+=dx*.01;INS.rotation.x=clamp(INS.rotation.x+dy*.01,-1.3,1.3)}else{anim=false;cam.yaw+=dx*.0042;cam.pitch=clamp(cam.pitch+dy*.0042,-1.4,1.4)}}}else lastE=e});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{PAR.delete(e.pointerId);if(t==='pointercancel')pd=null},true);
cv.addEventListener('pointerup',e=>{if(LOCK)return;if(pd&&!pd.drag&&!INS&&!AMT){const R=assist(e.clientX,e.clientY,pick(e.clientX,e.clientY));if(NOLOCK||!started)use(R);else if(ACT){if(!anim&&R&&R.t!=='floor')use(R);if((ACT&&ACT.kind==='cab'||ACT&&ACT.kind==='vit'&&!VQ.on)&&HAND)leaveGo()}else{if(R&&R.t!=='floor'&&!canPlace(R))use(R);relock()}}pd=null});
cv.addEventListener('pointerleave',()=>{lastE=null;hideTag()});
document.addEventListener('mousemove',e=>{if(!LOCK)return;const mx=e.movementX,my=e.movementY;if(Math.abs(mx)>300||Math.abs(my)>300)return; // tarayıcının ara sıra yolladığı sahte sıçrama
 cam.yaw-=mx*.0022;cam.pitch=clamp(cam.pitch-my*.0022,-1.45,1.45);if(anim){GO.yaw-=mx*.0022;GO.pitch=clamp(GO.pitch-my*.0022,-1.45,1.45)}});
cv.addEventListener('wheel',e=>{e.preventDefault();yaklas(clamp(-e.deltaY*.02,-3,3))},{passive:false});
// pencere açıkken Tab dışarı kaçmaz; oklar menüde gezer
function sekme(geri){const L=[...$('amt').querySelectorAll('button,input')].filter(b=>!b.disabled&&b.offsetParent);if(!L.length)return;const i=L.indexOf(document.activeElement);L[i<0?(geri?L.length-1:0):(i+(geri?-1:1)+L.length)%L.length].focus()}
addEventListener('keydown',e=>{if(e.key==='Tab'&&AMT){e.preventDefault();e.stopImmediatePropagation();sekme(e.shiftKey)}},true);
function kbUse(){const R=aimPick();if(!R||R.t==='floor')return;if(ACT&&anim)return;use(R);if((ACT&&ACT.kind==='cab'||ACT&&ACT.kind==='vit'&&!VQ.on)&&HAND)leaveGo()}
const keys={};addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys[e.code]=1;const barOn=!$('bar').hidden,dugme=e.target.tagName==='BUTTON';
 if(e.code.startsWith('Arrow')&&started&&!INS){if(AMT==='menu'||AMT==='bilgi'){e.preventDefault();sekme(e.code==='ArrowUp'||e.code==='ArrowLeft');return}if(!AMT){e.preventDefault();if(!LOCK)setKB(true);if(dugme)e.target.blur()}}
 if((e.code==='Enter'||e.code==='Space')&&started&&!INS&&!AMT&&!dugme&&!e.repeat&&(LOCK||KB)){e.preventDefault();kbUse();return}
 if(e.code==='Escape'){if(INS){closeInspect();relock()}else if(AMT)closeAmt(true);else if(ACT)leaveGo();else leave()}
 if(e.code==='KeyF'&&!VQ.on){if(INS){closeInspect();relock()}else{const R=AIM,id=HAND?pidOf(HAND.obj):R&&(R.t==='st'?R.part:R.t==='cont'&&CB[R.id]?CB[R.id].pid:R.t==='placed'||R.t==='vit'?R.id:null);if(id&&B[id])inspect(id)}}
 if(e.code==='KeyR'){if(HAND)birak();else if(AIM&&(AIM.t==='placed'||AIM.t==='cont')){if(demirbas(AIM.obj))toast('Bu kap tezgâhta kalır. Boşaltmak için eline alıp lavaboya dök');else removeItem(AIM.obj)}}
 if(AMT==='bilgi'){if(/^Digit[1-3]$/.test(e.code)){e.preventDefault();const b=$('amt').querySelectorAll('[data-c]')[e.code.slice(5)-1];if(b)b.click()}return}
 if(e.code==='KeyM')AMT==='menu'?closeAmt(true):menuOpen();if(AMT==='menu'){if(e.code==='KeyN')sesDeg();if(/^Digit[1-9]$/.test(e.code)){e.preventDefault();$('amt').querySelectorAll('[data-m]')[e.code.slice(5)-1].click()}return}
 if(e.code==='KeyN'&&started)sesDeg();if(e.code==='KeyG')cycleQuality();if(e.code==='KeyT'&&!AMT&&$('rxa'))$('rxa').click();if(e.code==='KeyH'&&barOn&&$('wy')&&!$('wy').hidden)$('wy').click();if(e.code==='KeyK'&&started)setPPE(!PPE.on);
 if(/^Digit[1-4]$/.test(e.code)&&barOn){const b=$('c'+e.code.slice(5));if(b)b.click()}
 if(barOn&&e.code==='KeyQ'&&$('bp'))$('bp').click();if(barOn&&e.code==='KeyE'&&$('bx'))$('bx').click()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});


// ================= DÖNGÜ =================
// ================= GÜVENLİK: yangın tüpü, koruyucu ekipman, karışım uyarıları =================
const extShow=v=>{EXT.wall.forEach(o=>o.visible=v);renderer.shadowMap.needsUpdate=true},EXTP=V3(9,5,29);
const extHome=R=>!!R&&((R.t==='fix'&&R.id==='yangin')||(R.point&&R.point.distanceTo(EXTP)<3.6));// askının çevresi de yeterli
function takeExt(){if(HAND){toast('Elin dolu: önce elindekini bir yere koy');return}const g=new THREE.Group(),rd=M({color:0xc4262e,roughness:.4}),bk=M({color:0x1e2326,roughness:.5});
 g.add(L([[0,0],[.13,0],[.135,.04],[.135,.9],[.1,1.01],[.04,1.05],[.04,1.13],[0,1.13]],rd,28));const hd=box(.2,.07,.1,bk);hd.position.set(.04,1.15,0);g.add(hd);const lv=box(.24,.025,.06,bk);lv.position.set(.08,1.22,0);lv.rotation.z=.18;g.add(lv);
 g.add(tubeC([[.12,1.14,0],[.27,1.05,0],[.28,.7,0],[.24,.5,0]],.022,bk));const hr=mesh(cylG(.03,.07,.24,18),bk);hr.position.set(.23,.4,0);g.add(hr);const lb=mesh(cylG(.137,.137,.3,28),M({color:0xf4f4f0,roughness:.6}));lb.position.y=.5;g.add(lb);
 g.userData.placed='P'+(++PUID);g.userData.pid='yangin';g.userData.ext=1;PICK.push(g);extShow(false);toHand(g);toast("CO₂’li tüp elinde: yanan kaba, muma ya da beke tıkla")}
// tıklanan yere en yakın yangın hedefi
function extTarget(R){if(!R)return null;if(R.t==='cont'&&CB[R.id])return{ct:CB[R.id]};if(R.t==='candle')return{candle:1};let b=null,bd=2.2;if(R.point)for(const c of CONTS)if(c.fire&&c.g.parent===scene){const d=c.g.position.distanceTo(R.point);if(d<bd){bd=d;b=c}}if(b)return{ct:b};if(R.t==='burner')return{burner:1};return null}
function spray(T){if(EXT.sp)return;if(T.ct&&T.ct.alk&&T.ct.alk.length){toast('Yanan alkali metalde CO₂ kullanılmaz: D sınıfı söndürücü ya da kuru kum gerekir');return}
 if(T.ct&&!T.ct.fire){toast('Bu kapta yangın yok');return}if(T.candle&&!CANDLE.lit){toast('Mum zaten sönük');return}if(T.burner&&!BURN.on){toast('Bek zaten kapalı');return}EXT.sp={...T,t:0,done:false}}
function sprayUpdate(dt){const S=EXT.sp;if(!S)return 0;S.t+=dt;if(S.t>2||!HAND||!HAND.obj.userData.ext||(S.ct&&!CB[S.ct.id]&&!CONTS.includes(S.ct))){EXT.sp=null;return 0}
 const to=S.ct?wp(S.ct,0,Math.max(S.ct.d.a,S.ct.d.o)+.12,0):S.candle?CANDLE.G.localToWorld(V3(0,.66,0)):BURN.G.position.clone().add(V3(0,.9,0)),from=srcPt();if(!from)return 0;
 const v=to.clone().sub(from).multiplyScalar(1/.34);if(S.t<1.7)for(let i=0;i<Math.ceil(dt*[150,260,380][QUAL.lv]);i++){const k=Math.random();PFX.emit('steam',from.clone().lerp(to,k*.75),{v:v.clone().multiplyScalar(.45+.35*Math.random()),spread:1.3,c:[.95,.97,1,.75],size:2.2+k*1.6})}
 if(S.t>1&&!S.done){S.done=true;if(S.ct&&S.ct.fire){const ct=S.ct,F=ct.fire;ct.burned=(ct.burned||0)+F.burned;ct.burnF=F.f;ct.fire=null;ct.T=Math.max(Math.min(ct.T,20),ct.T-4);ct.kobs.delete('Alev aldı');ct.kobs.add('CO₂ tüpüyle söndürüldü');
   toast(BURN.on&&ct.onFlame?'Alev söndü ama altındaki bek yanıyor: önce beki kapat, yoksa yeniden tutuşur':'CO₂ oksijeni uzaklaştırdı ve yüzeyi soğuttu: yangın söndü');card()}
  else if(S.candle){CANDLE.lit=false;CANDLE.out=4;toast('CO₂ mumun çevresindeki oksijeni uzaklaştırdı: alev söndü')}
  else if(S.burner){BURN.on=false;BURN.flame.visible=false;toast('Bek söndü ve gaz vanası kapatıldı. Vana açık kalsaydı yanmamış gaz odaya yayılırdı')}}
 return .28}
function eyeUse(){if(EYE.t>0){EYE.t=0;toast('Göz duşu kapatıldı');return}EYE.t=9;toast('Göze kimyasal kaçarsa: lensi çıkar, göz kapaklarını açık tut, en az 15 dakika yıka ve doktora git')}
function eyeUpdate(dt){if(EYE.t<=0)return 0;EYE.t-=dt;const n=Math.ceil(dt*[60,100,150][QUAL.lv]);for(const k of[-1,1])for(let i=0;i<n;i++)PFX.emit('splash',EYE.G.localToWorld(V3(k*.42,9.45,-1.5)),{v:V3(-k*.5,4.6,0),spread:.22,c:[.8,.92,1,.8],size:2,floor:8.95});return .1}
// koruyucu ekipman (gözlük, önlük, eldiven)
const PPE={on:false};
function setPPE(v,quiet){PPE.on=v;try{localStorage.setItem('labKoruyucu',v?'1':'0')}catch(e){}document.body.classList.toggle('ppe',v);const b=$('pbtn');if(b){b.setAttribute('aria-pressed',v);b.title='Koruyucu ekipman (K): '+(v?'takılı':'takılı değil')}if(!quiet)toast(v?'Gözlük, önlük ve eldiven takıldı':'Koruyucu ekipman çıkarıldı')}
{const b=document.createElement('button');b.id='pbtn';b.setAttribute('aria-label','Koruyucu ekipman');b.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9h20v4a4 4 0 0 1-4 4h-2.2a3 3 0 0 1-2.4-1.2L12 14l-1.4 1.8A3 3 0 0 1 8.200 17H6a4 4 0 0 1-4-4z"/></svg>';b.onclick=()=>{setPPE(!PPE.on);b.blur()};document.body.appendChild(b);
 const g=document.createElement('div');g.id='gog';document.body.appendChild(g);let v=false;try{v=localStorage.getItem('labKoruyucu')==='1'}catch(e){}setPPE(v,true)}
// karışım uyarıları: iki tarafın içeriği birleşince ortaya çıkan tehlike
const hzCt=ct=>{const has=new Set(Object.keys(ct.solg).filter(k=>ct.solg[k]>1e-6));(ct.alk||[]).length&&has.add('alkali');const V=ct.aq/1000;return{w:ct.aq>.5,org:ct.org>.2,m:ct.tot,has,cN:V>0?Math.min(ct.tot.H||0,ct.tot.NO3||0)/V:0,cH:V>0?(ct.tot.H||0)/V:0,su:false}};
const hzCh=ch=>{const m={},g=ch.unit==='g';if(!g)Object.assign(m,ch.c);return{w:!g&&ch.id!=='siklo',org:ch.id==='siklo',m,has:new Set([ch.id,...(ALK[ch.id]?['alkali']:[])]),cN:g?0:Math.min(ch.c.H||0,ch.c.NO3||0),cH:g?0:ch.c.H||0,su:ch.id==='su'}};
const HZ=[
 [(a,b)=>a.has.has('alkali')&&(b.w||b.m.H>0),(a,b)=>b.cH>.05?'Alkali metal + asit: suyla olandan çok daha şiddetli, patlayabilir. Gerçek laboratuvarda yapılmaz.':'Alkali metal + su: H₂ ve ısı çıkar, tutuşabilir. En çok pirinç tanesi kadar kullan, siper arkasında dur.'],
 [(a,b)=>a.cN>4&&(b.org||b.m.EtOH>0),()=>'Derişik nitrik asit + organik çözücü: şiddetli tepkime, NOₓ ve patlama tehlikesi. Gerçekte asla karıştırma.'],
 [(a,b)=>a.has.has('kmno4k')&&(b.org||b.m.EtOH>0),()=>'Katı KMnO₄ + yanıcı sıvı: güçlü yükseltgen, kendiliğinden tutuşabilir.'],
 [(a,b)=>a.cN>4&&b.has.has('cutel'),()=>'Bakır + derişik nitrik asit: zehirli kahverengi NO₂ gazı çıkar. Çeker ocakta çalış.'],
 [(a,b)=>a.cH>4&&b.su,()=>'Derişik aside su eklenmez: ısınıp sıçrar. Doğrusu, asidi suya yavaşça eklemektir.'],
 [(a,b)=>a.cH>4&&(b.m.OH>.2||b.m.NH3>.2||b.has.has('naohk')||b.has.has('baoh2')),()=>'Derişik asit + baz: çok ısı çıkar, sıçrayabilir. Azar azar ekle.'],
 [(a,b)=>a.cH>4&&['zn','mg','caco3','nahco3'].some(k=>b.has.has(k)),()=>'Derişik asit bu katıyla çok hızlı gaz çıkarır: azar azar ekle, yüzünü uzak tut.'],
 [(a,b)=>a.m.H2O2>0&&(b.m.I>0||b.has.has('kik')||b.has.has('mno2')),()=>'%30 H₂O₂ + katalizör: hızlı ve sıcak ayrışma, köpük ve O₂. Kabı asla kapatma.'],
 [(a,b)=>(a.m.MnO4>0||a.has.has('kmno4k'))&&b.m.H2O2>0,()=>'Permanganat + %30 H₂O₂: çok hızlı oksijen çıkar, karışım ısınıp sıçrayabilir. Azar azar ekle, kabı kapatma.'],
 [(a,b)=>(a.m.MnO4>0||a.has.has('kmno4k'))&&b.m.Cl>0&&b.cH>.05,()=>'Permanganat + hidroklorik asit: zehirli klor (Cl₂) gazı çıkabilir. Çeker ocakta çalış.'],
 [(a,b)=>a.m.Ag>0&&b.m.NH3>0,()=>'Gümüş nitrat + amonyak: çözelti bekletilirse patlayıcı gümüş nitrür oluşabilir. Hemen kullan, saklama.'],
 [(a,b)=>(a.m.NH4>0||a.has.has('nh4cl'))&&(b.m.OH>.2||b.has.has('naohk')||b.has.has('baoh2')),()=>'Amonyum tuzu + kuvvetli baz: tahriş edici NH₃ gazı çıkar. Koklama, çeker ocakta çalış.']];
function hazards(A,B,flam){const o=[];for(const[t,m]of HZ){if(t(A,B))o.push(m(A,B));else if(t(B,A))o.push(m(B,A))}
 if(flam&&(BURN.on||CANDLE.lit||CONTS.some(c=>c.fire)))o.push('Yanıcı sıvı: yakında açık alev var. Buharı alev alabilir, önce alevi söndür.');return o.slice(0,2)}
function hazHTML(list,hz){return list.map(t=>`<div class="hzw"><i>!</i><span>${t}</span></div>`).join('')+((list.length||hz)&&!PPE.on?'<button type="button" class="ppeb" id="ap">Gözlük, önlük ve eldiven tak</button>':'')}
const bindPPE=()=>{const b=$('ap');if(b)b.onclick=()=>{setPPE(true);b.remove()}};

// ================= DENEYLER LİSTESİ (M) ve REHBERLİ İLK DENEY =================
const BENCH=()=>innerWidth/innerHeight<.9?camGo(V3(-12.6,16.4,14),V3(-12.6,11.3,0)):camGo(V3(-10,16,12.5),V3(-10,11.5,0));
const MENU=[['Rehberli ilk deney: asit–baz',()=>guideOn()],['Serbest tepkime tezgâhı',()=>{leave();BENCH()}],...['titr','basit','frak','ekstr','krist'].map(k=>[EX[k].ad,()=>{leave();openView('st',k)}]),['Malzeme sınavı',()=>sinavAc()],['Bilgi sınavı',()=>bilgiAc(),1]];
function sesDeg(){toast(PFX.setMuted(!PFX.isMuted())?'Ses kapatıldı (N ile açılır)':'Ses açıldı');const b=$('sesb');if(b)b.textContent=PFX.isMuted()?'Ses: kapalı':'Ses: açık'}
function menuOpen(){if(!started||INS||AMT)return;AMT='menu';dlgOpen('<h3>Deneyler</h3><div class="mn">'+MENU.map((m,i)=>`<button data-k="${i+1}" data-m="${i}">${m[0]}</button>`).join('')+'</div><div class="row"><button id="sesb" data-k="N">'+(PFX.isMuted()?'Ses: kapalı':'Ses: açık')+'</button><button id="an">Kapat</button></div>');$('sesb').onclick=sesDeg;
 $('an').onclick=()=>closeAmt(true);$('amt').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{closeAmt();const k=MENU[b.dataset.m];k[1]();if(!k[2])relock()})}
{const b=document.createElement('button');b.id='mbtn';b.textContent='Deneyler';b.dataset.k='M';b.onclick=()=>{AMT==='menu'?closeAmt(true):menuOpen();b.blur()};document.body.appendChild(b)}
const GD={i:-1,el:null,ok:null,t:0,m:null};
const gBottle=()=>HAND&&HAND.obj.userData.bottle,gFind=f=>CONTS.find(f),gRaf=id=>PICK.find(o=>o.userData.chem===id&&o.position.y>14&&Math.abs(o.position.z)<1);
const GA=c=>(c.tot.H||0)>1e-6,GP=c=>GA(c)&&c.tot.php>0;
// her adım: [metin, bitti mi?, gösterilecek nesne]; gereken şişe elde değilse önce şişe gösterilir
const gSt=(id,ad,kap,fark)=>[()=>gBottle()===id?`${ad} elinde. <b>${kap()?kap().name:'Beher A'}</b> üstüne ${TOUCH?'dokun':'tıkla'} ve ${fark}.`:gBottle()?`Bu şişeyi bırak (${TOUCH?'Dolaba koy':'<b>R</b>'}), sonra raftan <b>${ad}</b> al.`:HAND?`Önce elindekini bırak (${TOUCH?'Dolaba koy':'<b>R</b>'}).`:`Raftan <b>${ad}</b> şişesini al.`,()=>gBottle()===id?(kap()||CB.A||CONTS[0]||{}).g:HAND?null:gRaf(id)];
const GS=[[...gSt('hcl01','HCl 0,1 M',()=>null,'10 mL ekle'),()=>gFind(GA)],
 [...gSt('php','Fenolftalein',()=>gFind(GA),'3 damla ekle'),()=>gFind(GP)],
 [...gSt('naoh01','NaOH 0,1 M',()=>gFind(GP),'10 mL’den biraz fazla (örneğin 12 mL) ekle'),()=>gFind(c=>GP(c)&&(c.st.pH||0)>=9)]];
function guideOn(){leave();if(HAND&&!HAND.obj.userData.cont)removeItem(HAND.obj);const k=gFind(c=>GA(c)||c.tot.php>0);if(k)emptyCont(k);BENCH();GD.i=0;GD.t=0;
 if(!GD.el){GD.el=document.createElement('div');GD.el.id='gd';GD.el.className='ui';GD.el.setAttribute('role','status');document.body.appendChild(GD.el);const m=GD.m=new THREE.Mesh(new THREE.ConeGeometry(.13,.34,20),sh(new THREE.MeshBasicMaterial({color:0xff4f8f})));m.rotation.x=Math.PI;m.userData.noPick=1;m.visible=false;scene.add(m)}GD.el.hidden=false;GD.txt=''}
function guideOff(){GD.i=-1;if(GD.el){GD.el.hidden=true;GD.m.visible=false}}
function guideUpdate(dt){if(GD.i<0)return;GD.t+=dt;while(GD.i<GS.length&&GS[GD.i][2]()){GD.i++;GD.t=0}const son=GD.i>=GS.length,o=son?null:GS[GD.i][1]();
 const t=son?'<b>Pembe oldu!</b> NaOH, asidin hepsini nötrleştirdi; fazla OH⁻ çözeltiyi bazik yaptı ve fenolftalein renk değiştirdi. Ayrıntısı kabın kartında.':GS[GD.i][0]();
 if(t!==GD.txt){GD.txt=t;GD.el.innerHTML=`<span class="gn">${son?'✓':GD.i+1+'/'+GS.length}</span><span class="gt">${t}</span><button class="ic" aria-label="Rehberi kapat">✕</button>`;GD.el.querySelector('button').onclick=guideOff;document.documentElement.style.setProperty('--gdh',GD.el.offsetHeight+'px')}
 GD.m.visible=!!o&&!!o.parent;if(GD.m.visible){const b=new THREE.Box3().setFromObject(o);GD.m.position.set((b.min.x+b.max.x)/2,b.max.y+.32+Math.sin(GD.t*4)*.07,(b.min.z+b.max.z)/2)}if(son&&GD.t>25)guideOff()}

// ================= DURAĞAN PARÇALARI BİRLEŞTİR =================
// Hiç kıpırdamayan oda, dolap ve vitrin parçaları malzemeye göre tek ağda çizilir. Asılları 1. katmana geçer: görünmez ama tıklanabilir.
{scene.updateMatrixWorld(true);const haric=new Set([cab.L,cab.R,EYE.G,...EXT.wall]),grup=new Map();
 const anahtar=m=>m.isMeshStandardMaterial&&!m.map&&!m.transparent&&!(m.transmission>0)&&!m.normalMap&&!m.roughnessMap?[m.type,m.color.getHex(),m.roughness,m.metalness,m.emissive.getHex(),m.emissiveIntensity,m.envMapIntensity,m.side,m.flatShading].join():m.uuid;
 const gez=o=>{if(!o.visible||haric.has(o))return;const m=o.material;
  if(o.isMesh&&!Array.isArray(m)&&(!m.transparent||m.transmission>0)&&!o.isInstancedMesh&&o.geometry.drawRange.count===Infinity&&!o.geometry.morphAttributes.position&&o.matrixWorld.determinant()>0){const k=[anahtar(m),o.castShadow,o.receiveShadow,o.renderOrder].join('|');if(!grup.has(k))grup.set(k,[]);grup.get(k).push(o)}
  o.children.forEach(gez)};
 scene.children.forEach(o=>{const u=o.userData;if(o===room||u.vit||u.cab||(u.chem&&!u.placed)||u.fix==='mdolap'||u.fix==='masa'||(o.isMesh&&!u.noPick&&!u.fix&&o.position.y<16))gez(o)});
 grup.forEach(L=>{if(L.length<2)return;const gs=L.map(o=>{const a=o.geometry,g=new THREE.BufferGeometry(),n=a.attributes.position.count;['position','normal'].forEach(k=>g.setAttribute(k,a.attributes[k].clone()));g.setAttribute('uv',a.attributes.uv?a.attributes.uv.clone():new THREE.BufferAttribute(new Float32Array(n*2),2));
   g.setIndex(a.index?Array.from(a.index.array):Array.from({length:n},(_,i)=>i));return g.applyMatrix4(o.matrixWorld)});
  const g=mergeBufferGeometries(gs);gs.forEach(x=>x.dispose());if(!g)return;const o=L[0],b=new THREE.Mesh(g,o.material);b.castShadow=o.castShadow;b.receiveShadow=o.receiveShadow;b.renderOrder=o.renderOrder;b.userData.noPick=1;b.raycast=()=>{};b.matrixAutoUpdate=false;scene.add(b);
  L.forEach(x=>{x.layers.set(1);x.userData.birlesik=1})})}

// ================= GRAFİK KALİTESİ (G tuşu / dişli düğmesi; yavaşsa kendiliğinden düşer) =================
const QN=['Düşük','Orta','Yüksek'],QUAL={lv:2,auto:true,px:1,fr:0,ft:0,cool:6};
{try{const v=localStorage.getItem('labKalite');if(v!==null&&v!=='oto'){QUAL.lv=+v;QUAL.auto=false}}catch(e){}}
const GL0=[glass,glassT,lidM].map(m=>({m,tr:m.transmission,t:m.transparent,o:m.opacity}));
// çözünürlük: ekran oranı, kalite sınırı ve piksel bütçesinin en küçüğü; QUAL.px FPS'e göre kendiliğinden iner
function setRes(){const lv=QUAL.lv,w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,[1,1.25,1.75][lv],Math.sqrt([2.1e6,2.3e6,2.6e6][lv]/(w*h)))*QUAL.px;renderer.setPixelRatio(d);renderer.setSize(w,h,false);composer.setPixelRatio(d);composer.setSize(w,h)}
function setQuality(lv,manual){if(lv!==QUAL.lv||manual)QUAL.px=1;QUAL.lv=lv;setRes();
 FX.on=lv>0;ssao.ao=lv>1;{const b=ssao.beautyRenderTarget,t=lv>1?THREE.UnsignedByteType:THREE.HalfFloatType;if(b.texture.type!==t){b.texture.type=t;b.dispose()}}
 bloom.enabled=lv>0;const ms=[1024,2048,4096][lv];if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
 GL0.forEach(g=>{const m=g.m;if(lv===0){m.transmission=0;m.transparent=true;m.opacity=.2}else{m.transmission=g.tr;m.transparent=g.t;m.opacity=g.o}m.needsUpdate=true});
 renderer.shadowMap.needsUpdate=true;QUAL.fr=0;QUAL.ft=0;QUAL.cool=5;if(manual){try{localStorage.setItem('labKalite',QUAL.auto?'oto':String(lv))}catch(e){}}
 const b=document.getElementById('qbtn');if(b)b.title='Grafik: '+QN[lv]+(QUAL.auto?' (otomatik)':'')}
function cycleQuality(){if(QUAL.auto){QUAL.auto=false;setQuality(2,true)}else if(QUAL.lv>0)setQuality(QUAL.lv-1,true);else{QUAL.auto=true;QUAL.px=1;setQuality(2,true)}toast('Grafik kalitesi: '+(QUAL.auto?'Otomatik':QN[QUAL.lv]))}
// önce çözünürlük iner (50 FPS altı), o yetmezse ve kalite "Otomatik" ise kalite düşer
function qualityWatch(){const n=performance.now(),g=n-(QUAL.son||n);QUAL.son=n;if(!started||document.hidden||!document.hasFocus()||g>400){QUAL.fr=0;QUAL.ft=0;return}if(QUAL.cool>0){QUAL.cool-=g/1000;return}QUAL.fr++;QUAL.ft+=g/1000;
 if(QUAL.ft<1.5)return;const fps=QUAL.fr/QUAL.ft;QUAL.fr=0;QUAL.ft=0;if(fps>=50)return;
 if(QUAL.px>.62){QUAL.px=Math.max(.6,QUAL.px*clamp(Math.sqrt(fps/60),.7,.92));setRes();QUAL.cool=1;return}
 if(fps<38&&QUAL.auto&&QUAL.lv>0){setQuality(QUAL.lv-1,false);toast(`Akıcılık için grafik kalitesi düşürüldü: ${QN[QUAL.lv]} (G ile değiştirebilirsin)`)}}
{const b=document.createElement('button');b.id='qbtn';b.setAttribute('aria-label','Grafik kalitesi');b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
 b.onclick=e=>{e.stopPropagation();cycleQuality();b.blur()};document.body.appendChild(b)}
setQuality(QUAL.lv,false);
const ro=new ResizeObserver(()=>{const w=innerWidth,h=innerHeight;setRes();camera.aspect=w/h;camera.updateProjectionMatrix();iCam.aspect=w/h;iCam.updateProjectionMatrix()});ro.observe(document.body);
let tmpV=V3(0,0,0),selT=0,last=performance.now(),shT=0,clkTm=0,cardT=0;renderer.shadowMap.needsUpdate=true;
// alttaki panel açıkken sahne, panelin kapladığı yarı yükseklik kadar yukarı kayar (tıklama hesabı da aynı matrisi kullanır)
const VOF={y:0,k:''};
const FOV0=62,fovHedef=()=>{const a=innerWidth/innerHeight;return a>=.9||ACT&&ACT.kind==='st'&&(ACT.ref==='titr'||ACT.ref==='ekstr')?FOV0:clamp(2*Math.atan(Math.tan(28*Math.PI/180)/a)*180/Math.PI,FOV0,84)};
function viewShift(dt){const fh=fovHedef();if(camera.fov!==fh){camera.fov+=(fh-camera.fov)*(1-Math.exp(-dt*5.5));if(Math.abs(fh-camera.fov)<.05)camera.fov=fh;VOF.k=''}const b=$('bar'),yan=innerHeight<=500&&innerWidth>innerHeight,tx=yan&&!b.hidden?(b.offsetWidth+12)/2:0,t=b.hidden||yan?0:Math.min(innerHeight*.24,(b.offsetHeight+12)/2),bh=b.hidden?0:b.offsetHeight;if(bh!==VOF.bh){VOF.bh=bh;document.documentElement.style.setProperty('--barh',bh+'px')}VOF.y+=(t-VOF.y)*(1-Math.exp(-dt*6));if(Math.abs(t-VOF.y)<.5)VOF.y=t;VOF.x=(VOF.x||0)+(tx-(VOF.x||0))*(1-Math.exp(-dt*6));if(Math.abs(tx-VOF.x)<.5)VOF.x=tx;const k=innerWidth+'x'+innerHeight+':'+VOF.y.toFixed(1)+':'+VOF.x.toFixed(1);if(k===VOF.k)return;VOF.k=k;
 if(VOF.y||VOF.x)camera.setViewOffset(innerWidth,innerHeight,VOF.x,VOF.y,innerWidth,innerHeight);else{camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}}
function tick(now){const dt=clamp((now-last)/1000||.016,0,.05);last=now;
 let mx=0,mz=0;if(keys.KeyW)mz-=1;if(keys.KeyS)mz+=1;if(keys.KeyA)mx-=1;if(keys.KeyD)mx+=1;
 if(started&&!INS&&!AMT){const ax=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0),ay=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);if(ax||ay){KBT=Math.min(1,KBT+dt*2.5);const v=(.35+1.35*KBT)*dt;cam.yaw+=ax*v;cam.pitch=clamp(cam.pitch+ay*v*.75,-1.45,1.45);if(anim){GO.yaw=cam.yaw;GO.pitch=cam.pitch}}else KBT=0}
 if((mx||mz)&&!INS&&!AMT){if(ACT)leaveGo();else if(MODE==='focus')leave();anim=false;walkT=null;const sp=(keys.ShiftLeft||keys.ShiftRight?34:19)*dt,s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),n=Math.hypot(mx,mz);moveBy((mx*c+mz*s)/n*sp,(-mx*s+mz*c)/n*sp)}
 if(walkT){const dx=walkT.x-cam.p.x,dz=walkT.z-cam.p.z,d=Math.hypot(dx,dz);if(d<.3)walkT=null;else{const st=Math.min(d,21*dt);if(!moveBy(dx/d*st,dz/d*st))walkT=null}}
 if(anim){const k=1-Math.exp(-dt*5.5);cam.p.lerp(GO.p,k);cam.yaw+=(GO.yaw-cam.yaw)*k;cam.pitch+=(GO.pitch-cam.pitch)*k;if(cam.p.distanceTo(GO.p)<.02&&Math.abs(GO.yaw-cam.yaw)<.002)anim=false}
 if(MODE==='walk'&&!anim)cam.p.y+=(16-cam.p.y)*(1-Math.exp(-dt*4));
 viewShift(dt);camera.position.copy(cam.p);camera.rotation.set(cam.pitch,cam.yaw,0);
 {const sh=PFX.update(dt,camera,innerHeight*DPR);if(sh){camera.position.x+=sh[0];camera.position.y+=sh[1]}}
 for(const k in STN)STN[k].c.update&&STN[k].c.update(dt);
 {let HI=0;CONTS.forEach(c=>{HI+=kinUpdate(c,dt);contUpdate(c,dt)});HI+=burnerUpdate(dt);hotUpdate(dt);HI+=sprayUpdate(dt);HI+=eyeUpdate(dt);candleUpdate(dt);pourUpdate(dt);hintUpdate(dt);qualityWatch(dt);guideUpdate(dt);PFX.hiss(HI)}flowT.offset.x-=dt*1.1;jackT.offset.y+=dt*.8;
 if(ACTC&&ACTC.g.parent&&!ACTC.g.userData.held){ACTC.g.getWorldPosition(tmpV);selRing.position.set(tmpV.x,tmpV.y+.01,tmpV.z);selRing.visible=true}else selRing.visible=false;
 selT+=dt;if(selT>.25&&SEL&&SEL.obj&&selBox.visible){selT=0;if(SEL.obj.parent&&!SEL.obj.userData.held)selBox.box.setFromObject(SEL.obj);else selBox.visible=false}
 const ca=cab.a;cab.a+=(cab.open-cab.a)*(1-Math.exp(-dt*4));cab.L.rotation.y=1.75*cab.a;cab.R.rotation.y=-1.75*cab.a;
 if(sinkT>0){sinkT-=dt;if(sinkT<=0)sinkG.userData.water.visible=false}
 if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0}
 clkTm+=dt;if(clkTm>1){clkTm=0;drawClock()}cardT+=dt;if(cardT>.6&&ACTC&&$('cs')){cardT=0;$('cs').textContent=statT(ACTC)}
 shT+=dt;if(shT>[1.2,.6,.35][QUAL.lv]||Math.abs(cab.a-ca)>.002){shT=0;renderer.shadowMap.needsUpdate=true}
 hovT+=dt;if(hovT>.08&&started&&!INS){hovT=0;if(LOCK||KB){AIM=aimPick();setAim(AIM)}else if(lastE&&!pd){const R=assist(lastE.clientX,lastE.clientY,pick(lastE.clientX,lastE.clientY));AIM=R;hov(R);const n=nameOf(R),ac=actOf(R),t=$('tag');
  if(n||ac){t.textContent=n&&!canPlace(R)?n+(ac?' · '+ac:''):ac;t.style.display='block';t.style.left=lastE.clientX+'px';t.style.top=lastE.clientY+'px';cv.style.cursor='pointer'}else{t.style.display='none';cv.style.cursor='default'}lastE=null}}
 {const ist=!!ACT&&ACT.kind==='st';if(HAND)HAND.obj.visible=!ist&&!CONTS.some(c=>c.bagT>0);if(VOF.ist!==ist){VOF.ist=ist;document.body.classList.toggle('ist',ist)}} // istasyonda eldeki nesne düzeneği örtmesin
 if(HAND){const dik=camera.aspect<.9,hz=dik?4.4:3.1;HAND.obj.position.set(Math.min(1.15,Math.max(.35,hz*Math.tan(camera.fov*Math.PI/360)*camera.aspect-.62)),dik?-1.95:-1.3,-hz);if(HAND.tilt>0){HAND.tilt-=dt*1.2;HAND.obj.rotation.z=-1.3*Math.sin(Math.max(0,HAND.tilt)*Math.PI)}else HAND.obj.rotation.z=0}
 if(selHide>0){selHide-=dt;if(selHide<=0&&SEL&&!SEL.opt.hand){$('sel').hidden=true;selBox.visible=false;SEL=null}}
 if(FX.on)composer.render();else renderer.render(scene,camera);
 if(INS){INS.rotation.y+=pd?0:dt*.25;INS.children[0].userData.anim&&INS.children[0].userData.anim(now/1000);const d=1.25/Math.tan(17.5*Math.PI/180)/Math.min(1,iCam.aspect)*iZ;iCam.position.set(0,.45,d);iCam.lookAt(0,.25,0);
  renderer.autoClear=false;renderer.clearDepth();renderer.render(dimS,dimC);renderer.clearDepth();renderer.render(iScene,iCam);renderer.autoClear=true}}
// ilk karede görüş alanı dışındakiler de çizilir: doku ve biçimler giriş ekranının arkasında yüklenir, köşelere ilk bakışta takılma olmaz
renderer.setAnimationLoop(n=>{const L=[];scene.traverse(o=>{if(o.frustumCulled){o.frustumCulled=false;L.push(o)}});try{tick(n)}finally{L.forEach(o=>o.frustumCulled=true);renderer.setAnimationLoop(tick)}});

camera.position.copy(cam.p);
$('lp').textContent=TOUCH?'Sürükle: bak · dokun: kullan ya da yürü · iki parmak: yaklaş':'W A S D: yürü · fare ya da oklar: bak · sol tık ya da Enter: kullan';{const b=document.createElement('button');b.id='ilk';b.textContent='İlk deneyi göster';$('enter').after(b)}$('enter').disabled=false;
$('ilk').onclick=()=>{$('enter').onclick();guideOn()};
$('enter').onclick=()=>{PFX.initAudio();$('intro').remove();started=true;camGo(V3(0,16,21),V3(0,13,0));relock()};
// geliştirme kolaylığı: adres sonuna ?gir yazılırsa giriş ekranı atlanır; konsolda window.lab ile kamera yönetilir
if(import.meta.env.DEV){window.lab={PICK,takeFromCab,removeItem,placeHand,transfer,EXT,PPE,setPPE,hazards,hzCt,hzCh,tryIgnite,CANDLE,pourGas,QUAL,setQuality,takeBottle,dropHand:()=>{if(HAND){camera.remove(HAND.obj);HAND=null}},pourFX,flameTest,snuff,BURN,HOT,use,bagetle,hotKoy,hand:()=>HAND,burnerToggle,selectCont,pause:v=>renderer.setAnimationLoop(v?null:tick),step:(n,dt=1/60)=>{for(let i=0;i<n;i++)tick(last+dt*1000)},cam,camGo,V3,FX,PFX,CB,CHB,addChem,emptyCont,STN,ssao,bloom,toneFX,look:(p,t)=>{anim=false;cam.p.set(...p);const d=V3(...t).sub(cam.p);cam.yaw=Math.atan2(-d.x,-d.z);cam.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));MODE='focus'}};if(location.search.includes('gir')){$('intro').remove();started=true}}
}
