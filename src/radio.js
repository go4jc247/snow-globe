// The cards on the little television: old carols whose copyright has long run out, played from their notes.
// melody: note:beats, one bar between bars; chords: one per bar, or two with a comma
const S=[
{name:'Sleigh Ride Station',tune:'Jingle Bells',bpm:176,beats:4,voice:['box','piano'],gain:1,bells:1,
 m:'D4:1 B4:1 A4:1 G4:1|D4:3 D4:.5 D4:.5|D4:1 B4:1 A4:1 G4:1|E4:4|E4:1 C5:1 B4:1 A4:1|F#4:4|D5:1 D5:1 C5:1 A4:1|B4:4|D4:1 B4:1 A4:1 G4:1|D4:4|D4:1 B4:1 A4:1 G4:1|E4:3 E4:1|E4:1 C5:1 B4:1 A4:1|D5:1 D5:1 D5:1 D5:1|E5:1 D5:1 C5:1 A4:1|G4:2 D5:2|B4:1 B4:1 B4:2|B4:1 B4:1 B4:2|B4:1 D5:1 G4:1.5 A4:.5|B4:4|C5:1 C5:1 C5:1.5 C5:.5|C5:1 B4:1 B4:1 B4:.5 B4:.5|B4:1 A4:1 A4:1 B4:1|A4:2 D5:2|B4:1 B4:1 B4:2|B4:1 B4:1 B4:2|B4:1 D5:1 G4:1.5 A4:.5|B4:4|C5:1 C5:1 C5:1.5 C5:.5|C5:1 B4:1 B4:1 B4:.5 B4:.5|D5:1 D5:1 C5:1 A4:1|G4:4',
 c:'G|G|G|C|Am|D|D|G|G|G|G|C|Am|D|D|G|G|G|G|G|C|G|A|D|G|G|G|G|C|G|D|G'},
{name:'Sleepy Snowfall',tune:'Silent Night',bpm:92,beats:3,voice:['pad','harp'],gain:1.15,
 m:'G4:1.5 A4:.5 G4:1|E4:3|G4:1.5 A4:.5 G4:1|E4:3|D5:2 D5:1|B4:3|C5:2 C5:1|G4:3|A4:2 A4:1|C5:1.5 B4:.5 A4:1|G4:1.5 A4:.5 G4:1|E4:3|A4:2 A4:1|C5:1.5 B4:.5 A4:1|G4:1.5 A4:.5 G4:1|E4:3|D5:2 D5:1|F5:1.5 D5:.5 B4:1|C5:3|E5:3|C5:1 G4:1 E4:1|G4:1.5 F4:.5 D4:1|C4:3|C4:3',
 c:'C|C|C|C|G|G|C|C|F|F|C|C|F|F|C|C|G|G|C|C|C|G|C|C'},
{name:'By the Fireplace',tune:'O Christmas Tree',bpm:104,beats:3,voice:['piano','piano'],gain:1,
 m:'-:2 C4:1|F4:.75 F4:.25 F4:1 G4:1|A4:.75 A4:.25 A4:1.5 A4:.5|G4:.5 A4:.5 Bb4:1 E4:1|G4:1 F4:1 C4:1|F4:.75 F4:.25 F4:1 G4:1|A4:.75 A4:.25 A4:1.5 A4:.5|G4:.5 A4:.5 Bb4:1 E4:1|G4:1 F4:1.5 C5:.5|C5:.5 A4:.5 D5:1.5 C5:.5|C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5|Bb4:.5 G4:.5 C5:1.5 Bb4:.5|Bb4:.5 A4:.5 A4:1 C4:1|F4:.75 F4:.25 F4:1 G4:1|A4:.75 A4:.25 A4:1.5 A4:.5|G4:.5 A4:.5 Bb4:1 E4:1|G4:1 F4:2',
 c:'-|F|F|C7|F|F|F|C7|F|Bb|C7|C7|F|F|F|C7|F'},
{name:'Merry and Bright',tune:'We Wish You a Merry Christmas',bpm:150,beats:3,voice:['box','harp'],gain:1,bells:1,
 m:'-:2 D4:1|G4:1 G4:.5 A4:.5 G4:.5 F#4:.5|E4:1 E4:1 E4:1|A4:1 A4:.5 B4:.5 A4:.5 G4:.5|F#4:1 D4:1 D4:1|B4:1 B4:.5 C5:.5 B4:.5 A4:.5|G4:1 E4:1 D4:.5 D4:.5|E4:1 A4:1 F#4:1|G4:2 D4:1|G4:1 G4:1 G4:1|F#4:2 F#4:1|G4:1 F#4:1 E4:1|D4:2 A4:1|B4:1 A4:1 G4:1|D5:1 D4:1 D4:.5 D4:.5|E4:1 A4:1 F#4:1|G4:2 D4:1|G4:1 G4:.5 A4:.5 G4:.5 F#4:.5|E4:1 E4:1 E4:1|A4:1 A4:.5 B4:.5 A4:.5 G4:.5|F#4:1 D4:1 D4:1|B4:1 B4:.5 C5:.5 B4:.5 A4:.5|G4:1 E4:1 D4:.5 D4:.5|E4:1 A4:1 F#4:1|G4:3',
 c:'-|G|C|A|D|B|Em|D|G|G|D|G|D|G|G|D|G|G|C|A|D|B|Em|D|G'},
{name:'Holly Jolly Hall',tune:'Deck the Halls',bpm:152,beats:4,voice:['harp','piano'],gain:1.1,
 m:'C5:1.5 Bb4:.5 A4:1 G4:1|F4:1 G4:1 A4:1 F4:1|G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5|F4:1 E4:1 F4:2|C5:1.5 Bb4:.5 A4:1 G4:1|F4:1 G4:1 A4:1 F4:1|G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5|F4:1 E4:1 F4:2|G4:1.5 A4:.5 Bb4:1 G4:1|A4:1.5 Bb4:.5 C5:1 G4:1|A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1|E5:1 D5:1 C5:2|C5:1.5 Bb4:.5 A4:1 G4:1|F4:1 G4:1 A4:1 F4:1|D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5|A4:1 G4:1 F4:2',
 c:'F|F|C7,F|C7,F|F|F|C7,F|C7,F|C7|F|F|G,C|F|F|Bb,F|C7,F'},
{name:'Starlight Choir',tune:'Joy to the World',bpm:132,beats:4,voice:['pad','box'],gain:1.1,
 m:'D5:2 C#5:1.5 B4:.5|A4:3 G4:1|F#4:2 E4:2|D4:3 A4:1|B4:3 B4:1|C#5:3 C#5:1|D5:3 D5:1|D5:1 C#5:1 B4:1 A4:1|A4:1.5 G4:.5 F#4:1 D5:1|D5:1 C#5:1 B4:1 A4:1|A4:1.5 G4:.5 F#4:1 F#4:1|F#4:1 F#4:1 F#4:1 F#4:.5 G4:.5|A4:3 G4:.5 F#4:.5|E4:1 E4:1 E4:1 E4:.5 F#4:.5|G4:3 F#4:.5 E4:.5|D4:1 D5:2 B4:1|A4:1.5 G4:.5 F#4:1 G4:1|F#4:2 E4:2|D4:4',
 c:'D|D|D,A|D|G|A|D|D|D|D|D|D|D|A|A|D,G|D|D,A|D'}];
const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11},midi=s=>N[s[0]]+(s[1]==='#'?1:s[1]==='b'?-1:0)+12*(+s.at(-1)+1);
const chord=s=>{const r=N[s[0]]+(s[1]==='b'?-1:0)+48,q=s.includes('7')?[0,4,10]:s.endsWith('m')?[0,3,7]:[0,4,7];return q.map(v=>r+v)};
export const STATIONS=S.map(s=>{const at=new Map(),put=(t,n)=>{t=Math.round(t*48)/48;at.has(t)||at.set(t,[]);n&&at.get(t).push(n)};const bars=s.m.split('|'),ch=s.c.split('|');
  if(bars.length!==ch.length)throw Error('chords '+s.tune);bars.forEach((b,i)=>{let t=i*s.beats;for(const x of b.trim().split(' ')){const[p,d]=x.split(':');if(p!=='-')put(t,[midi(p)+12,+d,.30]);t+=+d}if(Math.abs(t-(i+1)*s.beats)>1e-6)throw Error('bar '+i+' '+s.tune);
    if(ch[i]==='-')return;const cs=ch[i].split(','),w=s.beats/cs.length;cs.forEach((c,j)=>{const n=chord(c),t0=i*s.beats+j*w;put(t0,[n[0]+(n[0]>54?-12:0),w,.17]);for(let k=1;k<w;k++)for(const q of k%2?n.slice(1):[n[0]+12])put(t0+k,[q+(q<58?12:0),1,.085])})});
  const k=[...at.keys()].sort((a,b)=>a-b),end=bars.length*s.beats;return{...s,events:k.map((t,i)=>({notes:at.get(t),next:(k[i+1]??end)-t,bell:Number.isInteger(t)&&t>=s.beats}))}});
// the picture on a card: drawn, with snow that falls while the music plays
const BG=[['#1b4f8f','#8fd0f2'],['#131a4a','#5a5fb0'],['#5a1f16','#e0813c'],['#b3174a','#ff9dbf'],['#0f5a37','#6fcf8e'],['#4a1a6e','#f0a35c']];
export function art(g,w,h,i,t,on){const q=Math.min(w,h),B=g.createLinearGradient(0,0,0,h);B.addColorStop(0,BG[i][0]);B.addColorStop(1,BG[i][1]);g.save();g.globalAlpha=1;g.fillStyle=B;g.fillRect(0,0,w,h);
  g.fillStyle='#fffdf6';for(let k=0;k<26;k++){const a=(k*.618)%1,s=.05+.05*((k*.37)%1),y=((k*.283+(on?t*s:0))%1);g.globalAlpha=.75;g.beginPath();g.arc((a+.02*Math.sin(t+k))*w,y*h,q*(.007+.008*((k*.71)%1)),0,7);g.fill()}g.globalAlpha=1;
  g.fillStyle='#fff';g.beginPath();g.moveTo(0,h);g.lineTo(0,h*.80);g.quadraticCurveTo(w*.3,h*.68,w*.58,h*.80);g.quadraticCurveTo(w*.8,h*.88,w,h*.76);g.lineTo(w,h);g.fill();
  g.translate(w/2,h*.44);const s=q/100;g.scale(s,s);if(on)g.rotate(Math.sin(t*3)*.05);const P=(c,f)=>{g.fillStyle=c;g.beginPath();f();g.fill()},star=(x,y,r)=>{for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,z=k%2?r*.45:r;g.lineTo(x+z*Math.cos(a),y+z*Math.sin(a))}};
  if(i===0){for(const x of[-15,15]){g.save();g.translate(x,2);g.rotate(x*.018);P('#ffd24a',()=>{g.moveTo(-15,15);g.quadraticCurveTo(-11,10,-10,-2);g.arc(0,-4,10,Math.PI,0);g.quadraticCurveTo(11,10,15,15);g.closePath()});P('#c98a12',()=>g.arc(0,18,4.5,0,7));g.restore()}P('#e0314f',()=>{g.ellipse(-10,-18,10,6,.4,0,7);g.ellipse(10,-18,10,6,-.4,0,7)});P('#b3174a',()=>g.arc(0,-17,4,0,7))}
  else if(i===1){g.fillStyle='#ffeeb0';g.beginPath();g.arc(0,0,22,.55,5.1);g.arc(9,-5,17,4.6,.95,true);g.fill();for(const[x,y,r]of[[26,-16,6],[33,8,4],[17,2,5]])P('#fff6cf',()=>star(x,y,r))}
  else if(i===2){for(const[y,r]of[[-22,14],[-8,20],[8,26]])P('#1f8a4c',()=>{g.moveTo(0,y-12);g.lineTo(r,y+12);g.lineTo(-r,y+12)});P('#7a3b1a',()=>g.rect(-5,20,10,9));P('#ffd24a',()=>star(0,-36,8));[[-6,-12,'#ff5c93'],[8,-2,'#ffd24a'],[-11,4,'#4db8ff'],[2,12,'#ff3b30'],[15,15,'#ff5c93']].forEach(([x,y,c])=>P(c,()=>g.arc(x,y,3,0,7)))}
  else if(i===3){P('#fff',()=>g.rect(-22,-8,44,32));P('#e0314f',()=>{g.rect(-5,-8,10,32);g.rect(-25,-14,50,9)});P('#ffd24a',()=>{g.ellipse(-10,-20,11,6,.5,0,7);g.ellipse(10,-20,11,6,-.5,0,7)});P('#c98a12',()=>g.arc(0,-16,4,0,7))}
  else if(i===4){for(const a of[-.5,.5,Math.PI/2]){g.save();g.rotate(a===Math.PI/2?0:0);g.translate(a===Math.PI/2?0:a*46,a===Math.PI/2?-16:-1);g.rotate(a===Math.PI/2?Math.PI/2:a*.9);P('#0c7a3f',()=>{g.moveTo(-20,0);g.quadraticCurveTo(-13,-4,-11,-11);g.quadraticCurveTo(-4,-6,0,-12);g.quadraticCurveTo(5,-6,11,-11);g.quadraticCurveTo(13,-4,20,0);g.quadraticCurveTo(13,4,11,11);g.quadraticCurveTo(5,6,0,12);g.quadraticCurveTo(-4,6,-11,11);g.quadraticCurveTo(-13,4,-20,0)});g.restore()}for(const[x,y]of[[-6,6],[6,6],[0,-4]])P('#e8203a',()=>g.arc(x,y,6.5,0,7))}
  else{P('#ffe27a',()=>star(0,-2,30));P('#fff6cf',()=>star(0,-2,16))}
  g.restore()}
