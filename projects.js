const PHONE=matchMedia('(max-width:900px) and (max-aspect-ratio:1/1)');
// Project scenes. Each one is an illustration drawn live; swap in a recording later by replacing its .stage content.
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
const mouse={x:0,y:0,tx:0,ty:0};
if(!calm)addEventListener('pointermove',e=>{mouse.tx=e.clientX/innerWidth*2-1;mouse.ty=e.clientY/innerHeight*2-1},{passive:true});

// The row under each scene: steps play one after another, or on click
function steps(root,ms,change){
  const b=[...root.querySelectorAll('.steps button')];let at=0,t=0;
  const go=i=>{at=i;t=0;b.forEach((e,k)=>{e.setAttribute('aria-pressed',k===i);e.style.setProperty('--t',0)});change(i)};
  b.forEach((e,i)=>e.onclick=()=>go(i));go(0);root.addEventListener('show',()=>go(0));
  return d=>{t+=d*1000;b[at].style.setProperty('--t',clamp(t/ms));if(t>ms)go((at+1)%b.length);return t/1000};
}
// Runs only while the scene is on screen
function play(root,frame){
  let id=0,last=0,on=false;const f=n=>{if(!root.classList.contains('on')){id=0;return}id=on&&!calm?requestAnimationFrame(f):0;if(PHONE.matches&&last&&n-last<30)return;const d=Math.min(.05,(n-last)/1000||0);last=n;mouse.x+=(mouse.tx-mouse.x)*.03;mouse.y+=(mouse.ty-mouse.y)*.03;frame(d,n/1000)};
  const wake=()=>{if(on&&!id){last=0;id=requestAnimationFrame(f)}};root.addEventListener('show',wake);
  new IntersectionObserver(l=>{on=l[l.length-1].isIntersecting;wake()},{threshold:.02}).observe(root);
  return()=>frame(0,performance.now()/1000); // draws at once, so a resize never shows an empty picture
}
// a new size is drawn in the same moment, so the picture is never empty
const watch=(cv,size,draw)=>{let w=cv.clientWidth,h=cv.clientHeight;new ResizeObserver(()=>{if(cv.clientWidth===w&&cv.clientHeight===h)return;w=cv.clientWidth;h=cv.clientHeight;size();if(w)draw()}).observe(cv)};
const fit=(cv,w,h)=>{const q=Math.min(devicePixelRatio||1,2);cv.width=Math.round(w*q);cv.height=Math.round(h*q);const g=cv.getContext('2d');g.setTransform(q,0,0,q,0,0);return g};

/* ---------- pipeline: a pipe crossing a landscape made of contour lines ---------- */
{
  const root=document.querySelector('.pipe'),cv=root.querySelector('canvas'),say=root.querySelector('.say');let g,W,H,S,cx,cy,narrow;
  const bumps=[[-1.1,-.75,.5,.55],[-.2,-1.05,.42,.62],[.75,-.8,.55,.5],[1.55,-.35,.4,.42],[-1.6,.35,.5,.4],[.35,.85,.45,.34],[1.25,.8,.5,.4],[-.55,.75,.4,.3]];
  const land=(x,z)=>{let h=.05*Math.sin(x*3.1+z*2)+.04*Math.cos(z*4.3-x*1.7);for(const[a,b,s,k]of bumps)h+=k*Math.exp(-((x-a)**2+(z-b)**2)/(s*s*.62));const p=Math.exp(-((z-path(x))**2)/.045);return h*(1-.72*p)};
  const path=x=>.16*Math.sin(x*1.9+.4)+.05;
  // contour lines: marching squares over the height map, joined into long strokes
  const lines=[];{const X=132,Z=84,x0=-2.1,x1=2.1,z0=-1.45,z1=1.25,v=[];for(let j=0;j<=Z;j++)for(let i=0;i<=X;i++)v.push(land(mix(x0,x1,i/X),mix(z0,z1,j/Z)));
    for(let L=-.02;L<.75;L+=.042){const next=new Map(),pt=new Map(),K=(i,j,o)=>(j*(X+1)+i)*2+o,add=(a,b)=>{for(const[p,q]of[[a,b],[b,a]]){if(!next.has(p))next.set(p,[]);next.get(p).push(q)}};
      const edge=(i,j,o)=>{const a=v[j*(X+1)+i],b=o?v[(j+1)*(X+1)+i]:v[j*(X+1)+i+1],t=(L-a)/(b-a),k=K(i,j,o);if(!pt.has(k))pt.set(k,[mix(x0,x1,(i+(o?0:t))/X),L,mix(z0,z1,(j+(o?t:0))/Z)]);return k};
      for(let j=0;j<Z;j++)for(let i=0;i<X;i++){const a=v[j*(X+1)+i]>L,b=v[j*(X+1)+i+1]>L,c=v[(j+1)*(X+1)+i+1]>L,d=v[(j+1)*(X+1)+i]>L,e=[];if(a!==b)e.push(edge(i,j,0));if(b!==c)e.push(edge(i+1,j,1));if(c!==d)e.push(edge(i,j+1,0));if(d!==a)e.push(edge(i,j,1));for(let k=0;k+1<e.length;k+=2)add(e[k],e[k+1])}
      const used=new Set();for(const pass of[1,2])for(const[k,n]of next){if(used.has(k)||(pass===1&&n.length!==1))continue;const l=[];let c=k;while(c!==undefined){used.add(c);l.push(pt.get(c));c=next.get(c).find(q=>!used.has(q))}if(pass===2&&next.get(k).length>1&&l.length>2)l.push(l[0]);if(l.length>5)lines.push([L,l])}}}
  // grouped by height, every second point kept
  const levels=[...lines.reduce((m,[L,l])=>{const f=[];l.forEach((p,i)=>{if(l.length<70||i%2===0||i===l.length-1)f.push(p[0],p[2])});if(!m.has(L))m.set(L,[]);m.get(L).push(f);return m},new Map)];
  const N=140,A=-.98,B=1.1,pipe=Array.from({length:N+1},(_,i)=>{const x=mix(A,B,i/N),z=path(x);return[x,land(x,z)+.03,z]});
  const sens=[.1,.3,.5,.7,.9].map((u,i)=>({u,base:66-i*6,real:66-i*6,twin:66-i*6}));
  let yaw=0,pitch=.62,seen=-9; // on phones the readings change about twice a second
  const size=()=>{const r=cv.getBoundingClientRect();W=r.width;H=r.height;narrow=W<700||PHONE.matches;g=fit(cv,W,H);S=narrow?Math.min(W*.79,H*1.22):Math.min(W*.48,H*.94);cx=narrow?W*.455:W*.665;cy=narrow?H*.56:H*.575};
  const P=([x,y,z])=>{const c=Math.cos(yaw),s=Math.sin(yaw),X=x*c-z*s,Z=x*s+z*c,cp=Math.cos(pitch),sp=Math.sin(pitch),Y=y*cp-Z*-sp*-1,D=Z*cp+y*sp,k=S*.98/(3-D)*1.55;return[cx+X*k,cy-Y*k,D]};
  const stroke=(pts,from=0,to=pts.length)=>{g.beginPath();for(let i=from;i<to;i++){const p=pts[i];i===from?g.moveTo(p[0],p[1]):g.lineTo(p[0],p[1])}g.stroke()};
  const words=['Every sensor matches the digital twin.','Pressure drops at every sensor after one point.','One sensor jumps while the others agree.','One sensor stays frozen while the pipeline changes.'];
  let mode=0,hit=0;const tick=steps(root,6500,i=>{mode=i;say.textContent=words[i]});
  const frame=(d,n)=>{if(!W)return;const t=tick(d),k=ease(clamp((t-.7)/1.6)),end=1-ease(clamp((t-5.7)/.8)),q=k*end;yaw=.1*Math.sin(n*.09)+mouse.x*.07;pitch=.62+.03*Math.sin(n*.13)-mouse.y*.04;
    sens.forEach((s,i)=>{const noise=.25*Math.sin(n*2.1+i*1.7)+.15*Math.sin(n*5.3+i);let real=s.base,twin=s.base;
      if(mode===1&&i>=2)real-=q*(17-(i-2)*1.5);if(mode===2&&i===3)real+=q*(9+9*Math.sin(n*9)*Math.sin(n*3.7));if(mode===3){twin-=q*14;if(i!==1)real-=q*14}
      s.real=real+(mode===3&&i===1&&q>.05?0:noise);s.twin=twin;s.off=clamp((Math.abs(s.real-s.twin)-3)/6)});if(!PHONE.matches||!(n-seen<.45&&n>=seen)){seen=n;sens.forEach(s=>s.txt=s.real.toFixed(1)+' bar')}
    g.clearRect(0,0,W,H);g.lineJoin=g.lineCap='round';
    g.lineWidth=1;{const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),F=S*1.519; // one stroke per height keeps this light
      for(const[L,ls]of levels){g.strokeStyle=`rgba(0,0,0,${(.12+L*.4).toFixed(3)})`;g.beginPath();for(const l of ls)for(let i=0;i<l.length;i+=2){const x=l[i],z=l[i+1],Z=x*s+z*c,k=F/(3-Z*cp-L*sp),X=cx+(x*c-z*s)*k,Y=cy-(L*cp-Z*sp)*k;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke()}}
    const p=pipe.map(P),cut=mode===1?Math.round(N*.4):N+1;
    g.strokeStyle='#f6f6f6';g.lineWidth=narrow?11:16;stroke(p);g.strokeStyle='#8d8d8d';g.lineWidth=narrow?5:7;stroke(p);g.strokeStyle='#f6f6f6';g.lineWidth=narrow?2.6:4;stroke(p);
    // oil moving through; past a leak there is less of it
    g.lineWidth=narrow?2:2.6;g.setLineDash([16,20]);g.lineDashOffset=-n*46;g.strokeStyle='#000';stroke(p,0,Math.min(cut+1,N+1));if(cut<=N){g.strokeStyle=`rgba(0,0,0,${1-.72*q})`;stroke(p,cut,N+1)}g.setLineDash([]);
    if(mode===1&&q>.02){const c=p[cut];for(let i=0;i<34;i++){const a=(n*.6+i/34)%1,w=i*2.4;g.fillStyle=`rgba(0,0,0,${(1-a)*.85*q})`;g.beginPath();g.arc(c[0]+Math.cos(w)*a*46,c[1]-(26+34*Math.abs(Math.sin(w)))*a*1.5+a*a*104,2.7*(1-a*.5),0,TAU);g.fill()}}
    // a derrick at the wellhead and a storage tank at the terminal
    {const z=narrow?.62:1,[x,y]=p[0],[u,v]=p[N];g.strokeStyle='#000';g.lineWidth=1.4;g.fillStyle='#f6f6f6';g.beginPath();g.moveTo(x-15*z,y);g.lineTo(x-4*z,y-62*z);g.lineTo(x+4*z,y-62*z);g.lineTo(x+15*z,y);g.closePath();g.fill();g.stroke();
      for(let i=0;i<4;i++){const a=i/4,b=(i+1)/4,e=t=>mix(15,4,t)*z,f=t=>y-62*z*t;stroke([[x-e(a),f(a)],[x+e(b),f(b)]]);stroke([[x+e(a),f(a)],[x-e(b),f(b)]]);stroke([[x-e(b),f(b)],[x+e(b),f(b)]])}
      const w=26*z,h=34*z;g.beginPath();g.ellipse(u,v+4*z,w,8*z,0,0,Math.PI);g.lineTo(u-w,v-h);g.ellipse(u,v-h,w,8*z,0,Math.PI,TAU);g.lineTo(u+w,v+4*z);g.fill();g.stroke();g.beginPath();g.ellipse(u,v-h,w,8*z,0,0,TAU);g.stroke();for(const o of[.33,.66])stroke(Array.from({length:13},(_,i)=>{const a=i/12*Math.PI;return[u+Math.cos(a)*w,v+4*z-(h+4*z)*o+Math.sin(a)*8*z]}))}
    // sensors: white dot is the reading, ring is what the twin expects
    const up=v=>v*.0088,at=(s,v)=>{const b=pipe[Math.round(s.u*N)];return P([b[0],b[1]+up(v),b[2]])};
    g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;g.setLineDash([3,6]);stroke(sens.map(s=>at(s,s.twin)));g.setLineDash([]);
    g.textAlign='center';sens.forEach(s=>{const b=P(pipe[Math.round(s.u*N)]),r=at(s,s.real),w=at(s,s.twin),lo=Math.min(r[1],w[1]);
      g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1;stroke([b,r[1]<w[1]?r:w]);g.fillStyle='#000';g.beginPath();g.arc(b[0],b[1],3,0,TAU);g.fill();
      g.strokeStyle='#000';g.lineWidth=1.4;g.beginPath();g.arc(w[0],w[1],narrow?8:10,0,TAU);g.fillStyle='#f6f6f6';g.fill();g.stroke();
      g.fillStyle='#000';g.beginPath();g.arc(r[0],r[1],narrow?4:5,0,TAU);g.fill();
      if(s.off>.02)for(const o of[0,.5]){const a=(n*.7+o)%1;g.strokeStyle=`rgba(0,0,0,${(1-a)*s.off})`;g.lineWidth=1.5;g.beginPath();g.arc(r[0],r[1],8+a*26,0,TAU);g.stroke()}
      if(!narrow||s.off>.4||[0,2,4].includes(sens.indexOf(s))){g.font=`600 ${narrow?13:15}px Inter,Helvetica,sans-serif`;g.lineWidth=5;g.strokeStyle='#f6f6f6';const y=lo-(narrow?16:20);g.strokeText(s.txt,r[0],y);g.fillStyle=`rgba(0,0,0,${.75+.25*s.off})`;g.fillText(s.txt,r[0],y)}});
    g.font=`400 ${narrow?13:15}px Inter,Helvetica,sans-serif`;g.lineWidth=5;for(const[i,w]of[[0,'Wellhead'],[N,'Terminal']]){const e=p[i],y=e[1]+(narrow?26:34);g.strokeStyle='#f6f6f6';g.strokeText(w,e[0],y);g.fillStyle='#3a3a3a';g.fillText(w,e[0],y)}
  };
  size();const once=play(root,frame);watch(cv,size,once);
  window.__pipe=(m,t)=>{root.querySelectorAll('.steps button')[m].click();tick(t-.0001);size();frame(0,t+3)};
}

/* ---------- Bayan: loose letters around a phone that puts the sentence in order ---------- */
{
  const root=document.querySelector('.bayan'),cv=root.querySelector('canvas'),phone=root.querySelector('.phone'),txt=[...phone.querySelectorAll('.t')],bars=[...phone.querySelectorAll('.wave i')],say=root.querySelector('.say');let g,W,H,c={x:0,y:0,w:0,h:0};
  const read=[...txt[2].querySelectorAll('span')],abc='ابتثجحخدذرزسشصضطظعغفقكلمنهوي';let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const L=Array.from({length:64},(_,i)=>({a:abc[i%abc.length],x:rnd(),y:rnd(),z:.25+rnd()*.75,r:rnd()*TAU,w:(rnd()-.5)*.35,v:.006+rnd()*.012,p:rnd()*TAU})).sort((a,b)=>a.z-b.z);
  const size=()=>{const r=cv.getBoundingClientRect(),q=phone.getBoundingClientRect();W=r.width;H=r.height;g=fit(cv,W,H);c={x:q.left-r.left+q.width/2,y:q.top-r.top+q.height/2,w:q.width,h:q.height}};
  const words=['A formal sentence, hard to read with dyslexia.','The same meaning in simpler words.','Vowel marks show how each word sounds.','Each word is highlighted as it is read aloud.'];
  let mode=0;const tick=steps(root,5600,i=>{mode=i;say.textContent=words[i];txt.forEach((e,k)=>e.classList.toggle('on',k===Math.min(i,2)));phone.classList.toggle('read',i===3)});
  const frame=(d,n)=>{if(!W)return;const t=tick(d),narrow=W<700||PHONE.matches,calmness=[0,.45,.75,1][mode];
    g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';
    for(const l of L){l.y-=l.v*d*(1.4-calmness);if(l.y<-.12)l.y=1.12;l.r+=l.w*d*(1.2-calmness);const x0=narrow?0:.42,x=(x0+(1-x0)*l.x)*W+Math.sin(n*.3+l.p)*14*l.z-mouse.x*26*l.z,y=l.y*H-mouse.y*18*l.z,f=narrow?1:clamp((x/W-.4)/.1),e=clamp(1-Math.abs(l.y-.5)*1.7+.35);
      g.save();g.translate(x,y);g.rotate(Math.sin(l.r)*.9);g.font=`400 ${Math.round((narrow?20:26)+l.z*l.z*(narrow?46:92))}px 'IBM Plex Sans Arabic','Noto Sans Arabic',Tahoma,sans-serif`;g.fillStyle=`rgba(0,0,0,${((.05+.2*(1-l.z))*f*e).toFixed(3)})`;g.fillText(l.a,0,0);g.restore()}
    if(mode===3)for(let i=0;i<4;i++){const a=(n*.28+i/4)%1,k=c.w*.62+a*W*.3;g.strokeStyle=`rgba(0,0,0,${((1-a)*.32*clamp(t*1.5)).toFixed(3)})`;g.lineWidth=1.5;for(const s of[0,Math.PI]){g.beginPath();g.arc(c.x,c.y,k,s-.55,s+.55);g.stroke()}}
    const w=mode===3?Math.floor((t-.5)/1.35):-1;read.forEach((e,i)=>e.classList.toggle('hi',i===w));const loud=mode===3&&w>=0&&w<read.length;
    bars.forEach((b,i)=>b.style.transform=`scaleY(${(loud?.18+.82*Math.abs(Math.sin(n*5.2+i*.9)*Math.sin(n*2.3+i*.37)):.1).toFixed(3)})`)};
  size();const once=play(root,frame);watch(cv,size,once);
  window.__bayan=(m,t)=>{root.querySelectorAll('.steps button')[m].click();tick(t-.0001);size();frame(0,t+3)};
}

/* ---------- shared by the scenes below ---------- */
// words: one line per step. draw gets w, how present each step is from 0 to 1, so steps melt into each other
function scene(sel,ms,words,draw,start){
  const root=document.querySelector(sel),cv=root.querySelector('canvas'),say=root.querySelector('.say'),w=words.map((_,i)=>i?0:1),dark=root.classList.contains('dark');let g,o={},mode=0,t=0;
  const size=()=>{const r=cv.getBoundingClientRect(),W=r.width,H=r.height,narrow=W<700||PHONE.matches;if(!W){o.W=0;return}g=fit(cv,W,H);o={W,H,narrow,cx:narrow?W/2:W*.69,cy:narrow?H*.5:H*.48,S:narrow?Math.min(W*.335,H*.42):Math.min(W*.235,H*.335)}};
  const tick=steps(root,ms,i=>{mode=i;say.textContent=words[i];start&&start(i)});
  const cam=(yaw,pitch,z=1,dx=0,dy=0,D=4)=>{const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),Q=Math.sin(pitch);return(x,y,q)=>{const X=x*c-q*s,Z=x*s+q*c,k=o.S*z*D/(D-Z*C-y*Q);return[o.cx+X*k+dx,o.cy-(y*C-Z*Q)*k+dy,k/o.S]}};
  const ink=a=>dark?`rgba(255,255,255,${clamp(a).toFixed(3)})`:`rgba(0,0,0,${clamp(a).toFixed(3)})`,paper=dark?'#000':'#f4f4f4';
  const line=(p,a=1,lw=1.2,close)=>{if(a<.01)return;g.strokeStyle=ink(a);g.lineWidth=lw;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(close)g.closePath();g.stroke()};
  const dot=(x,y,r,a=1,ring)=>{if(a<.01||r<=0)return;g.beginPath();g.arc(x,y,r,0,TAU);if(ring){g.fillStyle=paper;g.globalAlpha=clamp(a);g.fill();g.globalAlpha=1;g.strokeStyle=ink(a);g.lineWidth=1.5;g.stroke()}else{g.fillStyle=ink(a);g.fill()}};
  const text=(s,x,y,a=1,px=15,b=600,al='center')=>{if(a<.02)return;g.font=`${b} ${px}px Inter,Helvetica,Arial,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.globalAlpha=clamp(a);g.lineWidth=5;g.strokeStyle=paper;g.strokeText(s,x,y);g.fillStyle=dark?'#fff':'#000';g.fillText(s,x,y);g.globalAlpha=1};
  const frame=(d,n)=>{if(!o.W)return;t=tick(d);w.forEach((v,i)=>w[i]=mix(v,i===mode?1:0,1-Math.exp(-d*3.4)));g.clearRect(0,0,o.W,o.H);g.lineJoin=g.lineCap='round';draw({...o,g,w,t,n,mode,cam,ink,line,dot,text,paper})};
  size();const once=play(root,frame);watch(cv,size,once);
  root.show=(m,at)=>{root.querySelectorAll('.steps button')[m].click();size();tick(at);w.forEach((_,i)=>w[i]=i===m?1:0);frame(0,at+3)};
}
const seeded=s=>()=>(s=s*16807%2147483647)/2147483647,pulse=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];

/* ---------- Teachly: a school, the people around it, then many schools kept apart ---------- */
{
  const box=(x,z,w,h,d,y=0)=>[[[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]],[[x-w,y+h,z-d],[x+w,y+h,z-d],[x+w,y+h,z+d],[x-w,y+h,z+d]]];
  const roles=['Student','','Teacher','','Parent','','Administrator','',''],spots=[[0,0],[-1.75,-.95],[1.8,-.8],[-1.5,1.05],[1.65,1.1]];
  scene('.teachly',6200,['Everyone in a school works in one place.','Each person gets a dashboard made for their role.','One platform runs many schools at once.','The data of each school stays apart from the others.'],({W,H,S,narrow,w,n,t,cam,line,dot,text,g,ink,paper,cx,cy})=>{
    const far=w[2]+w[3],P=cam(.55+.12*Math.sin(n*.12)+mouse.x*.12,.52-mouse.y*.05,mix(1.02,narrow?.33:.4,ease(clamp(far))),0,S*mix(.24,.04,far),mix(4.6,13,clamp(far)));
    const school=(ox,oz,a,main)=>{if(a<.01)return;const T=(x,y,z)=>P(x+ox,y,z+oz);
      for(let i=1;i<=(main?7:5);i++){const r=.62+i*.13;line(Array.from({length:49},(_,k)=>{const q=k/48*TAU;return T(Math.cos(q)*r,0,Math.sin(q)*r)}),a*(.34-i*.04),1)}
      const solid=(b,al=1)=>{const[l,u]=b.map(f=>f.map(p=>T(...p))),fill=f=>{g.fillStyle=paper;g.beginPath();f.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();line(f,a*al,1.3,true)};for(const i of[0,1,3,2])fill([l[i],l[(i+1)%4],u[(i+1)%4],u[i]]);fill(u)};
      solid(box(-.36,-.06,.17,.3,.3));solid(box(.36,-.06,.17,.3,.3));solid(box(0,0,.2,.46,.32));
      for(const[x0,k,h]of[[-.36,2,.3],[.36,2,.3]])for(let r=0;r<2;r++)for(let c=0;c<k;c++){const x=x0-.09+c*.13,y=.05+r*.12;line([T(x,y,.24),T(x+.06,y,.24),T(x+.06,y+.07,.24),T(x,y+.07,.24)],a*(.45+.5*Math.max(0,Math.sin(n*.7+x*9+r*3))),1,true)}
      line([T(-.05,0,.32),T(-.05,.17,.32),T(.05,.17,.32),T(.05,0,.32)],a,1.2);const c=Array.from({length:21},(_,k)=>T(Math.cos(k/20*TAU)*.055,.33+Math.sin(k/20*TAU)*.055,.32));line(c,a,1.2);line([T(0,.33,.32),T(0,.37,.32)],a,1.2);line([T(0,.33,.32),T(.028,.33,.32)],a,1.2);
      const m=T(0,.46,0),f=T(0,.78,0);line([m,f],a,1.3);const q=[];for(let i=0;i<=8;i++)q.push(T(i*.022,.77-.012*Math.sin(n*4-i*.8),0));for(let i=8;i>=0;i--)q.push(T(i*.022,.66-.012*Math.sin(n*4-i*.8),0));g.fillStyle=ink(a*.9);g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.fill()};
    const ring=(ox,oz,a,count,names)=>{const spin=n*.1,R=1.2,c=P(ox,.3,oz),L=[];for(let i=0;i<count;i++){const q=spin+i/count*TAU,p=P(ox+Math.cos(q)*R,.26+.05*Math.sin(n*1.3+i*2),oz+Math.sin(q)*R),on=names?mix(1,Math.max(.25,1-Math.abs(((t*1.6-i)%count+count)%count-.5)*.9),w[1]):1;L.push([p,i,on])}
      L.sort((a,b)=>a[0][2]-b[0][2]);for(const[p,i,on]of L){line([c,p],a*.32*on,1);const u=(n*.45+i*.37)%1,b=pulse(i%2?p:c,i%2?c:p,u);dot(b[0],b[1],names?2.6:1.8,a*Math.sin(u*Math.PI));
        if(names){const z=(narrow?8:11)*(1+.35*w[1]*on);dot(p[0],p[1],z,a,true);dot(p[0],p[1]-z*.22,z*.3,a);g.fillStyle=ink(a);g.beginPath();g.arc(p[0],p[1]+z*.58,z*.5,Math.PI,TAU);g.fill();if(roles[i])text(roles[i],p[0],p[1]-z-13,a*mix(.75,1,on)*(1-far),narrow?13:15)}else dot(p[0],p[1],3.4,a,true)}};
    const O=spots.map((p,i)=>[p,i]).sort((a,b)=>P(a[0][0]*1.25,0,a[0][1]*1.25)[2]-P(b[0][0]*1.25,0,b[0][1]*1.25)[2]);
    for(const[[x,z],i]of O){const a=i?ease(clamp(far*1.6-i*.12)):1,X=x*1.25,Z=z*1.25;school(X,Z,a,!i);ring(X,Z,i?a:mix(1,.9,far),i?6:9,!i&&far<.5);
      // a dome closes over every school
      const q=w[3]*a;if(q>.01){const G=1.42;for(let k=1;k<=4;k++){const h=Math.PI/2*(1-ease(clamp(q*1.15))*(k/4.6)),y=Math.cos(h)*G,r=Math.sin(h)*G;line(Array.from({length:41},(_,m)=>P(X+Math.cos(m/40*TAU)*r,y*.8,Z+Math.sin(m/40*TAU)*r)),q*.5,1)}line(Array.from({length:49},(_,m)=>P(X+Math.cos(m/48*TAU)*G,0,Z+Math.sin(m/48*TAU)*G)),q,1.8);
        const u=(n*.33+i*.23)%1,th=n*.4+i,out=u<.5?u*2:2-u*2,e=P(X+Math.cos(th)*G*out,.12,Z+Math.sin(th)*G*out);dot(e[0],e[1],2.8,q)}}
    // the platform linking the schools
    if(w[2]>.02)for(let i=1;i<5;i++){const a=P(0,.5,0),b=P(spots[i][0]*1.25,.5,spots[i][1]*1.25),m=[(a[0]+b[0])/2,Math.min(a[1],b[1])-S*.22],c=Array.from({length:21},(_,k)=>{const u=k/20;return[(1-u)*(1-u)*a[0]+2*u*(1-u)*m[0]+u*u*b[0],(1-u)*(1-u)*a[1]+2*u*(1-u)*m[1]+u*u*b[1]]});line(c,w[2]*.6,1.2);const q=c[Math.floor(((n*.5+i*.25)%1)*20)];dot(q[0],q[1],3.2,w[2])}
  });
}

/* ---------- OptiFlow: a tracked hand moving the cursor of a small screen ---------- */
{
  // finger: base x,y, lean, three bone lengths. curl 0 is straight, 1 is closed
  const F=[[-.25,.95,-.13,[.42,.26,.2]],[0,1.01,-.02,[.47,.3,.22]],[.23,.95,.09,[.43,.28,.21]],[.43,.82,.22,[.33,.2,.17]]],L3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const bend=([x,y,a,l],c)=>{const p=[[x,y,0]];let q=0;l.forEach((d,i)=>{q+=c*[1.3,1.75,1][i];const o=p[p.length-1],u=Math.cos(q)*d;p.push([o[0]+Math.sin(a)*u,o[1]+Math.cos(a)*u,o[2]+Math.sin(q)*d])});return p};
  // pose: thumb tucked, index, middle, ring, little, pinch
  const OPEN=[0,.04,.02,.05,.08,0],POINT=[1,.02,.95,.97,1,0],PINCH=[0,.34,.24,.2,.18,1],SIGN=[[1,.02,.02,.97,1,0],[1,.96,.97,.98,1,0],[1,.02,.96,.97,.04,0]],WORD=[['Peace Sign','Open App'],['Closed Fist','Play / Pause'],['Rock On','Mute']];
  const path=n=>[.5+.36*Math.sin(n*.8),.46+.27*Math.sin(n*1.13+.9)],shake=n=>.03*Math.sin(n*37.1)+.024*Math.sin(n*53.7+1);
  scene('.opti',6200,['A webcam finds 21 points on the hand.','Raise one finger and the cursor follows, with the shake removed.','Pinch two fingers to click.','Hold a sign to open an app, pause or mute.'],({W,H,S,cx,cy,narrow,w,n,t,g,ink,paper,line,dot,text,cam})=>{
    const sum=w[0]+w[1]+w[2]+w[3]||1,q=clamp(t/6.2)*3,k=Math.min(2,Math.floor(q)),u=ease(clamp((q-k)*5)),sign=k?SIGN[k-1].map((v,i)=>mix(v,SIGN[k][i],u)):SIGN[0],press=clamp(Math.sin(n*2.6)*2.2),pinch=PINCH.map((v,i)=>i===5?press:i===1?mix(.16,v,press):v);
    const pose=OPEN.map((_,i)=>(w[0]*OPEN[i]+w[1]*POINT[i]+w[2]*pinch[i]+w[3]*sign[i])/sum),at=path(n),off=[(at[0]-.5)*S*.3*w[1],(at[1]-.46)*S*.26*w[1]];
    const hx=cx-S*(narrow?.52:.66),P0=cam(.3*Math.sin(n*.5)*(1-.6*w[1])-.12+mouse.x*.3,.06-mouse.y*.15,narrow?.6:.72,hx-cx+off[0],S*(narrow?.6:.72)*.95-S*.07+off[1],7),P=p=>P0(p[0],p[1],-p[2]*-1);
    const fing=F.map((f,i)=>bend(f,pose[i+1])),tip=fing[0][3],free=[[-.2,.2,.05],[-.47,.5,.1],[-.68,.75,.12],[-.85,.96,.12]],tuck=[[-.2,.2,.05],[-.4,.47,.2],[-.24,.68,.4],[-.02,.74,.44]],hold=[[-.2,.2,.05],[-.5,.52,.2],[(-.62+tip[0])/2,(.78+tip[1])/2,(.3+tip[2])/2],[tip[0]-.03,tip[1]-.03,tip[2]+.02]];
    const thumb=free.map((p,i)=>L3(L3(p,tuck[i],pose[0]),hold[i],pose[5]*.96+(w[2]/sum)*.0)),wrist=[0,0,0],B=S*(narrow?.6:.72)*.2;
    // silhouette: every part in ink first, then slightly thinner in paper, which leaves one clean outline
    const path2=p=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]))},fat=(p,wd,c)=>{g.strokeStyle=c;g.lineWidth=wd;path2(p);g.stroke()},palm=[[-.16,-.1,0],[-.2,.25,0],[-.27,.86,0],[0,.92,0],[.23,.86,0],[.4,.72,0],[.3,.25,0],[.16,-.1,0]].map(P),edge=ink(.85),T=thumb.map(P),fs=fing.map(f=>f.map(P)),W2=[1,1.04,1,.86];
    const slab=(c,wd)=>{g.fillStyle=g.strokeStyle=c;g.lineWidth=wd;path2(palm);g.closePath();g.fill();g.stroke()};
    slab(edge,B*.95+2.6);fs.forEach((f,i)=>{if(pose[i+1]<.4)fat(f,B*W2[i]+2.6,edge)});fat(T,B*1.08+2.6,edge);
    slab(paper,B*.95);fs.forEach((f,i)=>{if(pose[i+1]<.4)fat(f,B*W2[i],paper)});fat(T,B*1.08,paper);
    fs.forEach((f,i)=>{if(pose[i+1]>=.4){fat(f,B*W2[i]+2.6,edge);fat(f,B*W2[i],paper)}});if(pose[0]>=.5){fat(T.slice(1),B*1.08+2.6,edge);fat(T,B*1.08,paper)}
    // the 21 points
    const pt=[P(wrist),...T,...fs.flat()],seen=i=>w[0]>.5?clamp(t*9-i*.42):1,bone=(a,b)=>line([pt[a],pt[b]],.5*Math.min(seen(a),seen(b)),1.5);[[0,1],[1,2],[2,3],[3,4],[0,5],[5,9],[9,13],[13,17],[0,17]].forEach(b=>bone(...b));for(let f=0;f<4;f++)for(let j=0;j<3;j++)bone(5+f*4+j,6+f*4+j);
    pt.forEach((p,i)=>dot(p[0],p[1],(narrow?2.6:3.8)*seen(i)*(i%4===0&&i?1.25:1),1));
    if(w[0]>.02&&!narrow)text(Math.min(21,pt.filter((_,i)=>seen(i)>.5).length)+' points',hx,cy+S*.93,w[0],15);
    // camera frame around the hand
    const fw=S*(narrow?.47:.6),ft=cy-S*(narrow?.8:.96),fb=cy+S*(narrow?.62:.8),c=S*.1;for(const[x,y,a,b]of[[hx-fw,ft,1,1],[hx+fw,ft,-1,1],[hx-fw,fb,1,-1],[hx+fw,fb,-1,-1]])line([[x+a*c,y],[x,y],[x,y+b*c]],.55,1.6);
    // the screen
    const sw=S*(narrow?.98:1.16),sh=sw*.64,sx=cx+S*(narrow?.06:.12),sy=cy-sh*.62,box=(x,y,a,b,r,al,lw,fill)=>{g.beginPath();g.roundRect(x,y,a,b,r);if(fill){g.fillStyle=fill;g.fill()}if(al){g.strokeStyle=ink(al);g.lineWidth=lw||1.3;g.stroke()}};
    line([[sx+sw*.42,sy+sh],[sx+sw*.4,sy+sh*1.2],[sx+sw*.6,sy+sh*1.2],[sx+sw*.58,sy+sh]],.8,1.5);line([[sx+sw*.3,sy+sh*1.2],[sx+sw*.7,sy+sh*1.2]],.8,1.5);box(sx,sy,sw,sh,S*.05,1,2,paper);
    const X=v=>sx+sw*v,Y=v=>sy+sh*v,on=[0,1,2].map(i=>w[3]*(k===i?u:k===i+1?1-u:0)),quiet=1-.75*w[3]-.7*w[1];
    // a window with three buttons
    const hit=w[2]*press,cnt=Math.floor((n*2.6+Math.PI)/(2*Math.PI))%3,A=clamp(quiet);if(A>.02){box(X(.14),Y(.16),sw*.72,sh*.6,5,.55*A,1.2);line([[X(.14),Y(.27)],[X(.86),Y(.27)]],.55*A,1.2);for(let i=0;i<3;i++)dot(X(.175+i*.035),Y(.215),1.8,.6*A);for(let i=0;i<3;i++){const x=X(.2+i*.215),live=w[2]>.3&&i===cnt;box(x,Y(.38),sw*.17,sh*.24,4,.7*A,1.3,live?ink((.12+.88*hit)*w[2]):null)}}
    if(on[0]>.02){const z=ease(on[0]),a=sw*.72*z,b=sh*.62*z;box(X(.5)-a/2,Y(.47)-b/2,a,b,6,on[0],1.8,paper);line([[X(.5)-a/2,Y(.47)-b/2+sh*.11*z],[X(.5)+a/2,Y(.47)-b/2+sh*.11*z]],on[0],1.3);for(let i=0;i<5;i++)line([[X(.5)-a*.4,Y(.36+i*.075*z)],[X(.5)-a*.4+a*[.5,.72,.3,.62,.42][i],Y(.36+i*.075*z)]],on[0]*.6,2.4)}
    if(on[1]>.02){const r=sh*.2;dot(X(.5),Y(.47),r,on[1],true);g.fillStyle=ink(on[1]);for(const d of[-1,1])g.fillRect(X(.5)+d*r*.3-r*.12,Y(.47)-r*.42,r*.24,r*.84)}
    if(on[2]>.02){const r=sh*.15,x=X(.46),y=Y(.47);g.fillStyle=ink(on[2]);g.beginPath();[[-1,-.4],[-.4,-.4],[.3,-1],[.3,1],[-.4,.4],[-1,.4]].forEach((p,i)=>i?g.lineTo(x+p[0]*r,y+p[1]*r):g.moveTo(x+p[0]*r,y+p[1]*r));g.fill();for(const d of[-1,1])line([[x+r*.8,y-d*r*.45],[x+r*1.7,y+d*r*.45]],on[2],2.4)}
    // shaky input against the smooth cursor
    if(w[1]>.02){const raw=[],smooth=[];for(let i=0;i<46;i++){const m=n-i*.034,a=path(m);smooth.push([X(a[0]),Y(a[1])]);raw.push([X(a[0]+shake(m)),Y(a[1]+shake(m+9)*1.5)])}line(raw,w[1]*.28,1);line(smooth,w[1]*.95,2.2)}
    const aim=[mix(.55,.265+cnt*.215,w[2]),mix(.6,.52,w[2])],cu=[X(mix(aim[0],at[0],w[1])),Y(mix(aim[1],at[1],w[1]))],m=(narrow?.8:1.15)*(1-.12*hit);if(hit>.05)for(const o of[0,.45]){const a=clamp(press-o);line(Array.from({length:33},(_,i)=>[cu[0]+Math.cos(i/32*TAU)*a*S*.16,cu[1]+Math.sin(i/32*TAU)*a*S*.16]),(1-a*.75)*w[2]*.8,1.4)}
    g.globalAlpha=1-.85*w[3];g.beginPath();[[0,0],[0,17],[4.2,13.2],[7,19.4],[10,18.1],[7.3,12],[13,12]].forEach((p,i)=>i?g.lineTo(cu[0]+p[0]*m,cu[1]+p[1]*m):g.moveTo(cu[0],cu[1]));g.closePath();g.fillStyle='#000';g.strokeStyle='#fff';g.lineWidth=2.4;g.stroke();g.fill();g.globalAlpha=1;
    // names of the signs
    on.forEach((a,i)=>{if(a>.03){text(WORD[i][0],hx,fb+S*(narrow?.16:.13),a,narrow?13:16);text(WORD[i][1],sx+sw/2,sy+sh*1.2+S*.14,a,narrow?13:16)}});
    // the link between hand and screen
    const l0=[hx+fw+S*.03,cy-S*.05],l1=[sx-S*.03,cy-S*.05];if(l1[0]>l0[0]+4){line([l0,l1],.4,1.2);const v=(n*.9)%1;dot(mix(l0[0],l1[0],v),l0[1],2.6,Math.sin(v*Math.PI))}
  });
}

/* ---------- heart disease: a beating heart built from slices ---------- */
{
  // slices of a heart-shaped solid, each found by walking outwards until the surface
  const F=(x,y,z)=>{const a=x*x+2.25*y*y+z*z-1;return a*a*a-x*x*z*z*z-.1125*y*y*z*z*z},slices=[];
  for(let z=-.98;z<1.22;z+=.074){for(const side of z>1?[-1,1]:[0]){const c=side*.62,p=[];for(let k=0;k<44;k++){const q=k/44*TAU;let r=0;if(F(c,0,z)>0)break;while(r<1.5&&F(c+Math.cos(q)*r,Math.sin(q)*r,z)<=0)r+=.012;p.push([c+Math.cos(q)*r,Math.sin(q)*r,z])}if(p.length)slices.push(p)}}
  const T=[['Thallium test',.55],['Chest pain type',.49],['Max heart rate',.47],['Vessels',.47],['ST depression',.44],['Exercise pain',.42],['ST slope',.37],['Sex',.31],['Age',.25],['Resting ECG',.17],['Blood pressure',.14],['Cholesterol',.14],['Blood sugar',.05]];
  // strongest signs sit at the top of each side
  const side=[[],[]];T.forEach((e,i)=>side[i%2].push([...e,i]));const rnd=seeded(11),crowd=Array.from({length:303},()=>{const y=rnd()*2-1,q=rnd()*TAU,r=1.1+rnd()*.5;return[Math.cos(q)*r*Math.sqrt(1-y*y*.5),y*.7,Math.sin(q)*r]});
  const beat=n=>{const u=n*1.05%1;return Math.exp(-((u-.12)**2)/.0016)+.55*Math.exp(-((u-.3)**2)/.0022)};
  scene('.heart',6200,['Records from 303 patients.','Each patient has 13 test results.','Some results point to heart disease more than others.','It caught 26 of the 28 patients who had the disease.'],({W,H,S,cx,cy,narrow,w,n,t,cam,line,dot,text})=>{
    const b=beat(n),up=w[3]*S*.3,P=cam(.62*Math.sin(n*.35)+mouse.x*.4,.12-mouse.y*.12,(narrow?.62:.7)*(1+.045*b)*mix(1,.78,w[3]),0,S*.08-up);
    for(const p of slices)line(p.map(q=>P(q[0],q[2]*1.02-.12,q[1]*1.15)),.24+.5*clamp((p[0][2]+1)/2.2)+.2*b,1.1,true);
    // heartbeat running behind
    const x0=narrow?0:W*.42,E=[];for(let x=x0;x<=W;x+=3){const u=((x-x0)/230-n*.42)%1,v=(u+1)%1,y=v<.1?0:v<.14?-.12*Math.sin((v-.1)/.04*Math.PI):v<.2?0:v<.225?.1*(v-.2)/.025:v<.25?mix(.1,-1,(v-.225)/.025):v<.28?mix(-1,.34,(v-.25)/.03):v<.3?mix(.34,0,(v-.28)/.02):v>.42&&v<.54?-.2*Math.sin((v-.42)/.12*Math.PI):0;const d=Math.abs(x-cx)/(S*.95);E.push([x,cy+S*.1-up+y*S*.34,d])}line(E.filter(p=>p[2]>.8&&p[0]<cx),.34,1.5);line(E.filter(p=>p[2]>.8&&p[0]>cx),.34,1.5);
    if(w[0]>.01){const Q=cam(n*.1+mouse.x*.2,.16,1),k=clamp(t*.7);crowd.forEach((p,i)=>{const q=Q(...p);dot(q[0],q[1],1.4+q[2]*1.1,w[0]*clamp(k*2-i/303)*(.25+.5*q[2]*.7))})}
    const lab=w[1]+w[2];if(lab>.01)side.forEach((L,s)=>L.forEach(([name,v,i],k)=>{const y=cy+(k-(L.length-1)/2)*S*(narrow?.26:.262)*1.05,dir=s?1:-1,x=cx+dir*S*(narrow?.78:1),strong=i<4,a=clamp(t*3-i*.12),A=(w[1]*(w[1]>.5?a:1)+w[2]*(strong?1:.22)),inX=cx+dir*S*(.42-.1*Math.abs(k-3)/3),inY=mix(cy,y,.55);
      line([[x,y],[mix(x,inX,.35),y],[inX,inY]],A*(.35+.45*w[2]*strong),1+w[2]*strong*1.4);const u=(n*.6+i*.29)%1,p=u<.4?pulse([x,y],[mix(x,inX,.35),y],u/.4):pulse([mix(x,inX,.35),y],[inX,inY],(u-.4)/.6);dot(p[0],p[1],2.4+w[2]*strong*1.6,A*Math.sin(u*Math.PI));
      if(!narrow)text(name,x+dir*9,y,A*(.8+.2*w[2]),15+w[2]*strong*3,strong&&w[2]>.5?600:500,s?'left':'right');else if(strong)text(name,clamp(x,64,W-64),y-14,A,13)}));
    if(w[3]>.01){const r=narrow?6:8,gap=narrow?20:27;for(let i=0;i<28;i++){const x=cx+(i%14-6.5)*gap,y=cy+S*(narrow?.8:.76)+(i>13)*gap,a=clamp(t*2.4-i*.075)*w[3],hit=i<26;dot(x,y,r,a,true);if(hit)dot(x,y,r*clamp((t-1.1)*2.4-i*.06),a)}}
  });
}

/* ---------- NBA: choosing eleven players around a star without passing the salary limit ---------- */
{
  const cost=[12,15,14,9,10,13,18,8,...Array(10).fill(2.5)],pick=new Set([0,1,3,8,10,11,12,13,15,16,17]),core=[[0,.1],[-.75,-.3],[.8,-.3],[.05,-.72]],seat=[[-1.25,.45],[1.25,.45],[-.62,.72],[.62,.72],[0,.86],[-1.5,-.35],[1.5,-.35],[-.45,-.98],[.5,-.98],[-1.12,-.86],[1.14,-.86]];
  let k=0;const home=cost.map((_,i)=>pick.has(i)?seat[k++]:null),limit=222,base=166,rnd=seeded(5),tries=Array.from({length:40},()=>{const a=cost.map((_,i)=>i).sort(()=>rnd()-.5).slice(0,11);return new Set(a)});
  const arc=(x,z,r,a,b,m=40)=>Array.from({length:m+1},(_,i)=>[x+Math.cos(mix(a,b,i/m))*r,0,z+Math.sin(mix(a,b,i/m))*r]);
  const court=[[[-1.75,0,-1.15],[1.75,0,-1.15],[1.75,0,1.15],[-1.75,0,1.15],[-1.75,0,-1.15]],[[0,0,-1.15],[0,0,1.15]],arc(0,0,.26,0,TAU)];for(const s of[-1,1])court.push([[s*1.75,0,-.3],[s*1.13,0,-.3],[s*1.13,0,.3],[s*1.75,0,.3]],arc(s*1.13,0,.26,0,TAU),[[s*1.75,0,-.95],[s*1.55,0,-.95],...arc(s*1.58,0,.95,s>0?-Math.PI/2:-Math.PI/2,s>0?-Math.PI*1.5:Math.PI/2),[s*1.75,0,.95]]);
  scene('.nba',6200,['Start with the star of the team and his three best teammates.','18 more players could join them.','Of 31,824 possible groups, only 1,458 fit the salary limit.','The group that fits best completes the team.'],({W,H,S,cx,cy,narrow,w,n,t,cam,line,dot,text,g,ink,paper})=>{
    const P=cam(.2*Math.sin(n*.12)+.1+mouse.x*.14,.68-mouse.y*.05,narrow?.56:.73,0,S*.25,8);
    for(const p of court)line(p.map(q=>P(...q)),.5,1.3);
    for(const s of[-1,1]){const x=s*1.62;line([P(s*1.85,0,0),P(s*1.85,.62,0),P(x,.72,0)],.7,1.6);line([P(x,.62,-.16),P(x,.62,.16),P(x,.86,.16),P(x,.86,-.16)],.85,1.4,true);const h=[],b=[];for(let i=0;i<=16;i++){const q=i/16*TAU;h.push(P(x-s*.09+Math.cos(q)*.07,.66,Math.sin(q)*.07));b.push(P(x-s*.09+Math.cos(q)*.04,.55,Math.sin(q)*.04))}line(h,1,1.6);for(let i=0;i<16;i+=2)line([h[i],b[(i+1)%16]],.5,1)}
    const man=(p,a,z,star)=>{if(a<.01)return;const r=11*z*(narrow?.72:1)*p[2];g.globalAlpha=clamp(a);g.fillStyle=star?ink(1):paper;g.strokeStyle=ink(1);g.lineWidth=1.5;g.beginPath();g.moveTo(p[0]-r*.85,p[1]);g.quadraticCurveTo(p[0]-r*.9,p[1]-r*1.9,p[0],p[1]-r*1.9);g.quadraticCurveTo(p[0]+r*.9,p[1]-r*1.9,p[0]+r*.85,p[1]);g.closePath();g.fill();g.stroke();g.beginPath();g.arc(p[0],p[1]-r*2.55,r*.62,0,TAU);g.fill();g.stroke();g.globalAlpha=1};
    const pool=w[1]+w[2],go=w[3]*(w[3]>.5?1:1),grp=tries[Math.floor(n*3.2)%40],float=i=>{const q=(i/18)*TAU+n*.09;return P(Math.cos(q)*1.55,.62+.05*Math.sin(n*1.4+i*1.9),Math.sin(q)*1)};
    const star=P(core[0][0],0,core[0][1]),all=[];core.forEach((c,i)=>all.push([P(c[0],0,c[1]),1,i?1.25:1.7,!i]));
    cost.forEach((c,i)=>{const f=float(i),z=.78+c/30;if(pool>.01){const on=grp.has(i),A=w[1]*clamp(t*2.6-i*.1)+w[2]*(on?1:.22);all.push([f,A*(1-go),z,false])}if(home[i]&&go>.01){const e=P(home[i][0],0,home[i][1]),u=ease(clamp(t*1.1-i*.07)),v=[mix(f[0],e[0],u),mix(f[1],e[1],u)-Math.sin(u*Math.PI)*S*.12,mix(f[2],e[2],u)];if(u>.98)line([star,e],go*.38,1);all.push([v,go,mix(z,1.15,u),false])}});
    core.slice(1).forEach(c=>line([star,P(c[0],0,c[1])],.45,1.1));const q=(n*.5)%1;for(let i=0;i<=1;i++){const r=.16+((q+i*.5)%1)*.3;line(arc(core[0][0],core[0][1],r,0,TAU).map(p=>P(...p)),(1-(q+i*.5)%1)*.7,1.3)}
    all.sort((a,b)=>a[0][1]-b[0][1]).forEach(([p,a,z,s])=>man(p,a,z,s));
    if(w[0]>.02)text('The star',star[0],star[1]-S*.3,w[0],narrow?14:17);
    // the ball, passed around once the team is complete
    {const L=[core[0],core[1],core[2],core[3],seat[0],seat[1],seat[4]],T=n*.75,i=Math.floor(T)%L.length,f=T%1,a=L[w[3]>.5?i:i%4],b=L[w[3]>.5?(i+1)%L.length:(i+1)%4],p=P(mix(a[0],b[0],f),.3+Math.sin(f*Math.PI)*.32,mix(a[1],b[1],f)),r=(narrow?5:7)*p[2];dot(p[0],p[1],r,1,true);line([[p[0]-r,p[1]],[p[0]+r,p[1]]],1,1);line([[p[0],p[1]-r],[p[0],p[1]+r]],1,1)}
    // salary bar
    const bar=Math.max(w[2],w[3]);if(bar>.02){const now=[...grp].reduce((s,i)=>s+cost[i],base),v=mix(now,limit,w[3]>w[2]?1:0),L=narrow?W*.12:cx-S*1.25,R=narrow?W*.88:cx+S*1.25,y=narrow?H*.11:cy-S*.97,top=270,X=m=>mix(L,R,m/top),over=v>limit;
      g.fillStyle=ink(.2*bar);g.fillRect(L,y,R-L,7);g.fillStyle=ink((over?.45:1)*bar);g.fillRect(L,y,X(v)-L,7);line([[X(limit),y-9],[X(limit),y+16]],bar,2);text('Limit $222M',X(limit),y+28,bar,narrow?12:14,500);text(`$${v.toFixed(0)}M`,L,y+28,bar,narrow?14:17,600,'left');text(over?'Over the limit':'Fits',L+(narrow?56:70),y+28,bar*.85,narrow?12:14,500,'left')}
  });
}

/* ---------- clothes: a tiny picture passes through layers that look for patterns ---------- */
{
  const N=28,shapes={'T-shirt':c=>{c.moveTo(9,5);c.lineTo(3,8);c.lineTo(5,14);c.lineTo(8.5,12.5);c.lineTo(8.5,24);c.lineTo(19.5,24);c.lineTo(19.5,12.5);c.lineTo(23,14);c.lineTo(25,8);c.lineTo(19,5);c.quadraticCurveTo(14,9,9,5)},Trousers:c=>{c.moveTo(9,3);c.lineTo(19,3);c.lineTo(21,25);c.lineTo(16,25);c.lineTo(14,10);c.lineTo(12,25);c.lineTo(7,25)},Sneaker:c=>{c.moveTo(3,11);c.lineTo(9,9);c.quadraticCurveTo(14,16,24,16);c.quadraticCurveTo(26,18,25.5,21);c.lineTo(3,21)},Bag:c=>{c.moveTo(5,12);c.lineTo(9,12);c.quadraticCurveTo(9,4,14,4);c.quadraticCurveTo(19,4,19,12);c.lineTo(23,12);c.lineTo(24,24);c.lineTo(4,24);c.closePath();c.moveTo(11,12);c.lineTo(17,12);c.quadraticCurveTo(17,6.5,14,6.5);c.quadraticCurveTo(11,6.5,11,12)}};
  const names=['T-shirt','Trousers','Pullover','Dress','Coat','Sandal','Shirt','Sneaker','Bag','Boot'],guess={'T-shirt':[.86,0,.02,.02,0,0,.1,0,0,0],Trousers:[0,.99,0,.01,0,0,0,0,0,0],Sneaker:[0,0,0,0,0,.02,0,.96,0,.02],Bag:[.01,0,0,0,0,0,.01,0,.98,0]};
  const img=(m,h)=>{const c=document.createElement('canvas');c.width=c.height=h;const x=c.getContext('2d'),d=x.createImageData(h,h);let top=1e-6;for(const v of m)top=Math.max(top,v);m.forEach((v,i)=>{const q=255-Math.round(v/top*240);d.data.set([q,q,q,255],i*4)});x.putImageData(d,0,0);return c};
  // real edge filters and pooling, the same idea as the network
  const make=k=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.beginPath();shapes[k](x);x.fillStyle='#fff';x.fill('evenodd');const D=x.getImageData(0,0,N,N).data,p=Array.from({length:N*N},(_,i)=>D[i*4+3]/255*(.86+.14*Math.sin(i%N*.55+Math.floor(i/N)*.3)));
    const conv=(a,h,f)=>{const o=[];for(let y=1;y<h-1;y++)for(let x=1;x<h-1;x++){let s=0;for(let j=0;j<9;j++)s+=f[j]*a[(y+Math.floor(j/3)-1)*h+x+j%3-1];o.push(Math.max(0,s))}return o},pool=(a,h)=>{const m=h>>1,o=[];for(let y=0;y<m;y++)for(let x=0;x<m;x++)o.push(Math.max(a[y*2*h+x*2],a[y*2*h+x*2+1],a[(y*2+1)*h+x*2],a[(y*2+1)*h+x*2+1]));return o};
    const f=[[-1,0,1,-2,0,2,-1,0,1],[1,0,-1,2,0,-2,1,0,-1],[-1,-2,-1,0,0,0,1,2,1],[1,2,1,0,0,0,-1,-2,-1]],one=f.map(q=>pool(conv(p,N,q),N-2)),two=one.flatMap((a,i)=>[f[i],f[(i+2)%4]].map(q=>pool(conv(a,13,q),11)));return{p,pic:img(p,N),one:one.map(a=>img(a,13)),two:two.map(a=>img(a,5))}};
  const order=['T-shirt','Sneaker','Trousers','Bag'],data=Object.fromEntries(order.map(k=>[k,make(k)]));let at=-1;
  scene('.cloth',5600,['A small picture of a piece of clothing.','The computer only sees how dark each square is.','Each layer finds patterns, from edges to whole shapes.','It names the item and how sure it is.'],({W,H,S,cx,cy,narrow,w,n,t,g,ink,line,dot,text,paper})=>{
    const key=order[Math.max(0,at)%4],D=data[key],sway=Math.sin(n*.2)*.03+mouse.x*.05;
    // each sheet is a flat picture turned slightly away from the viewer
    const flat=1-Math.max(w[2],w[3]),sheet=(im,x,y,h,a,turn)=>{if(a<.01)return[];const u=h*mix(1,.42,turn),v=h*(.2+sway)*turn,c=[[x-u/2,y-h/2-v/2],[x+u/2,y-h/2+v/2],[x+u/2,y+h/2+v/2],[x-u/2,y+h/2-v/2]];g.save();g.globalAlpha=clamp(a);g.imageSmoothingEnabled=false;g.transform(u/im.width,v/im.width,0,h/im.height,c[0][0],c[0][1]);g.drawImage(im,0,0);g.restore();line(c,a,1.4,true);return c};
    const net=1-flat,big=S*mix(1.62,.86,net),px=cx-S*(narrow?.76:1.18)*net,mid=S*(narrow?.0:.02),turn=net,c=sheet(D.pic,px,cy+mid,big,1,turn);
    if(flat>.02){const a=w[1],l=px-big/2,q=big/N;if(a>.01){for(let i=0;i<=N;i++){line([[l+i*q,cy+mid-big/2],[l+i*q,cy+mid+big/2]],a*.22,1);line([[l,cy+mid-big/2+i*q],[l+big,cy+mid-big/2+i*q]],a*.22,1)}
        const r=narrow?5:7,ox=Math.round(mix(3,N-r-3,.5+.5*Math.sin(n*.45))),oy=Math.round(mix(3,N-r-4,.5+.5*Math.sin(n*.31+1))),Z=S*(narrow?.84:.98),zx=clamp(l+ox*q+r*q/2+S*.32,cx-S*1.1,cx+S*1.1-Z),zy=clamp(cy+mid-big/2+oy*q-Z*.25,cy-S*1,cy+S*1-Z),m=Z/r;line([[l+ox*q,cy+mid-big/2+oy*q],[l+(ox+r)*q,cy+mid-big/2+oy*q],[l+(ox+r)*q,cy+mid-big/2+(oy+r)*q],[l+ox*q,cy+mid-big/2+(oy+r)*q]],a,2,true);g.globalAlpha=a;g.fillStyle='#fff';g.fillRect(zx,zy,Z,Z);
        for(let y=0;y<r;y++)for(let x=0;x<r;x++){const v=D.p[(oy+y)*N+ox+x],s=Math.round(v*255);g.fillStyle=`rgb(${255-s*.94|0},${255-s*.94|0},${255-s*.94|0})`;g.fillRect(zx+x*m,zy+y*m,m+.5,m+.5);g.fillStyle=v>.5?'#fff':'#000';g.font=`500 ${m*.36}px Inter,Helvetica,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(s,zx+x*m+m/2,zy+y*m+m/2)}g.globalAlpha=1;line([[zx,zy],[zx+Z,zy],[zx+Z,zy+Z],[zx,zy+Z]],a,2,true)}}
    if(net>.02){const L=(im,x,s,k,lag)=>im.forEach((m,i)=>sheet(m,cx+S*(x+(i-(im.length-1)/2)*k),cy+mid+(i-(im.length-1)/2)*S*.035,S*s,net*clamp((w[2]>.5?t*1.5:9)-lag-i*.12),1)),v=narrow?.72:1;
      L(D.one,-.42*v,.62,.13*v,.3);L(D.two,.34*v,.4,.075*v,1.2);
      const o=clamp((w[3]>.5?t*1.6:0)+(w[2]>.5?0:0)),X=cx+S*(narrow?.72:.86),h=S*(narrow?.15:.17);for(let i=0;i<10;i++){const y=cy+mid+(i-4.5)*h,p=guess[key][i],b=p>.5,e=w[3]*ease(o);for(const s of[-.3,0,.3])line([[cx+S*.62*v,cy+mid+s*S*.4],[X-8,y]],net*.1,1);dot(X,y,narrow?3.5:4.5,net,true);if(b)dot(X,y,(narrow?3.5:4.5)*e+e*2,e);
        if(!narrow){text(names[i],X+14,y,net*(b?1:mix(.85,.6,e)),b&&e>.5?16:14,b&&e>.5?600:500,'left');g.fillStyle=ink(b?1:.45);g.fillRect(X+92,y-3.5,S*.5*p*e,7);if(p>.015&&e>.4)text(Math.round(p*100)+'%',X+100+S*.5*p*e,y,e*(b?1:.7),14,600,'left')}else if(b)text(`${names[i]} ${Math.round(p*100)}%`,X-14,cy+S*1.02,e,17,600)}
      for(let i=0;i<9;i++){const u=(n*.34+i/9)%1,y=cy+mid+Math.sin(i*2.4)*S*.24*(1-Math.abs(u-.5));dot(mix(px+S*.2,X-10,u),y,2.4,net*Math.sin(u*Math.PI)*.8)}}
  },i=>{if(i===0)at++});
}

/* ---------- the switch: one project on the page at a time ---------- */
{
  const work=document.querySelector('.work'),jobs=[...work.querySelectorAll('.job')],bar=work.querySelector('.switch'),[prev,next]=bar.querySelectorAll('button'),name=bar.querySelector('b'),row=bar.querySelector('span');let at=0;
  jobs.forEach(()=>row.append(document.createElement('i')));
  const show=i=>{at=(i+jobs.length)%jobs.length;jobs.forEach((j,k)=>{j.classList.toggle('on',k===at);j.inert=k!==at;row.children[k].classList.toggle('on',k===at)});name.textContent=jobs[at].dataset.name;work.classList.toggle('light',jobs[at].classList.contains('pale'));jobs[at].dispatchEvent(new Event('show'))};
  prev.onclick=()=>show(at-1);next.onclick=()=>show(at+1);bar.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();show(at+d)}};[...row.children].forEach((d,k)=>d.onclick=()=>show(k));show(0);window.__show=show;
  // every project keeps its headers at the same height, so the eye never has to hunt for them
  const line=()=>{const L=jobs.map(j=>[...j.querySelectorAll('.info h3,.info .tag,.info .role,.info ul,.info .stack')]),wide=getComputedStyle(jobs[0]).position==='absolute';L.flat().forEach(u=>u.style.minHeight='');if(wide)for(let k=0;k<Math.max(...L.map(l=>l.length));k++){const u=L.map(l=>l[k]).filter(Boolean),h=Math.max(...u.map(e=>e.offsetHeight));u.forEach(e=>e.style.minHeight=h+'px')}};
  // the arrows and dashes sit around the title; as wide as the longest one, so nothing moves between projects
  const seat=()=>{const h=jobs[at].querySelector('h3'),r=h.getBoundingClientRect(),w=work.getBoundingClientRect(),wide=getComputedStyle(jobs[at]).position==='absolute',c=getComputedStyle(h);
const put=(k,v)=>bar.style.setProperty(k,v,'important');put('position','absolute');put('right','auto');put('left',r.left-w.left+'px');put('top',r.top-w.top+'px');put('width',(wide?Math.max(...jobs.map(j=>j.querySelector('h3').offsetWidth)):r.width)+'px');put('--h',r.height-parseFloat(c.paddingBottom)+'px')};
  const fitAll=()=>{line();seat()};
  fitAll();addEventListener('resize',fitAll);document.fonts?.ready.then(fitAll);jobs.forEach(j=>j.addEventListener('show',seat));new ResizeObserver(seat).observe(work);
}
