// Sanal kimya laboratuvarı — ana program
// Çalıştırmak için: npm install, ardından npm run dev
import * as THREE from 'three';
import './style.css';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { D, CH, KAT0, XI } from './data.js';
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
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1a2124);
const camera=new THREE.PerspectiveCamera(62,1,.05,150);camera.rotation.order='YXZ';scene.add(camera);
// ---- son işlem efektleri: ortam gölgesi (SSAO), parlama (bloom), renk düzeltme
const FX={on:true};
const rt=new THREE.WebGLRenderTarget(innerWidth*DPR,innerHeight*DPR,{type:THREE.HalfFloatType,samples:4});
const composer=new EffectComposer(renderer,rt);composer.setPixelRatio(DPR);composer.addPass(new RenderPass(scene,camera));
const ssao=new SSAOPass(scene,camera,innerWidth,innerHeight);ssao.kernelRadius=3;ssao.minDistance=.0008;ssao.maxDistance=.03;composer.addPass(ssao);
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
const glass=sh(new THREE.MeshPhysicalMaterial({color:0xeaf6fb,roughness:.02,metalness:0,transmission:1,thickness:.04,ior:1.5,specularIntensity:1,clearcoat:.6,envMapIntensity:1.4,side:THREE.DoubleSide,depthWrite:false,attenuationColor:new THREE.Color(0xd8f0f4),attenuationDistance:2}));
const glassT=sh(new THREE.MeshPhysicalMaterial({color:0xdcf0f6,roughness:.04,metalness:0,transmission:.92,thickness:.12,ior:1.5,specularIntensity:1,clearcoat:.6,envMapIntensity:1.4,side:THREE.DoubleSide,depthWrite:false,attenuationColor:new THREE.Color(0xc8e8ee),attenuationDistance:1}));
const amber=sh(new THREE.MeshPhysicalMaterial({color:0x8a4a12,roughness:.08,clearcoat:1,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}));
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
function mesh(geo,m){const o=new THREE.Mesh(geo,m);const tr=m.transparent||m.transmission>0;o.castShadow=!tr;o.receiveShadow=true;o.renderOrder=(m===glass||m===glassT||m===amber||m===plastic)?3:(tr?1:0);return o}
const L=(p,m,s=40)=>mesh(new THREE.LatheGeometry(p.map(q=>V2(q[0],q[1])),s),m);
const cylG=(rt,rb,h,s=28)=>new THREE.CylinderGeometry(rt,rb,h,s);
const cylBG=(r,h,s=24)=>{const g=new THREE.CylinderGeometry(r,r,h,s);g.translate(0,h/2,0);return g};
const box=(x,y,z,m)=>mesh(new THREE.BoxGeometry(x,y,z),m);
const sph=(r,m,s=16)=>mesh(new THREE.SphereGeometry(r,s,Math.max(8,s*.7|0)),m);
function at(g,o,x=0,y=0,z=0){o.position.set(x,y,z);g.add(o);return o}
function rod(a,b,r,m){const d=b.clone().sub(a),o=mesh(cylG(r,r,d.length(),12),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return o}
const tubeC=(pts,r,m,s=40)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V3(...p))),s,r,10),m);
function interp(p,y){for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];if(b[1]>a[1]&&y>=a[1]&&y<=b[1])return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}return y<p[0][1]?p[0][0]:p[p.length-1][0]}
function fillG(p,y0,y1,ins=.012){const ys=[y0];p.forEach(q=>{if(q[1]>y0&&q[1]<y1)ys.push(q[1])});ys.push(y1);const pts=[V2(0,y0)];ys.forEach(y=>pts.push(V2(Math.max(.002,interp(p,y)-ins),y)));pts.push(V2(0,y1));return new THREE.LatheGeometry(pts,36)}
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
{const _l=B.liebig;B.liebig=o=>{const g=_l(o);const w=g.userData.water;w.material.dispose();w.material=jackM;w.renderOrder=2;return g}}
{const _c=B.ceper;B.ceper=o=>{o=o||{};const g=_c(o);const fm=g.children.map(c=>c.material).find(m=>m&&m.emissive&&m.emissive.getHex()===0xff4a10);
 const led=at(g,sph(.02,MS({color:0x2a2a2a,emissive:0xff2a00,emissiveIntensity:0}),10),.06,.15,.475);const pv=grp();pv.position.set(-.04,.12,.475);g.add(pv);const kn=at(pv,mesh(cylG(.032,.032,.035,16),white));kn.rotation.x=Math.PI/2;at(pv,box(.008,.03,.012,dark),0,.016,.02);
 let L0=null;if(o.light){L0=new THREE.PointLight(0xff6a2a,0,3.2,2);L0.position.set(0,.32,0);g.add(L0)}
 g.userData.glow=on=>{if(fm)fm.emissiveIntensity=on?1:0;led.material.emissiveIntensity=on?2.5:0;pv.rotation.z=on?-1.4:0;if(L0)L0.intensity=on?1.8:0};return g}}
{const _k=B.karistirici;B.karistirici=o=>{const g=_k(o);const g0=g.userData.glow;const led=at(g,sph(.018,MS({color:0x2a2a2a,emissive:0xff2a00,emissiveIntensity:0}),10),0,.09,.375);g.userData.glow=on=>{g0(on);led.material.emissiveIntensity=on?2.5:0};return g}}
{const _b=B.buret;B.buret=o=>{const g=_b(o);const hd=g.children.find(c=>c.material===blue);if(hd){hd.rotation.x=Math.PI/2;g.userData.handle=hd}return g}}
B.musluk=()=>{const g=grp();at(g,mesh(cylG(.07,.08,.03,20),chrome),0,.015,0);at(g,mesh(cylBG(.03,.5,14),chrome));g.add(tubeC([[0,.48,0],[0,.6,0],[0,.62,-.06],[0,.56,-.15],[0,.5,-.16]],.022,chrome,16));
 const pv=grp();pv.position.set(0,.64,0);g.add(pv);at(pv,mesh(cylG(.026,.026,.06,12),chrome));at(pv,box(.22,.028,.04,redM),.1,.03,0);g.userData.set=on=>pv.rotation.y=on?-Math.PI/2:0;return g};
B.gider=()=>{const g=grp();at(g,L([[0,0],[.1,0],[.11,.13],[.095,.13],[.085,.02],[0,.02]],steel,24));const d=mesh(new THREE.CircleGeometry(.035,12),blackM);d.rotation.x=-Math.PI/2;at(g,d,0,.022,0);return g};
function hose(G,pts,id){const c=new THREE.CatmullRomCurve3(pts),o=mesh(new THREE.TubeGeometry(c,48,.025,10),hoseClr),i=mesh(new THREE.TubeGeometry(c,48,.017,8),flowM);o.userData.id=id;i.userData.id=id;i.visible=false;o.castShadow=false;G.add(o,i);return i}
const tagNew=(n0,fix)=>{for(let i=n0;i<scene.children.length;i++){const o=scene.children[i];if(!o.isLight&&!o.userData.floor)o.userData.fix=o.userData.fix||fix}};


function infoOf(id){if(!id)return null;if(id.startsWith&&id.startsWith('chem:')){const c=CHB[id.slice(5)];return c?{ad:c.ad,amac:c.ac,dikkat:c.hz?'Tehlikeli madde: eldiven ve gözlük kullan.':''}:null}if(byId[id])return byId[id];const x=XI[id];return x?{ad:x[0],amac:x[1],dikkat:x[2]||''}:null}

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
 const ex=L([[0,0],[.6,0],[.62,.2],[.62,4.2],[.45,4.7],[.18,4.9],[.18,5.3],[0,5.3]],redM,32);ex.position.set(9,2.2,29.1);room.add(ex);ex.userData.fix='yangin';boxAt(.9,.35,.5,blackM,9.2,7.7,29.1,room,false);
 room.add(tubeC([[9.3,7.4,29],[9.9,6.6,28.9],[9.9,3.5,28.9],[9.6,2.8,28.9]],.09,blackM));boxAt(1.4,.3,.6,steel,9,2,29.4,room,false);
 const aid=ctex(128,128,(x,w,h)=>{x.fillStyle='#1d8a4e';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(48,22,32,84);x.fillRect(22,48,84,32)});
 boxAt(3.2,3.2,1,sh(MS({map:aid,roughness:.5})),-9,15,29.45,room,false).userData.fix='ilkyardim';
 // tabureler
 [[-12,9.4],[-6,9.6],[6,9.4],[12,9.6]].forEach(([x,z])=>{const s=L([[0,0],[1.5,0],[1.6,.15],[1.5,.5],[0,.55]],blackM,32);s.position.set(x,7,z);s.userData.fix='tabure';room.add(s);const p=mesh(cylG(.2,.2,6.8,12),chrome);p.position.set(x,3.6,z);room.add(p);
  const b=mesh(new THREE.TorusGeometry(1.2,.08,8,32),chrome);b.rotation.x=Math.PI/2;b.position.set(x,2.2,z);room.add(b);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;room.add(rod(V3(x,6.6,z),V3(x+Math.cos(a)*1.6,.05,z+Math.sin(a)*1.6),.1,chrome))}});
 // periyodik tablo
 const PT='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
 const pp=Z=>Z===1?[1,1]:Z===2?[1,18]:Z<=4?[2,Z-2]:Z<=10?[2,Z+8]:Z<=12?[3,Z-10]:Z<=18?[3,Z]:Z<=36?[4,Z-18]:Z<=54?[5,Z-36]:Z<=56?[6,Z-54]:Z===57?[6,3]:Z<=71?[9,Z-54]:Z<=86?[6,Z-68]:Z<=88?[7,Z-86]:Z===89?[7,3]:Z<=103?[10,Z-86]:[7,Z-100];
 const ptT=ctex(2048,1240,(x,w,h)=>{x.fillStyle='#fbfaf6';x.fillRect(0,0,w,h);x.fillStyle='#1d2a33';x.font='800 64px Manrope, sans-serif';x.fillText('PERİYODİK TABLO',64,96);const cw=104,ch=104,ox=36,oy=140;
  PT.forEach((s,i)=>{const Z=i+1,[r,g]=pp(Z);const X=ox+(g-1)*cw*1.03+20,Y=oy+(r-1)*ch*1.02+(r>=9?24:0);x.fillStyle=Z===1?'#eceff1':r>=9?'#a6dccb':g<=2?'#f5a7a2':g>=13&&g<=17?'#f4d98a':g===18?'#d4b9ef':'#a9c7ef';
   x.fillRect(X,Y,cw,ch);x.strokeStyle='#ffffff';x.lineWidth=4;x.strokeRect(X,Y,cw,ch);x.fillStyle='#1d2a33';x.font='600 22px Manrope, sans-serif';x.fillText(Z,X+8,Y+26);x.font='800 46px Manrope, sans-serif';x.fillText(s,X+12,Y+82)})});
 const pt=mesh(new THREE.PlaneGeometry(15,9.1),sh(MS({map:ptT,roughness:.6})));pt.position.set(-39.85,16.8,19);pt.rotation.y=Math.PI/2;pt.castShadow=false;pt.userData.fix='ptablo';room.add(pt);boxAt(.2,9.5,15.4,blackM,-39.95,16.8,19,room,false);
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
 boxAt(.3,21,16,cabM,x0+.15,10.5,cz,G);boxAt(5.6,21,.4,cabM,cx,10.5,z0+.2,G);boxAt(5.6,21,.4,cabM,cx,10.5,z1-.2,G);boxAt(5.8,.5,16.2,cabM,cx,20.75,cz,G);boxAt(5.6,1,16,toeM,cx,.5,cz,G);
 const inner=M({color:0xf4f5f3,roughness:.6});boxAt(.1,19.5,15.2,inner,x0+.32,11,cz,G,false);
 const SY=[2.2,6,9.8,13.6,17.4];SY.forEach(y=>boxAt(5.1,.22,15.2,inner,cx+.1,y,cz,G));
 CH.forEach((ch,i)=>{const sI=Math.floor(i/7),j=i%7;const b=bottle(ch);b.position.set(-37.2,SY[4-sI]+.11,z0+1.4+j*2.2);b.rotation.y=Math.PI/2;scene.add(b);PICK.push(b)});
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
 PbI2:['PbI₂','parlak sarı',0xffd21a],PbCrO4:['PbCrO₄','sarı',0xffc414],PbSO4:['PbSO₄','beyaz',0xf2f2ef],PbOH2:['Pb(OH)₂','beyaz',0xefefea],CuOH2:['Cu(OH)₂','açık mavi',0x6fa8dc],FeOH3:['Fe(OH)₃','kızıl kahve',0x8a3d14]};
const CONTS=[],CB={};let ACTC=null;
const pileM={w:M({color:0xf4f2ec,roughness:.75}),zn:M({color:0x8d9397,metalness:.8,roughness:.35}),mg:M({color:0xd8dcdf,metalness:.9,roughness:.25}),cu:M({color:0x2a7fd4,roughness:.2}),mn:M({color:0x2a0833,roughness:.3,metalness:.2})};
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
 const ct={id,name,kind,pid:df.pid,small:!!df.small,g,p,y0,ins,rim,hFor,max:vs[N],r0:interp(p,y0+.03)-ins,tot:{},sol:{},solg:{},aq:0,org:0,T:22,log:[],st:null,d:{a:y0,o:y0,q:y0},m:{aq,og,pq,aM,oM,qM,pile,bubs,stm},cloud:0,bub:0,stT:0,parts:[]};
 ct.st=compute(ct);CONTS.push(ct);CB[id]=ct;return ct}

function compute(ct){const V=ct.aq/1000,x={...ct.tot},o={pH:null,ppt:{},CO2:0,H2:0,neut:0,naoh:0,mg:0,zn:0,cplx:0,pile:[],obs:[],pptMol:0,dry:ct.aq<=.0001};
 if(o.dry){for(const k in ct.sol)if(ct.solg[k]>1e-6)o.pile.push([k,ct.solg[k]]);o.col=new THREE.Color(1,1,1);o.op=0;o.ocol=new THREE.Color(.95,.97,1);o.oop=.3;return o}
 for(const k in ct.sol){const ch=CHB[k],m=ct.sol[k];for(const s in ch.c)x[s]=(x[s]||0)+ch.c[s]*m;if(k==='naohk')o.naoh=m}
 let H=x.H||0,OH=x.OH||0,q;const n=Math.min(H,OH);H-=n;OH-=n;o.neut=n;
 q=Math.min(x.HCO3||0,H);H-=q;const HCO3=(x.HCO3||0)-q;o.CO2+=q;
 q=Math.min(x.CaCO3||0,H/2);H-=2*q;const CaCO3=(x.CaCO3||0)-q;o.CO2+=q;
 q=Math.min(x.Mg||0,H/2);H-=2*q;const Mg=(x.Mg||0)-q;o.H2+=q;o.mg=q;
 q=Math.min(x.Zn||0,H/2);H-=2*q;const Zn=(x.Zn||0)-q;o.H2+=q;o.zn=q;
 let OHp=Math.max(0,OH-(x.HA||0)),used=0;const take=(k,a)=>{if(a>1e-12){o.ppt[k]=(o.ppt[k]||0)+a;o.pptMol+=a}};
 q=Math.min(x.BA||0,OHp);OHp-=q;used+=q;const BA=(x.BA||0)-q;
 let Fe=x.Fe||0;q=Math.min(Fe,OHp/3);Fe-=q;OHp-=3*q;used+=3*q;take('FeOH3',q);
 let Cu=x.Cu||0,NH3=x.NH3||0;q=Math.min(Cu,OHp/2);Cu-=q;OHp-=2*q;used+=2*q;let cuOH=q;
 if(NH3>0&&Cu+cuOH>0){const Ct=Cu+cuOH;if(NH3>=4*Ct){o.cplx=Ct;NH3-=4*Ct;used-=2*cuOH;OHp+=2*cuOH;cuOH=0;Cu=0}else{q=Math.min(Cu,NH3/2);Cu-=q;NH3-=2*q;cuOH+=q}}
 take('CuOH2',cuOH);
 let Ag=x.Ag||0,I=x.I||0,Cl=x.Cl||0,Cr=x.CrO4||0,SO4=x.SO4||0,Pb=x.Pb||0,Ba=x.Ba||0;
 q=Math.min(Ag,I);Ag-=q;I-=q;take('AgI',q);q=Math.min(Ag,Cl);Ag-=q;Cl-=q;take('AgCl',q);q=Math.min(Ag/2,Cr);Ag-=2*q;Cr-=q;take('Ag2CrO4',q);q=Math.min(Ag/2,OHp/2);Ag-=2*q;OHp-=2*q;used+=2*q;take('Ag2O',q);
 q=Math.min(Pb,I/2);Pb-=q;I-=2*q;take('PbI2',q);q=Math.min(Pb,Cr);Pb-=q;Cr-=q;take('PbCrO4',q);q=Math.min(Ba,SO4);Ba-=q;SO4-=q;take('BaSO4',q);
 q=Math.min(Pb,SO4);Pb-=q;SO4-=q;take('PbSO4',q);q=Math.min(Ba,Cr);Ba-=q;Cr-=q;take('BaCrO4',q);q=Math.min(Pb,OHp/2);Pb-=q;OHp-=2*q;used+=2*q;take('PbOH2',q);
 const Cs=(OH-H-used)/V,CN=NH3/V,CHA=(x.HA||0)/V,CBb=HCO3/V;let lo=-15,hi=1.5;
 for(let i=0;i<64;i++){const m=(lo+hi)/2,h=10**m,F=h+Cs+CN*h/(h+5.6e-10)+CBb*(h*h-2.1e-17)/(h*h+4.5e-7*h+2.1e-17)-1e-14/h-CHA*1.8e-5/(1.8e-5+h);if(F>0)hi=m;else lo=m}
 const pH=-(lo+hi)/2;o.pH=pH;
 const A=[0,0,0],ab=(T,c,arr=A)=>{if(c>0)for(let i=0;i<3;i++)arr[i]+=-Math.log(T[i])*c};
 ab([.94,.975,1],1);ab([.45,.78,.97],Cu/V/.1);ab([.1,.3,.95],o.cplx/V/.02);ab([.98,.72,.2],Fe/V/.1);ab([.62,.12,.65],(x.MnO4||0)/V/.002);ab([1,.9,.1],Cr/V/.05);
 const I2=x.I2||0,I2o=ct.org>0?I2*.95:0,I2a=I2-I2o;if((x.starch||0)>0&&I2a>1e-9){ab([.12,.12,.35],Math.min(5,I2a/V/.0004));o.obs.push(['Nişasta + iyot: lacivert',0x1a1f4d])}else ab([.9,.6,.25],I2a/V/.005);
 const ind=k=>(x[k]||0)*.05/ct.aq/.002,fb=(a,b)=>clamp((pH-a)/(b-a),0,1);
 ab([1,.45,.75],ind('php')*fb(8.2,10));ab([.95,.25,.25],ind('mo')*(1-fb(3.1,4.4)));ab([1,.75,.2],ind('mo')*fb(3.1,4.4));ab([1,.95,.3],ind('btb')*(1-fb(6,7.6)));ab([.2,.45,.95],ind('btb')*fb(6,7.6));
 o.col=new THREE.Color(Math.exp(-A[0]),Math.exp(-A[1]),Math.exp(-A[2]));o.op=clamp(.24+.62*(1-(o.col.r+o.col.g+o.col.b)/3),.24,.9);
 const Ao=[0,0,0];ab([.96,.98,1],1,Ao);if(ct.org>0)ab([.75,.35,.85],I2o/(ct.org/1000)/.005,Ao);o.ocol=new THREE.Color(Math.exp(-Ao[0]),Math.exp(-Ao[1]),Math.exp(-Ao[2]));o.oop=clamp(.25+.6*(1-(o.ocol.r+o.ocol.g+o.ocol.b)/3),.25,.88);
 if(o.pptMol>0){const c=new THREE.Color(0,0,0);for(const k in o.ppt){const cc=new THREE.Color(PP[k][2]);c.r+=cc.r*o.ppt[k];c.g+=cc.g*o.ppt[k];c.b+=cc.b*o.ppt[k];o.obs.push([PP[k][0]+' ↓ '+PP[k][1],PP[k][2]])}c.multiplyScalar(1/o.pptMol);o.pcol=c}
 if(CaCO3>1e-9)o.pile.push(['caco3',CaCO3*100.09]);if(Zn>1e-9)o.pile.push(['zn',Zn*65.38]);if(Mg>1e-9)o.pile.push(['mg',Mg*24.31]);if(BA>1e-9)o.pile.push(['benzoik',BA*122.12]);
 if(o.CO2>0)o.obs.push(['CO₂ gazı',0xffffff]);if(o.H2>0)o.obs.push(['H₂ gazı',0xffffff]);if(o.cplx>0)o.obs.push(['[Cu(NH₃)₄]²⁺ lacivert',0x1a3fb0]);if(ct.org>0)o.obs.push(['İki faz: organik üstte',0xeef6ff]);
 return o}

function mix(ct,fn,label,col,srcT=22){const p=compute(ct),m0=ct.aq+ct.org;fn();const m1=ct.aq+ct.org;if(m1>0&&m1>m0)ct.T=(ct.T*m0+srcT*(m1-m0))/m1;
 let spill=false;if(m1>ct.max){const f=ct.max/m1;ct.aq*=f;ct.org*=f;for(const k in ct.tot)ct.tot[k]*=f;spill=true}
 const o=compute(ct);const mass=ct.aq+ct.org;
 if(mass>0){const dQ=57100*Math.max(0,o.neut-p.neut)+44500*Math.max(0,o.naoh-p.naoh)+462000*Math.max(0,o.mg-p.mg)+153000*Math.max(0,o.zn-p.zn);ct.T=Math.min(100,ct.T+dQ/(4.18*mass))}
 const dg=Math.max(0,o.CO2-p.CO2)+Math.max(0,o.H2-p.H2);if(dg>0)ct.bub=Math.min(70,ct.bub+dg*60000+6);
 const dp=o.pptMol-p.pptMol;if(dp>1e-9&&ct.aq>0)ct.cloud=Math.min(1,ct.cloud+dp/(ct.aq/1000)*90+.3);
 ct.st=o;ct.log.unshift(label);ct.log=ct.log.slice(0,6);if(col!=null){ct.m.stm.material.color.setHex(col);ct.m.stT=1}
 buildPile(ct);if(spill)toast(`${ct.name} taştı`);const ob=o.obs.filter(a=>!p.obs.some(b=>b[0]===a[0]));if(ob.length)toast(ob.map(a=>a[0]).join(' · '));card();return o}
function addChem(ct,ch,amt){if(!(amt>0))return;
 const o=mix(ct,()=>{if(ch.unit==='g'){ct.sol[ch.id]=(ct.sol[ch.id]||0)+amt/ch.M;ct.solg[ch.id]=(ct.solg[ch.id]||0)+amt}
  else{const vol=ch.unit==='damla'?amt*.05:amt;if(ch.id==='siklo')ct.org+=vol;else ct.aq+=vol;const per=ch.unit==='damla'?amt:amt/1000;for(const k in ch.c)ct.tot[k]=(ct.tot[k]||0)+ch.c[k]*(ch.unit==='damla'||ch.id==='nisasta'||ch.id==='etanol'?amt:per)}},
  `${fmt(amt,amt<1?2:1)} ${ch.unit} ${ch.ad}`,ch.unit==='g'?null:ch.col);
 if(ch.unit==='g'&&!o.dry&&['naclk','cuso4k','naohk','nahco3','kmno4k'].includes(ch.id))dropParts(ct,ch)}
const INSOL=['caco3','zn','mg','benzoik'];
function transfer(src,dst,ml){const tot=src.aq+src.org,hasS=Object.values(src.solg).some(v=>v>1e-6);if(tot<=0&&!hasS){toast('Kap boş');return}
 const f=tot>0?Math.min(1,ml/tot):1,aq=src.aq*f,org=src.org*f,col=src.st.col.getHex();
 mix(dst,()=>{dst.aq+=aq;dst.org+=org;for(const k in src.tot){const v=src.tot[k]*f;dst.tot[k]=(dst.tot[k]||0)+v;src.tot[k]-=v}
  for(const k in src.sol){const ff=INSOL.includes(k)?(f>.999?1:0):f;if(!ff)continue;const m=src.sol[k]*ff,g=src.solg[k]*ff;dst.sol[k]=(dst.sol[k]||0)+m;dst.solg[k]=(dst.solg[k]||0)+g;src.sol[k]-=m;src.solg[k]-=g}},
  `${fmt(aq+org)} mL ← ${src.name}`,col,src.T);
 src.aq-=aq;src.org-=org;src.st=compute(src);buildPile(src)}

function emptyCont(ct){ct.tot={};ct.sol={};ct.solg={};ct.aq=0;ct.org=0;ct.T=22;ct.log=[];ct.cloud=0;ct.bub=0;ct.st=compute(ct);buildPile(ct);sinkG.userData.water.visible=true;sinkT=1.6;card()}
let sinkT=0;
function buildPile(ct){const P=ct.m.pile;while(P.children.length){const c=P.children[0];c.geometry.dispose();P.remove(c)}
 ct.st.pile.forEach(([k,gm])=>{const n=k==='mg'?clamp(Math.ceil(gm/.06),1,8):clamp(Math.round(gm*5),2,30),r=ct.r0*.8,mt=k==='zn'?pileM.zn:k==='mg'?pileM.mg:k==='cuso4k'?pileM.cu:k==='kmno4k'?pileM.mn:pileM.w,s=ct.small?.5:1;
  for(let i=0;i<n;i++){const a=Math.random()*6.28,rr=Math.sqrt(Math.random())*r;let m;
   if(k==='mg'){m=mesh(new THREE.BoxGeometry(.22*s,.006,.035*s),mt);m.rotation.set(Math.random(),Math.random()*3,Math.random()*.3)}
   else if(k==='zn')m=mesh(new THREE.DodecahedronGeometry(.028*s),mt);
   else if(k==='naohk'){m=mesh(new THREE.SphereGeometry(.03*s,10,6),mt);m.scale.y=.45}
   else{m=mesh(new THREE.BoxGeometry(.025*s,.02*s,.025*s),mt);m.rotation.set(Math.random(),Math.random(),0)}
   m.position.set(Math.cos(a)*rr,ct.y0+.012+(1-rr/r)*.03*Math.min(3,gm),Math.sin(a)*rr);m.castShadow=false;P.add(m)}})}
function dropParts(ct,ch){for(let i=0;i<10;i++){const m=mesh(new THREE.BoxGeometry(.02,.02,.02),ch.id==='cuso4k'?pileM.cu:ch.id==='kmno4k'?pileM.mn:pileM.w);const a=Math.random()*6.28,r=Math.random()*ct.r0*.6;m.position.set(Math.cos(a)*r,ct.rim+.1,Math.sin(a)*r);m.userData.t=-i*.05;m.castShadow=false;ct.g.add(m);ct.parts.push(m)}}
function contUpdate(ct,dt){const s=ct.st,d=ct.d,m=ct.m,k=1-Math.exp(-dt*3.5);
 ct.T+=(22-ct.T)*(1-Math.exp(-dt/140));ct.cloud*=Math.exp(-dt/7);ct.bub*=Math.exp(-dt/(ct.st.mg>0?2.5:5));
 const yA=ct.hFor(ct.aq),yO=ct.hFor(ct.aq+ct.org),yQ=Math.min(ct.hFor(s.pptMol*4000),ct.y0+(yA-ct.y0)*.6);
 const up=(key,tg,mesh,a,b,ins)=>{if(Math.abs(d[key]-tg)<.0006&&mesh.userData.ok)return;d[key]+=(tg-d[key])*k;if(Math.abs(d[key]-tg)<.0006)d[key]=tg;mesh.userData.ok=1;mesh.geometry.dispose();const lo=a(),hi=b();mesh.visible=hi-lo>.003;mesh.geometry=fillG(ct.p,lo,Math.max(hi,lo+.002),ins)};
 up('a',yA,m.aq,()=>ct.y0,()=>d.a,ct.ins);up('o',yO,m.og,()=>d.a,()=>d.o,ct.ins);up('q',s.pptMol>0?yQ:ct.y0,m.pq,()=>ct.y0,()=>d.q,ct.ins+.003);
 const c=s.col.clone();let op=s.op;if(s.pcol&&ct.cloud>.01){c.lerp(s.pcol,ct.cloud*.85);op=op+(.92-op)*ct.cloud}m.aM.color.copy(c);m.aM.opacity=op;m.oM.color.copy(s.ocol);m.oM.opacity=s.oop;if(s.pcol)m.qM.color.copy(s.pcol);
 m.bubs.forEach(b=>{if(ct.bub>.5&&ct.aq>0){b.visible=true;b.userData.t+=dt*(.8+ct.bub/40);if(b.userData.t>1){b.userData.t=0;const a=Math.random()*6.28,r=Math.random()*ct.r0*.7;b.userData.x=Math.cos(a)*r;b.userData.z=Math.sin(a)*r}
  b.position.set(b.userData.x||0,ct.y0+.02+b.userData.t*(d.a-ct.y0-.02),b.userData.z||0)}else b.visible=false});
 if(m.stT>0){m.stT-=dt;m.stm.visible=m.stT>0;m.stm.position.y=d.a;m.stm.scale.y=Math.max(.01,ct.rim+.9-d.a)}
 for(let i=ct.parts.length-1;i>=0;i--){const pp=ct.parts[i];pp.userData.t+=dt;const t=pp.userData.t;if(t<0)continue;const yb=ct.y0+.02;pp.position.y=Math.max(yb,ct.rim+.1-t*2.2);if(pp.position.y<=yb)pp.scale.setScalar(Math.max(.01,1-(t-(ct.rim+.1-yb)/2.2)/1.6));
  if(t>3){pp.geometry.dispose();ct.g.remove(pp);ct.parts.splice(i,1)}}}

// çalışma alanı kapları
mkCont('A','Beher A','b250',-14.6,9,3.4);mkCont('B','Beher B','b250',-13.2,9,3.4);mkCont('C','Beher 1 L','b1000',-11.4,9,3.2);mkCont('D','Erlenmayer','erl',-9.4,9,3.4);
{const r=new THREE.Group();r.position.set(-6.8,9,3.4);scene.add(r);boxAt(3.4,.1,.9,wood,0,1.05,0,r);boxAt(3.4,.1,.9,wood,0,.05,0,r);boxAt(.1,1.1,.9,wood,-1.65,.55,0,r);boxAt(.1,1.1,.9,wood,1.65,.55,0,r);
 [1,2,3,4].forEach(i=>mkCont('T'+i,'Tüp '+i,'tup',-6.8-1.2+(i-1)*.8,9.06,3.4))}
{TG=scene;const pi=put('piset',-4.3,9,3.6);const sp=put('spatul',-4.2,9,4.6);sp.rotation.y=.5;const bg=put('baget',-3.2,9,4.2);bg.rotation.z=Math.PI/2;bg.position.y=9.02;TG=null}
const selRing=mesh(new THREE.TorusGeometry(1,.035,8,48),sh(new THREE.MeshBasicMaterial({color:0xff4f8f})));selRing.rotation.x=Math.PI/2;selRing.visible=false;selRing.userData.noPick=1;scene.add(selRing);
function selectCont(id){ACTC=CB[id];const ct=ACTC;if(!ct)return;selRing.scale.setScalar(ct.p.reduce((a,q)=>Math.max(a,q[0]),0)+.08);card()}


// ================= VİTRİN =================
{const n0=scene.children.length;const x0=34.2,x1=40,z0=-18,z1=18,cx=(x0+x1)/2;bench(x0,x1,z0,z1);
 boxAt(.2,14,36,M({color:0x22303a,roughness:.7}),x1-.1,16,0,scene,false);boxAt(5.8,14,.3,whiteP,cx,16,z0+.15);boxAt(5.8,14,.3,whiteP,cx,16,z1-.15);boxAt(6,.6,36.4,blackM,cx,23.2,0);
 const led=sh(new THREE.MeshBasicMaterial({color:0xfff8ee}));const ly=[12.6,16.1,19.6];ly.forEach(y=>{boxAt(5.4,.15,35.4,whiteP,cx,y,0,scene,false)});
 [22.8,16.0+3.4,16.0-.1].forEach(y=>{const l=mesh(new THREE.BoxGeometry(.15,.08,35),led);l.position.set(x0+.5,y,0);scene.add(l)});
 const pl=new THREE.PointLight(0xfff4e6,.5,30,1.2);pl.position.set(36,20,0);scene.add(pl);
 const fg=mesh(new THREE.PlaneGeometry(36,14),paneM);fg.rotation.y=-Math.PI/2;fg.position.set(x0+.1,16,0);fg.userData.noPick=1;scene.add(fg);[-9,0,9].forEach(z=>boxAt(.2,14,.2,chrome,x0+.1,16,z*2,scene,false));
 tagNew(n0,'mdolap');
 const SZ=D.map(d=>{const g=make(d.id),s=new THREE.Box3().setFromObject(g).getSize(V3());dispose(g);return[d,Math.max(s.x,s.y,s.z)]}).sort((a,b)=>a[1]-b[1]);
 const rows=[19.7,16.2,12.7,9.02];SZ.forEach(([d,mx],i)=>{const r=Math.floor(i/11),j=i%11,g=make(d.id),b=new THREE.Box3().setFromObject(g),c=b.getCenter(V3());
  const h=new THREE.Group();h.add(g);g.position.set(-c.x,-b.min.y,-c.z);h.scale.setScalar(Math.min(S14,3.2/mx));h.rotation.y=-Math.PI/2;h.position.set(cx-.2,rows[r],z0+1.6+j*3.28);h.userData.vit=d.id;scene.add(h);PICK.push(h)});
 OB.push([x0,x1,z0,z1])}

// ---- boş deney masası
{const n0=scene.children.length,x=25,z=16,W=14,Dd=7.2;boxAt(W,.6,Dd,epoxyM,x,8.7,z);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>boxAt(.5,8.4,.5,steel,x+a*(W/2-.6),4.2,z+b*(Dd/2-.6)));
 boxAt(W-1.2,.3,Dd-1.2,whiteP,x,2.2,z);boxAt(W-1.2,.3,.3,steel,x,7.9,z-Dd/2+.6);boxAt(W-1.2,.3,.3,steel,x,7.9,z+Dd/2-.6);tagNew(n0,'masa');OB.push([x-W/2,x+W/2,z-Dd/2,z+Dd/2])}
// ================= DENEY İSTASYONLARI =================
const ST_POS={titr:[9,9,3.2,0],basit:[-25,9,-26.2,0],frak:[21,9,-26.4,0],ekstr:[-12,9,-26.4,0],krist:[0,9,-3.4,Math.PI]};
const STN={};let ACT=null;
const L2W=(G,a)=>G.localToWorld(V3(a[0],a[1],a[2]));
function camLocal(G,p,t){camGo(L2W(G,p),L2W(G,t))}
function camObj(G,obj,d){G.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(obj),c=bb.getCenter(V3());const f=V3(0,0,1).applyQuaternion(G.quaternion);camGo(c.clone().add(f.multiplyScalar(d)).add(V3(0,d*.35,0)),c)}
const live=G=>ACT&&ACT.kind==='st'&&STN[ACT.ref]&&STN[ACT.ref].G===G;
const EX={
titr:{ad:'Titrasyon',ilke:'Derişimi bilinen NaOH (büret) ile HCl (erlenmayer) tepkimeye girer; dönüm noktasını fenolftaleinin pembeye dönmesi gösterir.',act:{buret:'c1'},view:{p:[.55,1.85,3.3],t:[0,1.2,.1]},
 steps:[['Büreti hazırla','Büret saf su ve NaOH ile çalkalanır, doldurulur; uçtaki hava çıkarılıp 0,00 çizgisine ayarlanır.'],['Analiti al','Pipet ve puarla 20,0 mL HCl erlenmayere alınır, 2–3 damla fenolftalein eklenir; altına beyaz kâğıt konur.'],['Titre et','Musluk bir elle açılır, diğer elle erlenmayer çalkalanır.'],['Dönüm noktası','Açık pembe renk ~30 s kalıcı olunca musluk kapatılır; hacim menisküsün altından okunur.'],['Hesapla','Ma·Va = Mb·Vb → 0,10 × 20,0 = 0,10 × Vb → Vb = 20,0 mL.']],
 ctrl:`<div class="row"><div class="ro"><span>Eklenen NaOH</span><b id="r1">0,0 mL</b></div><button class="pri" id="c1">Musluğu aç</button><button id="c2" class="on">Hızlı</button><button id="c3">Damla damla</button><button id="c4">Sıfırla</button></div><div class="msg" id="msg"></div>`,
 run(G){const sp=put('spor',-.4,0,-.2,{bare:1,h:2.4,bw:1,bd:.6,bx:.4,bz:.1});clampTo(sp,V3(0,2.1,0),V3(.4,2.1,.2),.065);at(sp,box(.5,.004,.5,white),.4,.052,.2);
  const er=put('erlen',0,.05,0,{f:.18,c:0xeaf5ff,o:.4}),bu=put('buret',0,.9,0);bu.userData.setV(0);put('beher',.95,0,.5,{r:.22,h:.5,f:.22,c:0xdcefff});
  const pp=put('pipet',-1.75,.07,.55);pp.rotation.z=-Math.PI/2;put('puar',-1.9,0,.15);put('piset',1.55,0,-.3);
  const dr=at(G,sph(.016,bu.userData.lm,10),0,.88,0);dr.userData.noPick=1;dr.visible=false;
  const S={open:false,v:0,rate:1.5,t:0},cA=new THREE.Color(0xeaf5ff),cB=new THREE.Color(0xff8cc0),cC=new THREE.Color(0xd1006f);
  function vis(){const v=S.v;let s,c,o;if(v<19.9){s=v>0?'Pembelik çalkalayınca kayboluyor, devam et.':'';c=cA;o=.4}else if(v<20.3){s='Kalıcı açık pembe: dönüm noktası! Musluğu kapat.';c=cB;o=.6}else if(v<21.5){s='Dönüm noktası aşıldı.';c=cB.clone().lerp(cC,(v-20.3)/1.2);o=.7}else{s='Fazla baz eklendi, sıfırla.';c=cC;o=.75}
   er.userData.liq.material.color.copy(c);er.userData.liq.material.opacity=o;bu.userData.setV(v);setLevel(er,.18+v/40*.1);if(live(G)){$('r1').textContent=fmt(v)+' mL';$('msg').textContent=s}}
  function tap(o){S.open=o;dr.visible=o;if(bu.userData.handle)bu.userData.handle.rotation.x=o?0:Math.PI/2;if(live(G))$('c1').textContent=o?'Musluğu kapat':'Musluğu aç'}
  return{bind(){$('c1').onclick=()=>tap(!S.open&&S.v<50);$('c2').onclick=()=>{S.rate=1.5;$('c2').classList.add('on');$('c3').classList.remove('on')};$('c3').onclick=()=>{S.rate=.12;$('c3').classList.add('on');$('c2').classList.remove('on')};
    $('c4').onclick=()=>{tap(false);S.v=0;vis()};tap(S.open);vis()},
   go(i){if(i===0)camObj(G,bu,3.2);if(i===1||i===3)camObj(G,er,3.2)},
   update(dt){if(!S.open)return;S.v=Math.min(50,S.v+S.rate*dt);S.t+=dt*(S.rate>1?4:2);dr.position.y=.88-(S.t%1)*.6;vis();if(S.v>=50)tap(false)}}}},
basit:{ad:'Basit destilasyon',ilke:'Kaynama noktaları çok farklı bileşenler ayrılır. Burada tuzlu sudan saf su elde edilir; tuz balonda kalır.',act:{ceper:'c1',musluk:'c2'},view:{p:[0,2.1,4.4],t:[0,1.25,0]},
 steps:[['Düzeneği kur','Balon en fazla yarısına kadar doldurulur, kaynama taşı eklenir; balon cepere oturtulur ve kıskaçla spora bağlanır.'],['Termometre','Hazne başlığın yan kolu hizasında olmalı; buharın sıcaklığı okunur.'],['Soğutma suyu','Su soğutucuya alttan girer, üstten çıkar; ısıtmadan önce açılır.'],['Isıt','Termometre kaynama noktasında (~100 °C) sabitlenir.'],['Topla','Yoğunlaşan su toplama kabına damlar. Balon asla kuruya kadar kaynatılmaz.']],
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
  const msgs=['Kahverengi: iyot suda çözünmüş.','İki faz üst üste; iyot henüz sulu fazda.','Çalkalama iyodu organik faza taşır.','Üst faz mor: iyot siklohekzana geçti.','Alt faz behere akıyor.'];
  const self={bind(){$('c1').onclick=()=>{if(S.s>=0)self.go(S.s)};if(S.s>=0)$('msg').textContent=msgs[S.s]},
   go(i){S.s=i;S.t=0;if(live(G))$('msg').textContent=msgs[i];fu.userData.stopper.visible=i===2||i===3;if(i!==4){setLevel(bk,.012);stream.visible=false}},
   update(dt){S.t+=dt;const s=S.s,t=S.t;pv.rotation.z=0;
    if(s<0)layers([]);else if(s===0)layers([[.31,.31+.29*Math.min(1,t/1.5),brown,.7]]);else if(s===1)layers([[.31,.6,brown,.7],[.6,.6+.25*Math.min(1,t/1.5),clear,.35]]);
    else if(s===2){const k=Math.min(1,t/3);pv.rotation.z=t<3?Math.sin(t*9)*.45*(1-k*.5):0;layers(k<.15?[[.31,.6,brown,.7],[.6,.85,clear,.35]]:[[.31,.85,mix,.75]])}
    else if(s===3){const k=Math.min(1,t/2.5);layers([[.31,.6,mix.clone().lerp(pale,k),.7-.25*k],[.6,.85,mix.clone().lerp(purple,k),.75]])}
    else if(s===4){const d=Math.min(1,t/4),b=.6-(.6-.31)*d;layers([[.31,b,pale,.45],[b,b+.25,purple,.75]]);const lv=.012+d*.14;setLevel(bk,lv);stream.visible=d<1;stream.position.y=lv;stream.scale.y=.76-lv}}};return self}},
krist:{ad:'Yeniden kristallendirme',ilke:'Katı sıcak çözücüde çok, soğukta az çözünür. Çözünmeyen safsızlıklar sıcak süzmede, çözünenler soğuk çözeltide kalır. Örnek: ham benzoik asit, su.',act:{},view:{p:[0,2.1,4.8],t:[0,.55,0]},
 steps:[['Sıcakta çöz','Ham benzoik asit en az miktarda kaynar suda ısıtılarak çözülür.'],['Sıcak süzme','Çözünmeyen koyu safsızlıklar katlı süzgeç kâğıdında kalır.'],['Soğut','Önce oda sıcaklığında yavaşça, sonra buz banyosunda: kristaller oluşur.'],['Vakumla süz','Kristaller Büchner hunisinde toplanır, soğuk suyla yıkanır.'],['Kurut','Kristaller saat camında kurutulur; saflık erime noktasıyla (~122 °C) kontrol edilir.']],
 ctrl:`<div class="msg" id="msg">Adımlarla ilerle; kamera ilgili kısma gider.</div>`,
 run(G){const xs=[-2.2,-1.1,0,1.1,2.2];const ka=put('karistirici',xs[0],0,0),ea=put('erlen',xs[0],.19,0,{f:.08,c:0xf2ecd8,o:.5});const ba=make('balik');ba.position.y=.015;ea.add(ba);
  const rnd=(n,f)=>Array.from({length:n},(_,i)=>f(i));const pa=new THREE.Group();ea.add(pa);rnd(18,i=>{const a=i*2.4,r=.05+(i%5)*.05;const m=at(pa,box(.045,.03,.04,solid),Math.cos(a)*r,.03,Math.sin(a)*r);m.rotation.y=i});
  const ia=new THREE.Group();ea.add(ia);rnd(5,i=>{const a=i*1.3+.4;at(ia,box(.03,.025,.03,imp),Math.cos(a)*.2,.03,Math.sin(a)*.2)});
  const eb=put('erlen',xs[1],0,0,{f:.012,c:0xf2ecd8,o:.45}),hu=put('huni',xs[1],.72,0,{paper:1});const ip=new THREE.Group();ip.position.set(xs[1],.72,0);G.add(ip);rnd(5,i=>{const a=i*1.3;at(ip,box(.025,.02,.025,imp),Math.cos(a)*.06,.38,Math.sin(a)*.06)});ip.userData.id='huni';ip.visible=false;
  const cb=new THREE.Group();eb.add(cb);rnd(28,i=>{const a=i*2.3,r=(i%6)*.05;const m=at(cb,box(.012,.012,.09,cryst),Math.cos(a)*r,.03+(i%3)*.02,Math.sin(a)*r);m.rotation.set(i,i*1.7,i*.3)});
  put('kristalizuvar',xs[2],0,0,{ice:1,r:.62});const nu=put('nuce',xs[3],0,0,{f:.013}),bu=put('buchner',xs[3],.95,0);
  const hp=V3(xs[3]+.32,.92,0),ho=tubeC([hp,V3(hp.x+.2,.9,-.2),V3(hp.x+.3,.4,-1.2),V3(hp.x+.3,.9,-1.9)],.02,hoseM);ho.userData.id='vakum';G.add(ho);
  const cu=new THREE.Group();cu.position.y=.285;bu.add(cu);rnd(34,i=>{const a=i*2.4,r=(i%7)*.022;const m=at(cu,box(.03,.012,.02,cryst),Math.cos(a)*r,(i%3)*.006,Math.sin(a)*r);m.rotation.y=i});
  const sc=put('saat',xs[4],0,0),cw=new THREE.Group();cw.position.y=.02;sc.add(cw);rnd(24,i=>{const a=i*2.4,r=(i%6)*.035;const m=at(cw,box(.03,.012,.02,cryst),Math.cos(a)*r,.004+r*r*.6,Math.sin(a)*r);m.rotation.y=i});
  const sp=put('spatul',xs[4]+.15,0,.5);sp.rotation.y=.4;
  const T=[{a:.25,p:0,h:1,b:.012,ip:0,c:0,f:1,cr:0,bu:0,nu:.013,w:0},{a:.03,p:0,h:1,b:.25,ip:1,c:0,f:1,cr:0,bu:0,nu:.013,w:0},{a:.03,p:0,h:0,b:.25,ip:1,c:1,f:0,cr:1,bu:0,nu:.013,w:0},{a:.03,p:0,h:0,b:.012,ip:1,c:1,f:0,cr:0,bu:1,nu:.22,w:0},{a:.03,p:0,h:0,b:.012,ip:1,c:1,f:0,cr:0,bu:0,nu:.22,w:1}];
  const S={a:.08,p:1,b:.012,c:0,cr:0,bu:0,nu:.013,w:0},st={a:.08,p:1,h:0,b:.012,ip:0,c:0,f:1,cr:0,bu:0,nu:.013,w:0},sv=e=>Math.max(.001,e);
  const msgs=['Katı çözünüyor; koyu parçalar çözünmüyor.','Berrak sıcak çözelti süzüldü, safsızlık kâğıtta.','Çözünürlük azaldıkça iğne kristaller oluşuyor.','Kristaller hunide, ana çözelti nuçe erleninde.','Kuru, saf kristaller saat camında.'];let cur=-1;
  return{bind(){if(cur>=0)$('msg').textContent=msgs[cur]},go(i){cur=i;Object.assign(st,T[i]);if(live(G))$('msg').textContent=msgs[i];ka.userData.glow(!!st.h);hu.visible=!!st.f;ip.visible=!!st.ip&&!!st.f;ia.visible=!st.ip;camLocal(G,[xs[i]+.5,1.5,2.3],[xs[i],.5,0])},
   update(dt){if(st.h)ba.rotation.y+=dt*14;const k=Math.min(1,dt*1.3);['a','p','b','c','cr','bu','nu','w'].forEach(n=>S[n]+=(st[n]-S[n])*k);pa.scale.setScalar(sv(S.p));setLevel(ea,.012+S.a);setLevel(eb,S.b);eb.position.x=xs[1]+(xs[2]-xs[1])*S.c;eb.position.y=.012*S.c;
    cb.scale.setScalar(sv(S.cr));cu.scale.setScalar(sv(S.bu));setLevel(nu,S.nu);cw.scale.setScalar(sv(S.w))}}}}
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
 const S={heat:0,water:0,T:20,D:0,rD:0,F:100,fr:[],tmin:null,tmax:null,pts:[[0,20]],msg:'',t:0};let lastShow=0;
 const bp=()=>frac?(S.D<44?78+S.D*.05:S.D<52?80.2+(S.D-44)*2.47:100):100;
 function chart(){const w=300,h=110,px=v=>10+v/70*280,py=T=>h-16-(T-20)/90*(h-26);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Sıcaklık ve toplanan hacim"><line x1="10" y1="${py(78)}" x2="290" y2="${py(78)}" stroke="#fff" opacity=".2"/><line x1="10" y1="${py(100)}" x2="290" y2="${py(100)}" stroke="#fff" opacity=".2"/><text x="290" y="${py(78)+13}" font-size="11" text-anchor="end" fill="#a9b8b6">78 °C</text><text x="290" y="${py(100)-4}" font-size="11" text-anchor="end" fill="#a9b8b6">100 °C</text><polyline fill="none" stroke="#ff4f8f" stroke-width="2.5" points="${S.pts.map(([d,T])=>px(d).toFixed(1)+','+py(T).toFixed(1)).join(' ')}"/><text x="10" y="${h-2}" font-size="11" fill="#a9b8b6">toplanan mL →</text></svg>`}
 function show(){if(!live(G))return;$('r1').textContent=fmt(S.T,0)+' °C';$('r2').textContent=fmt(S.D)+' mL';$('r3').textContent=fmt(Math.max(0,S.F),0)+' mL';$('msg').textContent=S.msg;
  if(frac){$('ch').innerHTML=chart();$('frs').innerHTML=S.fr.map((f,i)=>`<div>${i+1}. kap: ${fmt(f.v)} mL, ${f.a}–${f.b} °C</div>`).join('')+`<div><b>${S.fr.length+1}. kap:</b> ${fmt(S.rD)} mL${S.tmin!=null?`, ${Math.round(S.tmin)}–${Math.round(S.tmax)} °C`:''}</div>`}}
 function setHeat(v){S.heat=v;ce.userData.glow(v);hI.visible=!!v;if(live(G)){$('c1').textContent=v?'Isıtıcıyı kapat':'Isıtıcıyı aç';$('c1').classList.toggle('pri',!v)}}
 function setWater(v){S.water=v;li.userData.water.visible=!!v;hIn.visible=hOut.visible=drip.visible=wI.visible=!!v;mu.userData.set(!!v);if(live(G)){$('c2').textContent='Su: '+(v?'açık':'kapalı');$('c2').classList.toggle('on',!!v)}}
 return{bind(){$('c1').onclick=()=>setHeat(!S.heat);$('c2').onclick=()=>setWater(!S.water);$('c3').onclick=()=>rebuild(frac?'frak':'basit');
   if(frac)$('c4').onclick=()=>{if(S.rD<.5)return;S.fr.push({v:S.rD,a:Math.round(S.tmin),b:Math.round(S.tmax)});S.rD=0;S.tmin=S.tmax=null;show()};setHeat(S.heat);setWater(S.water);show()},
  go(i){const w=frac?[0,1,2,0,0]:[0,0,1,2,0];if(i===0)camObj(G,bl,4);if(!frac&&i===1)camObj(G,th,2.5);if(w[i]===1)setWater(1);if(w[i]===2){setWater(1);setHeat(1)}if(i===4)camObj(G,rc,3.5)},
  update(dt){S.t+=dt;[wI,hI].forEach(sp=>{if(sp.visible){const k=sp.userData.s*(1+.14*Math.sin(S.t*5));sp.scale.set(k,k,1)}});const b=bp();if(S.heat)S.T=Math.min(b,S.T+9*dt);else S.T=Math.max(20,S.T-5*dt);const boil=S.heat&&S.T>=b-.05&&S.F>12;
   if(boil){const r=(frac?1.4:2.2)*dt;S.F-=r;if(S.water){S.D+=r;S.rD+=r;S.tmin=S.tmin==null?S.T:Math.min(S.tmin,S.T);S.tmax=S.tmax==null?S.T:Math.max(S.tmax,S.T);S.msg=frac?(S.D<44?'Etanolce zengin distilat; sıcaklık ~78 °C’de sabit.':S.D<52?'Sıcaklık yükseliyor: kabı değiştir.':'~100 °C: su toplanıyor.'):'Su buharı yoğunlaşıyor; tuz balonda kalıyor.'}else S.msg='Soğutma suyu kapalı! Buhar dışarı kaçıyor.'}
   else if(S.heat&&S.F>12)S.msg='Isınıyor…';
   if(S.F<=12&&S.heat){setHeat(0);S.msg='Balonda az sıvı kaldı; ısıtma durdu (kuruya kadar ısıtılmaz).'}
   if(frac&&S.D-S.pts[S.pts.length-1][0]>=.5)S.pts.push([S.D,S.T]);
   th.userData.setT(S.T);setLevel(bl,.02+Math.max(S.F,0)/100*.31);setLevel(rc,.013+Math.min(S.rD,90)/100*.36);vm.opacity+=((boil?.16+.05*Math.sin(S.t*6):0)-vm.opacity)*Math.min(1,dt*3);
   bub.forEach(m=>{m.visible=boil;if(!boil)return;const u=m.userData;u.ph+=dt*1.6;if(u.ph>1){u.ph=0;u.a=Math.random()*6.28;u.r=Math.random()*.17}const top=hj+.05+Math.max(S.F,0)/100*.31;m.position.set(x0+Math.cos(u.a)*u.r,hj+.06+u.ph*(top-hj-.06),Math.sin(u.a)*u.r)});
   dr.visible=boil&&S.water;if(dr.visible){const lv=(rb>.02?rb:0)+.013+Math.min(S.rD,90)/100*.36;dr.position.y=tip.y-((S.t*1.8)%1)*(tip.y-lv)}
   puff.material.opacity=boil&&!S.water?.25+.1*Math.sin(S.t*5):0;puff.position.y=tip.y+.15+((S.t*.6)%1)*.5;if(S.t-lastShow>.15){lastShow=S.t;show()}}}}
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
const VQ={on:false,id:null,ok:0,n:0};
function barSt(k){const e=EX[k],s=STN[k];$('bar').hidden=false;
 $('bar').innerHTML=`<div class="bh"><b>${e.ad}</b><div class="pg"><button class="ic" id="bp" data-k="Q" aria-label="Önceki adım">‹</button><span id="bs"></span><button class="ic" id="bx" data-k="E" aria-label="Sonraki adım">›</button></div><button class="ic" id="bc" aria-label="Kapat">✕</button></div>${e.ctrl}`;
 for(let i=1;i<=4;i++){const b=$('c'+i);if(b)b.dataset.k=i}
 const upd=()=>{const i=s.step;$('bs').textContent=i<0?`0/${e.steps.length}`:`${i+1}/${e.steps.length} · ${e.steps[i][0]}`};
 const go=i=>{s.step=clamp(i,0,e.steps.length-1);upd();s.c.go&&s.c.go(s.step)};
 $('bp').onclick=()=>go(s.step-1);$('bx').onclick=()=>go(s.step+1);$('bc').onclick=leave;upd();s.c.bind&&s.c.bind()}
function barSimple(title,extra){$('bar').hidden=false;$('bar').innerHTML=`<div class="bh"><b>${title}</b>${extra||''}<button class="ic" id="bc" aria-label="Kapat">✕</button></div>`;$('bc').onclick=leave}
function vitBar(){barSimple('Malzeme dolabı',`<span class="pg"><span id="vq">${VQ.on?'Bul: <b style="font-size:15px;color:#fff">'+byId[VQ.id].ad+'</b> · '+VQ.ok+'/'+VQ.n:'Bir malzemeye tıkla: eline alırsın'}</span></span><button id="vs" class="${VQ.on?'on':''}">${VQ.on?'Sınavı bitir':'Beni sına'}</button>`);
 $('vs').onclick=()=>{VQ.on=!VQ.on;if(VQ.on)nextVQ();vitBar()}}
function nextVQ(){let d;do d=D[Math.random()*D.length|0];while(d.id===VQ.id);VQ.id=d.id}
function openView(kind,ref){closeView();ACT={kind,ref};MODE='focus';walkT=null;hideTag();
 if(kind==='st'){barSt(ref);const v=EX[ref].view;camLocal(STN[ref].G,v.p,v.t)}
 else if(kind==='cab'){cab.open=1;barSimple('Kimyasal dolabı','<span class="pg"><span>Bir şişeye tıkla</span></span>');camGo(V3(-25.5,14.4,2),V3(-37,10.8,2))}
 else if(kind==='vit'){vitBar();camGo(V3(19,15.6,0),V3(37,14.6,0))}
 else if(kind==='work'){barSimple('Çalışma alanı','<span class="pg"><span>Kap seç, dolaptan madde ekle</span></span><button id="gc">Dolaba git</button>');$('gc').onclick=()=>openView('cab');camGo(V3(-10,13.3,9.8),V3(-10,9.6,3.3))}}
function closeView(){if(!ACT)return;if(ACT.kind==='cab')cab.open=0;if(ACT.kind==='vit')VQ.on=false;ACT=null;$('bar').hidden=true}
function leave(){closeView();MODE='walk';anim=false}
function card(){const ct=ACTC,e=$('card');if(!ct){e.hidden=true;return}e.hidden=false;const s=ct.st;
 e.innerHTML=`<h3><span>${ct.name}</span><button class="ic" id="cx" aria-label="Kapat">✕</button></h3><div class="stat" id="cs">${statT(ct)}</div>
 <div class="chips">${s.obs.map(([t,c])=>`<span class="chip"><span class="sw" style="background:#${new THREE.Color(c).getHexString()}"></span>${t}</span>`).join('')}${ct.T>=30?'<span class="chip">Isındı</span>':''}</div>${TOUCH?'<div class="row"><button id="ce">Boşalt</button></div>':''}`;
 $('cx').onclick=()=>{ACTC=null;card()};if($('ce'))$('ce').onclick=()=>emptyCont(ct)}
function statT(ct){const s=ct.st,v=ct.aq+ct.org;return `${v>0?fmt(v)+' mL':'Boş'}${s.pH!=null&&ct.aq>.5?' · pH '+fmt(s.pH,2):''} · ${fmt(ct.T,0)} °C`}
let AMT=null;
function dlgOpen(html){unlock();const e=$('amt');e.hidden=false;e.innerHTML=html;setTimeout(()=>{const i=$('av');if(i){i.focus();i.select()}},40)}
function dlgBind(go){$('amt').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>$('av').value=b.dataset.q);$('aa').onclick=go;$('an').onclick=()=>closeAmt(true);
 $('av').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();go()}else if(ev.key==='Escape')closeAmt(false)}}
const num=()=>parseFloat(String($('av').value).replace(',','.'));
function openAmt(id,tgt){const ch=CHB[id];if(!tgt)return;AMT=id;selectCont(tgt.id);const def=ch.unit==='g'?1:ch.unit==='damla'?3:10,qs=ch.unit==='g'?[.1,.5,1,5,10,50]:ch.unit==='damla'?[1,2,3,5,10,20]:[1,5,10,25,50,100];
 dlgOpen(`<h3>${ch.ad} <span class="f">→ ${tgt.name}</span></h3><div class="f">${ch.f}${ch.hz?' · <span style="color:#ff9bbb">tehlikeli</span>':''}</div><p class="dsc">${ch.ac}</p>
 <div class="inp"><input id="av" type="number" inputmode="decimal" min="0" step="any" value="${def}" aria-label="Miktar"><span>${ch.unit}</span></div>
 <div class="q">${qs.map(q=>`<button data-q="${q}">${fmt(q,q<1?1:0)}</button>`).join('')}</div><div class="row"><button class="pri" id="aa" style="flex:1">Ekle</button><button id="an">İptal</button></div>`);
 dlgBind(()=>{const v=num();if(!(v>0))return;addChem(tgt,ch,v);tilt();closeAmt(true)})}
function pourDlg(src,dst){AMT='pour';selectCont(dst.id);const tot=src.aq+src.org,r=v=>Math.round(v*10)/10;
 dlgOpen(`<h3>${src.name} <span class="f">→ ${dst.name}</span></h3><div class="f">İçinde ${fmt(tot)} mL</div>
 <div class="inp"><input id="av" type="number" inputmode="decimal" min="0" step="any" value="${r(Math.min(tot,25))}" aria-label="Dökülecek mL"><span>mL</span></div>
 <div class="q">${[5,10,25,50].map(q=>`<button data-q="${q}">${q}</button>`).join('')}<button data-q="${r(tot/2)}">Yarısı</button><button data-q="${r(tot)}">Hepsi</button></div><div class="row"><button class="pri" id="aa" style="flex:1">Dök</button><button id="an">İptal</button></div>`);
 dlgBind(()=>{const v=num();if(!(v>=0))return;transfer(src,dst,tot>0?v:1);tilt();closeAmt(true)})}
function closeAmt(re){$('amt').hidden=true;AMT=null;if(re)relock()}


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
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
const vis=o=>{while(o){if(!o.visible||o.userData.held)return false;o=o.parent}return true};
function resolve(o){let part=null,po=null;while(o){const u=o.userData;if(u.chem)return{t:'chem',id:u.chem,obj:o};if(u.cont)return{t:'cont',id:u.cont,obj:o};if(u.placed)return{t:'placed',id:u.pid,obj:o};if(u.vit)return{t:'vit',id:u.vit,obj:o};
 if(u.st)return{t:'st',id:u.st,part,obj:po||o};if(u.cab)return{t:'cab',obj:o};if(u.sink)return{t:'sink',obj:o};if(u.fix)return{t:'fix',id:u.fix,obj:o};if(u.floor)return{t:'floor'};if(u.id&&!part){part=u.id;po=o}o=o.parent}return{t:'none'}}
function pick(cx,cy){const r=cv.getBoundingClientRect();ptr.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(ptr,camera);
 for(const h of ray.intersectObjects(scene.children,true)){const o=h.object;if(o.userData.noPick||o.isSprite||o.isLine||!vis(o))continue;const R=resolve(o);R.point=h.point;R.n=h.face?h.face.normal.clone().transformDirection(o.matrixWorld):V3(0,1,0);return R}return null}
const canPlace=R=>HAND&&R&&R.t!=='floor'&&R.t!=='chem'&&R.t!=='vit'&&R.n&&R.n.y>.7;
function nameOf(R){if(!R)return'';if(canPlace(R))return'Buraya koy';if(R.t==='chem')return CHB[R.id].ad;if(R.t==='cont')return CB[R.id].name;if(R.t==='placed')return(infoOf(R.id)||{}).ad||'';if(R.t==='vit')return VQ.on?'':byId[R.id].ad;
 if(R.t==='cab')return'Kimyasal dolabı';if(R.t==='sink')return'Lavabo';if(R.t==='fix')return(infoOf(R.id)||{}).ad||'';
 if(R.t==='st')return ACT&&ACT.kind==='st'&&ACT.ref===R.id&&R.part&&infoOf(R.part)?infoOf(R.part).ad:EX[R.id].ad;return''}
function hideTag(){$('tag').style.display='none'}
const selBox=new THREE.Box3Helper(new THREE.Box3(),0xff4f8f);selBox.userData.noPick=1;selBox.visible=false;selBox.material.depthTest=false;selBox.material.transparent=true;selBox.renderOrder=10;scene.add(selBox);
let SEL=null,HAND=null,PUID=0;
const pidOf=o=>o.userData.cont?CB[o.userData.cont].pid:o.userData.pid;
function showInfo(id,obj,opt={}){SEL={id,obj,opt};selHide=opt.hand?0:7;if(obj){obj.updateMatrixWorld(true);selBox.box.setFromObject(obj);selBox.visible=true}const e=$('sel'),d=infoOf(id);if(!d){e.hidden=true;return}e.hidden=false;
 const it=opt.item||opt.hand,btn=[];if(TOUCH){if(opt.item&&!HAND)btn.push('<button class="pri" data-a="take">Eline al</button>');if(B[id])btn.push('<button data-a="ins">İncele</button>');if(it)btn.push('<button data-a="del">Dolaba koy</button>')}
 const keysl=TOUCH?'':`${B[id]?'<kbd>F</kbd> incele ':''}${it?'<kbd>R</kbd> dolaba koy':''}`;
 const chip=opt.hand?'Elinde':opt.part?'Düzenek parçası':d.kat?KAT0[d.kat]:'';
 e.innerHTML=`<h3><span>${d.ad}</span><button class="ic" id="sx" aria-label="Kapat">✕</button></h3>${chip?`<div class="chip">${chip}</div>`:''}<p>${d.amac}</p>${d.dikkat?`<p class="w">${d.dikkat}</p>`:''}${btn.length?`<div class="row">${btn.join('')}</div>`:''}${keysl?`<div class="keysl">${keysl}</div>`:''}`;
 $('sx').onclick=()=>{e.hidden=true;selBox.visible=false;SEL=null};
 e.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==='take')pickUp(obj);else if(a==='ins')inspect(id);else if(a==='del')removeItem(opt.hand?HAND&&HAND.obj:obj)})}

function toHand(o){if(o.parent)o.parent.remove(o);o.userData.held=1;o.userData.ps=o.scale.x;o.position.set(0,0,0);o.rotation.set(0,0,0);o.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(o).getSize(V3()),mx=Math.max(s.x,s.y,s.z)||1;
 o.scale.multiplyScalar(Math.min(1,1.6/mx));camera.add(o);o.position.set(1.15,-1.3,-3.1);o.rotation.set(.12,-.6,0);o.traverse(m=>{if(m.isMesh)m.castShadow=false});HAND={obj:o};selBox.visible=false;showInfo(pidOf(o),null,{hand:1});hideTag()}
function placeHand(p){const o=HAND.obj;camera.remove(o);o.userData.held=0;o.scale.setScalar(o.userData.ps);o.position.copy(p);o.rotation.set(0,cam.yaw,0);scene.add(o);o.traverse(m=>{if(m.isMesh)m.castShadow=!(m.material.transparent||m.material.transmission>0)});HAND=null;renderer.shadowMap.needsUpdate=true;
 const ct=o.userData.cont?CB[o.userData.cont]:null;showInfo(pidOf(o),o,{item:1,ct})}
function pickUp(o){if(!o)return;if(HAND){toast('Elin dolu: önce elindekini bir yere koy');return}toHand(o)}
function takeFromCab(id){if(HAND){toast('Elin dolu: önce elindekini bir yere koy');return}let o;const k=CKIND[id];
 if(k){const n=++PUID,ct=mkCont('P'+n,CDEF[k].n+' '+n,k,0,0,0);o=ct.g}else{o=make(id);o.scale.setScalar(S14);o.userData.placed='P'+(++PUID);o.userData.pid=id;PICK.push(o)}toHand(o)}
function removeItem(o){if(!o)return;if(HAND&&HAND.obj===o){camera.remove(o);HAND=null}const id=o.userData.cont;if(id&&CB[id]){const ct=CB[id];CONTS.splice(CONTS.indexOf(ct),1);delete CB[id];if(ACTC===ct){ACTC=null;card()}}
 dispose(o);$('sel').hidden=true;selBox.visible=false;SEL=null}
function focusObj(o){o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),c=b.getCenter(V3()),s=b.getSize(V3()).length(),d=Math.max(4.5,s*2.6);const dir=cam.p.clone().sub(c);dir.y=0;if(dir.lengthSq()<1e-4)dir.set(0,0,1);dir.normalize();
 MODE='focus';camGo(c.clone().add(dir.multiplyScalar(d)).add(V3(0,d*.55,0)),c)}
const TOUCH=matchMedia('(pointer:coarse)').matches;
let LOCK=false,NOLOCK=TOUCH,LOCKED1=false,AIM=null,started=false,selHide=0;
function relock(){if(NOLOCK||LOCK||INS||AMT||!started)return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{if(!LOCKED1)NOLOCK=true;updCross()})}catch(e){if(!LOCKED1)NOLOCK=true;updCross()}}
function unlock(){if(LOCK)document.exitPointerLock()}
function updCross(){$('ch').hidden=!LOCK;if(!LOCK){$('aim').hidden=true;hovBox.visible=false}}
document.addEventListener('pointerlockchange',()=>{LOCK=document.pointerLockElement===cv;if(LOCK){LOCKED1=true;hideTag()}updCross()});
document.addEventListener('pointerlockerror',()=>{if(!LOCKED1)NOLOCK=true;updCross()});
const hovBox=new THREE.Box3Helper(new THREE.Box3(),0xffffff);hovBox.userData.noPick=1;hovBox.visible=false;hovBox.material.depthTest=false;hovBox.material.transparent=true;hovBox.material.opacity=.75;hovBox.renderOrder=10;scene.add(hovBox);
function interRoots(){const a=[];scene.children.forEach(o=>{const u=o.userData;if(u.chem||u.cont||u.placed||u.vit)a.push(o);else if(u.st)o.children.forEach(c=>{if(c.userData.id)a.push(c)})});return a}
const pv2=V3(0,0,0),bbT=new THREE.Box3();
function assist(cx,cy,R){const H=HAND&&HAND.obj,pour=H&&(H.userData.bottle||H.userData.cont);
 if(R&&!['none','floor','fix'].includes(R.t)&&!(pour&&R.t!=='cont'&&canPlace(R)))return R;
 const r=cv.getBoundingClientRect();let best=null,bd=50;
 for(const o of interRoots()){if(!vis(o)||o===H)continue;if(pour&&R&&canPlace(R)&&!o.userData.cont)continue;bbT.setFromObject(o);bbT.getCenter(pv2);if(pv2.distanceTo(cam.p)>32)continue;pv2.project(camera);if(pv2.z>1)continue;
  const d=Math.hypot((pv2.x*.5+.5)*r.width+r.left-cx,(-pv2.y*.5+.5)*r.height+r.top-cy);if(d<bd){bd=d;best=o}}
 if(!best)return R;const Q=resolve(best);Q.point=R&&R.point;Q.n=R&&R.n;return Q}
function actOf(R){if(!R)return'';const H=HAND&&HAND.obj,hb=H&&H.userData.bottle,hc=H&&H.userData.cont;
 if(R.t==='cont'&&(hb||hc)&&CB[R.id]&&CB[R.id].g!==H)return hb?'Ekle':'Dök';
 if(hc&&(R.t==='chem'||(R.t==='placed'&&R.obj.userData.bottle)))return'Ekle';
 if(R.t==='sink'&&hc)return'Boşalt';if(canPlace(R))return'Koy';
 if(['chem','cont','placed','vit'].includes(R.t))return H?'':'Al';
 if(R.t==='st')return ACT&&ACT.kind==='st'&&ACT.ref===R.id?(R.part&&EX[R.id].act[R.part]?'Aç / kapat':''):'Yaklaş';
 if(R.t==='cab')return cab.open?'Kapat':'Aç';return''}
function hov(R){if(R&&R.obj&&!['floor','none','fix','cab','sink'].includes(R.t)&&!(R.t==='st'&&!R.part)){hovBox.box.setFromObject(R.obj);hovBox.visible=true}else hovBox.visible=false}
function setAim(R){const a=$('aim');hov(R);const ac=actOf(R),n=canPlace(R)?'':nameOf(R);if(!n&&!ac){a.hidden=true;return}let s='';
 if(R.t==='cont'&&CB[R.id]){const ct=CB[R.id];if(ct.aq+ct.org>0||Object.values(ct.solg).some(v=>v>0))s=statT(ct)}
 a.hidden=false;a.innerHTML=`${n}${ac?`<span class="a">${ac}</span>`:''}${s?`<span class="s">${s}</span>`:''}`}
function takeBottle(id){const o=bottle(CHB[id]);delete o.userData.chem;o.userData.bottle=id;o.userData.placed='K'+(++PUID);o.userData.pid='chem:'+id;toHand(o)}
function tilt(){if(HAND)HAND.tilt=1}
function use(R){if(!R)return;const t=R.t,H=HAND&&HAND.obj,hb=H&&H.userData.bottle,hc=H&&H.userData.cont&&CB[H.userData.cont];
 if(t==='cont'&&CB[R.id]&&(hb||hc)&&CB[R.id].g!==H){const dst=CB[R.id];if(hb)openAmt(hb,dst);else pourDlg(hc,dst);return}
 if(hc&&(t==='chem'||(t==='placed'&&R.obj.userData.bottle))){openAmt(t==='chem'?R.id:R.obj.userData.bottle,hc);return}
 if(t==='sink'&&hc){emptyCont(hc);tilt();return}
 if(canPlace(R)){placeHand(R.point);return}
 if(t==='floor'){if(!LOCK){if(MODE==='focus')leave();walkT=V3(R.point.x,16,R.point.z);anim=false}return}
 if(t==='chem'){if(H){toast('Elin dolu');return}takeBottle(R.id);return}
 if(t==='cont'||t==='placed'){if(H){toast('Elin dolu');return}if(t==='cont')selectCont(R.id);toHand(R.obj);return}
 if(t==='vit'){if(H){toast('Elin dolu');return}takeFromCab(R.id);return}
 if(t==='cab'){cab.open=cab.open?0:1;showInfo('kdolap',R.obj);return}
 if(t==='st'){const here=ACT&&ACT.kind==='st'&&ACT.ref===R.id;if(!here)openView('st',R.id);if(R.part){if(here){const a=EX[R.id].act[R.part],b=a&&$(a);if(b)b.click()}showInfo(R.part,R.obj,{part:1})}return}
 if(t==='sink'){showInfo('lavabo',R.obj);return}
 if(t==='fix'){showInfo(R.id,R.obj);return}}
function aimPick(){const r=cv.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;return assist(cx,cy,pick(cx,cy))}
let pd=null,hovT=0,lastE=null;
cv.addEventListener('pointerdown',e=>{if(LOCK){if(e.button===0&&!INS&&!AMT)use(aimPick());return}pd={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,drag:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(LOCK)return;if(pd){const dx=e.clientX-pd.lx,dy=e.clientY-pd.ly;pd.lx=e.clientX;pd.ly=e.clientY;if(!pd.drag&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>6)pd.drag=true;
  if(pd.drag){hideTag();if(INS){INS.rotation.y+=dx*.01;INS.rotation.x=clamp(INS.rotation.x+dy*.01,-1.3,1.3)}else{anim=false;cam.yaw+=dx*.0042;cam.pitch=clamp(cam.pitch+dy*.0042,-1.4,1.4)}}}else lastE=e});
cv.addEventListener('pointerup',e=>{if(LOCK)return;if(pd&&!pd.drag&&!INS&&!AMT){if(!NOLOCK&&started)relock();else use(assist(e.clientX,e.clientY,pick(e.clientX,e.clientY)))}pd=null});
cv.addEventListener('pointerleave',()=>{lastE=null;hideTag()});
document.addEventListener('mousemove',e=>{if(!LOCK||anim)return;cam.yaw-=e.movementX*.0022;cam.pitch=clamp(cam.pitch-e.movementY*.0022,-1.45,1.45)});
cv.addEventListener('wheel',e=>{e.preventDefault();const a=clamp(-e.deltaY*.02,-3,3);if(INS){iZ=clamp(iZ*(1-a*.08),.45,2.2);return}
 const f=V3(-Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),-Math.cos(cam.yaw)*Math.cos(cam.pitch));anim=false;if(MODE==='focus'){cam.p.addScaledVector(f,a*.6)}else{walkT=null;moveBy(f.x*a*1.4,f.z*a*1.4)}},{passive:false});
const keys={};addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys[e.code]=1;const barOn=!$('bar').hidden;
 if(e.code==='Escape'){if(INS)closeInspect();else if(AMT)closeAmt();else leave()}
 if(e.code==='KeyF'){if(INS){closeInspect();relock()}else{const R=AIM,id=HAND?pidOf(HAND.obj):R&&(R.t==='st'?R.part:R.t==='cont'&&CB[R.id]?CB[R.id].pid:R.t==='placed'||R.t==='vit'?R.id:null);if(id&&B[id])inspect(id)}}
 if(e.code==='KeyR'){if(HAND)removeItem(HAND.obj);else if(AIM&&(AIM.t==='placed'||AIM.t==='cont'))removeItem(AIM.obj)}
 if(/^Digit[1-4]$/.test(e.code)&&barOn){const b=$('c'+e.code.slice(5));if(b)b.click()}
 if(barOn&&e.code==='KeyQ'&&$('bp'))$('bp').click();if(barOn&&e.code==='KeyE'&&$('bx'))$('bx').click()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});


// ================= DÖNGÜ =================
const ro=new ResizeObserver(()=>{const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();iCam.aspect=w/h;iCam.updateProjectionMatrix()});ro.observe(document.body);
let tmpV=V3(0,0,0),selT=0,last=performance.now(),shT=0,clkTm=0,cardT=0;renderer.shadowMap.needsUpdate=true;
renderer.setAnimationLoop(now=>{const dt=clamp((now-last)/1000||.016,0,.05);last=now;
 let mx=0,mz=0;if(keys.KeyW||keys.ArrowUp)mz-=1;if(keys.KeyS||keys.ArrowDown)mz+=1;if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;
 if((mx||mz)&&!INS){if(MODE==='focus')leave();anim=false;walkT=null;const sp=(keys.ShiftLeft||keys.ShiftRight?34:19)*dt,s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),n=Math.hypot(mx,mz);moveBy((mx*c+mz*s)/n*sp,(-mx*s+mz*c)/n*sp)}
 if(walkT){const dx=walkT.x-cam.p.x,dz=walkT.z-cam.p.z,d=Math.hypot(dx,dz);if(d<.3)walkT=null;else{const st=Math.min(d,21*dt);if(!moveBy(dx/d*st,dz/d*st))walkT=null}}
 if(anim){const k=1-Math.exp(-dt*3.6);cam.p.lerp(GO.p,k);cam.yaw+=(GO.yaw-cam.yaw)*k;cam.pitch+=(GO.pitch-cam.pitch)*k;if(cam.p.distanceTo(GO.p)<.02&&Math.abs(GO.yaw-cam.yaw)<.002)anim=false}
 if(MODE==='walk'&&!anim)cam.p.y+=(16-cam.p.y)*(1-Math.exp(-dt*4));
 camera.position.copy(cam.p);camera.rotation.set(cam.pitch,cam.yaw,0);
 for(const k in STN)STN[k].c.update&&STN[k].c.update(dt);
 CONTS.forEach(c=>contUpdate(c,dt));flowT.offset.x-=dt*1.1;jackT.offset.y+=dt*.8;
 if(ACTC&&ACTC.g.parent&&!ACTC.g.userData.held){ACTC.g.getWorldPosition(tmpV);selRing.position.set(tmpV.x,tmpV.y+.01,tmpV.z);selRing.visible=true}else selRing.visible=false;
 selT+=dt;if(selT>.25&&SEL&&SEL.obj&&selBox.visible){selT=0;if(SEL.obj.parent&&!SEL.obj.userData.held)selBox.box.setFromObject(SEL.obj);else selBox.visible=false}
 const ca=cab.a;cab.a+=(cab.open-cab.a)*(1-Math.exp(-dt*4));cab.L.rotation.y=1.75*cab.a;cab.R.rotation.y=-1.75*cab.a;
 if(sinkT>0){sinkT-=dt;if(sinkT<=0)sinkG.userData.water.visible=false}
 if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0}
 clkTm+=dt;if(clkTm>1){clkTm=0;drawClock()}cardT+=dt;if(cardT>.6&&ACTC&&$('cs')){cardT=0;$('cs').textContent=statT(ACTC)}
 shT+=dt;if(shT>.35||Math.abs(cab.a-ca)>.002){shT=0;renderer.shadowMap.needsUpdate=true}
 hovT+=dt;if(hovT>.08&&started&&!INS){hovT=0;if(LOCK){AIM=aimPick();setAim(AIM)}else if(lastE&&!pd){const R=assist(lastE.clientX,lastE.clientY,pick(lastE.clientX,lastE.clientY));AIM=R;hov(R);const n=nameOf(R),ac=actOf(R),t=$('tag');
  if(n||ac){t.textContent=n&&!canPlace(R)?n+(ac?' · '+ac:''):ac;t.style.display='block';t.style.left=lastE.clientX+'px';t.style.top=lastE.clientY+'px';cv.style.cursor='pointer'}else{t.style.display='none';cv.style.cursor='default'}lastE=null}}
 if(HAND){if(HAND.tilt>0){HAND.tilt-=dt*1.2;HAND.obj.rotation.z=-1.3*Math.sin(Math.max(0,HAND.tilt)*Math.PI)}else HAND.obj.rotation.z=0}
 if(selHide>0){selHide-=dt;if(selHide<=0&&SEL&&!SEL.opt.hand){$('sel').hidden=true;selBox.visible=false;SEL=null}}
 if(FX.on)composer.render();else renderer.render(scene,camera);
 if(INS){INS.rotation.y+=pd?0:dt*.25;INS.children[0].userData.anim&&INS.children[0].userData.anim(now/1000);const d=1.25/Math.tan(17.5*Math.PI/180)/Math.min(1,iCam.aspect)*iZ;iCam.position.set(0,.45,d);iCam.lookAt(0,.25,0);
  renderer.autoClear=false;renderer.clearDepth();renderer.render(dimS,dimC);renderer.clearDepth();renderer.render(iScene,iCam);renderer.autoClear=true}});

camera.position.copy(cam.p);
$('lp').textContent=TOUCH?'Sürükle: bak · dokun: kullan':'W A S D: yürü · fare: bak · sol tık: kullan';$('enter').disabled=false;
$('enter').onclick=()=>{$('intro').remove();started=true;camGo(V3(0,16,21),V3(0,13,0));relock()};
// geliştirme kolaylığı: adres sonuna ?gir yazılırsa giriş ekranı atlanır; konsolda window.lab ile kamera yönetilir
if(import.meta.env.DEV){window.lab={cam,camGo,V3,FX,ssao,bloom,toneFX,look:(p,t)=>{anim=false;cam.p.set(...p);const d=V3(...t).sub(cam.p);cam.yaw=Math.atan2(-d.x,-d.z);cam.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));MODE='focus'}};if(location.search.includes('gir')){$('intro').remove();started=true}}
}
