/* MIR CASTING season & local weather — no user location permission required. */
(() => {
  'use strict';
  if (window.__mirCastingSeason) return;
  window.__mirCastingSeason = true;
  const root = document.documentElement;
  const config = { zone: 'Asia/Tashkent', latitude: 41.20, longitude: 69.16, refreshMs: 30 * 60000 };
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:config.zone, year:'numeric',month:'numeric',day:'numeric'});
  const readDate = () => Object.fromEntries(parts.formatToParts(new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
  const storage = {get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const random=(a,b)=>a+Math.random()*(b-a);
  const canvas=document.createElement('canvas'); canvas.id='mc-season-canvas'; canvas.setAttribute('aria-hidden','true'); canvas.hidden=true; document.body.append(canvas);
  const ctx=canvas.getContext('2d'); if(!ctx)return;
  const toggle=document.createElement('button'); toggle.type='button'; toggle.className='season-motion'; toggle.hidden=true; document.body.append(toggle);
  const leaf=new Image(); leaf.src='leaves.webp';
  let season='', festive=false, effect='off', weather=null, weatherKey='', weatherPending=false, W=0,H=0,DPR=1, particles=[], raf=0,last=0;
  let disabled=storage.get('mc-season-motion')==='off';
  function setDate(){
    const {month,day,year}=readDate();
    const next=month===12||month<=2?'winter':month<=5?'spring':month<=8?'summer':'autumn';
    const party=month===12||month===1;
    const changed=next!==season||party!==festive;
    season=next; festive=party; root.dataset.season=season; root.dataset.festive=String(festive);
    document.querySelectorAll('.season-greeting').forEach(el=>{el.textContent='Yangi '+(month===12?year+1:year)+' yil muborak!';});
    if(changed) drawGarlands();
    return changed;
  }
  function size(){
    W=innerWidth; H=innerHeight; DPR=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);
    if(effect!=='off') populate();
    drawGarlands();
  }
  // Canvas evergreen branches: seeded layout, no additional image requests.
  function drawGarlands(){
    if(!festive)return;
    document.querySelectorAll('.season-garland').forEach(c=>{
      const w=c.clientWidth,h=c.clientHeight; if(!w||!h)return;
      const d=Math.min(devicePixelRatio||1,2); c.width=w*d;c.height=h*d;
      const g=c.getContext('2d');g.scale(d,d);
      let seed=291; const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
      const len=Math.min(w*.39,440), scale=w<640?.63:1;
      for(const side of [0,1]){
        g.save();if(side){g.translate(w,0);g.scale(-1,1);}
        const curve=x=>8+16*Math.sin(Math.PI*x/len)*scale;
        for(let x=0;x<len;x+=5*scale){
          const y=curve(x), taper=1-x/len;
          for(let j=0;j<12;j++){
            const endX=x+(r()-.55)*54*scale;
            const endY=y+(r()*35+8)*scale*taper;
            g.strokeStyle=['#123f3b','#20594c','#367366','#588878','#125143'][Math.floor(r()*5)];
            g.lineWidth=.7+r()*1.5;g.lineCap='round';
            g.beginPath();g.moveTo(x,y-7*scale);g.quadraticCurveTo(x+12*scale,y+4*scale,endX,endY);g.stroke();
            if(r()>.87){g.fillStyle='#f6fcffa6';g.beginPath();g.arc(endX,endY,r()*1.5+.4,0,Math.PI*2);g.fill();}
          }
        }
        g.lineWidth=1;g.strokeStyle='#9b7439';g.beginPath();
        for(let x=0;x<len;x+=3){const y=curve(x)+8*scale*Math.sin(x/26);x===0?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();
        for(let x=15*scale;x<len-9;x+=32*scale){
          const y=curve(x)+8*scale*Math.sin(x/26); const color=['#ffd88b','#fff2ca','#9bd8ff','#e7b0a1'][Math.floor(r()*4)];
          g.save();g.shadowBlur=10*scale;g.shadowColor=color;g.fillStyle=color;g.beginPath();g.arc(x,y,2.6*scale,0,6.283);g.fill();g.restore();
        }
        for(let i=0;i<3;i++){
          const x=(27+i*48)*scale;if(x>len*.78)break;
          const y=curve(x)+ (36+r()*13)*scale, radius=(7+r()*3)*scale;
          g.strokeStyle='#987a4b';g.beginPath();g.moveTo(x,curve(x));g.lineTo(x,y-radius);g.stroke();
          const grad=g.createRadialGradient(x-radius*.3,y-radius*.4,1,x,y,radius);
          if(i===1){grad.addColorStop(0,'#fff1cb');grad.addColorStop(.38,'#d5a95a');grad.addColorStop(1,'#8d6325');}
          else {grad.addColorStop(0,'#dfedff');grad.addColorStop(.4,'#749bbf');grad.addColorStop(1,'#23496d');}
          g.fillStyle=grad;g.beginPath();g.arc(x,y,radius,0,6.283);g.fill();g.fillStyle='#a68e60';g.fillRect(x-2*scale,y-radius-2*scale,4*scale,3*scale);
        }
        g.restore();
      }
    });
  }
  function createParticle(initial){
    return {x:random(0,W),y:initial?random(-H,H):random(-45,-8),r:random(.9,3.5),speed:random(20,64),amp:random(5,28),phase:random(0,Math.PI*2),a:random(.23,.72),angle:random(0,6.283),spin:random(-.7,.7),cell:Math.floor(random(0,10)),big:Math.random()<.09};
  }
  function populate(){
    const count=effect==='snow-heavy'?Math.min(115,Math.round(W/13)):effect==='snow'?Math.min(75,Math.round(W/17)):effect==='rain'?Math.min(90,Math.round(W/13)):Math.min(23,Math.round(W/40));
    particles=Array.from({length:Math.max(9,count)},()=>createParticle(true));
  }
  function snowflake(p,x){
    ctx.save();ctx.translate(x,p.y);ctx.rotate(p.angle);
    const r=p.big?p.r*2.3:p.r;
    ctx.globalAlpha=p.a;
    if(p.big){
      ctx.strokeStyle='#8fb5d3';ctx.lineWidth=.8;
      for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r);ctx.moveTo(-r*.32,-r*.55);ctx.lineTo(0,-r*.78);ctx.lineTo(r*.32,-r*.55);ctx.stroke();}
    }else{
      ctx.fillStyle='#fff';ctx.strokeStyle='#a1c6e0';ctx.lineWidth=.5;ctx.beginPath();ctx.arc(0,0,r,0,6.283);ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  function frame(t){
    raf=0;if(disabled||motion.matches||document.hidden||effect==='off')return;
    const dt=Math.min(.05,(t-last)/1000||0);last=t;ctx.clearRect(0,0,W,H);
    for(const p of particles){
      const rain=effect==='rain', autumn=effect==='leaves';
      p.y+=dt*(rain?p.speed*14:autumn?p.speed*.75:p.speed);p.x+=dt*(rain?-55:autumn?9:weather?.wind??8);
      p.phase+=dt*.8;p.angle+=p.spin*dt;
      if(p.y>H+45||p.x>W+65||p.x<-65)Object.assign(p,createParticle(false));
      const x=p.x+Math.sin(p.phase)*p.amp;
      if(rain){
        ctx.strokeStyle='rgba(75,125,176,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,p.y);ctx.lineTo(x+3,p.y-12-p.r*2);ctx.stroke();
      }else if(autumn){
        ctx.save();ctx.translate(x,p.y);ctx.rotate(p.angle);ctx.globalAlpha=p.a*.75;
        const s=p.r*7+12;if(leaf.complete&&leaf.naturalWidth){const cw=leaf.naturalWidth/5,ch=leaf.naturalHeight/2;ctx.drawImage(leaf,p.cell%5*cw,Math.floor(p.cell/5)*ch,cw,ch,-s/2,-s/2,s,s);}else{ctx.fillStyle='#bc702b';ctx.beginPath();ctx.ellipse(0,0,s*.24,s*.49,0,0,6.283);ctx.fill();}ctx.restore();
      }else snowflake(p,x);
    }
    raf=requestAnimationFrame(frame);
  }
  function apply(){
    const code=weather?.code;
    const raining=code>=51&&code<=67||code>=80&&code<=82||code>=95;
    const snowing=code>=71&&code<=77||code===85||code===86;
    const next=season==='winter'?(snowing?'snow-heavy':raining?'rain':'snow'):raining?'rain':season==='autumn'?'leaves':'off';
    if(next!==effect){effect=next;populate();}
    toggle.hidden=effect==='off'||motion.matches;
    toggle.textContent=disabled?'✦  Effektni yoqish':'✦  Effektni o‘chirish';
    toggle.setAttribute('aria-pressed',String(!disabled));
    canvas.hidden=effect==='off'||disabled||motion.matches;
    if(canvas.hidden||document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,W,H);}
    else if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}
  }
  async function refresh(){
    if(weatherPending)return;
    weatherPending=true;setDate();apply();
    const key='mc-season-weather-v2';
    try{
      const cached=JSON.parse(storage.get(key)||'null');
      if(cached&&Date.now()-cached.at<config.refreshMs){weather=cached.weather;apply();return;}
      const ctl=new AbortController(), timeout=setTimeout(()=>ctl.abort(),5500);
      try{
        const response=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+config.latitude+'&longitude='+config.longitude+'&current=weather_code,wind_speed_10m&timezone=Asia%2FTashkent',{signal:ctl.signal});
        if(!response.ok)throw Error('weather');
        const j=await response.json();if(!Number.isFinite(j.current?.weather_code))throw Error('weather');
        weather={code:j.current.weather_code,wind:Math.min(22,Math.max(3,(j.current.wind_speed_10m||0)*.45))};storage.set(key,JSON.stringify({at:Date.now(),weather}));
      } finally {clearTimeout(timeout);}
    }catch{weather=null;} finally {weatherPending=false;apply();}
  }
  toggle.addEventListener('click',()=>{disabled=!disabled;storage.set('mc-season-motion',disabled?'off':'on');apply();});
  motion.addEventListener?.('change',apply);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){setDate();}apply();});
  let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(size,120);});
  setDate();size();apply();refresh();setInterval(refresh,config.refreshMs);
})();
