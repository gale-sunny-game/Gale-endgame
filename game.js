/* Couple Quest (polished mobile demo) */ 
(()=>{
const canvas=document.getElementById('c'); const ctx=canvas.getContext('2d',{alpha:false});
const ui={menu:document.getElementById('menu'),how:document.getElementById('how'),play:document.getElementById('playBtn'),howBtn:document.getElementById('howBtn'),back:document.getElementById('backBtn'),g:document.getElementById('pickGale'),s:document.getElementById('pickSunny'),lvl:document.getElementById('lvl'),hearts:document.getElementById('hearts'),toast:document.getElementById('toast')};
const touch={joy:document.getElementById('joy'),knob:document.getElementById('knob'),jump:document.getElementById('jumpBtn'),a1:document.getElementById('a1Btn'),a2:document.getElementById('a2Btn'),swap:document.getElementById('swapBtn'),interact:document.getElementById('intBtn')};
const vw=()=>window.visualViewport?window.visualViewport.width:window.innerWidth; const vh=()=>window.visualViewport?window.visualViewport.height:window.innerHeight;
function resize(){const w=Math.floor(vw()),h=Math.floor(vh());const dpr=Math.max(1,Math.min(2,window.devicePixelRatio||1));canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);} window.addEventListener('resize',resize); if(window.visualViewport) window.visualViewport.addEventListener('resize',resize); resize();
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function toast(m){ui.toast.textContent=m;ui.toast.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>ui.toast.classList.remove('show'),1100);}
let audioCtx=null; function beep(f=440,d=0.08,type='sine',g=0.06){try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),ga=audioCtx.createGain();o.type=type;o.frequency.value=f;ga.gain.value=g;o.connect(ga);ga.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d);ga.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+d);}catch{}}
const input={ax:0,jump:false,a1:false,a2:false,swap:false,interact:false};
function setKnob(nx){const r=56;touch.knob.style.transform=`translate(calc(-50% + ${nx*r}px), -50%)`;}
let joyA=false,joyC={x:0,y:0},joyId=null;
function joyStart(e){if(joyA) return;const t=e.changedTouches?e.changedTouches[0]:e;joyA=true;joyId=t.identifier??'mouse';const r=touch.joy.getBoundingClientRect();joyC={x:r.left+r.width/2,y:r.top+r.height/2};joyMove(e);}
function joyMove(e){if(!joyA) return;let t=null;if(e.changedTouches){for(const tt of e.changedTouches){if((tt.identifier??null)===joyId){t=tt;break;}}} else t=e; if(!t) return;const dx=t.clientX-joyC.x;const max=56;const nx=clamp(dx/max,-1,1);input.ax=nx;setKnob(nx);}
function joyEnd(){joyA=false;joyId=null;input.ax=0;setKnob(0);}
touch.joy.addEventListener('touchstart',e=>{e.preventDefault();joyStart(e)},{passive:false});
touch.joy.addEventListener('touchmove',e=>{e.preventDefault();joyMove(e)},{passive:false});
touch.joy.addEventListener('touchend',e=>{e.preventDefault();joyEnd()},{passive:false});
touch.joy.addEventListener('touchcancel',e=>{e.preventDefault();joyEnd()},{passive:false});
function bindTap(btn,key){btn.addEventListener('touchstart',e=>{e.preventDefault();input[key]=true},{passive:false});btn.addEventListener('click',()=>input[key]=true);}
bindTap(touch.jump,'jump');bindTap(touch.a1,'a1');bindTap(touch.a2,'a2');bindTap(touch.swap,'swap');bindTap(touch.interact,'interact');
let controlled='gale'; function setPick(w){controlled=w;ui.g.classList.toggle('active',w==='gale');ui.s.classList.toggle('active',w==='sunny');}
ui.g.addEventListener('click',()=>setPick('gale')); ui.s.addEventListener('click',()=>setPick('sunny'));
ui.howBtn.addEventListener('click',()=>{ui.menu.style.display='none';ui.how.style.display='block';});
ui.back.addEventListener('click',()=>{ui.how.style.display='none';ui.menu.style.display='block';});

const TILE=48, GRAV=2200, ACC=2200, MAXS=360, FRICTION=2400, JUMPV=760, COYOTE=0.12, JBUF=0.12;
const COL={wall:'#1d2a55',wall2:'#152046',water:'#2b7cff',fire:'#ff4d6d',ice:'#78e6ff',door:'#cbd5e1',key:'#ffe66d',exit:'#2be090',sw:'#a78bfa',heart:'#ffb4d2'};
const particles=[];
function spawnP(x,y,kind='spark'){particles.push({x,y,vx:(Math.random()*2-1)*80,vy:(Math.random()*-1)*140-40,life:0.7+Math.random()*0.6,t:0,kind});}
function burst(x,y,n=18,kind='spark'){for(let i=0;i<n;i++)spawnP(x,y,kind);}
function parseLevel(L){const h=L.map.length,w=L.map[0].length;const tiles=new Array(w*h).fill(0);let spawn={x:2*TILE,y:2*TILE},exit={x:(w-3)*TILE,y:(h-3)*TILE};
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=L.map[y][x];let t=0;if(c==='#')t=1;else if(c==='W')t=2;else if(c==='F')t=3;else if(c==='I')t=4;else if(c==='D')t=5;else if(c==='K')t=6;else if(c==='E'){t=7;exit={x:x*TILE,y:y*TILE};}else if(c==='S')t=8;else if(c==='H')t=9;else if(c==='G'){spawn={x:x*TILE,y:y*TILE};}tiles[y*w+x]=t;}
return {id:L.id,w,h,tiles,spawn,exit,key:false,doorOpen:false,switchOn:false,done:false};}
let levelIndex=0; let level=parseLevel(window.CQ_LEVELS[levelIndex]);
function tAt(tx,ty){if(tx<0||ty<0||tx>=level.w||ty>=level.h)return 1;return level.tiles[ty*level.w+tx];}
function setT(tx,ty,v){if(tx<0||ty<0||tx>=level.w||ty>=level.h)return;level.tiles[ty*level.w+tx]=v;}
function isSolid(t){if(t===1)return true;if(t===5&&!level.doorOpen)return true;return false;}
function isHazard(t,who){if(t===2&&who==='gale')return true;if(t===3&&who==='sunny')return true;return false;}
function makeHero(type,x,y){return {type,x,y,vx:0,vy:0,w:26,h:34,onGround:false,coyote:0,jbuf:0,dashCd:0,stepCd:0,splashCd:0,meltCd:0,inv:0,hp:3,face:1,trail:0,anim:0};}
let gale=makeHero('gale',level.spawn.x+TILE,level.spawn.y), sunny=makeHero('sunny',level.spawn.x+TILE*2,level.spawn.y);
let hearts=0; ui.hearts.textContent='0'; ui.lvl.textContent='1';
function resetLevel(){level=parseLevel(window.CQ_LEVELS[levelIndex]);gale=makeHero('gale',level.spawn.x+TILE,level.spawn.y);sunny=makeHero('sunny',level.spawn.x+TILE*2,level.spawn.y);particles.length=0;toast('Level '+(levelIndex+1));}
function aabb(ax,ay,aw,ah,bx,by,bw,bh){return ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;}
function move(hero,dt){
hero.x+=hero.vx*dt;
let minX=Math.floor(hero.x/TILE)-1,maxX=Math.floor((hero.x+hero.w)/TILE)+1,minY=Math.floor(hero.y/TILE)-1,maxY=Math.floor((hero.y+hero.h)/TILE)+1;
for(let ty=minY;ty<=maxY;ty++)for(let tx=minX;tx<=maxX;tx++){const t=tAt(tx,ty);if(!isSolid(t))continue;const bx=tx*TILE,by=ty*TILE;if(aabb(hero.x,hero.y,hero.w,hero.h,bx,by,TILE,TILE)){if(hero.vx>0)hero.x=bx-hero.w-0.01;else if(hero.vx<0)hero.x=bx+TILE+0.01;hero.vx=0;}}
hero.vy+=GRAV*dt; hero.y+=hero.vy*dt; hero.onGround=false;
minX=Math.floor(hero.x/TILE)-1;maxX=Math.floor((hero.x+hero.w)/TILE)+1;minY=Math.floor(hero.y/TILE)-1;maxY=Math.floor((hero.y+hero.h)/TILE)+1;
for(let ty=minY;ty<=maxY;ty++)for(let tx=minX;tx<=maxX;tx++){const t=tAt(tx,ty);if(!isSolid(t))continue;const bx=tx*TILE,by=ty*TILE;if(aabb(hero.x,hero.y,hero.w,hero.h,bx,by,TILE,TILE)){if(hero.vy>0){hero.y=by-hero.h-0.01;hero.vy=0;hero.onGround=true;}else if(hero.vy<0){hero.y=by+TILE+0.01;hero.vy=0;}}}
hero.x=clamp(hero.x,0,level.w*TILE-hero.w); hero.y=clamp(hero.y,0,level.h*TILE-hero.h);
}
function tryInteract(hero){
const cx=hero.x+hero.w/2,cy=hero.y+hero.h/2,tx=Math.floor(cx/TILE),ty=Math.floor(cy/TILE),t=tAt(tx,ty);
if(t===6){level.key=true;setT(tx,ty,0);burst(tx*TILE+TILE/2,ty*TILE+TILE/2,24,'heart');beep(880,0.07,'triangle',0.05);toast('Key found');}
else if(t===8){level.switchOn=!level.switchOn;burst(tx*TILE+TILE/2,ty*TILE+TILE/2,18,'spark');beep(740,0.06,'sine',0.04);toast(level.switchOn?'Switch on':'Switch off');}
else if(t===5 && level.key){level.doorOpen=true;burst(tx*TILE+TILE/2,ty*TILE+TILE/2,32,'spark');beep(660,0.08,'triangle',0.05);toast('Door opened');}
}
function collect(hero){
const cx=hero.x+hero.w/2,cy=hero.y+hero.h/2,tx=Math.floor(cx/TILE),ty=Math.floor(cy/TILE),t=tAt(tx,ty);
if(t===9){hearts++;ui.hearts.textContent=String(hearts);setT(tx,ty,0);burst(tx*TILE+TILE/2,ty*TILE+TILE/2,26,'heart');beep(980,0.06,'sine',0.05);}
if(isHazard(t,hero.type) && hero.inv<=0){hero.hp=Math.max(0,hero.hp-1);hero.inv=1.0;cam.shake=1.0;burst(hero.x+hero.w/2,hero.y+hero.h/2,28,'hurt');beep(180,0.09,'square',0.06);if(hero.hp<=0){toast('Ouch, try again');setTimeout(resetLevel,450);}}
}
function ab1(hero){
if(hero.type==='gale'){if(hero.dashCd>0)return;hero.dashCd=0.9;hero.vx=hero.face*640;hero.vy=Math.min(hero.vy,60);hero.trail=0.22;cam.shake=0.25;burst(hero.x+hero.w/2,hero.y+hero.h/2,18,'wind');beep(520,0.06,'triangle',0.04);}
else{if(hero.splashCd>0)return;hero.splashCd=0.9;const cx=hero.x+hero.w/2,cy=hero.y+hero.h/2,tx=Math.floor(cx/TILE),ty=Math.floor(cy/TILE);for(const d of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){if(tAt(tx+d[0],ty+d[1])===3)setT(tx+d[0],ty+d[1],0);}burst(cx,cy,22,'splash');beep(420,0.07,'sine',0.04);toast('Splash');}
}
function ab2(hero){
if(hero.type==='gale'){if(hero.stepCd>0)return;hero.stepCd=2.2;const px=hero.x+hero.w/2+hero.face*34,py=hero.y+hero.h-8,tx=Math.floor(px/TILE),ty=Math.floor(py/TILE);if(tAt(tx,ty)===0){setT(tx,ty,1);burst(tx*TILE+TILE/2,ty*TILE+TILE/2,20,'spark');beep(300,0.07,'square',0.04);setTimeout(()=>{if(tAt(tx,ty)===1)setT(tx,ty,0);},3200);}}
else{if(hero.meltCd>0)return;hero.meltCd=1.0;const cx=hero.x+hero.w/2,cy=hero.y+hero.h/2,tx=Math.floor(cx/TILE),ty=Math.floor(cy/TILE);for(const d of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){if(tAt(tx+d[0],ty+d[1])===4)setT(tx+d[0],ty+d[1],0);}burst(cx,cy,22,'spark');beep(640,0.06,'triangle',0.04);toast('Melt');}
}
function follow(f,lead,dt){const desired=lead.x-70,dx=desired-f.x,ax=clamp(dx/160,-1,1);
if(Math.abs(dx)>18){f.vx=lerp(f.vx,ax*MAXS*0.85,0.08);f.face=(dx>=0)?1:-1;}else{const sgn=Math.sign(f.vx);const v=Math.max(0,Math.abs(f.vx)-FRICTION*dt);f.vx=sgn*v;}
const frontX=f.x+(f.face>0?f.w+2:-2),footY=f.y+f.h-2,tx=Math.floor(frontX/TILE),ty=Math.floor(footY/TILE);
if(f.onGround && isSolid(tAt(tx,ty))){f.vy=-JUMPV*0.9;f.onGround=false;}
}
const cam={x:0,y:0,shake:0,zoom:1};
function updateCam(dt){const w=vw(),h=vh();const hero=controlled==='gale'?gale:sunny;const cx=hero.x,cy=hero.y;
const worldW=level.w*TILE,worldH=level.h*TILE;const baseZoom=clamp(w/880,0.95,1.2);cam.zoom=lerp(cam.zoom,baseZoom,0.08);
const deadX=120,deadY=80;let tx=cam.x,ty=cam.y;const left=cam.x-deadX,right=cam.x+deadX; if(cx<left)tx=cx+deadX; if(cx>right)tx=cx-deadX;
const top=cam.y-deadY,bottom=cam.y+deadY; if(cy<top)ty=cy+deadY; if(cy>bottom)ty=cy-deadY;
const halfW=w/(2*cam.zoom),halfH=h/(2*cam.zoom); tx=clamp(tx,halfW,worldW-halfW); ty=clamp(ty,halfH,worldH-halfH);
cam.x=lerp(cam.x,tx,0.10); cam.y=lerp(cam.y,ty,0.10); cam.shake=Math.max(0,cam.shake-dt*2.2);
}
function w2s(x,y){const w=vw(),h=vh();return {x:(x-cam.x)*cam.zoom+w/2,y:(y-cam.y)*cam.zoom+h/2};}
function rr(x,y,w,h,r){const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);ctx.arcTo(x+w,y,x+w,y+h,rr);ctx.arcTo(x+w,y+h,x,y+h,rr);ctx.arcTo(x,y+h,x,y,rr);ctx.arcTo(x,y,x+w,y,rr);ctx.closePath();}
function drawBg(){const w=vw(),h=vh();const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0B1020');g.addColorStop(1,'#070A16');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
const t=performance.now()*0.0002;const layers=[{k:0.15,a:0.20},{k:0.28,a:0.16},{k:0.42,a:0.12}];
for(const L of layers){ctx.globalAlpha=L.a;for(let i=0;i<7;i++){const bx=(i*210+(cam.x*L.k)+Math.sin(t+i)*120)%(w+240)-120;const by=80+i*48+Math.cos(t*1.7+i)*22;ctx.fillStyle=(i%2===0)?'#ff7eb3':'#5cd1ff';ctx.beginPath();ctx.ellipse(bx,by,70,30,Math.sin(t+i)*0.2,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
ctx.globalAlpha=0.10;for(let i=0;i<90;i++){const x=(i*127.13)%w,y=(i*59.77)%h;ctx.fillStyle='#fff';ctx.fillRect(x,y,2,2);}ctx.globalAlpha=1;
}
function drawTiles(){const w=vw(),h=vh(),z=cam.zoom;const left=(cam.x-(w/2)/z)-TILE,right=(cam.x+(w/2)/z)+TILE,top=(cam.y-(h/2)/z)-TILE,bottom=(cam.y+(h/2)/z)+TILE;
const tx0=clamp(Math.floor(left/TILE),0,level.w-1),tx1=clamp(Math.floor(right/TILE),0,level.w-1),ty0=clamp(Math.floor(top/TILE),0,level.h-1),ty1=clamp(Math.floor(bottom/TILE),0,level.h-1);
for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const t=tAt(tx,ty);if(t===0)continue;const wx=tx*TILE,wy=ty*TILE;const s=w2s(wx,wy);const x=s.x,y=s.y,ts=TILE*z;
if(t===1){const gg=ctx.createLinearGradient(x,y,x,y+ts);gg.addColorStop(0,COL.wall);gg.addColorStop(1,COL.wall2);ctx.fillStyle=gg;rr(x,y,ts,ts,12*z);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.07)';ctx.stroke();}
else{let col='#fff',icon=''; if(t===2){col=COL.water;icon='💧';} if(t===3){col=COL.fire;icon='🔥';} if(t===4){col=COL.ice;icon='🧊';} if(t===5){col=COL.door;icon=level.doorOpen?'✨':'🚪';} if(t===6){col=COL.key;icon='🗝️';} if(t===7){col=COL.exit;icon='💚';} if(t===8){col=COL.sw;icon=level.switchOn?'🟣':'⚪️';} if(t===9){col=COL.heart;icon='💖';}
ctx.fillStyle=col;rr(x+3*z,y+3*z,ts-6*z,ts-6*z,14*z);ctx.fill();
ctx.font=Math.max(14,Math.floor(18*z))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillText(icon,x+ts/2+1,y+ts/2+2);ctx.fillStyle='rgba(255,255,255,.92)';ctx.fillText(icon,x+ts/2,y+ts/2+1);}
}
}
function drawHero(hero){const z=cam.zoom;const s=w2s(hero.x+hero.w/2,hero.y+hero.h/2);let x=s.x,y=s.y;const shake=cam.shake>0?Math.sin(performance.now()*0.06)*cam.shake*6:0;const bob=Math.sin(hero.anim*8)*2;
const r=18*z;const glow=hero.type==='gale'?'rgba(92,209,255,.30)':'rgba(255,126,179,.30)';
ctx.globalAlpha=0.25;ctx.beginPath();ctx.ellipse(x,y+22*z,18*z,8*z,0,0,Math.PI*2);ctx.fillStyle='#000';ctx.fill();ctx.globalAlpha=1;
ctx.globalAlpha=0.9;ctx.beginPath();ctx.arc(x+shake,y+bob*z,r*1.35,0,Math.PI*2);ctx.fillStyle=glow;ctx.fill();ctx.globalAlpha=1;
ctx.beginPath();ctx.arc(x+shake,y+bob*z,r,0,Math.PI*2);ctx.fillStyle=hero.type==='gale'?'#5cd1ff':'#ff7eb3';ctx.fill();ctx.lineWidth=2*z;ctx.strokeStyle='rgba(0,0,0,.25)';ctx.stroke();
ctx.font=Math.max(16,Math.floor(20*z))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(hero.type==='gale'?'🌬️':'🔥',x+shake,y+bob*z+1);
for(let i=0;i<3;i++){ctx.globalAlpha=(i<hero.hp)?0.95:0.25;ctx.fillText('💖',x-18*z+i*18*z,y-28*z);}ctx.globalAlpha=1;
if(hero.trail>0){ctx.globalAlpha=0.5;for(let i=0;i<6;i++){const tx=x-hero.face*(10+i*10)*z;const ty=y+(Math.sin(hero.anim*10+i)*4)*z;ctx.beginPath();ctx.arc(tx,ty,(10-i)*0.9*z,0,Math.PI*2);ctx.fillStyle=glow;ctx.fill();}ctx.globalAlpha=1;}
}
function updParticles(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;const a=1-(p.t/p.life);if(a<=0){particles.splice(i,1);continue;}p.vx*=0.985;}}
function drawParticles(){const z=cam.zoom;for(const p of particles){const a=1-(p.t/p.life);const s=w2s(p.x,p.y);ctx.globalAlpha=a*0.9;let e='✨';if(p.kind==='heart')e='💖';if(p.kind==='hurt')e='💔';if(p.kind==='wind')e='💨';if(p.kind==='splash')e='💦';ctx.font=Math.max(12,Math.floor(18*z))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(e,s.x,s.y);ctx.globalAlpha=1;}}

function stepHero(hero,dt,ax,doJump){
hero.anim+=dt;hero.inv=Math.max(0,hero.inv-dt);hero.dashCd=Math.max(0,hero.dashCd-dt);hero.stepCd=Math.max(0,hero.stepCd-dt);hero.splashCd=Math.max(0,hero.splashCd-dt);hero.meltCd=Math.max(0,hero.meltCd-dt);hero.trail=Math.max(0,hero.trail-dt);
if(Math.abs(ax)>0.12)hero.face=ax>=0?1:-1;
hero.coyote=hero.onGround?COYOTE:Math.max(0,hero.coyote-dt);
hero.jbuf=doJump?JBUF:Math.max(0,hero.jbuf-dt);
if(Math.abs(ax)>0.06)hero.vx+=ax*ACC*dt; else {const sgn=Math.sign(hero.vx);const v=Math.max(0,Math.abs(hero.vx)-FRICTION*dt);hero.vx=sgn*v;}
hero.vx=clamp(hero.vx,-MAXS,MAXS);
if(hero.jbuf>0 && hero.coyote>0){hero.vy=-JUMPV;hero.onGround=false;hero.coyote=0;hero.jbuf=0;burst(hero.x+hero.w/2,hero.y+hero.h,10,'spark');beep(700,0.05,'sine',0.03);}
move(hero,dt); collect(hero);
}
function hasDoor(){return level.tiles.includes(5);}
function checkExit(){
const ex=level.exit.x,ey=level.exit.y;const aNear=aabb(gale.x,gale.y,gale.w,gale.h,ex,ey,TILE,TILE);const bNear=aabb(sunny.x,sunny.y,sunny.w,sunny.h,ex,ey,TILE,TILE);
if(aNear && bNear && (!hasDoor()||level.doorOpen)){level.done=true;burst(ex+TILE/2,ey+TILE/2,40,'heart');beep(960,0.08,'sine',0.06);toast('Level complete');setTimeout(()=>{levelIndex=Math.min(window.CQ_LEVELS.length-1,levelIndex+1);ui.lvl.textContent=String(levelIndex+1);resetLevel();},650);}
}
let running=false; ui.play.addEventListener('click',()=>{ui.menu.style.display='none';ui.how.style.display='none';running=true;resetLevel();toast('Go');});
let last=performance.now();
function loop(now){
const dt=Math.min(0.033,(now-last)/1000); last=now;
if(running){
if(input.swap){input.swap=false;controlled=controlled==='gale'?'sunny':'gale';toast('Swapped');beep(520,0.05,'triangle',0.03);}
const hero=controlled==='gale'?gale:sunny; const follower=controlled==='gale'?sunny:gale;
if(input.interact){input.interact=false;tryInteract(hero);}
if(input.a1){input.a1=false;ab1(hero);}
if(input.a2){input.a2=false;ab2(hero);}
const ax=input.ax; const j=input.jump; input.jump=false;
stepHero(hero,dt,ax,j);
follow(follower,hero,dt); stepHero(follower,dt,Math.sign(follower.vx)*0.25,false);
if(level.switchOn && level.key) level.doorOpen=true;
updateCam(dt); updParticles(dt); checkExit();
}
drawBg();
let sx=0,sy=0;if(cam.shake>0){const k=cam.shake;sx=(Math.random()*2-1)*6*k;sy=(Math.random()*2-1)*6*k;}
ctx.save();ctx.translate(sx,sy);
drawTiles();drawParticles();drawHero(gale);drawHero(sunny);
ctx.restore();
ctx.globalAlpha=0.9;ctx.font='12px Nunito';ctx.fillStyle='rgba(255,255,255,.78)';ctx.textAlign='center';
ctx.fillText(controlled==='gale'?'Controlling: Gale 🌬️':'Controlling: Sunny 🔥',vw()/2,86);ctx.globalAlpha=1;
requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();