import SCORE from './notes.json';
import {STATIONS,art} from './radio.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
const $=s=>document.querySelector(s),J=id=>JSON.parse(document.getElementById(id).textContent);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=.30,CY=.14,FACE=Math.atan2(.40,-.90);   // glass radius, glass centre height, direction the plaque faces
const AX=Math.sin(FACE),AZ=Math.cos(FACE);
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const PARTS={};let ren,scene,cam,ctl,globe,flakes,need=true,H,N,LT;
const U={dark:{value:0},house:{value:0},t:{value:0},cam:{value:new THREE.Vector3()}};let dark=0,darkTo=0;

// ---------- the house and the snow on the ground
async function model(){
  // one-file page: the scene is inside the page; installable app: it sits in files next to it
  const inside=document.getElementById('model'),file=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r},F=window.SCENE;
  const m=inside?J('model'):await(await file(F.meta)).json(),packed=inside?new Blob([b64(m.d)]):await(await file(F.mesh)).blob(),D=new Uint8Array(await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  inside?.remove();N=m.N;LT=m.L;H=new Uint16Array(D.slice(m.hm).buffer);
  const get=([o,w,n,c])=>{const L=n*c,r=new Float64Array(L);for(let k=0;k<c;k++){let a=0;for(let i=0;i<n;i++){const q=k*n+i;let z=0,f=1;for(let b=0;b<w;b++){z+=D[o+b*L+q]*f;f*=256}a+=z%2?-(z+1)/2:z/2;r[i*c+k]=a}}return r};
  const tex=await Promise.all(m.t.map(async(s,i)=>{const im=new Image();im.src=inside?'data:image/jpeg;base64,'+s:F.pictures[i];await im.decode();const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;if(i===1||i===4)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;t.anisotropy=8;return t}));
  const lin=new Float32Array(1024).map((_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
  for(const h of m.H){const g=new THREE.BufferGeometry(),p=get(h.p),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/65535*h.s+h.lo[i%3];g.setAttribute('position',new THREE.BufferAttribute(P,3));
    const d=get(h.i),I=new Uint32Array(d.length);let mx=-1;for(let i=0;i<d.length;i++){I[i]=mx+1-d[i];if(I[i]>mx)mx=I[i]}g.setIndex(new THREE.BufferAttribute(I,1));
    if(h.u){const u=get(h.u),U=new Float32Array(u.length);for(let i=0;i<u.length;i++)U[i]=u[i]/65535*h.us+h.ul[i%2];g.setAttribute('uv',new THREE.BufferAttribute(U,2))}
    if(h.c){const c=get(h.c),C=new Float32Array(c.length);for(let i=0;i<c.length;i++)C[i]=lin[c[i]];g.setAttribute('color',new THREE.BufferAttribute(C,3))}
    const q=get(h.n),A=new Float32Array(q.length);for(let i=0;i<q.length;i++)A[i]=q[i]/63;g.setAttribute('night',new THREE.BufferAttribute(A,4));
    const room=['room','inside'].includes(h.k)||h.k==='door'&&(h.m===5||h.m===1&&h.p[2]<4000&&0),house=new THREE.Mesh(g,h.k==='pane'?candy(tex[5]):nightly(new THREE.MeshBasicMaterial({map:h.u?tex[[0,0,1,2,3,4][h.m]]:null,vertexColors:!!h.c,side:2,toneMapped:false}),room));(PARTS[h.k]??=[]).push(house);globe.add(house)}
  if(LT.room)hang();
}
// the light for the dark is worked out ahead of time and stored with the model: rgb = light that falls there, a = what glows by itself
const V3=a=>`vec3(${a.map(v=>v.toFixed(5))})`,paneGL=()=>`
float bx(vec2 p,vec4 r){vec2 a=smoothstep(r.xy-.0007,r.xy+.0007,p)*(1.-smoothstep(r.zw-.0007,r.zw+.0007,p));return a.x*a.y;}
float pane(vec3 P){float w=0.;vec2 q;float d;${LT.walls.map(k=>`d=dot(P,${V3(k.z)});if(d>${k.d[0].toFixed(5)}&&d<${k.d[1].toFixed(5)}){q=vec2(dot(P,${V3(k.x)})-(${k.o.toFixed(5)}),P.y);${k.r.map(r=>`w=max(w,bx(q,vec4(${r.map(v=>v.toFixed(5))})));`).join('')}}`).join('')}return w;}`;
// Windows of clear candy. From outside, with no light in the house, they look the way the dark windows always did;
// with the lights on inside, the light shines through them.
function candy(map){return new THREE.ShaderMaterial({side:2,transparent:true,uniforms:{map:{value:map},dark:U.dark,house:U.house,t:U.t},
  vertexShader:`attribute vec3 color;varying vec2 q;varying vec3 e,p,v,w;void main(){q=uv;e=color;p=position;vec4 W=modelMatrix*vec4(position,1.);w=W.xyz;v=cameraPosition-W.xyz;gl_Position=projectionMatrix*viewMatrix*W;}`,
  fragmentShader:`uniform sampler2D map;uniform float dark,house,t;varying vec2 q;varying vec3 e,p,v,w;
float h3(vec3 a){return fract(sin(dot(a,vec3(127.1,311.7,74.7)))*43758.5453);}
float ns(vec3 a){vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 V=normalize(v),N=normalize(cross(dFdx(w),dFdy(w)));if(dot(N,V)<0.)N=-N;float a=ns(p*170.),b=ns(p*420.+9.);N=normalize(N+(vec3(a,ns(p*170.+31.),ns(p*170.+67.))-.5)*.42+(b-.5)*.10);
  float edge=e.x,bub=smoothstep(.80,.86,ns(p*1500.))*.5,thick=.62*(1.-edge)+.38*a;vec3 syrup=mix(vec3(1.,.66,.25),vec3(.86,.30,.045),thick);
  float f=pow(1.-max(dot(N,V),0.),3.),s=pow(max(dot(reflect(-V,N),normalize(vec3(-.35,.75,-.55))),0.),90.)+.6*pow(max(dot(reflect(-V,N),normalize(vec3(.6,.6,.5))),0.),60.);vec3 c;float A;
  if(gl_FrontFacing){vec3 now=texture2D(map,q).rgb;now*=mix(vec3(1.),vec3(.10,.13,.22),dark);vec3 lit=syrup*(.80+.34*b)*mix(.86,1.12,dark)+bub*.25;c=mix(now,lit,house);A=mix(1.,.84,house);c+=(s*.42+f*.10)*vec3(1.,.97,.92)*(1.-.82*dark);}
  else{vec3 day=syrup*(.62+.40*b)+bub*.12,nite=syrup*(.035+.05*house);c=mix(day,nite,dark)+s*.20*house+f*.05;A=mix(.70,.90,dark);}
  gl_FragColor=vec4(c,A);
  #include <colorspace_fragment>
}`})}
function nightly(m,room){m.onBeforeCompile=s=>{s.uniforms.dark=U.dark;s.uniforms.t=U.t;s.uniforms.house=U.house;m.customProgramCacheKey=()=>'n'+!!room;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 night;varying vec4 vN;varying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvN=night;vO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vN;varying vec3 vO;uniform float dark,house;uniform float t;'+paneGL()).replace('#include <opaque_fragment>',`
    if(dark>.001){vec3 day=outgoingLight;vec3 L=vN.rgb*vN.rgb*2.2+vec3(.02,.025,.04);${room?'':'float wm=max(0.,min((L.r-.395*L.b)/.913,(L.g-.553*L.b)/.438));L=max(L-wm*vec3(1.,.56,.22)*(1.-house),vec3(.01,.013,.022));'}vec3 n=day*L;float lum=dot(day,vec3(.3,.59,.11));float glow=.93+.07*sin(t*1.7+vO.x*9.)*sin(t*2.3+vO.z*7.);
      float w=pane(vO)*(1.-smoothstep(.09,.20,lum));n+=w*glow*mix(vec3(1.,.44,.10),vec3(1.,.70,.30),smoothstep(.0,.05,lum));
      float mm=smoothstep(.44,.55,vN.a),sat=max(day.r,max(day.g,day.b));sat=(sat-min(day.r,min(day.g,day.b)))/max(sat,.001);float pc=smoothstep(.04,.38,vN.a)*(1.-mm)*smoothstep(.12,.45,sat);float pulse=.8+.2*sin(t*1.3+floor(vO.x*50.)*1.7+floor(vO.z*50.)*2.3);
      n+=day*(mm*1.35*pulse+pc*.95*pulse);
      outgoingLight=mix(day,n,dark);}${room?'outgoingLight*=mix(mix(vec3(.17,.14,.10),vec3(.05,.045,.05),dark),vec3(1.),house);':''}
    #include <opaque_fragment>`)};return m}
const ground=(x,z)=>{const i=Math.floor((x+.27)/.54*N),j=Math.floor((z+.27)/.54*N);return i<0||j<0||i>=N||j>=N?.012:H[j*N+i]/65535*.3};

// ---------- a warm room for the brass and lacquer to reflect
function room(){
  const s=new THREE.Scene();s.background=new THREE.Color(0x1a0f0b);const box=(c,i,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  box(0xfff0d8,9,4*AX-3*AZ,4,4*AZ+3*AX,3.2,3.2);box(0xffd9a8,5,4*AX+4*AZ,1.5,4*AZ-4*AX,1.4,3.5);box(0xffb46a,3,-5*AX,1,-5*AZ,5,1);box(0xffe6c4,3,0,6,0,4,4);box(0x5a2413,1.2,0,-5,0,12,12);
  for(let i=0;i<14;i++){const a=i/14*6.28;box(i%3?0xffc46e:0xff5a3c,7,5*Math.cos(a),.6+Math.sin(i*2.4)*.7,5*Math.sin(a),.25,.25)}
  const g=new THREE.PMREMGenerator(ren),t=g.fromScene(s,.03).texture;g.dispose();return t}

// ---------- the stand
// Draws a line of lettering as large as its box allows, measured by its real ink so swashes can't cross the border.
function fitText(c,text,font,x0,x1,y0,y1){
  c.textAlign='left';c.textBaseline='alphabetic';c.font=font(100);
  const m=c.measureText(text),l=m.actualBoundingBoxLeft,r=m.actualBoundingBoxRight,u=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent,k=Math.min((x1-x0)/(l+r),(y1-y0)/(u+d));
  c.font=font(100*k);c.fillText(text,(x0+x1-(r-l)*k)/2,(y0+y1+(u-d)*k)/2);
}
function plaqueTextures(){
  const W=1536,HH=512,script=s=>`${s}px "Great Vibes",cursive`;
  const border=(c,w,h,q,r,line)=>{c.lineWidth=line;c.beginPath();c.roundRect(q,q,w-2*q,h-2*q,r);c.stroke()};
  const engrave=(c,w,h,ink)=>{c.strokeStyle=c.fillStyle=ink;border(c,w,h,30,56,7);border(c,w,h,48,42,3);
    // Double spaces, because this script's own word space is very narrow.
    fitText(c,'To  Yulia,',script,170,1366,72,270);fitText(c,'with  love  from  John',script,130,1406,274,446)};
  const col=canvas(W,HH,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#e9c878');g.addColorStop(.5,'#f7e2a4');g.addColorStop(1,'#d9b05a');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.globalAlpha=.05;for(let i=0;i<700;i++){c.fillStyle=i%2?'#fff':'#5a3a08';c.fillRect(0,Math.random()*h,w,1)}c.globalAlpha=1;engrave(c,w,h,'#3a1a06')});
  const bump=canvas(W,HH,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.filter='blur(2px)';engrave(c,w,h,'#000')});
  const a=new THREE.CanvasTexture(col),b=new THREE.CanvasTexture(bump);a.colorSpace=THREE.SRGBColorSpace;a.anisotropy=b.anisotropy=8;return[a,b];
}
function stand(){
  const env=scene.environment,L=(pts,mat,seg=128)=>{const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)).reverse(),seg),mat);globe.add(m);return m};
  const red=new THREE.MeshPhysicalMaterial({color:0x7d0a14,roughness:.32,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.9}),gold=new THREE.MeshStandardMaterial({color:0xe2b04e,metalness:1,roughness:.24}),green=new THREE.MeshPhysicalMaterial({color:0x0c4a28,roughness:.5,clearcoat:.5,clearcoatRoughness:.3,side:2}),berry=new THREE.MeshPhysicalMaterial({color:0xc4101c,roughness:.2,clearcoat:1});
  const curve=(a,b,c,n=10)=>Array.from({length:n+1},(_,i)=>{const t=i/n,q=1-t;return[q*q*a[0]+2*q*t*b[0]+t*t*c[0],q*q*a[1]+2*q*t*b[1]+t*t*c[1]]});
  L([[.262,.002],[.274,.006],[.2795,.002],[.281,-.006],[.276,-.012],[.262,-.012]],gold);
  L([[.05,-.006],[.286,-.010],...curve([.286,-.010],[.312,-.012],[.312,-.030]),[.306,-.036]],red);
  L(curve([.306,-.036],[.318,-.040],[.306,-.045]),gold);
  L([[.304,-.044],[.304,-.050],...curve([.304,-.050],[.300,-.095],[.318,-.128]),[.318,-.130]],red);
  L(curve([.316,-.128],[.334,-.133],[.324,-.140]),gold);
  L([[.322,-.139],...curve([.322,-.139],[.352,-.144],[.350,-.166]),[.350,-.172]],red);
  {const b=new THREE.Mesh(new THREE.CircleGeometry(.346,96),new THREE.MeshStandardMaterial({color:0x12402a,roughness:1}));b.rotation.x=Math.PI/2;b.position.y=-.1712;globe.add(b)}   // felt under the stand, seen when it is turned over
  // little gold beads
  const nb=110,bd=new THREE.InstancedMesh(new THREE.SphereGeometry(.0042,12,8),gold,nb),M=new THREE.Matrix4();for(let i=0;i<nb;i++){const a=i/nb*Math.PI*2;M.makeTranslation(.3265*Math.sin(a),-.1475,.3265*Math.cos(a));bd.setMatrixAt(i,M)}globe.add(bd);
  // holly round the foot of the glass
  const sh=new THREE.Shape(),pt=[[0,0],[.35,.16],[.26,.30],[.46,.42],[.32,.56],[.44,.72],[.2,.8],[0,1.1]];sh.moveTo(0,0);for(let i=1;i<pt.length;i++){const[a,b]=pt[i-1],[c,d]=pt[i];sh.quadraticCurveTo((a+c)/2-.09,(b+d)/2,c,d)}for(let i=pt.length-2;i>=0;i--){const[a,b]=pt[i+1],[c,d]=pt[i];sh.quadraticCurveTo(-(a+c)/2+.09,(b+d)/2,-c,d)}
  const lg=new THREE.ShapeGeometry(sh,5);lg.scale(.034,.034,.034);const lp=lg.attributes.position;for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i);lp.setZ(i,Math.abs(x)*.42-y*y*7)}lg.computeVertexNormals();
  const NC=30,lv=new THREE.InstancedMesh(lg,green,NC*4),be=new THREE.InstancedMesh(new THREE.SphereGeometry(.0068,16,12),berry,NC*3),q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(),P=new THREE.Vector3(),c=new THREE.Color();let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<NC;i++){const a=i/NC*Math.PI*2+FACE+Math.PI/NC;for(let k=0;k<4;k++){const d=a+(k-1.5)*.052;P.set(.290*Math.sin(d),-.004+.004*(k%2),.290*Math.cos(d));E.set(-Math.PI/2+.42+rnd()*.35,d+(k-1.5)*.95+(rnd()-.5)*.4+(k%2?.2:-.1),0,'YXZ');q.setFromEuler(E);const z=.85+rnd()*.35;S.set(z,z,z);M.compose(P,q,S);lv.setMatrixAt(i*4+k,M);lv.setColorAt(i*4+k,c.setHSL(.38+rnd()*.03,.7,.55+rnd()*.35))}
    for(let k=0;k<3;k++){const d=a+(k-1)*.021;P.set((.297+(k===1?.007:0))*Math.sin(d),.0045+(k===1?-.002:.001),(.297+(k===1?.007:0))*Math.cos(d));S.set(1,1,1);M.compose(P,q.identity(),S);be.setMatrixAt(i*3+k,M)}}
  globe.add(lv,be);winder(gold);
  // the plaque, bent round the stand
  const[col,bump]=plaqueTextures(),pw=.86,pg=new THREE.CylinderGeometry(.3125,.3125,.088,64,1,true,-pw/2,pw),mat=new THREE.MeshStandardMaterial({map:col,bumpMap:bump,bumpScale:2.2,metalness:.55,roughness:.36,envMapIntensity:.85});
  const pl=new THREE.Group(),front=new THREE.Mesh(pg,mat);
  // flare it slightly so it follows the curve of the stand
  const v=pg.attributes.position;for(let i=0;i<v.count;i++){const y=v.getY(i),k=1+(1-(y+.044)/.088)*.0265;v.setX(i,v.getX(i)*k);v.setZ(i,v.getZ(i)*k)}pg.computeVertexNormals();
  const back=new THREE.Mesh(new THREE.CylinderGeometry(.3105,.3185,.094,64,1,true,-pw/2-.012,pw+.024),new THREE.MeshStandardMaterial({color:0x8a5a18,metalness:1,roughness:.35}));pl.add(back,front);
  const sg=new THREE.SphereGeometry(.0034,12,8);for(const x of[-1,1])for(const y of[-1,1]){const a=x*(pw/2-.035),m=new THREE.Mesh(sg,gold),r=.3135+(y<0?.0085:.001);m.position.set(r*Math.sin(a),y*.0335,r*Math.cos(a));m.scale.setScalar(.9);pl.add(m)}
  pl.position.y=-.0855;pl.rotation.y=FACE;globe.add(pl);
}

// ---------- glass
function glass(){
  const cut=Math.acos((.002-CY)/R),g=new THREE.SphereGeometry(R,96,64,0,Math.PI*2,0,cut);
  const L=new THREE.Vector3(AX*.55-AZ*.62,.62,AZ*.55+AX*.62).normalize();
  const mk=(side,front)=>new THREE.ShaderMaterial({side,transparent:true,depthWrite:false,uniforms:{L:{value:L},F:{value:front},dark:U.dark},
    vertexShader:'varying vec3 n,v,o;void main(){vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-w.xyz);o=normalize(mat3(modelMatrix)*position);gl_Position=projectionMatrix*w;}',
    fragmentShader:`varying vec3 n,v,o;uniform vec3 L;uniform float F,dark;
    float win(vec3 r,vec3 d,vec2 s){vec3 x=normalize(cross(vec3(0,1,0),d)),y=cross(d,x);float z=dot(r,d);vec2 q=vec2(dot(r,x),dot(r,y))/max(z,.001);vec2 e=smoothstep(s,s-.035,abs(q));float b=smoothstep(.0,.028,abs(q.x))*smoothstep(.0,.028,abs(q.y));return z>0.?e.x*e.y*b:0.;}
    void main(){vec3 N=normalize(n);float c=abs(dot(N,normalize(v)));float f=pow(1.-c,3.2);
      vec3 o1=normalize(o);float w=F*(win(o1,L,vec2(.20,.26))*.42+win(o1,normalize(vec3(-L.x,.35,-L.z)),vec2(.12,.2))*.12);
      float s=F*pow(max(dot(o1,normalize(vec3(L.x,L.y+.5,L.z))),0.),260.)*.8;
      w*=1.-dark*.86;s*=1.-dark*.5;float a=mix(.05,.62,f)*(F>.5?1.:.5)*(1.-dark*.45)+w+s;vec3 col=mix(vec3(.74,.86,1.),vec3(1.,.97,.9),clamp(w*2.+s+f*.35,0.,1.));gl_FragColor=vec4(col,clamp(a-.035,0.,.9));
      #include <colorspace_fragment>
    }`});
  const b=new THREE.Mesh(g,mk(THREE.BackSide,0)),f=new THREE.Mesh(g,mk(THREE.FrontSide,1));b.renderOrder=1;f.renderOrder=9;b.position.y=f.position.y=CY;globe.add(b,f);
}

// ---------- coconut
const NF=4600,p=new Float32Array(NF*3),vel=new Float32Array(NF*3),rot=new Float32Array(NF*3),spin=new Float32Array(NF*3),size=new Float32Array(NF),on=new Uint8Array(NF),aim=new Float32Array(NF*3);
let moving=0,swirl=1,T=0;
const O=new THREE.Object3D();
function put(i){O.position.set(p[i*3],p[i*3+1],p[i*3+2]);O.rotation.set(rot[i*3],rot[i*3+1],rot[i*3+2]);O.scale.setScalar(size[i]);O.updateMatrix();flakes.setMatrixAt(i,O.matrix)}
function coconut(){
  const g=new THREE.BufferGeometry(),P=[],I=[],n=5;for(let i=0;i<=n;i++){const t=i/n*2-1,w=.105*(1-.55*t*t),y=.16*t*t,tw=.5*t;P.push(t*.5,y-w*Math.sin(tw),-w*Math.cos(tw),t*.5,y+w*Math.sin(tw),w*Math.cos(tw));if(i<n){const a=i*2;I.push(a,a+1,a+3,a,a+3,a+2)}}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
  flakes=new THREE.InstancedMesh(g,flakeMat(),NF);flakes.frustumCulled=false;const c=new THREE.Color();
  for(let i=0;i<NF;i++){size[i]=.0062+Math.random()*.0078;const k=.72+Math.random()*.28;flakes.setColorAt(i,c.setRGB(k*.985,k*.99,k))}
  calm();globe.add(flakes)}
// everything lying still on the ground
let CELL=null;const onCane=(x,z)=>{if(!CELL){CELL=new Set();for(const n of['caneX','caneY','caneZ'])for(const m of PARTS[n]??[]){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++)for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)CELL.add(Math.round(a.getX(i)/.002+u)+','+Math.round(a.getZ(i)/.002+v))}}return CELL.has(Math.round(x/.002)+','+Math.round(z/.002))};
function calm(){
  for(let i=0;i<NF;i++){const a=Math.random()*6.283,r=.255*Math.sqrt(Math.random()),x=r*Math.sin(a),z=r*Math.cos(a);let X=x,Z=z;for(let q=0;q<14&&(onCane(X,Z)||ground(X,Z)>.021&&Math.random()<.88);q++){const a=Math.random()*6.283,r=.255*Math.sqrt(Math.random());X=r*Math.sin(a);Z=r*Math.cos(a)}p.set([X,ground(X,Z)+.0012,Z],i*3);lay(i);vel[i*3]=vel[i*3+1]=vel[i*3+2]=0;put(i)}
  moving=0;om=0;flakes.instanceMatrix.needsUpdate=true}
function flakeMat(){const m=new THREE.MeshBasicMaterial({side:2,toneMapped:false});m.onBeforeCompile=s=>{s.uniforms.dark=U.dark;s.uniforms.t=U.t;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL;uniform float t;').replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 c=instanceMatrix[3].xyz;vec3 q=c-vec3(-.018,.07,.041);float d=length(q*vec3(1.,.8,1.));vec3 v3=(modelMatrix*vec4(c,1.)).xyz;transformed*=smoothstep(.025,.085,distance(v3,cameraPosition));float ph=fract(sin(dot(c,vec3(91.7,37.1,53.3)))*4371.);
    vL=vec3(.13,.17,.29)+vec3(1.,.55,.22)*.013/(d*d+.012)+vec3(.8,.9,1.)*pow(max(sin(t*2.1+ph*40.),0.),24.)*.9;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL;uniform float dark;').replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(1.),vL,dark);\n#include <opaque_fragment>')};return m}
function lay(i){rot[i*3]=(Math.random()-.5)*.7;rot[i*3+1]=Math.random()*6.283;rot[i*3+2]=(Math.random()-.5)*.5;on[i]=0}
// Shaking stirs the water, and the water carries the coconut. The whole body of water keeps turning and
// slows down over about half a minute. On top of that there is a slow roll (up in the middle, down along the
// glass) and a handful of eddies that push some flakes up while others sink. Every flake has its own sinking
// speed, its own moment to let go, and follows the turning a little faster or slower than its neighbour.
const sink=new Float32Array(NF),late=new Float32Array(NF),ride=new Float32Array(NF),rest=new Float32Array(NF),grip=new Float32Array(NF),stray=new Float32Array(NF);
const EDDY=Array.from({length:5},(_,i)=>{const a=i*2.4+.3,b=[.35,-.6,.1,.75,-.25][i],k=[13,16,20,24,18][i],n=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)],q=i*1.9,u=[-Math.sin(a),0,Math.cos(a)],v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
  return{k:n.map(c=>c*k),a:u.map((c,j)=>c*Math.cos(q)+v[j]*Math.sin(q)),w:.5+.23*i,p:i*2.1}});
let ang=0,t0=0,spin0=0,om=0;
function toss(){
  if(Math.abs(om)<.25)swirl=Math.random()<.5?-1:1;spin0=Math.abs(om);ang=0;t0=T;const m=R-.012;
  for(let i=0;i<NF;i++){const k=i*3;let x,y,z,g=0;
    do{x=(Math.random()*2-1)*m;y=(Math.random()*2-1)*m;z=(Math.random()*2-1)*m;g++}while((x*x+y*y+z*z>m*m||y+CY<ground(x,z)+.02||Math.random()>.62+.38*y/m)&&g<60);   // everywhere, a little more of it up high
    aim[k]=x;aim[k+1]=y+CY;aim[k+2]=z;sink[i]=.007+.024*Math.random()**1.8;late[i]=1.5+7*Math.random()**1.3;ride[i]=.72+.46*Math.random();rest[i]=.257*Math.sqrt(Math.random());grip[i]=.012+.03*Math.random();stray[i]=(Math.random()-.5)*3.4;
    if(!on[i]){on[i]=1;for(let a=0;a<3;a++)spin[k+a]=(Math.random()-.5)*9}vel[k]+=(Math.random()-.5)*.3;vel[k+1]+=.1+Math.random()*.3;vel[k+2]+=(Math.random()-.5)*.3}
  moving=NF}
// Before the water is mixed: the globe is being turned over, and the coconut slides and tumbles toward whatever is down.
const DOWN=new THREE.Vector3(0,-1,0),SLOSH=new THREE.Vector3();let tip=0,pour=false;
function tumble(dt){T+=dt;const drag=1-Math.exp(-dt*4.5),m=R-.008,W=EDDY.map(q=>q.w*3*T+q.p);moving=0;
  for(let i=0;i<NF;i++){const k=i*3,h=i*.618034%1;if(!on[i]){if(DOWN.y<-.72+h*.9)continue;on[i]=1;for(let a=0;a<3;a++)spin[k+a]=(Math.random()-.5)*9}   // each piece lets go at its own angle
    moving++;const x=p[k],y=p[k+1],z=p[k+2],f=.16+.30*(i*.754877%1);let ax=0,ay=0,az=0;for(let j=0;j<5;j++){const d=EDDY[j],q=Math.sin(d.k[0]*x+d.k[1]*y+d.k[2]*z+W[j]+h*3);ax+=d.a[0]*q;ay+=d.a[1]*q;az+=d.a[2]*q}
    const e=.05+.10*tip;vel[k]+=(DOWN.x*f+ax*e+SLOSH.x-vel[k])*drag;vel[k+1]+=(DOWN.y*f+ay*e+SLOSH.y-vel[k+1])*drag;vel[k+2]+=(DOWN.z*f+az*e+SLOSH.z-vel[k+2])*drag;
    let nx=x+vel[k]*dt,ny=y+vel[k+1]*dt,nz=z+vel[k+2]*dt;const g=ground(nx,nz);if(ny<g+.0013){if(g-y>.006){nx=x;nz=z;ny=Math.max(y,ground(x,z)+.0013)}else ny=g+.0013}
    const lim=m-.022*h*h,dy=ny-CY,d=Math.hypot(nx,dy,nz);if(d>lim){const c=lim/d;nx*=c;nz*=c;ny=CY+dy*c}
    p[k]=nx;p[k+1]=ny;p[k+2]=nz;for(let a=0;a<3;a++)rot[k+a]+=spin[k+a]*dt*(.2+Math.min(1,Math.hypot(vel[k],vel[k+1],vel[k+2])*4));put(i)}
  flakes.instanceMatrix.needsUpdate=true}
function step(dt){if(pour){tumble(dt);return}
  T+=dt;moving=0;const t=T-t0,up=Math.min(1,t/.8);om=swirl*(spin0+(2.5-spin0)*up)*Math.exp(-Math.max(0,t-1)/11);ang+=om*dt;
  const ca=Math.cos(ang),sa=Math.sin(ang),e=(.09*Math.exp(-t/4)+.06*Math.exp(-t/18))*up,roll=.030*Math.exp(-t/16)*up,drag=1-Math.exp(-dt*5),even=.24*Math.min(1,t/11),slow=1-Math.min(1,Math.abs(om)/2.3),heavy=.72+1.5*slow*slow,late_=t>44;
  const W=EDDY.map(q=>q.w*T+q.p);
  for(let i=0;i<NF;i++){if(!on[i])continue;const k=i*3,x=p[k],y=p[k+1],z=p[k+2],dy=y-CY,g0=ground(x,z),r=Math.hypot(x,z)+1e-5,q=(r*r+dy*dy)/(R*R);
    const low=Math.min(1,Math.max(.12,(y-g0)/.03)),w=om*ride[i]*(1-.75*q*q*q)*low;       // water drags along the glass and the ground
    const ex=x*ca-z*sa,ez=x*sa+z*ca;let ax=0,ay=0,az=0;                                    // the eddies travel round with the water
    for(let j=0;j<5;j++){const d=EDDY[j],s=Math.sin(d.k[0]*ex+d.k[1]*y+d.k[2]*ez+W[j]+stray[i]);ax+=d.a[0]*s;ay+=d.a[1]*s;az+=d.a[2]*s}
    const out=roll*1.3*dy/R*(r/R)*low+(rest[i]-r)*even;
    let wx=(ax*ca+az*sa)*e*low+x/r*out,wz=(-ax*sa+az*ca)*e*low+z/r*out,wy=ay*e*low+roll*(1-2.3*r*r/(R*R))*low-sink[i]*heavy;
    if(dy>0&&q>.3){const f=(wx*x+wy*dy+wz*z)/(q*R*R)*Math.min(1,(q-.3)*2);if(f>0){wx-=f*x;wy-=f*dy;wz-=f*z}}                // currents bend along the glass instead of pinning flakes to it
    const hold=Math.min(1,Math.max(0,1-(t-late[i])/1.6));if(hold>0){const h=hold*up,tx=aim[k]*ca+aim[k+2]*sa,tz=-aim[k]*sa+aim[k+2]*ca;wx+=((tx-x)*2.8-wx)*h;wy+=((aim[k+1]-y)*2.8+ay*e-wy)*h;wz+=((tz-z)*2.8-wz)*h}
    wx+=(DOWN.x*sink[i]*4)*tip;wy+=(DOWN.y+1)*sink[i]*4*tip;wz+=(DOWN.z*sink[i]*4)*tip;                 // while it is held over, down is another way
    vel[k]+=(wx-vel[k])*drag;vel[k+1]+=(wy-vel[k+1])*drag;vel[k+2]+=(wz-vel[k+2])*drag;
    const turn=(w+(om-w)*Math.min(1,hold*up))*dt,ct=1-turn*turn/2,vx=vel[k]*ct+vel[k+2]*turn;vel[k+2]=vel[k+2]*ct-vel[k]*turn;vel[k]=vx;   // turning with the water is a pure circle, so nothing gets flung to the glass
    let nx=x*ct+z*turn+vel[k]*dt,ny=y+vel[k+1]*dt,nz=z*ct-x*turn+vel[k+2]*dt;
    const ddy=ny-CY,d=Math.hypot(nx,ddy,nz),m=R-.008;if(d>m){const f=m/d;nx*=f;nz*=f;ny=CY+ddy*f}
    let g=ground(nx,nz);
    if(ny<g+.0012){const sp=Math.hypot(vel[k],vel[k+2])+Math.abs(w)*r;
      if(y<g0-.006){ny=y+.22*dt;vel[k+1]=.1}                                                 // caught inside something: rise out
      else if(g-y>.006){                                                                     // met a wall: slip along it
        if(y>=ground(nx,z)){nz=z;vel[k+2]*=.4}else if(y>=ground(x,nz)){nx=x;vel[k]*=.4}else{nx=x;nz=z;vel[k]*=.3;vel[k+2]*=.3}
        g=ground(nx,nz);ny=Math.max(ny,g+.0013);if(hold>0||sp>.05)vel[k+1]=Math.max(vel[k+1],.05)}
      else if(hold>0||sp>grip[i]&&!late_){ny=g+.0014;if(hold<=0)vel[k+1]=sp*.35*Math.sin(i+T*3)}  // the current still sweeps it along the ground
      else{let slid=false;if(g>.02&&i*.618%1<.86){let bx=0,bz=0,bg=g-.003;for(let c=0;c<8;c++){const a=c*.7854+i,X=nx+.011*Math.sin(a),Z=nz+.011*Math.cos(a),h=ground(X,Z);if(h<bg&&X*X+Z*Z<.065){bg=h;bx=X-nx;bz=Z-nz}}if(bx||bz){const f=Math.min(1,dt*9);nx+=bx*f;nz+=bz*f;slid=true}}   // slide off candy and roof
        g=ground(nx,nz);ny=g+.0014;if(!slid||t>45){lay(i);ny=g+.0012;vel[k]=vel[k+1]=vel[k+2]=0}}}
    if(t>46&&on[i]&&ny-ground(nx,nz)<.02){lay(i);ny=ground(nx,nz)+.0012;vel[k]=vel[k+1]=vel[k+2]=0}
    p[k]=nx;p[k+1]=ny;p[k+2]=nz;if(on[i]){moving++;const f=.12+Math.min(1,Math.hypot(vel[k],vel[k+1],vel[k+2])*4);for(let a=0;a<3;a++)rot[k+a]+=spin[k+a]*dt*f}put(i)}
  flakes.instanceMatrix.needsUpdate=true}

// ---------- shake
// Someone picks the globe up off the table, turns it upside down, gives it a good shake and sets it back.
let shakeT=-1,lifted=0,held=null;const SET=4.75,HOLD=new THREE.Vector3(0,.13,0);
function shake(){if(shakeT>=0)return;audio();hint('');need=true;if(still||flyT>=0){SND.stir();toss();return}   // from inside the globe, only the water is stirred
  SND.shake();homing=null;shakeT=0;pour=true;ctl.enabled=false;const v=cam.position.clone().sub(ctl.target),h=homeAt();const f=Math.hypot(v.x,v.z)||1;
  held={t:ctl.target.clone(),v,d:v.length(),far:Math.max(v.length(),h.d*1.34),ax:new THREE.Vector3(v.x/f,0,v.z/f),px:new THREE.Vector3(),pv:new THREE.Vector3()};held.side=new THREE.Vector3(held.ax.z,0,-held.ax.x)}
function setDown(){if(shakeT<0)return;shakeT=-1;lifted=tip=0;pour=false;DOWN.set(0,-1,0);SLOSH.set(0,0,0);globe.position.set(0,0,0);globe.quaternion.identity();cam.position.copy(held.t).add(held.v);ctl.target.copy(held.t);cam.lookAt(held.t);ctl.enabled=flyT<0;need=true}
const Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion(),V1=new THREE.Vector3();
function carry(dt){if(shakeT<0)return;const was=shakeT;shakeT+=dt;const t=shakeT;need=true;if(t>=SET+.2){setDown();return}
  const up=sm(t,.05,.85)*(1-sm(t,3.75,SET)),over=sm(t,.55,1.55)*(1-sm(t,2.95,3.95)),e=sm(t,1.35,1.6)*(1-sm(t,2.75,3.05)),w=t*20.5,s=Math.sin(w)*e,c=Math.sin(w*2+.6)*e;lifted=up;tip=over;
  Q1.setFromAxisAngle(held.ax,-Math.PI*over+s*.20+Math.sin(t*5)*.035*up);Q2.setFromAxisAngle(held.side,(.20*Math.sin(Math.PI*over)+.10*c)*up);globe.quaternion.copy(Q2).multiply(Q1);
  const b=t>SET?.004*Math.sin((t-SET)/.2*Math.PI):0;globe.position.copy(HOLD).applyQuaternion(globe.quaternion).negate().add(HOLD);globe.position.y+=.40*up+.045*c+b;globe.position.addScaledVector(held.side,.085*s);
  DOWN.set(0,-1,0).applyQuaternion(Q1.copy(globe.quaternion).invert());
  V1.copy(held.pv);held.pv.copy(globe.position).sub(held.px).divideScalar(Math.max(dt,.001));held.px.copy(globe.position);SLOSH.copy(held.pv).multiplyScalar(-.32*e).applyQuaternion(Q1);
  if(was<2.05&&t>=2.05){pour=false;toss()}
  const k=sm(t,0,.9)*(1-sm(t,3.7,SET+.15)),d=held.d+(held.far-held.d)*k;ctl.target.copy(held.t);ctl.target.y+=(MID+.27-held.t.y)*k;cam.position.copy(held.v).multiplyScalar(d/held.d).add(ctl.target);cam.lookAt(ctl.target)}

// ---------- glow and shimmer, seen when the lights are low
let halo,glit;
function glows(){
  const mk=(pos,col,size,frag,vert)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('sz',new THREE.Float32BufferAttribute(size,1));
    const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.AdditiveBlending,uniforms:{dark:U.dark,house:U.house,t:U.t,h:{value:800}},vertexShader:`attribute float sz;attribute vec3 color;varying vec3 c;varying float a;uniform float t,h,dark,house;void main(){vec4 w=modelViewMatrix*vec4(position,1.);float ph=fract(sin(dot(position,vec3(127.1,311.7,74.7)))*43758.5);${vert}gl_Position=projectionMatrix*w;gl_PointSize=min(sz*h*projectionMatrix[1][1]*.5/-w.z,220.);c=color;}`,fragmentShader:`varying vec3 c;varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);float v=0.;${frag}gl_FragColor=vec4(c*v*a,0.);}`}));m.renderOrder=6;m.frustumCulled=false;globe.add(m);return m};
  const P=[],C=[],S=[];for(const[p,c]of LT.candy){P.push(p[0],p[1]+.002,p[2]);C.push(...c.map(v=>v*.20));S.push(.062)}for(const p of LT.panes){P.push(...p);C.push(.24,.12,.036);S.push(.075)}
  halo=mk(P,C,S,'v=pow(max(1.-r,0.),2.2);','a=(sz>.07?house*(.16+.84*dark):dark)*(.85+.15*sin(t*1.3+ph*30.));w.z+=.012;');
  const Q=[],D=[],E=[];for(let i=0;i<900;i++){const a=Math.random()*6.283,r=.257*Math.sqrt(Math.random()),x=r*Math.sin(a),z=r*Math.cos(a);Q.push(x,ground(x,z)+.0018,z);const k=Math.random();D.push(...(k<.25?[1,.82,.55]:k<.4?[.7,1,.95]:[.85,.93,1]));E.push(.006+Math.random()*.010)}
  glit=mk(Q,D,E,'v=pow(max(1.-r,0.),3.)+.75*max(0.,1.-abs(q.x)*14.)*pow(max(1.-abs(q.y),0.),2.)+.75*max(0.,1.-abs(q.y)*14.)*pow(max(1.-abs(q.x),0.),2.);','a=(.10+.90*dark)*pow(max(sin(t*(.7+ph*1.5)+ph*80.),0.),9.);w.z+=.002;')}
function lights(dt){const k=still?1:Math.min(1,dt*2.4);if(Math.abs(darkTo-dark)>.002){dark+=(darkTo-dark)*k;need=true}else dark=darkTo;U.dark.value=dark;if(Math.abs(houseTo-lit)>.002){lit+=(houseTo-lit)*k;need=true}else lit=houseTo;U.house.value=lit;scene.environmentIntensity=1-.86*dark;key.intensity=1.6*(1-.93*dark);lamp.intensity=.11*dark*lit;shadow.material.opacity=(1-.25*dark)*(1-.72*lifted);shadow.scale.setScalar(1+.35*lifted);
  // in the dark the wood turns softer and catches the warm light coming out of the globe
  for(const[m,e,r]of woods){m.envMapIntensity=e*(1-.62*dark);m.roughness=r+(.9-r)*dark;if(m.clearcoat)m.clearcoat=.3-.27*dark}pool.material.opacity=.9*dark*(wrapped?0:1)*(1-.45*lifted)}
// two switches: the lights in the room around the globe, and the lights in the little house
let lit=0,houseTo=0,own=false;function house(v,mine){houseTo=v?1:0;if(mine)own=true;$('#lamp').textContent=v?'House lights off':'House lights on';$('#lamp').setAttribute('aria-pressed',!!v);need=true}
function dim(v){if(!own)house(v||inT>0);darkTo=v?1:0;document.body.classList.toggle('dark',!!v);$('#dim').textContent=v?'Room lights on':'Dim the room';$('#dim').setAttribute('aria-pressed',!!v);need=true}

// ---------- the gift box
let box,openT=-1,wrapped=true;const BW=.378,B0=-.1725,BH=.655,HW=.105;
function gift(){
  box=new THREE.Group();scene.add(box);box.rotation.y=FACE+.42;
  const star=(c,x,y,r,rot)=>{c.save();c.translate(x,y);c.rotate(rot);c.lineCap='round';for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);for(const f of[.45,.7]){c.moveTo(0,-r*f);c.lineTo(r*.22,-r*(f+.2));c.moveTo(0,-r*f);c.lineTo(-r*.22,-r*(f+.2))}c.stroke()}c.restore()};
  const paper=new THREE.CanvasTexture(canvas(1024,1024,(c,w)=>{c.fillStyle='#0f5a38';c.fillRect(0,0,w,w);const D=(x,y,f)=>{for(const a of[-w,0,w])for(const b of[-w,0,w])f(x+a,y+b)};for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=(i+.5+(j%2)*.5)*w/4,y=(j+.5)*w/4,big=(i+j)%2;c.strokeStyle='#f0cf86';c.lineWidth=big?7:5;D(x,y,(X,Y)=>star(c,X,Y,big?82:50,i*.4+j));c.fillStyle='#f0cf86';D(x+w/8,y+w/10,(X,Y)=>{c.beginPath();c.arc(X,Y,8,0,7);c.fill()});c.fillStyle='#fff8ea';D(x-w/9,y+w/8,(X,Y)=>{c.beginPath();c.arc(X,Y,5,0,7);c.fill()})}}));paper.colorSpace=THREE.SRGBColorSpace;paper.wrapS=paper.wrapT=THREE.RepeatWrapping;paper.anisotropy=8;
  const out=new THREE.MeshPhysicalMaterial({map:paper,roughness:.42,clearcoat:.55,clearcoatRoughness:.25,transparent:true}),inn=new THREE.MeshStandardMaterial({color:0xf4e6cc,roughness:.9,transparent:true}),rib=new THREE.MeshPhysicalMaterial({color:0xb30d1c,roughness:.34,sheen:1,sheenColor:new THREE.Color(0xff8a7a),sheenRoughness:.35,clearcoat:.3,side:2,transparent:true});
  box.mats=[out,inn,rib];const th=.006,slab=(w,h,d)=>{const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;for(let f=0;f<6;f++){const a=f<2?d:w,b=f===2||f===3?d:h;for(let i=0;i<4;i++){const k=f*4+i;u.setXY(k,u.getX(k)*a*1.75,u.getY(k)*b*1.75)}}return g};
  box.walls=[];for(let i=0;i<4;i++){const piv=new THREE.Group();piv.rotation.y=i*Math.PI/2;const h=new THREE.Group();h.position.set(0,B0,BW-th/2);piv.add(h);
    const w=new THREE.Mesh(slab(BW*2-(i%2?th*2:0),BH,th),[out,out,out,out,out,inn]);w.position.y=BH/2;const r=new THREE.Mesh(new THREE.BoxGeometry(HW*.72,BH,.0024),rib);r.position.set(0,BH/2,th/2+.0012);h.add(w,r);box.add(piv);box.walls.push(h)}
  const lid=box.lid=new THREE.Group();lid.position.y=B0+BH;box.add(lid);const LW=BW+.012,LH=.105;
  const top=new THREE.Mesh(slab(LW*2,th,LW*2),out);top.position.y=th/2;lid.add(top);for(let i=0;i<4;i++){const q=new THREE.Group();q.rotation.y=i*Math.PI/2;const s=new THREE.Mesh(slab(LW*2,LH,th),[out,out,out,out,out,inn]);s.position.set(0,-LH/2+th,LW-th/2);const r=new THREE.Mesh(new THREE.BoxGeometry(HW*.72,LH,.0024),rib);r.position.set(0,-LH/2+th,LW+.0012);q.add(s,r);lid.add(q)}
  for(const a of[0,1]){const r=new THREE.Mesh(new THREE.BoxGeometry(HW*.72,.0024,LW*2),rib);r.position.y=th+.0014+a*.0005;r.rotation.y=a*Math.PI/2;lid.add(r)}
  // the bow: flat ribbon bent round loops
  const band=(f,wd,n=40)=>{const P=[],I=[];for(let i=0;i<=n;i++){const t=i/n,[x,y,z]=f(t),w=wd(t)/2;P.push(x,y,z-w,x,y+.004*Math.sin(t*3.14),z,x,y,z+w);if(i<n){const a=i*3;for(const k of[0,1])I.push(a+k,a+k+1,a+k+4,a+k,a+k+4,a+k+3)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
  const bow=box.bow=new THREE.Group();bow.position.y=th+.004;lid.add(bow);const loop=(L,Hh)=>band(t=>{const a=t*Math.PI*2;return[L*(.5-.5*Math.cos(a)),Hh*Math.sin(a)*Math.sin(a/2)*.62+Hh*.48*(1-Math.cos(a))/2+.006,0]},t=>.03+.052*Math.sin(t*3.14));
  for(const[a,L,h,r]of[[.35,.2,.16,.12],[.35+Math.PI,.2,.16,.12],[1.55,.165,.15,.3],[1.55+Math.PI,.165,.15,.3],[2.5,.135,.15,.62],[2.5+Math.PI,.135,.15,.62],[.9,.09,.12,1.0],[.9+Math.PI,.09,.12,1.0]]){const g=new THREE.Group(),m=new THREE.Mesh(loop(L,h),rib);m.rotation.z=r;g.rotation.y=a;g.add(m);bow.add(g)}
  for(const a of[.95,3.75]){const g=new THREE.Group(),m=new THREE.Mesh(band(t=>[t*.27,.03*Math.sin(t*3.14)*(1-t)+.005+.010*Math.sin(t*9),.02*Math.sin(t*5)],t=>.045+.018*t),rib);g.rotation.y=a;g.add(m);bow.add(g)}
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.03,20,14),rib);knot.scale.set(1.1,.85,1);knot.position.y=.026;bow.add(knot);
  // tag
  const tag=new THREE.CanvasTexture(canvas(512,320,(c,w,h)=>{c.fillStyle='#fbf1dc';c.beginPath();c.moveTo(70,8);c.lineTo(w-8,8);c.lineTo(w-8,h-8);c.lineTo(70,h-8);c.lineTo(8,h/2);c.closePath();c.fill();c.strokeStyle='#c9973f';c.lineWidth=6;c.stroke();c.fillStyle='#0e2018';c.beginPath();c.arc(62,h/2,15,0,7);c.fill();c.fillStyle='#8c0c18';c.textAlign='center';c.textBaseline='middle';c.font='128px "Great Vibes",cursive';c.fillText('Yulia',w/2+34,h/2+4)}));tag.colorSpace=THREE.SRGBColorSpace;tag.anisotropy=8;
  const tm=new THREE.MeshStandardMaterial({map:tag,roughness:.8,transparent:true,alphaTest:.4,side:2}),tg=new THREE.Mesh(new THREE.PlaneGeometry(.205,.128),tm);tg.position.set(.158,-.195,LW+.012);tg.rotation.set(-.05,0,-.16);lid.add(tg);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.0016,.0016,1,6),new THREE.MeshStandardMaterial({color:0xe2b04e,metalness:1,roughness:.3,transparent:true}));{const a=new THREE.Vector3(.02,.006,LW+.006),b=new THREE.Vector3(.078,-.183,LW+.014);st.position.copy(a).lerp(b,.5);st.scale.y=a.distanceTo(b);st.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())}lid.add(st);box.mats.push(tm,st.material);
  globe.visible=false}
const sm=(x,a,b)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function pose(t){ // t in seconds since the tap
  const w=sm(t,0,.15)*(1-sm(t,.55,.7));box.rotation.z=Math.sin(t*38)*.022*w;box.position.y=Math.abs(Math.sin(t*19))*.012*w;
  const b=sm(t,.55,1.15);box.bow.children.forEach((c,i)=>{c.scale.set(1+b*.25,1-b*.55,1)});
  const l=sm(t,1.0,2.3),e=l*l;box.lid.position.set(-.55*e,B0+BH+.62*l-.1*e,-.75*e);box.lid.rotation.set(-1.15*e,.5*e,.5*e);
  box.walls.forEach((h,i)=>{const k=Math.min(1,Math.max(0,(t-1.85-i*.07)/.85)),f=k*k;const bnc=t>2.7+i*.07?Math.exp(-(t-2.7-i*.07)*7)*Math.abs(Math.sin((t-2.7-i*.07)*14))*.10:0;h.rotation.x=Math.PI/2*Math.min(1,f)-bnc});
  const f=1-sm(t,3.3,4.3),fl=1-sm(t,1.75,2.35);for(const m of box.mats)m.opacity=f;box.lid.visible=fl>.02;box.lid.scale.setScalar(Math.max(.02,fl));globe.visible=t>1.0;glow.material.opacity=sm(t,1.0,1.7)*(1-sm(t,2.0,3.0))*.5;glow.visible=glow.material.opacity>.01}
let glow;
function burst(){const t=new THREE.CanvasTexture(canvas(256,256,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,236,190,1)');g.addColorStop(.3,'rgba(255,205,120,.55)');g.addColorStop(1,'rgba(255,180,80,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}));glow=new THREE.Sprite(new THREE.SpriteMaterial({map:t,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,opacity:0,toneMapped:false}));glow.scale.setScalar(1.35);glow.position.y=.2;glow.renderOrder=20;scene.add(glow);glow.visible=false}
const ui=s=>{document.body.dataset.stage=['wrapped','opening','open'][s];for(const[id,on]of[['open',s===0],['dim',s===2],['go',s===2],['fly',s===2],['wrap',s===2]])$('#'+id).hidden=!on;buttons()};
function hint(t){const h=$('#hint');h.textContent=t;h.classList.toggle('gone',!t)}
function unwrap(){if(!wrapped||openT>=0)return;ui(1);hint('');audio();SND.unwrap();openT=0;need=true;if(still)openT=4.2}
function opening(dt){if(openT<0)return;openT+=dt;pose(openT);need=true;
  if(openT>4.35){openT=-1;wrapped=false;box.visible=false;ui(2);hint('Shake it, turn it, or wind the gold key')}}
function rewrap(){own=false;shutNow();setDown();calm();stopFly();stopMusic();audio();SND.wrap();dim(false);wrapped=true;box.visible=true;pose(0);globe.visible=false;ui(0);hint('Something is waiting inside');home();need=true}

// ---------- sound: every tone and noise is made here, nothing is a recording
let AC,out,wet,nz,tin={},SR;
const BEATS=106,BPM=64;
function audio(){ // must be called from a tap
  if(!AC){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;AC=new C();SR=AC.sampleRate;
    const lim=AC.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8;lim.attack.value=.003;lim.connect(AC.destination);out=AC.createGain();out.gain.value=.9;out.connect(lim);
    const ir=AC.createBuffer(2,SR*1.7|0,SR);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const t=i/SR;l+=(Math.random()*2-1-l)*.5;d[i]=l*Math.exp(-t*4.2)*Math.min(1,t*90)}}
    const cv=AC.createConvolver();cv.buffer=ir;wet=AC.createGain();wet.gain.value=.30;wet.connect(cv);cv.connect(out);
    nz=AC.createBuffer(1,SR*2,SR);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(AC.state!=='running')AC.resume().catch(()=>{});return true}
// one steel tooth of the comb: a pure tone that rings on, a little octave, and a short bright "tink" from the pluck
function tooth(m){if(tin[m])return tin[m];const f=440*2**((m-69)/12),L=m<64?2.6:m<80?2.2:1.7,b=AC.createBuffer(1,SR*L|0,SR),d=b.getChannelData(0),w=2*Math.PI*f/SR,k=2.0+f/900,hi=f*6.27<15000?.16:0;
  for(let i=0;i<d.length;i++){const t=i/SR,on=Math.min(1,t*1400);d[i]=on*(Math.sin(w*i)*(.72*Math.exp(-t*k)+.28*Math.exp(-t*k*4))+.20*Math.sin(2.003*w*i)*Math.exp(-t*k*2.2)+.09*Math.sin(3.01*w*i)*Math.exp(-t*k*4)+hi*Math.sin(6.27*w*i)*Math.exp(-t*26))+(t<.004?(Math.random()-.5)*.12*(1-t/.004):0)}
  const e=SR*.05|0;for(let i=0;i<e;i++)d[d.length-1-i]*=i/e;return tin[m]=b}
function pluck(m,t,v){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=tooth(m);s.playbackRate.value=1+(Math.random()-.5)*.0012;g.gain.value=v;s.connect(g);g.connect(out);g.connect(wet);s.start(t);return s}
function hiss(t,d,{f=3000,f2=f,q=.8,v=.2,type='bandpass',a=.02,to=0}={}){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nz;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0002,t+d);s.connect(b);b.connect(g);g.connect(out);if(to){const w=AC.createGain();w.gain.value=to;g.connect(w);w.connect(wet)}s.start(t,Math.random()*1.5);s.stop(t+d+.02)}
function thud(t,f,v,d=.16){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(f*1.7,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(out);g.connect(wet);o.start(t);o.stop(t+d+.02);hiss(t,.05,{f:f*7,q:.7,v:v*.7,a:.002})}
const crinkle=(t,d,n,v)=>{for(let i=0;i<n;i++){const x=Math.random();hiss(t+x*d,.012+Math.random()*.035,{f:2200+Math.random()*5200,q:1.2+Math.random()*2,v:v*(.25+Math.random()*.75)*(1-x*.5),a:.002})}};
const rnd=(a,b)=>a+Math.random()*(b-a);
const SND={
  door(open){if(!AC)return;const t=AC.currentTime+.02;if(open)thud(t,260,.18,.08);for(let i=0;i<16;i++)hiss(t+.10+i*.075+Math.random()*.03,.03,{f:rnd(700,1500),q:7,v:.10*Math.sin(Math.PI*(i+1)/17),a:.004,to:.3});if(!open)thud(t+1.42,150,.34,.14)},
  unwrap(){if(!AC)return;const t=AC.currentTime+.02;
    for(let i=0;i<4;i++)thud(t+.05+i*.15,rnd(130,180),.30,.12);crinkle(t,.65,22,.16);             // something moves in the box
    hiss(t+.55,.6,{f:900,f2:5200,q:1.4,v:.20,a:.25,to:.4});hiss(t+.7,.45,{f:3000,f2:7500,q:2.5,v:.10,a:.2});     // ribbon slides off
    crinkle(t+1.0,1.0,46,.24);thud(t+1.06,210,.30,.1);hiss(t+1.1,1.1,{f:500,f2:1700,q:.7,v:.20,a:.4,to:.5});      // lid comes up
    [64,67,71,76,79,83,88,91,95].forEach((m,i)=>pluck(m,t+1.75+i*.075,.15));                                   // sparkle
    crinkle(t+1.9,.95,40,.20);for(let i=0;i<4;i++){hiss(t+2.2+i*.07,.5,{f:1300,f2:420,q:.8,v:.13,a:.3});thud(t+2.72+i*.07,rnd(85,115),.50,.2);thud(t+2.95+i*.07,rnd(95,125),.16,.12)}}, // walls land
  wrap(){if(!AC)return;const t=AC.currentTime+.02;crinkle(t,.6,34,.22);hiss(t,.4,{f:3500,f2:900,q:1.2,v:.14,a:.1});thud(t+.38,120,.45,.18);crinkle(t+.5,.4,10,.12)},
  shake(){if(!AC)return;const t=AC.currentTime+.01;
    thud(t+.06,170,.22,.1);hiss(t+.1,.5,{f:700,f2:1500,q:.7,v:.07,a:.2});hiss(t+.75,1.0,{f:1500,f2:4200,q:.7,v:.20,a:.45,to:.4});            // up off the table, and over
    for(let i=0;i<10;i++){const x=t+1.38+i*.153,e=Math.sin(Math.PI*Math.min(1,(i+1)/11));hiss(x,.18,{f:rnd(2400,3200),f2:rnd(5200,6800),q:.8,v:.60*e,a:.06,to:.3});for(let k=0;k<8;k++)pingGlass(x+Math.random()*.15,.10*e*Math.random())}
    hiss(t+2.95,1.0,{f:3600,f2:1300,q:.7,v:.14,a:.3,to:.4});thud(t+SET,95,.62,.24);thud(t+SET+.13,120,.2,.12);                             // back upright, and down on the wood
    this.swirl(t+3)},
  stir(){if(!AC)return;const t=AC.currentTime+.01;hiss(t,.9,{f:1800,f2:4800,q:.8,v:.3,a:.3,to:.4});this.swirl(t+.6)},
  swirl(t){hiss(t,9,{f:6200,f2:3000,q:.6,v:.12,a:.5,to:.5});for(let i=0;i<30;i++)pingGlass(t+Math.random()**1.6*7,.022*Math.random())},
  click(t,v=.2){hiss(t,.018,{f:rnd(2900,3500),q:5,v:v*2.2,a:.001});thud(t+.001,520,v*.35,.03)}};
function pingGlass(t,v){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=rnd(3800,8200);g.gain.setValueAtTime(Math.max(v,.0003),t);g.gain.exponentialRampToValueAtTime(.0002,t+.05);o.connect(g);g.connect(out);o.start(t);o.stop(t+.06)}

// ---------- the music box: a wind-up key drives it, and it slows down when the spring runs out
let play=null,windT=-1,keyA=0;const TURNS=2; // one winding plays the piece twice
const pace=b=>{const left=BEATS*TURNS-b;return left<9?Math.max(.34,.34+.66*left/9):1};
function schedule(){if(!play||!AC||AC.state!=='running')return;const now=AC.currentTime;if(play.t<now)play.t=now+.03;
  while(play&&play.t<now+.5){const[k,...ms]=SCORE[play.i],top=ms[ms.length-1];
    ms.forEach((m,j)=>{const v=(m===top?.30:.105)*(m>90?.8:1)*(m<60?1.15:1);const s=pluck(m,play.t+j*.004+Math.random()*.004,v);play.live.push(s)});if(play.live.length>90)play.live.splice(0,40);
    play.i++;let nb;if(play.i>=SCORE.length){play.i=0;play.r++;if(play.r>=TURNS){const p=play;setTimeout(()=>{if(play===p)stopMusic(true)},2500);p.done=true;clearInterval(p.h);return}nb=play.r*BEATS}else nb=play.r*BEATS+SCORE[play.i][0]/48;
    const b=play.r*BEATS+(play.i?k/48:0),d=play.i?nb-b:BEATS-k/48;play.t+=d*60/BPM/pace(nb);play.b=nb}}
function label(){$('#music').hidden=!(play||windT>=0||radio.on)||wrapped||flyT>=0||inT>0}   // only stops the music; the key is the one thing that starts it
function wind(){if(play||windT>=0)return;if(!audio())return;radioStop();windT=0;need=true;const t=AC.currentTime+.05;for(let i=0;i<27;i++)SND.click(t+i/27*1.75+(i%9>6?.03:0),.10+.05*(i%3));label()}
function stopMusic(ended){if(!ended)radioStop();windT=-1;if(play){clearInterval(play.h);if(!ended)for(const s of play.live)try{s.stop(AC.currentTime+.12)}catch(e){}play=null}label();need=true}
const music=()=>play||windT>=0||radio.on?stopMusic():wind();
let key3;
function winder(gold){ // on the right-hand side of the stand
  const a=FACE+.86,g=new THREE.Group();g.position.set(0,-.088,0);g.rotation.y=a;globe.add(g);
  const rose=new THREE.Mesh(new THREE.LatheGeometry([[.0001,.012],[.012,.012],[.016,.007],[.025,.005],[.028,0],[.028,-.012]].map(p=>new THREE.Vector2(...p)).reverse(),40),gold);rose.rotation.x=Math.PI/2;rose.position.z=.306;g.add(rose);
  key3=new THREE.Group();key3.position.z=.306;g.add(key3);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(.0058,.0066,.05,20),gold);sh.rotation.x=Math.PI/2;sh.position.z=.028;key3.add(sh);const col=new THREE.Mesh(new THREE.SphereGeometry(.0105,20,14),gold);col.position.z=.044;col.scale.z=.7;key3.add(col);
  const S=new THREE.Shape();S.moveTo(-.008,0);S.lineTo(.008,0);S.bezierCurveTo(.016,.002,.050,-.012,.052,.022);S.bezierCurveTo(.052,.056,.012,.046,0,.026);S.bezierCurveTo(-.012,.046,-.052,.056,-.052,.022);S.bezierCurveTo(-.050,-.012,-.016,.002,-.008,0);
  for(const s of[-1,1]){const h=new THREE.Path();h.absellipse(s*.031,.0225,.0115,.0125,0,Math.PI*2,true);S.holes.push(h)}
  const bg=new THREE.ExtrudeGeometry(S,{depth:.004,bevelEnabled:true,bevelThickness:.0022,bevelSize:.0022,bevelSegments:3,curveSegments:20});bg.translate(0,0,-.002);const bow=new THREE.Mesh(bg,gold);bow.rotation.x=Math.PI/2;bow.position.z=.047;key3.add(bow);
  const hit=new THREE.Mesh(new THREE.SphereGeometry(.068,10,8),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true,opacity:0}));hit.position.z=.05;key3.add(hit);key3.hit=hit;key3.dir=new THREE.Vector3(Math.sin(a),0,Math.cos(a));key3.rotation.z=.5;keyA=.5}
function onKey(x,y){if(wrapped||!key3||flyT>=0)return false;const c=cam.position;if(c.x*key3.dir.x+c.z*key3.dir.z<.05)return false;const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);return r.intersectObject(key3.hit).length>0}
function turning(dt){if(windT>=0){windT+=dt;const k=Math.min(1,windT/1.9),q=k*3,f=Math.floor(q),e=q-f;key3.rotation.z=keyA-(f+Math.min(1,e*1.25))*Math.PI*2*1;need=true;if(windT>2.05){windT=-1;keyA=key3.rotation.z%(Math.PI*2);play={i:0,r:0,b:0,t:AC.currentTime+.1,live:[]};play.h=setInterval(schedule,90);schedule();label()}}
  else if(play&&AC.state==='running'){const p=play.done?0:pace(play.b);keyA+=dt*.42*p;key3.rotation.z=keyA;need=true}}
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else AC.resume().catch(()=>{})});

// ---------- the flight: one long, wide sweep round the globe, in through the glass, round the house, over the roof and out again
const ROUTE=[ // seconds, share of the turning done, distance from the middle, height, height looked at, how far ahead it looks, 1 = inside
  [0,0,0,0,0,0,0],[5,.13,.74,.32,.12,0,.25],[9,.25,.36,.25,.10,.03,.8],[12.5,.35,.232,.175,.075,.07,1],[17,.475,.226,.105,.065,.09,1],[21.5,.60,.222,.085,.07,.09,1],[26,.72,.238,.160,.085,.07,1],[30,.82,.228,.245,.080,.05,1],[33.5,.90,.238,.250,.085,.03,1],[37.5,.96,.40,.245,.115,0,.75],[43,1,0,0,0,0,0]];
let flyT=-1,FP,fov=30;const FN=430;
function route(){const e=homeAt(),a=cam.position,b=ctl.target,th0=Math.atan2(a.x,a.z),r0=Math.hypot(a.x,a.z),TT=Math.PI*2;let th1=Math.atan2(e.p.x,e.p.z);while(th1<th0+TT*1.6)th1+=TT;
  const K=ROUTE.map(k=>[...k]),n=K.length-1;K[0]=[0,0,r0,a.y,b.y,0,0];K[n]=[K[n][0],1,Math.hypot(e.p.x,e.p.z),e.p.y,e.t.y,0,0];const E=K[n][0],S=Array.from({length:7},()=>new Float32Array(FN+1));
  const slope=(i,c)=>i===0||i===n?0:(()=>{const h0=K[i][0]-K[i-1][0],h1=K[i+1][0]-K[i][0],d0=(K[i][c]-K[i-1][c])/h0,d1=(K[i+1][c]-K[i][c])/h1;return d0*d1<=0?0:(h0+h1)*3/((2*h1+h0)/d0+(h1+2*h0)/d1)})();   // smooth, never overshoots
  let j=1;for(let i=0;i<=FN;i++){const t=i/FN*E;while(j<n&&K[j][0]<t)j++;const h=K[j][0]-K[j-1][0],u=(t-K[j-1][0])/h,u2=u*u,u3=u2*u;for(let c=1;c<7;c++)S[c][i]=(2*u3-3*u2+1)*K[j-1][c]+(u3-2*u2+u)*h*slope(j-1,c)+(-2*u3+3*u2)*K[j][c]+(u3-u2)*h*slope(j,c)}
  const blur=(A,w)=>{for(let p=0;p<3;p++){const B=A.slice();for(let i=1;i<FN;i++){const m=Math.min(w,i,FN-i);let s=0;for(let q=-m;q<=m;q++)s+=B[i+q];A[i]=s/(2*m+1)}}};for(let c=1;c<7;c++)blur(S[c],9);
  // stay clear of everything below
  const Y=S[3];for(let i=0;i<=FN;i++){const th=th0+(th1-th0)*S[1][i],r=S[2][i];if(r<.262){let g=0;for(let q=0;q<9;q++){const w=q?.03:0;g=Math.max(g,ground(r*Math.sin(th)+w*Math.sin(q*.785),r*Math.cos(th)+w*Math.cos(q*.785)))}Y[i]=Math.max(Y[i],g+.028)}}blur(Y,7);
  const bx=b.x,bz=b.z;FP={E,P:[],L:[],I:S[6]};for(let i=0;i<=FN;i++){const th=th0+(th1-th0)*S[1][i],r=S[2][i];FP.P.push(new THREE.Vector3(r*Math.sin(th),Y[i],r*Math.cos(th)));const f=Math.max(0,1-i/40);FP.L.push(new THREE.Vector3(Math.cos(th)*S[5][i]+bx*f,S[4][i],-Math.sin(th)*S[5][i]+bz*f))}}
function fly(){if(flyT>=0){stopFly();return}if(inT>0)return;setDown();if(FOC!=null)home();homing=null;size_.touched=0;route();$('#wrap').hidden=true;flyT=0;label();ctl.enabled=false;hint('');$('#fly').textContent='Stop flying';$('#fly').setAttribute('aria-pressed',true);buttons()}
function stopFly(){if(flyT<0)return;flyT=-1;$('#wrap').hidden=false;label();ctl.enabled=true;$('#fly').textContent='Fly around';$('#fly').setAttribute('aria-pressed',false);fov=30;home();buttons();need=true}
function flying(dt){if(flyT<0)return;flyT+=dt;if(flyT>=FP.E){stopFly();return}need=true;
  const x=flyT/FP.E*FN,i=Math.min(FN-1,x|0),k=x-i;cam.position.lerpVectors(FP.P[i],FP.P[i+1],k);ctl.target.lerpVectors(FP.L[i],FP.L[i+1],k);const I=FP.I[i]+(FP.I[i+1]-FP.I[i])*k;fov=30+(cam.aspect<.8?46:30)*I;setView(1-I);cam.lookAt(ctl.target)}
// ---------- the round wood table, and the floor it stands on
const TOP=-.1737,TR=1.3,TALL=1.72;let wood,floor,pool,woods=[];
function grain(c,w,h,x0,y0,L,W,hue,sat,lit,rnd,n){ // one board, grain running along x
  c.save();c.beginPath();c.rect(x0,y0,L,W);c.clip();c.fillStyle=`hsl(${hue} ${sat}% ${lit}%)`;c.fillRect(x0,y0,L,W);
  const a=rnd()*9,b=rnd()*9,knot=rnd()<.4?[x0+rnd()*L,y0+W*(.3+rnd()*.4),W*(.05+rnd()*.06)]:null,wave=(x,v)=>Math.sin(x/L*5+a)*W*.05+Math.sin(x/L*13+b+v*2)*W*.018;
  for(let i=0;i<n;i++){const v=rnd(),dark=rnd()<.68;c.strokeStyle=dark?`hsla(${hue-5} ${sat+8}% ${lit*.42}% / ${.05+rnd()*.17})`:`hsla(${hue+7} ${sat+10}% ${lit*1.55}% / ${.04+rnd()*.12})`;c.lineWidth=.6+rnd()*rnd()*5;c.beginPath();
    for(let x=0;x<=L;x+=L/36){let y=y0+v*W+wave(x,v);if(knot){const dx=(x0+x-knot[0])/(knot[2]*3.2),dy=y-knot[1];y+=Math.sign(dy||1)*knot[2]*1.5*Math.exp(-dx*dx)*Math.exp(-Math.abs(dy)/(knot[2]*4))}x?c.lineTo(x0+x,y):c.moveTo(x0+x,y)}c.stroke()}
  if(knot){const g=c.createRadialGradient(knot[0],knot[1],0,knot[0],knot[1],knot[2]*1.3);g.addColorStop(0,`hsla(${hue-6} 60% 9% / .85)`);g.addColorStop(1,`hsla(${hue-6} 60% 12% / 0)`);c.fillStyle=g;c.beginPath();c.ellipse(knot[0],knot[1],knot[2]*1.6,knot[2],0,0,7);c.fill()}
  c.restore()}
function table(){
  let s=77;const rnd=()=>(s=s*16807%2147483647)/2147483647,V=p=>p.map(q=>new THREE.Vector2(...q)),tex=(w,h,f)=>{const t=new THREE.CanvasTexture(canvas(w,h,f));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  wood=new THREE.Group();wood.position.y=TOP;scene.add(wood);
  // top: boards inside a dark inlay and a solid rim, seen from above
  const S=2048,top=tex(S,S,c=>{const r=S/2;c.fillStyle='#2a1209';c.fillRect(0,0,S,S);const N=9,W=S/N;for(let i=0;i<N;i++){grain(c,S,S,0,i*W,S,W,19+rnd()*7,52+rnd()*10,24+rnd()*9,rnd,210);c.fillStyle='rgba(18,6,2,.75)';c.fillRect(0,i*W-1.5,S,3)}
    c.save();c.beginPath();c.rect(0,0,S,S);c.moveTo(r+r*.865,r);c.arc(r,r,r*.865,0,Math.PI*2);c.clip('evenodd');c.fillStyle='hsl(18 56% 21%)';c.fillRect(0,0,S,S);for(let i=0;i<150;i++){const q=r*(.862+rnd()*.14);c.strokeStyle=rnd()<.65?`rgba(24,8,3,${.08+rnd()*.2})`:`rgba(190,110,58,${.05+rnd()*.1})`;c.lineWidth=.7+rnd()*4;c.beginPath();const a=rnd()*7;c.arc(r+rnd()*5,r+rnd()*5,q,a,a+1.5+rnd()*4);c.stroke()}c.restore();
    for(const[q,l,k]of[[.865,11,'#1b0a04'],[.853,5,'#c08a45'],[.843,4,'#1b0a04']]){c.strokeStyle=k;c.lineWidth=l;c.beginPath();c.arc(r,r,r*q,0,7);c.stroke()}});
  const side=tex(256,1024,c=>{c.translate(0,1024);c.rotate(-Math.PI/2);grain(c,1024,256,0,0,1024,256,18,54,22,rnd,170)});side.wrapS=side.wrapT=THREE.RepeatWrapping;
  const mTop=new THREE.MeshPhysicalMaterial({map:top,specularIntensity:.4,roughness:.46,clearcoat:.3,clearcoatRoughness:.22,envMapIntensity:.8}),mSide=new THREE.MeshPhysicalMaterial({map:side,roughness:.42,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:.85});
  const disc=new THREE.CircleGeometry(TR-.022,128);const uv=disc.attributes.uv,ps=disc.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,ps.getX(i)/TR*.5+.5,ps.getY(i)/TR*.5+.5);
  const d=new THREE.Mesh(disc,mTop);d.rotation.set(-Math.PI/2,0,FACE+.35);wood.add(d);
  const turn=(pts,seg,ru,m=mSide)=>{const g=new THREE.LatheGeometry(V(pts),seg),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*ru);return new THREE.Mesh(g,m)};
  const flip=p=>[...p].reverse();
  wood.add(turn(flip([[TR-.022,0],[TR-.008,-.004],[TR,-.014],[TR+.002,-.026],[TR-.006,-.038],[TR-.022,-.043],[TR-.026,-.050],[TR-.040,-.066],[TR-.075,-.074],[.2,-.074]]),128,14));
  // apron with a small bead
  wood.add(turn(flip([[1.02,-.074],[1.02,-.205],[1.028,-.212],[1.028,-.224],[1.016,-.232],[.985,-.232],[.985,-.074]]),96,12));
  // four turned legs on small ball feet
  const leg=[[.001,-.074],[.066,-.074],[.066,-.285],[.050,-.30],[.044,-.315],[.060,-.335],[.062,-.352],[.046,-.372],[.036,-.395],[.040,-.43],[.060,-.52],[.071,-.61],[.066,-.72],[.050,-.90],[.038,-1.10],[.034,-1.17],[.050,-1.185],[.052,-1.205],[.036,-1.222],[.034,-1.24],[.058,-1.26],[.060,-1.40],[.040,-1.42],[.034,-1.46],[.030,-1.54],[.034,-1.575],[.052,-1.60],[.060,-1.645],[.050,-1.695],[.032,-1.72],[.001,-1.72]];
  const smooth=new THREE.CatmullRomCurve3(leg.map(p=>new THREE.Vector3(p[0],p[1],0)),false,'centripetal').getPoints(150).map(p=>[Math.max(.001,p.x),p.y]);
  const lg=new THREE.LatheGeometry(V(flip(smooth)),32),legs=new THREE.InstancedMesh(lg,mSide,4),M=new THREE.Matrix4();for(let i=0;i<4;i++){const a=FACE+Math.PI/4+i*Math.PI/2;M.makeRotationY(i*2.1).setPosition(.93*Math.sin(a),0,.93*Math.cos(a));legs.setMatrixAt(i,M)}legs.frustumCulled=false;wood.add(legs);
  // curved cross pieces between the legs, with a turned knob where they meet
  for(const a of[FACE+Math.PI/4,FACE-Math.PI/4]){const C=new THREE.CatmullRomCurve3([-.93,-.6,-.25,0,.25,.6,.93].map((q,i)=>new THREE.Vector3(q*Math.sin(a),-1.33+[0,.02,.10,.13,.10,.02,0][i],q*Math.cos(a)))),t=new THREE.TubeGeometry(C,60,.026,14);wood.add(new THREE.Mesh(t,mSide))}
  const kn=turn(flip([[.001,-1.02],[.018,-1.03],[.026,-1.05],[.018,-1.075],[.03,-1.09],[.062,-1.12],[.074,-1.17],[.066,-1.225],[.03,-1.25],[.001,-1.255]]),32,1);wood.add(kn);
  // where the globe or the box stands, the top is in shadow
  const soft=(sz,stops,y,o=1)=>{const t=tex(512,512,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);for(const[p,k]of stops)g.addColorStop(p,`rgba(9,3,1,${k})`);c.fillStyle=g;c.fillRect(0,0,w,w)}),m=new THREE.Mesh(new THREE.PlaneGeometry(sz,sz),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,opacity:o}));m.rotation.x=-Math.PI/2;m.position.y=y;return m};
  shadow=soft(1.36,[[0,.9],[.5,.88],[.56,.62],[.68,.28],[.84,.08],[1,0]],TOP+.0012);shadow.renderOrder=-1;scene.add(shadow);
  pool=new THREE.Mesh(new THREE.CircleGeometry(TR-.03,64),new THREE.MeshBasicMaterial({map:tex(512,512,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);for(const[p,a]of[[0,0],[.25,.10],[.31,.46],[.45,.30],[.7,.11],[1,0]])g.addColorStop(p,`rgba(150,70,24,${a})`);c.fillStyle='#000';c.fillRect(0,0,w,w);c.fillStyle=g;c.fillRect(0,0,w,w)}),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,opacity:0}));pool.rotation.x=-Math.PI/2;pool.position.y=TOP+.002;pool.renderOrder=-1;scene.add(pool);
  // floor boards that fade into the room
  const fl=tex(1024,1024,(c,w)=>{const N=14,W=w/N;for(let i=0;i<N;i++){const cut=rnd()*w;for(const x of[cut-w,cut])grain(c,w,w,x,i*W,w,W,20+rnd()*5,34,11+rnd()*4,rnd,46);c.fillStyle='rgba(0,0,0,.6)';c.fillRect(0,i*W-1,w,2)}c.globalCompositeOperation='destination-in';const g=c.createRadialGradient(w/2,w/2,w*.12,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.45,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
  floor=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshStandardMaterial({map:fl,transparent:true,depthWrite:false,roughness:.6,envMapIntensity:.7}));floor.rotation.set(-Math.PI/2,0,FACE+.9);floor.position.y=TOP-TALL;floor.renderOrder=-4;scene.add(floor);
  woods=[[mTop,.8,.46],[mSide,.85,.42],[floor.material,.7,.6]];for(const[m]of woods)m.envMap=scene.environment;
  const under=soft(4.2,[[0,.72],[.45,.62],[.62,.35],[.8,.12],[1,0]],TOP-TALL+.002);under.renderOrder=-3;scene.add(under);
  for(let i=0;i<4;i++){const a=FACE+Math.PI/4+i*Math.PI/2,f=soft(.34,[[0,.9],[.3,.75],[1,0]],TOP-TALL+.004);f.position.x=.93*Math.sin(a);f.position.z=.93*Math.cos(a);f.renderOrder=-2;scene.add(f)}}
// Further away the view sinks toward the middle of the table, so the legs come into the picture.
function settle(){if(inT>0)return;const d=cam.position.distanceTo(ctl.target);if(flyT<0&&!homing&&openT<0&&shakeT<0){const e=homeAt(),k=sm(d,e.d*1.12,e.d*1.12+(ctl.maxDistance-e.d*1.12)*.75),y=(FOC??e.t.y)-k*.86,dy=y-ctl.target.y;if(Math.abs(dy)>1e-4){ctl.target.y+=dy;cam.position.y+=dy;cam.lookAt(ctl.target);need=true}}
  const n=flyT>=0?.008:Math.max(.008,d*.03);if(Math.abs(n-cam.near)>n*.05){cam.near=n;cam.updateProjectionMatrix();need=true}}
const MID=.133;let key,lamp,shadow,bar=118;
function homeAt(){const tv=Math.tan(15*Math.PI/180),h=innerHeight,k=wrapped?1.24:1,d=Math.max(.378*(wrapped?1.52:1)/(tv*cam.aspect),.425*k/(tv*(1-bar/h))),t=new THREE.Vector3(0,wrapped?MID+.055:MID,0);return{d,t,p:new THREE.Vector3(AX*d*.978,t.y+d*(wrapped?.30:.21),AZ*d*.978)}}
function setView(k=1){const w=innerWidth,h=innerHeight;cam.aspect=w/h;cam.fov=fov;cam.setViewOffset(w,h,0,Math.round(Math.min(bar,h*.2)/2*k),w,h);cam.updateProjectionMatrix()}
// ---------- the door, and going inside
// The door is cut from the real front of the house along one line, so nothing shows until it moves.
const OPEN=-2.62;let door=null,doorT=0,doorV=0,inT=0,inV=0,from=null,yaw=0,pitch=0,lensV=74,walkT=1,step0=null;
const EYE=new THREE.Vector3(),hall={x0:-.031,x1:.034,z0:-.066,z1:.056};let steps3=[],leaving=false;
const wall=(x,y,z,o=new THREE.Vector3())=>{const r=LT.room;return o.set(r.c[0]+x*r.u[0]+z*r.n[0],y,r.c[2]+x*r.u[2]+z*r.n[2])};
function hang(){door=new THREE.Group();door.position.set(...LT.room.hinge);for(const m of PARTS.door){door.add(m);m.position.copy(door.position).negate()}globe.add(door);const h=LT.room.hall;if(h)[hall.x0,hall.x1,hall.z0,hall.z1]=h;cosy()}
const V_=new THREE.Vector3();
function onDoor(x,y){if(!door)return;const r=LT.room;V_.set(...r.door);const side=(cam.position.x-V_.x)*r.n[0]+(cam.position.z-V_.z)*r.n[2];if(side>-.03)return;
  const a=V_.clone().add({x:0,y:-.026,z:0}).project(cam),b=V_.clone().add({x:0,y:.030,z:0}).project(cam),h=Math.abs(b.y-a.y)/2*innerHeight,cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;return Math.abs(((cx+1)/2*innerWidth)-x)<Math.max(24,h*.42)&&Math.abs((1-cy)/2*innerHeight-y)<Math.max(26,h*.6)}
function doorway(){const r=LT.room,t=new THREE.Vector3(...r.door);t.y=.056;const tv=Math.tan(15*Math.PI/180),d=Math.max(.056/(tv*cam.aspect),.056/tv);return{t,p:t.clone().addScaledVector(V_.set(...r.n),-d*.985).add({x:r.u[0]*d*.03,y:d*.15,z:r.u[2]*d*.03})}}
let litByDoor=false; // opening the door turns the house lights on, so the room can be seen
const ajar=()=>doorV>0||doorV===0&&doorT>=1;
function buttons(){const on=!wrapped&&flyT<0&&!!door,inn=inT>0,b=$('#door'),e=$('#enter');b.hidden=!on||inV!==0;$('#lamp').hidden=!on;e.hidden=!on||!ajar()&&!inn;$('#enter').textContent=inn?'Go outside':'Go inside';b.textContent=ajar()?'Close the door':'Open the door';$('#go').hidden=wrapped||!e.hidden;$('#fly').hidden=wrapped||inn;$('#wrap').hidden=wrapped||flyT>=0||inn}
function knock(){if(inT>=1&&!inV)return knockIn();if(!door||wrapped||flyT>=0||shakeT>=0||inT>0)return;audio();const opening=!ajar();doorV=opening?1:-1;SND.door?.(opening);if(opening&&!houseTo){house(true);litByDoor=true}else if(!opening&&litByDoor){house(false);litByDoor=false}
  if(opening){const e=doorway();FOC=e.t.y;size_.touched=1;homing={a:cam.position.clone(),b:ctl.target.clone(),e,t:still?1:0};hint('Tap Go inside')}else{hint('');home()}need=true;buttons()}
function shutNow(){radioCard(false);steps3=[];leaving=false;letter(false);doorT=doorV=0;inT=inV=0;walkT=1;if(door)door.rotation.y=0;FOC=null;ctl.enabled=true}
function lens(){cam.clearViewOffset();cam.aspect=innerWidth/innerHeight;const k=sm(inT,.25,.95);cam.fov=30+(lensV-30)*k;if(k<1){const b=Math.min(bar,innerHeight*.2)/2*(1-k);cam.setViewOffset(innerWidth,innerHeight,0,Math.round(b),innerWidth,innerHeight)}cam.updateProjectionMatrix()}
const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),M_=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0);
function facing(q){const r=LT.room,c=Math.cos(pitch),s=Math.sin(yaw)*c,f=Math.cos(yaw)*c;V_.set(-s*r.u[0]-f*r.n[0],-Math.sin(pitch),-s*r.u[2]-f*r.n[2]);M_.lookAt(new THREE.Vector3(),V_.negate(),UP);return q.setFromRotationMatrix(M_)}
function lookIn(){cam.position.copy(EYE);facing(cam.quaternion)}
function enter(){if(inT>0||!door)return;homing=null;inV=1;inT=.0001;if(!houseTo)house(true);ctl.enabled=false;yaw=0;pitch=-.13;lensV=innerWidth<innerHeight?84:66;wall(.004,.060,-.070,EYE);steps3=[];leaving=false;from={p:cam.position.clone(),q:cam.quaternion.clone()};hint('');buttons();need=true}
// the way out is through the open door: first back to the front of the room, then the door opens if it is closed
function leave(){if(inT<1||inV||leaving)return;radioCard(false);if(!ajar())knockIn();leaving=true;goTo(.004,-.070,0,-.05);buttons()}
function goTo(X,Z,y,p){const[x,z]=where(),m=.008;steps3=[];if((z>m)!==(Z>m)){const q=(z>m?x:X)>LT.room.slab[0]?.031:-.0285,a=z>m?[.021,-.020]:[-.020,.021];steps3.push([q,a[0]],[q,a[1]])}steps3.push([X,Z,y,p]);stride()}
const where=()=>{const r=LT.room,x=EYE.x-r.c[0],z=EYE.z-r.c[2];return[x*r.u[0]+z*r.u[2],x*r.n[0]+z*r.n[2]]};
function stride(){const[X,Z,y,p]=steps3.shift(),[x,z]=where(),d=Math.hypot(X-x,Z-z);const turn=v=>yaw+Math.atan2(Math.sin(v-yaw),Math.cos(v-yaw));step0={a:EYE.clone(),b:wall(X,.060,Z),y0:yaw,y1:y===undefined?(d>.004?turn(Math.atan2(X-x,Z-z)):yaw):turn(y),p0:pitch,p1:p??-.15};walkT=still?.999:0;need=true}
function goOut(){walkT=1;const e=doorway();from={p:e.p,q:qA.setFromRotationMatrix(M_.lookAt(e.p,e.t,UP)).clone(),t:e.t,yq:cam.quaternion.clone(),y:EYE.clone()};inV=-1;hint('');need=true}
function visiting(dt){
  if(doorV){doorT=still?(doorV>0?1:0):Math.min(1,Math.max(0,doorT+doorV*dt/1.5));const k=doorT;door.rotation.y=OPEN*(k<.5?4*k*k*k:1-(2-2*k)**3/2)+(doorV>0?Math.sin(k*Math.PI*3)*-.025*k*(1-k):0);if(doorT===0||doorT===1)doorV=0;need=true}
  if(inV){if(inV>0&&doorT<.8||inV<0&&inT===1&&doorT<.95){need=true;return}
    inT=still?(inV>0?1:0):Math.min(1,Math.max(0,inT+inV*dt/3.4));const k=inT*inT*(3-2*inT),gate=wall(.008,.052,-.125),mid=wall(.008,.052,-.090),b=inV>0?EYE:from.y,P=[from.p,gate,mid,b],w=[0,.52,.68,1];let i=k<w[1]?0:k<w[2]?1:2;const q=(k-w[i])/(w[i+1]-w[i]);
    const a0=P[Math.max(0,i-1)],a1=P[i],a2=P[i+1],a3=P[Math.min(3,i+2)];for(const c of'xyz')cam.position[c]=i===1?a1[c]+(a2[c]-a1[c])*q:i===0?a1[c]+(a2[c]-a1[c])*(1-(1-q)*(1-q)*.25-(1-q)*.75):a1[c]+(a2[c]-a1[c])*q;
    if(inV>0)facing(qB);else qB.copy(from.yq);const turn=inV>0?sm(k,.25,.9):sm(k,.50,.95);cam.quaternion.slerpQuaternions(from.q,qB,turn);
    cam.near=.0016+(.008-.0016)*(1-sm(k,.1,.45));lens();halo.visible=k<.5;need=true;
    if(inT===1){inV=0;lookIn();hint('Drag to look, tap to walk. Try tapping things!')}
    if(inT===0){inV=0;ctl.enabled=true;ctl.target.copy(from.t);cam.position.copy(from.p);cam.lookAt(from.t);halo.visible=true;setView();FOC=from.t.y;hint('')}buttons();return}
  if(walkT<1){walkT=Math.min(1,walkT+dt/.9);const k=sm(walkT,0,1);EYE.lerpVectors(step0.a,step0.b,k);if(step0.y1!==undefined){yaw=step0.y0+(step0.y1-step0.y0)*k;pitch=step0.p0+(step0.p1-step0.p0)*k}lookIn();need=true;if(walkT===1){if(steps3.length)stride();else if(leaving){leaving=false;goOut()}}}}
// a tap inside: walk toward the spot, but not through the walls or the table
function walk(x,y){V_.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();const r=LT.room,dx=V_.x*r.u[0]+V_.z*r.u[2],dz=V_.x*r.n[0]+V_.z*r.n[2],e=EYE.clone(),ex=(e.x-r.c[0])*r.u[0]+(e.z-r.c[2])*r.u[2],ez=(e.x-r.c[0])*r.n[0]+(e.z-r.c[2])*r.n[2];
  const l=Math.min(V_.y<-.05?(EYE.y-.030)/-V_.y:.05,.06),S=r.slab,free=(X,Z)=>X>hall.x0&&X<hall.x1&&Z>hall.z0&&Z<hall.z1&&!(Math.abs(X-S[0])<S[1]+.0065&&Z>S[2]-.009&&Z<S[3]+.0075)&&!(r.blocks||[]).some(b=>X>b[0]-.004&&X<b[1]+.004&&Z>b[2]-.004&&Z<b[3]+.004)&&!(r.nook&&(X>r.nook[0]||X<r.nook[2])&&Z<r.nook[1]);
  let X=ex,Z=ez;for(let i=0;i<40;i++){const a=X+dx*l/40,b=Z+dz*l/40;if(free(a,b)){X=a;Z=b}else if(free(a,Z))X=a;else if(free(X,b))Z=b}
  if(Math.hypot(X-ex,Z-ez)<.002)return;
  step0={a:EYE.clone(),b:wall(X,.060,Z)};walkT=0;hint('');need=true}
// ---------- things to touch inside the house
let glim=null,bulbs=null,tvs=null,puffs=[],beat=0;
function knockIn(){audio();const opening=!ajar();doorV=opening?1:-1;SND.door(opening);hint(opening?'':'Cozy. Tap the door again to open it');need=true;buttons()}
const inRoom=(v,o=new THREE.Vector3())=>wall(v[0],v[1],v[2],o);
function cosy(){const r=LT.room;if(!r.hot)return;
  // candy bulbs on the string, and a soft glow around every bulb and flame
  bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.00115,12,10),new THREE.MeshBasicMaterial({toneMapped:false}),r.bulbs.length);const m=new THREE.Matrix4();bulbs.hue=r.bulbs.map((b,i)=>new THREE.Color(['#ff3b30','#ffd23f','#3ddc84','#ff6fb1','#4db8ff'][i%5]));
  r.bulbs.forEach((b,i)=>{m.makeScale(1,1.35,1).setPosition(inRoom(b));bulbs.setMatrixAt(i,m);bulbs.setColorAt(i,bulbs.hue[i])});bulbs.frustumCulled=false;globe.add(bulbs);
  const P=[],C=[],S=[];r.bulbs.forEach((b,i)=>{P.push(...inRoom(b));const c=bulbs.hue[i];C.push(c.r*.5,c.g*.5,c.b*.5);S.push(.011)});for(const f of r.flames){P.push(...inRoom(f));C.push(.75,.42,.14);S.push(.016)}P.push(...inRoom(r.fire));C.push(.62,.24,.05);S.push(.042);P.push(...inRoom(r.star));C.push(.7,.5,.15);S.push(.020);if(r.note){P.push(...inRoom(r.note));C.push(1,.85,.6);S.push(.0095)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('sz',new THREE.Float32BufferAttribute(S,1));
  glim=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.AdditiveBlending,uniforms:{house:U.house,t:U.t,h:{value:800}},vertexShader:`attribute float sz;attribute vec3 color;varying vec3 c;varying float a,k;uniform float t,h,house;void main(){vec4 w=modelViewMatrix*vec4(position,1.);float ph=fract(sin(dot(position,vec3(127.1,311.7,74.7)))*43758.5);k=sz<.010?1.:0.;
    a=k>.5?pow(max(sin(t*1.6),0.),12.):sz<.012?house*(.30+.70*smoothstep(-.3,.6,sin(t*1.5+ph*40.))):sz>.03?(.35+.65*house)*(.80+.13*sin(t*9.)+.09*sin(t*14.7+2.)):house*(.86+.09*sin(t*7.+ph*30.)+.05*sin(t*12.+ph*70.));
    w.z+=min(.003,-w.z*.2);gl_Position=projectionMatrix*w;gl_PointSize=min(sz*h*projectionMatrix[1][1]*.5/-w.z,420.);c=color;}`,fragmentShader:`varying vec3 c;varying float a,k;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),v=pow(max(1.-r,0.),2.2);if(k>.5)v=pow(max(1.-r,0.),3.)+max(0.,1.-abs(q.x)*12.)*pow(max(1.-abs(q.y),0.),2.)+max(0.,1.-abs(q.y)*12.)*pow(max(1.-abs(q.x),0.),2.);gl_FragColor=vec4(c*v*a,0.);}`}));glim.renderOrder=6;glim.frustumCulled=false;globe.add(glim);
  // the picture on the television
  const c=document.createElement('canvas');c.width=384;c.height=262;const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=4;const e=new THREE.Mesh(new THREE.PlaneGeometry(r.tv.w,r.tv.h),new THREE.MeshBasicMaterial({map:x,toneMapped:false}));
  const R_=V_.clone().set(r.tv.r[0]*r.u[0]+r.tv.r[2]*r.n[0],0,r.tv.r[0]*r.u[2]+r.tv.r[2]*r.n[2]),Z_=R_.clone().cross(UP);e.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R_,UP,Z_));inRoom(r.tv.c,e.position);globe.add(e);tvs={c,x,e};screen()}
function screen(){if(!tvs)return;const g=tvs.c.getContext('2d'),w=tvs.c.width,h=tvs.c.height,s=STATIONS[radio.i];if(!radio.on&&!radio.card){g.fillStyle='#160d18';g.fillRect(0,0,w,h);const q=g.createRadialGradient(w*.35,h*.3,0,w*.35,h*.3,w*.6);q.addColorStop(0,'rgba(255,200,220,.22)');q.addColorStop(1,'rgba(255,200,220,0)');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#ffd9e6';g.font='700 34px system-ui';g.textAlign='center';g.fillText('Tap for music',w/2,h*.56)}
  else{art(g,w,h,radio.i,U.t.value,radio.on);g.fillStyle='rgba(20,8,18,.55)';g.fillRect(0,h-58,w,58);g.fillStyle='#fff';g.font='700 30px system-ui';g.textAlign='center';g.fillText(s.tune,w/2,h-19)}tvs.x.needsUpdate=true;need=true}
// shapes that float up from whatever was touched
const shape={};function glyph(k){return shape[k]??=new THREE.CanvasTexture(canvas(96,96,g=>{g.translate(48,48);g.fillStyle={heart:'#ff5c93',star:'#ffd860',note:'#fff3df',puff:'#fff6e4'}[k];g.beginPath();if(k==='heart'){g.moveTo(0,34);g.bezierCurveTo(-60,-6,-30,-46,0,-18);g.bezierCurveTo(30,-46,60,-6,0,34)}else if(k==='star')for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?17:40;g.lineTo(r*Math.cos(a),r*Math.sin(a))}else if(k==='puff')for(const[x,y,r]of[[-14,4,18],[14,6,18],[0,-12,20],[0,14,16]]){g.moveTo(x+r,y);g.arc(x,y,r,0,7)}else{g.ellipse(-12,26,14,10,-.4,0,7);g.rect(-1,-34,6,60);g.moveTo(5,-34);g.quadraticCurveTo(30,-24,22,0);g.quadraticCurveTo(20,-14,5,-16)}g.fill()}))}
function puff(at,k,n=5,s=.0045){if(still)n=1;for(let i=0;i<n;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glyph(k),transparent:true,depthWrite:false,depthTest:false,toneMapped:false,opacity:0}));m.position.copy(at).add({x:(Math.random()-.5)*.007,y:(Math.random()-.3)*.004,z:(Math.random()-.5)*.007});m.renderOrder=9;m.s=s*(.7+Math.random()*.6);m.t=-i*.11;m.w=Math.random()*6;globe.add(m);puffs.push(m)}need=true}
function cosyTick(dt){if(!glim)return;const near=inT>0||doorT>0;glim.visible=bulbs.visible=tvs.e.visible=near;if(!near&&!puffs.length)return;
  puffs=puffs.filter(m=>{m.t+=dt;const k=m.t/1.5;if(k<0)return true;if(k>=1){globe.remove(m);m.material.dispose();return false}m.position.y+=dt*.011;m.position.x+=Math.sin(m.t*5+m.w)*dt*.002;m.scale.setScalar(m.s*Math.min(1,k*6));m.material.opacity=Math.min(1,(1-k)*2.2);need=true;return true});
  beat+=dt;if(near&&!still&&beat>.075){beat=0;const c=new THREE.Color();bulbs.hue.forEach((h,i)=>bulbs.setColorAt(i,c.copy(h).multiplyScalar(.30+U.house.value*(.25+.75*sm(Math.sin(U.t.value*1.5+i*2.4),-.3,.6)))));bulbs.instanceColor.needsUpdate=true;need=true;if(radio.on||radio.card)screen()}}
// which of the things in the room lies under the finger
function touch3(x,y){const r=LT.room;if(!r.hot)return false;const o=where(),O=[o[0],EYE.y,o[1]];V_.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();const D=[V_.x*r.u[0]+V_.z*r.u[2],V_.y,V_.x*r.n[0]+V_.z*r.n[2]];let best=1e9,who=null;
  for(const[k,a,b]of r.hot){let t0=0,t1=1e9;for(let i=0;i<3;i++){const p=(a[i]-O[i])/D[i],q=(b[i]-O[i])/D[i];t0=Math.max(t0,Math.min(p,q));t1=Math.min(t1,Math.max(p,q))}if(t0<=t1&&t0>0&&t0<best){best=t0;who=k}}
  if(!who||who==='-')return false;act(who,new THREE.Vector3().copy(cam.position).addScaledVector(V_.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize(),best));return true}
function act(k,at){audio();const now=AC?AC.currentTime+.02:0,tune=(a,d=.09,v=.16)=>{if(AC)a.forEach((m,i)=>pluck(m,now+i*d,v))};at??=EYE;
  if(k==='door')return knockIn();
  if(k==='tv')return watch();
  if(k==='lamp'){house(!houseTo,true);if(AC)SND.click(now,.3);if(houseTo)puff(at,'star',4)}
  else if(k==='note')letter(true);
  else if(k.startsWith('sock')){const i=+k[4];puff(at,'heart',i>1?4:7);if(i>1){if(AC)meow(now,[1,1.22,.84,1.42][i-2])}else tune(i?[76,79,83,88]:[72,76,79,84])}
  else if(k==='tree'){puff(at,'star',7);tune([84,88,91,96,100],.07,.12)}
  else if(k==='fire'){puff(at,'star',3,.0028);if(AC)for(let i=0;i<14;i++)hiss(now+Math.random()*.9,.02+Math.random()*.03,{f:rnd(900,3200),q:2,v:.10+.2*Math.random(),a:.002})}
  else if(k==='pop'){puff(at,'puff',6,.0036);if(AC)for(let i=0;i<6;i++)thud(now+i*.11+Math.random()*.07,rnd(420,700),.22,.05)}
  else if(k==='cocoa'){puff(at,'heart',4,.0034);tune([79,83],.12)}
  else if(k==='wreath'){puff(at,'star',5);if(AC)for(let i=0;i<4;i++)jingle(now+i*.16,.16)}
  need=true}
function meow(t,p){const o=AC.createOscillator(),q=AC.createOscillator(),qg=AC.createGain(),f=AC.createBiquadFilter(),f2=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';for(const[a,b]of[[0,520],[.14,760],[.34,700],[.62,430]])a?o.frequency.linearRampToValueAtTime(b*p,t+a):o.frequency.setValueAtTime(b*p,t);q.frequency.value=6;qg.gain.value=14;q.connect(qg);qg.connect(o.frequency);
  for(const[F,Q,z]of[[f,3,[900,1900,1200,700]],[f2,5,[2400,2900,2500,1900]]]){F.type='bandpass';F.Q.value=Q;z.forEach((v,i)=>i?F.frequency.linearRampToValueAtTime(v*Math.sqrt(p),t+[0,.14,.34,.62][i]):F.frequency.setValueAtTime(v*Math.sqrt(p),t));o.connect(F);F.connect(g)}g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.07);g.gain.setValueAtTime(.16,t+.32);g.gain.exponentialRampToValueAtTime(.0004,t+.66);g.connect(out);g.connect(wet);for(const n of[o,q]){n.start(t);n.stop(t+.7)}}
const jingle=(t,v)=>{hiss(t,.10,{f:7600,q:3,v:v*.5,a:.002});for(let i=0;i<3;i++)pingGlass(t+i*.012,v*.35)};
// ---------- the letter under the pillow
function letter(v){const n=$('#note');if(!n)return;n.hidden=!v;if(v){if(AC){crinkle(AC.currentTime+.02,.5,14,.14);[72,76,79,84,88].forEach((m,i)=>pluck(m,AC.currentTime+.5+i*.13,.13))}$('#noteX').focus({preventScroll:true})}}
// ---------- the little television: a stack of music cards
let radio={i:0,on:false,card:false};
function watch(){const c=LT.room.tv.c,r=LT.room.tv.r,d=innerWidth<innerHeight?.034:.028,X=c[0]+(-r[2])*d,Z=c[2]+r[0]*d;const y=Math.atan2(c[0]-X,c[2]-Z);goTo(X,Z,y,-Math.atan2(.060-c[1]+(innerWidth<innerHeight?.006:.010),d));radioCard(true);if(!radio.on)radioPlay(radio.i)}
function radioCard(v){if(radio.card===v)return;radio.card=v;$('#tv').hidden=!v;hint('');cardFace();screen()}
function cardFace(){const s=STATIONS[radio.i];$('#tvS').textContent=s.name;$('#tvT').textContent=s.tune;$('#tvP').textContent=radio.on?'❚❚':'▶';$('#tvP').setAttribute('aria-label',radio.on?'Pause':'Play');$('#tvD').textContent=STATIONS.map((_,i)=>i===radio.i?'●':'○').join(' ');const a=$('#tvA');art(a.getContext('2d'),a.width,a.height,radio.i,1.5,true)}
function radioStop(){if(!radio.on)return;radio.on=false;clearInterval(radio.h);const b=radio.bus;b.gain.setTargetAtTime(0,AC.currentTime,.05);setTimeout(()=>b.disconnect(),600);label();cardFace();screen()}
function radioPlay(i){if(!audio())return;if(play||windT>=0)stopMusic();if(radio.on)radioStop();radio.i=(i+STATIONS.length)%STATIONS.length;radio.on=true;radio.n=0;radio.t=AC.currentTime+.15;radio.loops=0;const b=radio.bus=AC.createGain();b.gain.value=.95;b.connect(out);b.connect(wet);radio.h=setInterval(radioFeed,90);radioFeed();label();cardFace();screen()}
function voice(k,m,t,d,v){const g=AC.createGain();g.connect(radio.bus);if(k==='box'||k==='harp'){const s=AC.createBufferSource();s.buffer=tooth(k==='harp'?m-12:m);g.gain.value=v;s.connect(g);s.start(t);return}
  const f=440*2**((m-69)/12),L=k==='pad'?d+.5:Math.max(.9,d*1.3),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=k==='pad'?1500:Math.min(6000,f*5);lp.connect(g);
  if(k==='pad'){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.55,t+.09);g.gain.setValueAtTime(v*.55,t+d*.8);g.gain.linearRampToValueAtTime(.0001,t+L)}else{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.35,t+.25);g.gain.exponentialRampToValueAtTime(.0004,t+L)}
  for(const[a,b,w]of k==='pad'?[[1,.6,'sine'],[2,.28,'sine'],[3,.12,'sine'],[1.004,.3,'triangle']]:[[1,.8,'triangle'],[2.001,.25,'sine'],[4.003,.07,'sine']]){const o=AC.createOscillator(),q=AC.createGain();o.type=w;o.frequency.value=f*a;q.gain.value=b;o.connect(q);q.connect(lp);o.start(t);o.stop(t+L+.03)}}
function radioFeed(){if(!radio.on||AC.state!=='running')return;const s=STATIONS[radio.i],q=60/s.bpm;if(radio.t<AC.currentTime-.3)radio.t=AC.currentTime+.05;while(radio.t<AC.currentTime+.5){const e=s.events[radio.n];for(const[m,d,v]of e.notes)voice(s.voice[v>.2?0:1],m,radio.t,d*q,v*s.gain);if(e.bell&&s.bells)jingle(radio.t,.10);radio.t+=e.next*q;if(++radio.n>=s.events.length){radio.n=0;radio.t+=q;if(++radio.loops>=2){const i=radio.i+1;clearInterval(radio.h);radio.h=setTimeout(()=>{if(radio.on)radioPlay(i)},Math.max(0,(radio.t-AC.currentTime)*1000+600));return}}}}
function radioKeys(){$('#tvP').onclick=()=>radio.on?radioStop():radioPlay(radio.i);$('#tvN').onclick=()=>radioPlay(radio.i+1);$('#tvB').onclick=()=>radioPlay(radio.i-1);$('#tvX').onclick=()=>radioCard(false);if($('#note')){$('#noteX').onclick=()=>letter(false);$('#note').onclick=e=>{if(e.target.id==='note')letter(false)}}addEventListener('keydown',e=>{if(e.key==='Escape'){letter(false);radioCard(false)}});
  let x0=null;const c=$('#tv');c.addEventListener('pointerdown',e=>x0=e.clientX);c.addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>45)radioPlay(radio.i+(d<0?1:-1))})}
function visitor(){radioKeys();$('#door').onclick=knock;$('#lamp').onclick=()=>house(!houseTo,true);$('#enter').onclick=()=>inT>0?leave():enter();const c=$('#c'),P=new Map();let gap=0;
  c.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);gap=0});for(const k of['pointerup','pointercancel','pointerleave'])c.addEventListener(k,e=>{P.delete(e.pointerId);gap=0});
  c.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o||inT<1||inV||walkT<1&&step0.y1!==undefined)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size>1){const[a,b]=[...P.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoomIn(gap/g);gap=g;return}
    const k=cam.fov*Math.PI/180/innerHeight;yaw+=dx*k;pitch=Math.max(-1.35,Math.min(1.35,pitch+dy*k));lookIn();need=true});
  c.addEventListener('wheel',e=>{if(inT>=1){e.preventDefault();zoomIn(1+Math.max(-.2,Math.min(.2,e.deltaY*.002)))}},{passive:false});
  addEventListener('keydown',e=>{if(inT<1||inV)return;const d={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(!d)return;yaw+=d[0];pitch=Math.max(-1.35,Math.min(1.35,pitch+d[1]));lookIn();need=true})}
function zoomIn(k){lensV=Math.max(28,Math.min(92,lensV*k));lens();need=true}
let homing=null,FOC=null;function home(){FOC=null;const e=homeAt();if(still){cam.position.copy(e.p);ctl.target.copy(e.t)}else homing={a:cam.position.clone(),b:ctl.target.clone(),e,t:0};setView();need=true}
function gliding(dt){if(!homing)return;homing.t+=dt/1.5;const k=sm(homing.t,0,1);cam.position.lerpVectors(homing.a,homing.e.p,k);ctl.target.lerpVectors(homing.b,homing.e.t,k);need=true;if(homing.t>=1)homing=null}
function size_(){if(inT>0){ren.setSize(innerWidth,innerHeight,false);lens();need=true;return}ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;setView();const e=homeAt();{const tv=Math.tan(15*Math.PI/180);ctl.maxDistance=Math.max(1.46/(tv*cam.aspect),1.5/(tv*(1-bar/innerHeight)))+.6;}if(!size_.touched&&flyT<0){cam.position.copy(e.p);ctl.target.copy(e.t);homing=null}for(const g of[halo,glit,glim])if(g)g.material.uniforms.h.value=innerHeight*ren.getPixelRatio();need=true}
async function start(){
  ren=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;
  scene=new THREE.Scene();globe=new THREE.Group();scene.add(globe);cam=new THREE.PerspectiveCamera(30,1,.008,40);
  ctl=new OrbitControls(cam,$('#c'));ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.enablePan=false;ctl.minDistance=.16;ctl.minPolarAngle=.35;ctl.maxPolarAngle=1.56;ctl.addEventListener('change',()=>need=true);ctl.addEventListener('start',()=>{size_.touched=1;homing=null});
  scene.environment=room();key=new THREE.DirectionalLight(0xffe9cc,1.6);key.position.set(AX-AZ*.8,1.3,AZ+AX*.8);scene.add(key);lamp=new THREE.PointLight(0xffa04a,0,1.2,1.6);lamp.position.set(AX*.10,.12,AZ*.10);globe.add(lamp);
  await Promise.all([model(),document.fonts.load('200px "Great Vibes"','To Yulia, with love from John')]);
  stand();glass();coconut();glows();table();burst();gift();size_();addEventListener('resize',size_);
  globe.visible=true;ren.compile(scene,cam);ren.render(scene,cam);globe.visible=false;pose(0);globe.visible=false;
  ui(0);$('#open').onclick=unwrap;$('#go').onclick=()=>{hint('');shake()};$('#dim').onclick=()=>dim(!darkTo);$('#fly').onclick=fly;$('#wrap').onclick=rewrap;visitor();$('#music').onclick=()=>stopMusic();label();
  let dx=0,dy=0;$('#c').addEventListener('pointerdown',e=>{dx=e.clientX;dy=e.clientY});$('#c').addEventListener('pointerup',e=>{if(Math.hypot(e.clientX-dx,e.clientY-dy)<8){if(wrapped)unwrap();else if(inT>0){if(inT>=1&&!inV&&!leaving&&!touch3(e.clientX,e.clientY))walk(e.clientX,e.clientY)}else if(onDoor(e.clientX,e.clientY))knock();else if(onKey(e.clientX,e.clientY)){hint('');music()}}});
  const tick=dt=>{U.t.value+=dt;lights(dt);const was=wrapped;opening(dt);if(openT>1.9&&!opening.h&&was){opening.h=1;wrapped=false;home();wrapped=true}if(openT<0)opening.h=0;if(moving||shakeT>=0){carry(dt);step(dt);need=true}flying(dt);gliding(dt);visiting(dt);cosyTick(dt);turning(dt);if(dark>.02&&!still)need=true};
  let last=performance.now(),slow=0;const loop=n=>{requestAnimationFrame(loop);const dt=Math.min((n-last)/1000,.05);
    const idle=!(moving||shakeT>=0||openT>=0||flyT>=0||homing||doorV||(inT>0&&inT<1)||walkT<1);if(idle&&(dark>.02||play||radio.on||inT>0)&&windT<0&&n-last<30)return;last=n;if(window.hold)return;
    if(dt>.034&&!idle){if(++slow>45&&ren.getPixelRatio()>1.01){ren.setPixelRatio(Math.max(1,ren.getPixelRatio()-.5));size2();slow=0}}else if(slow)slow--;
    tick(dt);if(flyT<0&&shakeT<0&&inT<=0)ctl.update();settle();if(need){need=false;ren.render(scene,cam)}};requestAnimationFrame(loop);
  const size2=()=>{ren.setSize(innerWidth,innerHeight,false);for(const g of[halo,glit,glim])if(g)g.material.uniforms.h.value=innerHeight*ren.getPixelRatio()};
  window.ready3=true;window.dbg={touch3,act,radio,where,goTo,note:()=>$('#note').hidden,lens:v=>{lensV=v;lens()},at:(x,y,z,a,b)=>{wall(x,y,z,EYE);yaw=a;pitch=b;walkT=1;lookIn();need=true},door:()=>door,knock,enter,leave,look:(y,p)=>{yaw=y;pitch=p;lookIn();need=true},inside:()=>inT,EYE:()=>EYE,state:()=>({t:T-t0,om,shakeT,gy:globe.position.y}),vel,scene,cam,ctl,ren,run:(t,dt=1/40)=>{for(let a=0;a<t;a+=dt)tick(dt)},draw:()=>{if(flyT<0&&shakeT<0&&inT<=0)ctl.update();settle();ren.render(scene,cam);return ren.info.render.triangles},moving:()=>moving,p,ground,NF,R,CY,on,key:()=>key3.hit.getWorldPosition(new THREE.Vector3()).project(cam),FP:()=>FP,snd:()=>({AC,play,windT,pace,tooth}),SND,audio,fly:()=>flyT};
}
// The loading screen goes away only after the gift has really been drawn: the picture is finished on the
// graphics chip and two more frames have passed.
const load=$('#load'),frame=()=>new Promise(r=>requestAnimationFrame(r));
start().then(async()=>{ctl.update();ren.render(scene,cam);const gl=ren.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));await frame();await frame();
  load.classList.add('done');document.body.removeAttribute('aria-busy');setTimeout(()=>load.remove(),700)})
  .catch(e=>{load.classList.add('failed');$('#loadtext').textContent='The snow globe could not load here. Check the internet connection, or try a newer browser.';console.error(e)});
