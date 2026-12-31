import { journeys, findTrip } from './trails.js';
import { frameLoop } from './frame-loop.js';
import { startRide, steer, advanceLite } from './lite-ride.js';

const $ = id => document.getElementById(id);
const canvas = $('scene'), g = canvas.getContext('2d'), selector = $('trail');
const instructions = $('copy').textContent;
const { sin, cos, PI } = Math;
let width, height, ride, trail, last, state = 'ready';
const clock = frameLoop(update, () => state === 'riding');
function poly(fill, ...points) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
  g.closePath(); g.fill();
}
function oval(fill, x, y, rx, ry=rx) {
  g.fillStyle=fill; g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fill();
}
function rect(fill,x,y,w,h) {
  g.fillStyle=fill;
  g.fillRect(x,y,w,h);
}
function drawCar(x,y,unit) {
  g.save();g.translate(x,y);g.scale(unit,unit);
  oval('#160f2885',0,1,44,7);
  for(const side of [-30,30]) rect('#180f26',side-6,-12,12,16);
  poly('#91303b',-38,-3,-39,-25,-25,-46,25,-46,39,-25,38,-3);
  poly('#fa7051',-39,-23,-26,-47,26,-47,39,-23);
  poly('#222039',-29,-26,-22,-43,22,-43,29,-26);
  poly('#58607e',-21,-41,6,-41,-19,-28,-27,-28);
  rect('#ef483e',-38,-25,76,17);rect('#b22733',-32,-23,64,5);
  rect('#ffbf83',-36,-20,17,6);rect('#ffbf83',19,-20,17,6);
  rect('#ffdfab',-10,-14,20,7);
  rect('#352437',-38,-5,76,5);
  g.restore();
}
function flower(x,y,r) {
  oval('#21142666',x,y+1.08*r,r,.24*r);
  for(let k=0;k<6;k++) oval('#ffca3a',x+.62*r*cos(k*PI/3),y+.62*r*sin(k*PI/3),r*.5);
  oval('#b74a25',x,y,r*.52);oval('#fff1a0',x,y,r*.29);
}
function render() {
  if (!width || !ride) return;
  const w=width, h=height, far=h*.39, ground=h*.86;
  const rw=Math.min(w*.52,h*1.12), center=w/2;
  const curve=Math.min(w*.17,h*.31)*sin(ride.d/130+trail.index);
  const screen=t=>[center+curve*(1-t)*(1-t), far+(ground-far)*t, rw*(.033+.96*t)];
  const sea=[1,4].includes(trail.index), day=trail.sky;
  const sky=g.createLinearGradient(0,0,0,far);
  sky.addColorStop(0,day);sky.addColorStop(1,'#ffebbd');rect(sky,0,0,w,h);
  const sunx=w*.72+curve*.17;
  oval('#ffefaa70',sunx,h*.20,h*.105);
  oval('#fffae1',sunx,h*.20,h*.073);
  for(let k=0;k<3;k++) {
    g.globalAlpha=.34+.22*k;
    const ridge=[0,far];
    for(let i=0;i<=135;i++){
      const x=w*i/135, a=x/h+ride.d*.00032*(k+1)+k*19+trail.index;
      let y=h*(.215+.048*k+.046*sin(6*a)+.017*cos(19*a)+.007*sin(37*a));
      if(sea) y=far+(y-far)*.36;
      ridge.push(x,y);
    }
    poly(k===2?trail.dark:trail.mid,...ridge,w,far);
  }
  g.globalAlpha=1;
  rect(sea?'#438899':trail.mid,0,far,w,h-far);
  if(sea) for(let i=0;i<30;i++) rect('#ffecd362',w*(.5+.48*sin(i*7)),far+i*h*.015,17+8*sin(i),1.2);
  const road=(t1,t2,offset,span,color)=>{
    const [a,b,c]=screen(t1),[x,y,z]=screen(t2);
    poly(color,a+c*(offset-span),b,a+c*(offset+span),b,x+z*(offset+span),y+1.65,x+z*(offset-span),y+1.65);
  };
  for(let i=0;i<102;i++){
    const t=i/76,u=(i+1)/76;
    road(t,u,0,1.04,Math.floor((ride.d+16/(t+.02))/6)%2?'#f9ce9b':'#c45242');
  }
  for(let i=0;i<102;i++){
    const t=i/76,u=(i+1)/76;
    road(t,u,0,.98,'#383344');
    for(const dir of [-1,1]){
      road(t,u,dir*.92,.009,'#ffdfa8');
      if(Math.floor((ride.d+16/(t+.02))/5)%2)road(t,u,dir*.304,.009,'#fff7dbbd');
    }
  }
  for(let i=14;i>=0;i--){
    const delta=i*18+17-(ride.d%18),t=16/(16+delta);
    const [x,y,z]=screen(t);
    for(const side of [-1,1]){
      const a=x+side*z*1.32, size=h*t*.38;
      rect('#392230',a-size*.035,y-size*.67,size*.07,size*.67);
      if(sea) {
        for(let leaf=-2;leaf<=2;leaf++){
          const dx=leaf*size*.19,dy=(Math.abs(leaf)-1)*size*.16;
          poly('#1d5149',a,y-size*.63,a+dx*.52-size*.08,y-size*.78+dy,a+dx,y-size*.63+dy,a+dx*.48+size*.08,y-size*.7+dy);
        }
      } else {
        poly(trail.dark,a-size*.22,y-size*.17,a,y-size,a+size*.22,y-size*.17);
        poly('#fff2c24d',a-size*.19,y-size*.28,a,y-size,a,y-size*.28);
      }
    }
  }
  for(let i=ride.next+4;i>=ride.next;i--){
    const f=ride.flowers[i];
    if(!f)continue;
    const t=16/(16+f.d-ride.d), [x,y,z]=screen(t);
    flower(x+z*f.lane*.61,y-z*.075,z*.076);
  }
  drawCar(center+rw*.993*.61*ride.lane,ground,Math.min(1.85,rw/215,h/245));
}
function resize(){
  const ratio=Math.min(devicePixelRatio||1,2);
  width=canvas.clientWidth; height=canvas.clientHeight;
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  g.setTransform(ratio,0,0,ratio,0,0);
  render();
}
function key(){return 'sacred-roads-light-v1-'+trail.id;}
function best(){
  try {return Math.min(ride.flowers.length, Math.max(0,parseInt(localStorage.getItem(key()))||0));}
  catch{return 0;}
}
function hud(){
  const stop=trail.stations.findLast(([d])=>d<=ride.d);
  $('where').textContent=stop[1]+' · '+(ride.d/1000).toFixed(2)+' km';
  $('score').textContent='✿ '+ride.score+' / '+ride.flowers.length;
  $('fill').style.width=(100*ride.d/trail.length)+'%';
}
function mode(next){
  state=next;
  const live=next==='riding', paused=next==='paused';
  $('hud').hidden=!live;
  $('panel').hidden=live;
  $('left').disabled=$('right').disabled=$('pause').disabled=!live;
  selector.disabled=live;
  if(live){
    last=performance.now();clock.start();return;
  }
  clock.stop();
  $('title').textContent=paused?'Ride paused':next==='finish'?'You arrived in '+trail.name:trail.sub;
  $('subtitle').textContent=trail.name+' · '+(trail.length/1000).toFixed(2)+' km · Best '+best();
  $('copy').textContent=next==='finish'?'Collected '+ride.score+' of '+ride.flowers.length+' flowers. Try the same trail again or choose a new route.':paused?'Resume your ride, or select another trail to start over.':instructions;
  $('begin').textContent=paused?'Resume ride':next==='finish'?'Ride again':'Start ride';
}
function reset(){
  trail=findTrip(selector.value)||journeys[0];ride=startRide(trail.length,trail.index);hud();mode('ready');render();
}
function update(now){
  if(state!=='riding')return;
  advanceLite(ride,(now-last)/1000);last=now;
  render();hud();
  if(ride.done){
    try{localStorage.setItem(key(),String(Math.max(ride.score,best())));}catch{}
    mode('finish');
  }
}
for(const j of journeys) selector.add(new Option(j.name,j.id));
selector.value=findTrip(new URLSearchParams(location.search).get('trail'))?.id||'puri';
selector.onchange=reset;
$('begin').onclick=()=>{if(ride.done) reset();mode('riding');};
$('left').onclick=()=>steer(ride,-1);$('right').onclick=()=>steer(ride,1);
$('pause').onclick=()=>mode('paused');
window.addEventListener('keydown',e=>{
  if(e.target===selector || e.altKey || e.metaKey || e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(state==='paused' && e.code==='Space'){e.preventDefault();if(!e.repeat)mode('riding');return;}
  if(state!=='riding')return;
  if(['arrowleft','arrowright','a','d','escape',' '].includes(k)){
    e.preventDefault();
    if(e.repeat)return;
    if(k==='escape'||k===' ')mode('paused');
    else steer(ride,k==='a'||k==='arrowleft'?-1:1);
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden && state==='riding')mode('paused');});
window.addEventListener('resize',resize);
reset(); resize();
