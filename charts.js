"use strict";
const mint="#60e9cf",sky="#72c4ff",lilac="#bda9ff",orange="#ffb16d";
const metrics={
  wind:["Tuuli","m/s",[1,2],mint],direction:["Suunta","°",[3],sky],air:["Ilma","°C",[4],orange],
  water:["Pintavesi","°C",[1],mint],waves:["Aallokko","m",[2],sky],
  from:["Tulosuunta","°",[3],sky],period:["Jaksonaika","s",[4],sky],level:["Vedenkorkeus","cm",[1],lilac]
};
const waveMetrics=["waves","from","period"];
function paths(rows,col,X,Y,gap,angular=false){
  const paths=[];let current=[],prev;
  for(const r of rows){
    if(!finite(r[col])||prev&&(r[0]-prev[0]>gap||angular&&Math.abs(prev[col]-r[col])>180)){
      if(current.length)paths.push(current);
      current=[];prev=null;
    }
    if(!finite(r[col]))continue;
    current.push([X(r[0]).toFixed(2),Y(r[col]).toFixed(2)]);prev=r;
  }
  if(current.length)paths.push(current);
  return paths;
}
function trace(list,c,base,fill,endDot){
  return list.map((p,i)=>{
    const line="M"+p.join("L"), end=last(p);
    const area=fill?'<path d="'+line+'V'+base+'H'+p[0][0]+'Z" fill="url(#'+fill+')"/>':"";
    return area+'<path d="'+line+'" stroke="'+c+'" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="2.1"/>'+
      (p.length===1||endDot&&i===list.length-1?'<circle cx="'+end[0]+'" cy="'+end[1]+'" r="3" fill="'+c+'"/>':"");
  }).join("");
}
function gradient(id,col){
  return '<defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+col+'" stop-opacity=".26"/><stop offset="1" stop-color="'+col+'" stop-opacity=".01"/></linearGradient></defs>';
}
function spark(rows,col,key){
  const since=now()-24*H,seq=rows.filter(r=>r[0]>=since),v=seq.map(r=>r[col]).filter(finite);
  if(v.length<2)return "";
  const min=Math.min(...v),max=Math.max(...v),color=key==="water"?mint:key==="wave"?sky:lilac;
  const seg=paths(seq,col,t=>2+(t-since)*106/(24*H),n=>max===min?20:35-(n-min)*29/(max-min),key==="level"?1200:5400);
  return '<svg class="spark" viewBox="0 0 112 44" role="img" aria-label="Edelliset 24 tuntia">'+gradient("s"+key,color)+trace(seg,color,44,"s"+key,true)+'</svg>';
}
function btn(attr,value,label,active){
  return '<button data-'+attr+'="'+value+'" aria-pressed="'+active+'">'+label+'</button>';
}
function historyPanel(){
  const wave=waveMetrics.includes(metric);
  const tabs=["wind","direction","air","water","waves","level"].map(k=>btn("metric",k,metrics[k][0],metric===k||k==="waves"&&wave)).join("");
  const period=[1,3,7].map(n=>btn("days",n,n===1?"24 h":n+" vrk",days===n)).join("");
  return '<div class="panel chartcard" id="history"><div class="bar"><h2>Havaintohistoria</h2><div class="switch">'+period+'</div></div><div class="tabs">'+tabs+'</div>'+
    (wave?'<div class="waveTabs switch">'+waveMetrics.map(m=>btn("metric",m,m==="waves"?"Korkeus":metrics[m][0],metric===m)).join("")+'</div>':"")+
    '<div class="chartHead"><span id="legend"></span><output id="readout"></output></div><div id="plot" class="plot"></div><div id="caption" class="caption"></div></div>';
}
function replaceHistory(){$("#history").outerHTML=historyPanel();drawHistory()}
function graph(id,rows,cols,color,unit,start,end,options={}){
  const el=$("#"+id),w=el.clientWidth||480,h=el.clientHeight||212;
  const compact=w<500,angular=unit==="°",padL=compact?33:42,padR=compact?17:24,top=14,bottom=h-32;
  const data=rows.filter(r=>r[0]>=start&&r[0]<=end);
  const values=[];
  data.forEach(r=>cols.forEach(c=>{if(finite(r[c]))values.push(r[c])}));
  const lo=Math.min(...values),hi=Math.max(...values);
  let min=options.zero?0:lo,max=hi;
  if(!values.length){
    el.onpointermove=el.onpointerdown=el.onkeydown=null;
    el.removeAttribute("role");el.removeAttribute("tabindex");
    el.innerHTML='<div class="empty">'+(Marine.pending.size?"Haetaan tietoja…":"Ei tietoja tälle ajalle")+'</div>';return null;
  }
  let step=90;
  if(angular){min=0;max=360}
  else{
    const span=Math.max(max-min,unit==="m"?.2:1);
    step=[.05,.1,.2,.25,.5,1,2,2.5,4,5,8,10,15,20,25,30,40,50,75,100,150,200,250,500].find(s=>s*4>=span&&Math.floor(min/s)*s+4*s>=max)||500;
    min=Math.floor(min/step)*step;
    if(lo===hi&&!options.zero)min-=2*step;
    max=min+4*step;
  }
  const X=t=>padL+(t-start)/(end-start)*(w-padL-padR),Y=v=>bottom-(v-min)/(max-min)*(bottom-top);
  let out=gradient(id+"g",color);
  for(let i=0;i<5;i++){
    const v=min+step*i,y=Y(v);
    out+='<path stroke="#284456" stroke-dasharray="'+(i?"3 4":"0")+'" d="M'+padL+' '+y+'H'+(w-padR)+'"/><text x="'+(padL-9)+'" y="'+(y+4)+'" text-anchor="end">'+round(v,Math.abs(v-Math.round(v))<1e-6?0:step===.05||step===.25?2:1)+'</text>';
  }
  const count=compact?4:8;
  for(let i=0;i<=count;i++){
    const t=options.fc?data[Math.round((data.length-1)*i/count)][0]:start+(end-start)*i/count;
    let label=end-start<=24*H?clock(t):end-start>72*H?day(t):i===0||i===count||i%2===0?day(t)+" "+clock(t):clock(t);
    if(compact&&end-start>24*H)label=end-start>48*H?day(t):i===0||i===count?day(t):clock(t);
    out+='<text x="'+X(t)+'" y="'+(h-7)+'" text-anchor="'+(i===0?"start":i===count?"end":"middle")+'">'+label+'</text>';
  }
  const a=options.event;
  if(a&&a.end>start&&a.start<end){
    const from=X(Math.max(start,a.start)),to=X(Math.min(end,a.end));
    out+='<rect x="'+from+'" y="'+top+'" width="'+(to-from)+'" height="'+(bottom-top)+'" fill="'+orange+'" opacity=".14"/>';
  }
  cols.forEach((c,i)=>{
    const line=paths(data,c,X,Y,options.gap,angular);
    out+=trace(line,i?orange:color,bottom,i||angular?"":id+"g",true);
  });
  el.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+out+'<g class="cursor"></g></svg>';
  const svg=el.querySelector("svg"),line=el.querySelector(".cursor");
  const valid=options.fc?data:data.filter(r=>cols.some(c=>finite(r[c])));
  let index=valid.length-1;
  function show(i){
    index=Math.min(valid.length-1,Math.max(i,0));
    const r=valid[index],x=X(r[0]);
    line.innerHTML='<path d="M'+x+' '+top+'V'+bottom+'" stroke="#bcdce6" stroke-dasharray="4 3"/>'+cols.map((c,j)=>finite(r[c])?'<circle cx="'+x+'" cy="'+Y(r[c])+'" r="4.3" stroke="#092130" stroke-width="2" fill="'+(j?orange:color)+'"/>':"").join("");
    el.setAttribute("aria-valuenow",index);
    el.setAttribute("aria-valuetext",date(r[0])+" "+cols.map(c=>val(r[c],unit)).join(", "));
    if(options.read)options.read(r);
  }
  function move(e){
    const rect=svg.getBoundingClientRect(),t=start+((e.clientX-rect.left)*w/rect.width-padL)/(w-padL-padR)*(end-start);
    let best=0;
    for(let i=1;i<valid.length;i++) if(Math.abs(valid[i][0]-t)<Math.abs(valid[best][0]-t))best=i;
    if(options.fc)setHour(best);else show(best);
  }
  el.onpointermove=e=>{if(e.pointerType==="mouse"||e.buttons)move(e)};
  el.onpointerdown=e=>{if(e.pointerType!=="mouse"&&el.setPointerCapture)el.setPointerCapture(e.pointerId);move(e)};
  el.tabIndex=0;
  el.setAttribute("role","slider");el.setAttribute("aria-label",options.label);el.setAttribute("aria-valuemin",0);el.setAttribute("aria-valuemax",valid.length-1);
  el.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    e.preventDefault();const n=e.key==="Home"?0:e.key==="End"?valid.length-1:index+(e.key==="ArrowLeft"?-1:1);
    if(options.fc)setHour(n);else show(n);
  };
  if(!options.fc)show(index);
  return show;
}
function drawHistory(){
  if(!$("#plot"))return;
  const [name,unit,cols,color]=metrics[metric],wind=metric==="wind";
  const key=waveMetrics.includes(metric)?"wave":["water","level"].includes(metric)?metric:"site";
  const point=view[key],rows=key==="site"?view.weather:point?point.rows:[];
  const end=Math.floor(now()/600)*600;
  const label=wind?"Keskituuli":key==="wave"?({waves:"Merkitsevä aallonkorkeus",from:"Tulosuunta",period:"Huippujakso"})[metric]:metric==="direction"?"Tuulen tulosuunta":metric==="air"?"Ilman lämpötila":name;
  $("#legend").innerHTML='<span style="--ink:'+color+'">'+label+" ("+unit+')</span>'+(wind?'<span style="--ink:'+orange+'">Puuska</span>':"");
  $("#caption").innerHTML=(point?point.name+(key==="site"?" · "+site.city:" · "+km(point.km)+" sääasemalta"):"Valitse mittausasema")+'<span>FMI · Suomen aika</span>';
  $("#readout").textContent="";
  graph("plot",rows,cols,color,unit,end-days*24*H,end,{zero:wind||metric==="waves"||metric==="period",label,gap:key==="wave"||key==="water"?5400:1200,
    event:key==="water"?view.analysis.event||view.analysis.recent:null,
    read:r=>{$("#readout").innerHTML=date(r[0])+" &nbsp; "+cols.map((c,j)=>'<b style="color:'+(j?orange:color)+'">'+(unit==="°"?dir(r[c])+" "+deg(r[c]):val(r[c],unit))+'</b>').join(" · ")}});
}
let tabular,graphs=[],hourlyMode="sea";
function wavePicker(){
  const {buoys,point}=waveSource;
  if(!buoys.length)return '<span class="noBuoys">Ei aaltopoijuja '+buoyRadius+' km:n säteellä</span>';
  return '<label class="wavePicker">Aaltoennusteen piste<select id="wavePoint">'+
    '<option value="'+site.id+'">Aseman oletuspiste</option>'+
    '<optgroup label="Aaltopoijut '+buoyRadius+' km:n säteellä">'+
    buoys.map(b=>'<option value="'+b.id+'"'+(point.id===b.id?' selected':'')+'>'+b.name+' · '+km(b.km)+'</option>').join("")+
    '</optgroup></select></label>';
}
function hourlyTable(){
  const weather=hourlyMode==="weather";
  const headers=weather?["Klo","Sää","°C","Pilvet","Sade","Ukkonen","Sumu"]:["Klo","Tuuli","Puuska","Suunta","Hs","Suunta","Jakso"];
  const note=weather?"Pilvisyys sekä sateen ja ukkosen todennäköisyydet näkyvät prosentteina. Sademäärä on kellonaikaa edeltävän tunnin kertymä.":
    "Tuuli ja puuska metreinä sekunnissa, merkitsevä aallonkorkeus (Hs) metreinä ja keskimääräinen jakso sekunteina. Suunnat ovat tulosuuntia.";
  let table="",prev="";
  tabular.rows.forEach((r,i)=>{
    if(day(r[0])!==prev){prev=day(r[0]);table+='<tr><th class="day" colspan="7">'+prev+'</th></tr>'}
    const cells=weather?Weather.cells(r[7]):'<td>'+round(r[1])+'</td><td>'+round(r[2])+'</td><td>'+deg(r[3])+'</td><td>'+round(r[4])+'</td><td>'+deg(r[5])+'</td><td>'+round(r[6])+'</td>';
    table+='<tr data-row="'+i+'"><td><button data-hour="'+i+'">'+clock(r[0])+'</button></td>'+cells+'</tr>';
  });
  return '<p class="note">'+note+'</p><div class="tablewrap"><table class="'+(weather?"wxTable":"seaTable")+'"><thead><tr>'+
    headers.map(h=>'<th scope="col">'+h+'</th>').join("")+'</tr></thead><tbody>'+table+'</tbody></table></div>';
}
function showHourly(mode){
  hourlyMode=mode;
  $$("[data-forecast]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.forecast===mode));
  $("#hourly").innerHTML=hourlyTable();
  setHour(forecastIndex);
}
function forecastPanel(){
  tabular=forecast(site,now(),waveSource.point);
  const {rows,pos,km:dist,origin}=tabular;
  const counts=[1,4].map(c=>rows.filter(r=>finite(r[c])).length);
  return '<div class="panel chartcard" id="fc"><div class="bar"><h2>Ennuste 48 h</h2><div class="stepper"><button class="iconbtn" data-do="prev" aria-label="Edellinen tunti">'+icon("back",16)+'</button><output id="hour"></output><button class="iconbtn" data-do="next" aria-label="Seuraava tunti">'+icon("right",16)+'</button></div></div>'+
    '<div class="values" id="values"></div><div id="wxHour"></div><div class="chartHead"><span id="legend"><span style="--ink:'+mint+'">Tuuli (m/s)</span><span style="--ink:'+orange+'">Puuska</span></span></div><div class="plot" id="windplot"></div>'+
    '<div class="chartHead"><span style="color:'+sky+'">Merkitsevä aallonkorkeus (m)</span>'+wavePicker()+'</div><div class="plot" id="seaplot"></div>'+
    '<p class="note">Tuuli '+counts[0]+'/48 h · Sää '+rows.filter(r=>finite(r[7].symbol)).length+'/48 h · FMI '+date(origin.wind)+'<br>Aallokko '+counts[1]+'/48 h · WAM '+date(origin.wam)+'<br>Tuuli ja sää sääaseman kohdalla. Aaltoennuste '+(dist?km(dist)+' asemalta':'samasta pisteestä')+' ('+round(pos[0],3)+'° N, '+round(pos[1],3)+'° E). Viiva merkitsee puuttuvaa ennustetta.</p></div>'+
    '<div class="panel chartcard"><div class="bar"><h2>Tuntiennuste</h2><div class="switch">'+
    btn("forecast","sea","Merisää",hourlyMode==="sea")+btn("forecast","weather","Sää",hourlyMode==="weather")+
    '</div></div><div id="hourly">'+hourlyTable()+'</div></div>';
}
function drawForecast(){
  if(!$("#fc"))return;
  const rows=tabular.rows;
  const plot=(id,cols,color,unit,label)=>graph(id,rows,cols,color,unit,rows[0][0],last(rows)[0],{zero:true,fc:true,gap:H,label});
  graphs=[plot("windplot",[1,2],mint,"m/s","Tuuliennuste"),plot("seaplot",[4],sky,"m","Aaltoennuste")];
  setHour(forecastIndex);
  $("#hourly").onclick=e=>{
    const row=e.target.closest("tr[data-row]");
    if(row&&!e.target.closest("button")){setHour(+row.dataset.row);$("#fc").scrollIntoView()}
  };
}
function setHour(i){
  forecastIndex=Math.max(0,Math.min(47,i));
  const r=tabular.rows[forecastIndex];
  const buoy=waveSource.point===site?"":'<small>'+waveSource.point.name+'</small>';
  $("#hour").textContent=date(r[0]);
  $("#wxHour").innerHTML=Weather.summary(r[7]);
  $("#values").innerHTML='<div>Tuuli<b>'+val(r[1],"m/s")+'</b>'+deg(r[3])+' · '+dir(r[3])+'</div><div>Puuska<b>'+val(r[2],"m/s")+'</b></div><div>Aallokko<b>'+val(r[4],"m")+'</b>'+deg(r[5])+' · '+dir(r[5])+buoy+'</div><div>Jakso<b>'+val(r[6],"s")+'</b></div>';
  for(const fn of graphs)if(fn)fn(forecastIndex);
  $$("tr[data-row]").forEach(r=>r.classList.toggle("selected",+r.dataset.row===forecastIndex));
  $('[data-do="prev"]').disabled=forecastIndex===0;$('[data-do="next"]').disabled=forecastIndex===47;
}
