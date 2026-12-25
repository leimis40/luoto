"use strict";
const towns=[["Helsinki",60.17,24.94],["Turku",60.45,22.26],["Vaasa",63.1,21.6],["Oulu",65,25.47],["Pori",61.48,21.78],["Kemi",65.73,24.58],["Kokkola",63.83,23.12],["Tampere",61.5,23.75],["Tallinna",59.43,24.73],["Uumaja",63.83,20.24],["Maarianhamina",60.1,19.95],["Tukholma",59.35,18.1],["Porvoo",60.40,25.67],["Kouvola",60.88,26.71],["Lappeenranta",61.07,28.18],["Jyväskylä",62.26,25.75],["Rovaniemi",66.5,25.72],["Luulaja",65.6,22.16],["Salo",60.38,23.13],["Kotka",60.47,26.94],["Lahti",60.98,25.66],["Rauma",61.13,21.51],["Hanko",59.83,22.96]];
function mapPanel(){
  const p=view[mapMode];
  return '<div class="panel chartcard"><div class="bar"><h2>Asemakartta</h2><div class="switch">'+btn("zoom","0","Rannikko",!zoom)+btn("zoom","1","Lähialue",!!zoom)+'</div></div>'+
    '<div class="tabs">'+Object.keys(types).map(k=>btn("map",k,types[k],mapMode===k)).join("")+'</div>'+
    '<div class="mapInfo"><button class="textbtn" data-do="'+mapMode+'">'+(p?(p.city?p.city+" ":"")+p.name:"Valitse mittausasema")+icon("down",16)+'</button><span>'+(p?round(p.pos[0],4)+"° N · "+round(p.pos[1],4)+"° E"+(mapMode!=="site"?" · "+km(p.km)+" sääasemalta":""):"")+'</span></div>'+
    '<div id="map"><canvas aria-label="Rannikon mittausasemat"></canvas><div id="pins"></div><div class="mapControls"><button class="iconbtn" data-zoom="in" aria-label="Lähennä">'+icon("plus")+'</button><button class="iconbtn" data-zoom="out" aria-label="Loitonna">'+icon("minus")+'</button></div></div>'+
    '<p class="note">Oranssi merkki näyttää valitun mittausaseman. Valitse toinen piste kartalta tai luettelosta. Kartta on suuntaa antava, ja pieniä saaria voi puuttua. Karttapohja Natural Earth · Asemat FMI.</p></div>';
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
  const used=[[w-65,0,w,112],[0,h-50,138,h]];
  let buttons="";
  for(const p of points){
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
  const scale=[100,20,10,5][zoom],sw=scale*px;
  c.fillStyle="#082332de";c.fillRect(10,h-50,sw+28,40);
  c.fillStyle="white";c.fillText(scale+" km",23,h-30);c.fillRect(23,h-22,sw,2);
}
function mapAction(d){
  if(d.station){pick(mapMode,d.station);return}
  if(d.map)mapMode=d.map;
  if(d.zoom) zoom=d.zoom==="in"?Math.min(3,zoom+1):d.zoom==="out"?Math.max(0,zoom-1):+d.zoom;
  render();
}
