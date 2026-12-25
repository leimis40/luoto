"use strict";
const towns=[["Helsinki",60.17,24.94],["Turku",60.45,22.26],["Vaasa",63.1,21.6],["Oulu",65,25.47],["Pori",61.48,21.78],["Kemi",65.73,24.58],["Kokkola",63.83,23.12],["Tampere",61.5,23.75],["Tallinna",59.43,24.73],["Uumaja",63.83,20.24],["Maarianhamina",60.1,19.95],["Tukholma",59.35,18.1],["Porvoo",60.40,25.67],["Kouvola",60.88,26.71],["Lappeenranta",61.07,28.18],["Jyväskylä",62.26,25.75],["Rovaniemi",66.5,25.72],["Luulaja",65.6,22.16],["Salo",60.38,23.13],["Kotka",60.47,26.94],["Lahti",60.98,25.66],["Rauma",61.13,21.51],["Hanko",59.83,22.96]];
// Use the very same comparisons as the dashboard, independently for each buoy.
function waterState(point,t){
  const analysis=signal(point.rows,t);
  const event=analysis.event && analysis.event.delta<0 ? analysis.event : null;
  const previous=event?null:analysis.recent;
  const stale=!!point.row[0]&&t-point.row[0]>3*H;
  const status=event?"cooling":previous?"earlier":"";
  const temp=val(point.row[1],"°C");
  const description=event?"Mahdollinen kumpuaminen":previous?"Aiempi nopea lasku":"";
  const change=event||previous;
  const summary=change?description+" · "+delta(change.delta,"°C")+" / "+change.hours+" h · "+date(change.end):"";
  const label=point.name+" · "+(point.row.length?(stale?"Vanha havainto · ":"")+temp+" · "+date(point.row[0]):"Ei havaintoa");
  return {point,analysis,event,previous,stale,status,temp,summary,label:summary?label+" · "+summary:label};
}
function waterOverview(items,chosen){
  const active=items.filter(it=>it.event),prior=items.filter(it=>it.previous);
  const fresh=items.filter(it=>it.point.row.length&&!it.stale);
  const selected=items.find(it=>chosen&&it.point.id===chosen.id);
  const loading=!fresh.length&&Marine.pending.has("wave");
  const title=loading?"Haetaan pintaveden mittauksia…":fresh.length?
    "Tuore mittaus "+fresh.length+" poijulta":"Ei tuoreita pintavesimittauksia";
  const sel=selected?selected.point:null;
  const timing=sel&&sel.row.length?(selected.stale?"Vanha havainto · ":"")+date(sel.row[0]):"Ei havaintoa";
  const recentLine=selected&&selected.summary?'<div class="waterNotice">'+selected.summary+'</div>':"";
  const notices=active.concat(prior.sort((a,b)=>b.previous.end-a.previous.end)).map(it=>'<button class="noticeLink '+it.status+'" data-station="'+it.point.id+'"><span>'+(it.event?"↓":"↘")+' '+it.point.name+'</span> '+delta((it.event||it.previous).delta,"°C")+' / '+(it.event||it.previous).hours+' h</button>').join("");
  return '<div class="seaKey"><span><i class="keyArrow">↓</i>Mahdollinen kumpuaminen <b>'+(fresh.length?active.length:'–')+'</b></span>'+
    '<span><i class="keyArrow past">↘</i>Aiempi lasku · 72 h <b>'+(items.some(it=>it.point.row.length)?prior.length:"–")+'</b></span>'+
    '<span class="oldKey">'+icon("clock",15)+'Yli 3 h vanha</span></div>'+
    (notices?'<div class="notices" aria-label="Koko rannikon nopea jäähtyminen">'+notices+'</div>':"")+
    '<div class="mapInfo buoyInfo"><div class="selectedBuoy"><button class="textbtn" data-do="water">'+(sel?sel.name:"Valitse poiju")+icon("down",15)+'</button>'+
    (sel?'<b class="'+(selected.stale?"oldReading":"")+'">'+selected.temp+'</b><span>'+timing+'</span>':'<span>'+title+'</span>')+'</div>'+
    (sel&&sel.row.length?'<div class="selectedChanges"><span>6 h &nbsp;<b>'+delta(selected.analysis.d6,"°C")+'</b></span><span>24 h &nbsp;<b>'+delta(selected.analysis.d24,"°C")+'</b></span></div>':"")+recentLine+'</div>';
}
function waterFooter(items,chosen){
  const fresh=items.filter(it=>it.point.row.length&&!it.stale).length;
  return '<div class="waterFoot"><span>Tuoreet mittaukset '+fresh+' / '+items.length+(chosen?" · "+km(chosen.km)+" sääasemalta":"")+'</span>'+
    (chosen&&chosen.row.length?'<button class="textbtn" data-do="maphistory">'+icon("chart",16)+' Lämpökäyrä '+icon("right",14)+'</button>':"")+'</div>'+
    (chosen?'<div class="coords">'+chosen.name+' · '+round(chosen.pos[0],4)+'° N · '+round(chosen.pos[1],4)+'° E</div>':"")+
    '<p class="note">Napauta lämpötilaa nähdäksesi poijun tiedot. Valkoinen reunus osoittaa valitun poijun. Ontto piste tarkoittaa, että mittaus puuttuu.</p>'+
    '<p class="note">Luoto merkitsee mahdollisen kumpuamisen, kun sama poiju näyttää kahdessa peräkkäisessä vertailussa vähintään 2 °C:n laskun 6 tunnissa tai 3 °C:n laskun vuorokaudessa. Pelkkä jäähtyminen ei vahvista kumpuamista.</p>';
}
function mapPanel(){
  const p=view[mapMode],water=mapMode==="water",t=now();
  const items=water?getPoints("water").map(b=>waterState(b,t)):[];
  const info=water?waterOverview(items,p):
    '<div class="mapInfo"><button class="textbtn" data-do="'+mapMode+'">'+(p?(p.city?p.city+" ":"")+p.name:"Valitse mittausasema")+icon("down",16)+'</button><span>'+(p?round(p.pos[0],4)+"° N · "+round(p.pos[1],4)+"° E"+(mapMode!=="site"?" · "+km(p.km)+" sääasemalta":""):"")+'</span></div>';
  return '<div class="panel chartcard mapCard"><div class="bar"><h2>Asemakartta</h2><div class="switch">'+btn("zoom","0","Rannikko",!zoom)+btn("zoom","1","Lähialue",!!zoom)+'</div></div>'+
    '<div class="tabs">'+["water","site","wave","level"].map(k=>btn("map",k,types[k],mapMode===k)).join("")+'</div>'+info+
    '<div id="map" class="'+(water?"seaMap":"")+'"><canvas aria-label="Rannikon mittausasemat"></canvas><div id="pins"></div><div class="mapControls"><button class="iconbtn" data-zoom="in" aria-label="Lähennä">'+icon("plus")+'</button><button class="iconbtn" data-zoom="out" aria-label="Loitonna">'+icon("minus")+'</button></div></div>'+
    (water?waterFooter(items,p):'<p class="note">Oranssi merkki näyttää valitun mittausaseman. Valitse toinen piste kartalta tai luettelosta.</p>')+
    '<p class="note">Kartta on suuntaa antava, ja pieniä saaria voi puuttua. Karttapohja Natural Earth · Asemat FMI.</p></div>';
}

// Place the labels beside their true coordinates. Try short horizontal leaders
// first. Reserve the actual buoy dots, other labels, scale and zoom controls.
function layoutReadings(list,w,h,used) {
  const overlap=(box,r)=>box[0]<r[2]&&box[2]>r[0]&&box[1]<r[3]&&box[3]>r[1];
  const lines=[];
  const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const crosses=(a,b,c,d)=>side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
  const enters=(a,b,[l,t,r,f])=>crosses(a,b,[l,t],[l,f])||crosses(a,b,[r,t],[r,f])||
    crosses(a,b,[l,t],[r,t])||crosses(a,b,[l,f],[r,f]);
  const dots=list.map(({x,y})=>[x-8,y-8,x+8,y+8]);
  used.push(...dots);
  const ordered=list.filter(p=>p.point.row.length).sort((a,b)=>a.y-b.y||a.x-b.x);
  for(const item of ordered){
    const {x,y,bw,bh}=item;
    let best=null,score=Infinity;
    function test(left,top){
      const l=Math.round(left),b=Math.round(top);
      if(l<6||b<6||l+bw>w-6||b+bh>h-6)return;
      const rect=[l-4,b-4,l+bw+4,b+bh+4];
      if(used.some(r=>overlap(rect,r)))return;
      const tx=Math.max(l+6,Math.min(x,l+bw-6)),ty=Math.max(b+6,Math.min(y,b+bh-6));
      const from=[x,y],to=[tx,ty];
      let cost=Math.hypot(tx-x,ty-y)+0.13*Math.abs(b+bh/2-y);
      if(cost>=score)return;
      for(const [a,d] of lines)if(crosses(from,to,a,d)||enters(a,d,rect))cost+=150;
      for(const r of used)if(!(x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3])&&enters(from,to,r))cost+=100;
      if(cost<score){score=cost;best={left:l,top:b,rect,from,to}}
    }
    for(const dy of [0,-15,15,-26,26,-40,40,-60,60]){
      test(x+14,y-bh/2+dy);test(x-14-bw,y-bh/2+dy);
    }
    for(const dx of [0,-20,20,-42,42]){
      test(x-bw/2+dx,y-14-bh);test(x-bw/2+dx,y+14);
    }
    if(!best||score>60){
      for(let b=6;b<h-bh-5;b+=6)for(let l=6;l<w-bw-5;l+=8)test(l,b);
    }
    if(best){
      item.box=best;used.push(best.rect);lines.push([best.from,best.to]);
    }
  }
  return ordered;
}
function drawReadings(c,points,chosen,X,Y,w,h,used){
  const t=now(),small=w<480;
  const projected=points.map(p=>{
    const it=waterState(p,t);
    const bw=(small?54:63)+(it.status?16:0)+(it.stale?15:0)+(it.temp.length>7?7:0);
    return {...it,x:X(p.pos[1]),y:Y(p.pos[0]),bw,bh:small?28:31};
  }).filter(it=>it.x>=0&&it.x<=w&&it.y>=0&&it.y<=h);
  const placed=layoutReadings(projected,w,h,used);
  for(const it of placed){
    if(!it.box)continue;
    const {from,to}=it.box;
    c.beginPath();c.moveTo(...from);c.lineTo(...to);
    c.lineWidth=3.5;c.strokeStyle="#092433";c.stroke();
    c.lineWidth=1.5;c.strokeStyle=it.status?"#ffb16d":it.stale?"#a0baca":"#73ead8";c.stroke();
  }
  let html="";
  for(const it of projected){
    const {point,x,y,box}=it;
    const on=!!chosen&&point.id===chosen.id;
    const state=[it.status,it.stale?"old":"",on?"picked":"",point.row.length?"":"unseen"].join(" ");
    const attrs=' title="'+it.label+'" data-station="'+point.id+'"';
    html+='<button class="buoyDot '+state+'"'+attrs+' style="left:'+x+'px;top:'+y+'px" '+
      (box?'aria-hidden="true" tabindex="-1"':'aria-label="'+it.label+'"')+'></button>';
    if(!box)continue;
    const symbol=it.event?"↓":it.previous?"↘":"";
    html+='<button class="waterTag '+state+'"'+attrs+' aria-pressed="'+on+'" aria-label="'+it.label+'" style="left:'+box.left+'px;top:'+box.top+'px;width:'+it.bw+'px;height:'+it.bh+'px">'+
      (symbol?'<b>'+symbol+'</b>':"")+(it.stale?icon("clock",13):"")+it.temp+'</button>';
  }
  return html;
}
let coastLoading;
function drawMap(){
  const wrap=$("#map");if(!wrap)return;
  if(typeof coastLand==="undefined"){
    if(!coastLoading){
      coastLoading=document.createElement("script");coastLoading.src="coast.js";
      coastLoading.onload=drawMap;
      coastLoading.onerror=()=>{coastLoading=null;notify("Karttapohjan lataus epäonnistui.")};
      document.head.appendChild(coastLoading);
    }return;
  }
  const canvas=wrap.querySelector("canvas"),ratio=Math.min(2,window.devicePixelRatio||1);
  const w=wrap.clientWidth,h=wrap.clientHeight;
  canvas.width=w*ratio;canvas.height=h*ratio;
  const c=canvas.getContext("2d");c.scale(ratio,ratio);
  const chosen=view[mapMode],points=getPoints(mapMode);
  const [lat,lon]=zoom?(chosen||site).pos:[62.65,23.38];
  const px=zoom?Math.min(w,h)/([0,202,99,49][zoom]):Math.min(w/636,h/862);
  const cs=Math.cos(lat*Math.PI/180);
  const X=x=>w/2+(x-lon)*111.2*px*cs,Y=y=>h/2-(y-lat)*111.2*px;
  function paint(list,fill,edge){
    c.fillStyle=fill;c.strokeStyle=edge;c.lineWidth=.8;c.beginPath();
    for(const ring of list){
      c.moveTo(X(ring[0]),Y(ring[1]));
      for(let i=2;i<ring.length;i+=2)c.lineTo(X(ring[i]),Y(ring[i+1]));
      c.closePath();
    } c.fill();c.stroke();
  }
  paint(coastLand,"#245557","#478c86");paint(coastLakes,"#10374b","#16465a");
  c.strokeStyle="rgba(215,255,255,.09)";c.beginPath();
  for(let i=0;i<w;i+=70){c.moveTo(i,0);c.lineTo(i,h)}
  for(let i=0;i<h;i+=70){c.moveTo(0,i);c.lineTo(w,i)}
  c.stroke();
  const scale=[100,20,10,5][zoom],sw=scale*px;
  const used=[[w-61,0,w,100],[0,h-55,sw+42,h]];
  let buttons="";
  if(mapMode==="water")buttons=drawReadings(c,points,chosen,X,Y,w,h,used);
  else for(const p of points){
    const x=X(p.pos[1]),y=Y(p.pos[0]);
    if(x<0||x>w||y<0||y>h)continue;
    const active=chosen&&chosen.id===p.id;
    used.push([x-9,y-9,x+9,y+9]);
    const title=(p.city?p.city+" ":"")+p.name;
    buttons+='<button class="pin '+(active?'on':'')+'" aria-label="'+title+'" title="'+title+'" data-station="'+p.id+'" style="left:'+x+'px;top:'+y+'px"></button>';
  }
  $("#pins").innerHTML=buttons;
  c.font='600 13px "DM Sans", sans-serif';c.lineJoin="round";c.lineWidth=3;c.strokeStyle="#112e3c";c.fillStyle="#eefaff";
  for(const [name,y0,x0] of towns) {
    const x=X(x0),y=Y(y0),len=c.measureText(name).width;
    if(x<0||x>w||y<0||y>h)continue;
    for(const [l,base] of [[x+8,y+4],[x-len-8,y+4],[x-len/2,y-14],[x-len/2,y+22]]){
      if(l<3||l+len>w-3||base<15||base>h-3||used.some(([a,b,d,f])=>l+len>a&&l<d&&base+4>b&&base-13<f))continue;
      c.strokeText(name,l,base);c.fillText(name,l,base);
      c.fillRect(x-1.6,y-1.6,3.2,3.2);
      used.push([l-4,base-15,l+len+4,base+6]);break;
    }
  }
  c.fillStyle="#082332de";c.fillRect(10,h-50,sw+28,40);
  c.fillStyle="white";c.fillText(scale+" km",23,h-30);c.fillRect(23,h-22,sw,2);
}
function mapAction(d){
  if(d.station){
    pick(mapMode,d.station);
    if(mapMode==="water"&&$("#map").getBoundingClientRect().top>window.innerHeight-110)
      $(".mapInfo").scrollIntoView({block:"start"});
    return;
  }
  if(d.map)mapMode=d.map;
  if(d.zoom) zoom=d.zoom==="in"?Math.min(3,zoom+1):d.zoom==="out"?Math.max(0,zoom-1):+d.zoom;
  render();
}
