"use strict";
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const {now,H,series,signal,forecast,distance}=Marine;
const finite=Number.isFinite, last=a=>a[a.length-1]||[], round=(n,p=1)=>finite(n)?n.toFixed(p).replace(".",","):"–";
const val=(n,u,p)=>finite(n)?round(n,p)+" "+u:"–", delta=(n,u)=>finite(n)?(n>0?"+":"")+val(n,u):"–";
const dir=n=>finite(n)?["Pohjoinen","Koillinen","Itä","Kaakko","Etelä","Lounas","Länsi","Luode"][Math.round(n/45)%8]:"–";
const deg=n=>finite(n)?round(n,0)+"°":"–",km=n=>val(n,"km",n<10?1:0);

const zone=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Helsinki",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const clock=t=>t?zone.format(t*1000).slice(-5):"–",day=t=>t?zone.format(t*1000).slice(0,5).replace("/",".")+".":"";
const date=t=>t?day(t)+" "+clock(t):"–";
const age=t=>!t?"Ei havaintoa":now()-t<3600?Math.max(0,Math.floor((now()-t)/60))+" min sitten":date(t);
const iconPath={
  wind:"M3 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3",
  chart:"M3 3v17h18M6 14l5-6 4 4 6-7",map:"M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17",
  pin:"M12 22c3-4 8-8 8-13a8 8 0 1 0-16 0c0 5 5 9 8 13zM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  clock:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  star:"M12 2l3.05 6.35L22 9.4l-5 4.9 1.16 7L12 18l-6.16 3.3L7 14.3l-5-4.9 6.95-1.05z",
  info:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.25",
  refresh:"M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-14-5M4 13a8 8 0 0 0 14 5",
  search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6",close:"M6 6l12 12M6 18L18 6",
  right:"M9 5l7 7-7 7",down:"M5 9l7 7 7-7",back:"M15 5l-7 7 7 7",
  water:"M12 2C9 7 5 10 5 14a7 7 0 1 0 14 0c0-4-4-7-7-12zM9 15a3 3 0 0 0 3 3",
  wave:"M2 7q2 2 5 0t5 0 5 0 5 0M2 12q2 2 5 0t5 0 5 0 5 0M2 17q2 2 5 0t5 0 5 0 5 0",
  level:"M2 16q2 2 5 0t5 0 5 0 5 0M2 21q2 2 5 0t5 0 5 0 5 0M12 2v10M8 6l4-4 4 4M8 9l4 4 4-4",
  temp:"M9 13V5a3 3 0 1 1 6 0v8a5 5 0 1 1-6 0M12 9v8m0 0v.5",
  pressure:"M3 18a10 10 0 1 1 18 0H3zM12 14l4-6M6 12h1m5-7v1m6 6h-1",
  upwell:"M2 19h4c5 0 6-6 6-11V3M8 7l4-4 4 4M2 14h2q3 0 3-3M12 20q4-1 5-7h5",
  radar:"M8 7a6 6 0 0 0 0 10M16 7a6 6 0 0 1 0 10M5 4a10 10 0 0 0 0 16M19 4a10 10 0 0 1 0 16M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  list:"M4 5h16M4 12h16M4 19h16",check:"M4 12l5 5L20 6",plus:"M5 12h14M12 5v14",minus:"M5 12h14"
};
function icon(key,size=20) {return '<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24"><path d="'+iconPath[key]+'"/></svg>'}
const types={site:"Sääasema",water:"Pintavesi",wave:"Aallokko",level:"Vedenkorkeus"};
const allPoints=[...catalog.sites,...catalog.buoys,...catalog.gauges];
const lookup=id=>allPoints.find(s=>s.id===id);
const {pages}=LuotoPages;
const views=Object.keys(pages).filter(k=>pages[k].guide);
function currentPage(){
  const hash=location.hash.slice(1);
  if(views.includes(hash))return hash; // Bookmarks made before the standalone HTML pages.
  return views.find(k=>pages[k].path===location.pathname.split("/").pop())||"havainnot";
}
function setPageInfo(){
  const main=$("main"), section=pages[page];
  if(main.dataset.view!==page){
    const meta=LuotoPages.meta(page);
    main.dataset.view=page;
    document.title=meta.title;
    $('link[rel="canonical"]').href=meta.url;
    $('meta[name="description"]').content=meta.description;
    for(const key of ["title","description","url"])$('meta[property="og:'+key+'"]').content=meta[key];
    $('script[type="application/ld+json"]').textContent=meta.json;
    $("#guide").innerHTML=section.guide;
  }
  for(const link of $$("#nav a")){
    if(link.dataset.page===page)link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
}
const buoyRadius=120;
let site=catalog.sites.find(s=>s.id===Marine.load("site","100996"))||catalog.sites[0];
let waveSource=getWaveSource(site);
let favorites=Marine.load("favorites",[]).filter(id=>lookup(id)), page=currentPage();
let selection={},view={}, metric="wind", days=1, expanded=false, dialog="",focusBefore,toastTimer;
let forecastIndex=0, mapMode="water", zoom=0, fetchStart=0;
function notify(s){clearTimeout(toastTimer);$("#toast").textContent=s;$("#toast").classList.add("shown");toastTimer=setTimeout(()=>$("#toast").classList.remove("shown"),2800)}
function star(s) {
  const fav=favorites.includes(s.id), title=(fav?"Poista suosikeista – ":"Lisää suosikiksi – ")+s.name;
  return '<button class="star '+(fav?'fav':'')+'" data-star="'+s.id+'" aria-label="'+title+'" aria-pressed="'+fav+'" title="'+title+'">'+icon("star",19)+'</button>';
}
function getWaveSource(station){
  // WAM forecasts are available even when a buoy has no recent observations.
  const buoys=catalog.buoys.filter(b=>b.wave).map(b=>({...b,km:distance(station.pos,b.pos)}))
    .filter(b=>b.km<=buoyRadius).sort((a,b)=>a.km-b.km);
  const id=Marine.load("wavePoint:"+station.id,null);
  return {buoys,point:buoys.find(b=>b.id===id)||station};
}
function getPoints(kind){
  if(kind==="site")return catalog.sites.map(s=>({...s,row:last(series("weather",s.id))}));
  const level=kind==="level",col=kind==="wave"?2:1,items=level?catalog.gauges:catalog.buoys;
  return items.filter(s=>kind!=="wave"||s.wave).map(s=>{
    const rows=series(level?"level":"wave",s.id).filter(r=>finite(r[col]));
    return {...s,km:distance(site.pos,s.pos),rows,row:last(rows)};
  }).sort((a,b)=>a.km-b.km);
}
function getView(){
  const v={site,weather:series("weather",site.id)};
  for(const key of ["water","wave","level"]){
    const points=getPoints(key), active=points.filter(p=>p.row.length&&(key==="level"||p.km<=buoyRadius));
    v[key]=points.find(p=>p.id===selection[key])||active.find(p=>now()-p.row[0]<=3*H)||
      active.sort((a,b)=>b.row[0]-a.row[0])[0]||null;
  }
  v.obs=last(v.weather);v.analysis=signal(v.water?v.water.rows:[]);
  return v;
}
function searchBox(type){
  return '<label class="search">'+icon("search",18)+'<input autocomplete="off" type="search" data-search="'+type+'" placeholder="Hae asemaa" aria-label="Hae asemaa"></label><div class="points" data-list="'+type+'"></div>';
}
const clean=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function updateLists(){
  for(const box of $$("[data-list]")){
    const key=box.dataset.list, isSite=key==="site", input=box.parentNode.querySelector("input"), q=clean(input.value.trim());
    const list=getPoints(key).filter(p=>clean([p.name,p.area,p.city,p.call,p.id].join(" ")).includes(q));
    const top=list.filter(p=>favorites.includes(p.id)).sort((a,b)=>favorites.indexOf(a.id)-favorites.indexOf(b.id));
    const others=list.filter(p=>!favorites.includes(p.id));
    let out="",group="";
    function row(p){
      const on=(isSite?site.id:selection[key])===p.id;
      const column=key==="wave"?2:1;
      const number=val(p.row[column],({site:"m/s",water:"°C",wave:"m",level:"cm"})[key]);
      const old=now()-p.row[0]>(isSite?1800:3*H);
      const note=key==="water"&&!old?signal(p.rows).d24:null;
      const sub=isSite?p.city:km(p.km)+" · "+(p.row[0]?date(p.row[0]):"Ei havaintoa");
      return '<div class="station '+(on?'active':'')+'">'+star(p)+'<button class="pick" data-kind="'+key+'" data-pick="'+p.id+'" '+(on?'aria-current="true"':'')+'><span><b>'+p.name+'</b><small>'+sub+'</small></span>'+(isSite?Weather.station(p):"")+'<span class="stationVal '+(old?'amber':'')+'">'+number+(old?'<small>Vanha</small>':finite(note)?'<small>24 h '+delta(note,"°C")+'</small>':'')+'</span></button></div>';
    }
    if(top.length) out+='<h3>Suosikit</h3>'+top.map(row).join("");
    if(!isSite&&!q)out+='<button class="auto" data-kind="'+key+'" data-pick="">Automaattinen '+(!selection[key]?icon("check"):"")+'</button>';
    for(const p of others){
      if((p.area||"Mittausasemat")!==group){group=p.area||"Mittausasemat";out+='<h3>'+group+'</h3>'}
      out+=row(p);
    }
    box.innerHTML=out||'<p class="empty">Ei hakutuloksia</p>';
  }
}
function modal(key,custom){
  focusBefore=document.activeElement;dialog=key;
  const title=custom?custom.title:{site:"Sääasemat",water:"Pintaveden lämpötila",wave:"Aallokko",level:"Vedenkorkeus",info:"Tietoa Luodosta"}[key];
  $("#dialog").innerHTML='<div class="bar"><h2 id="dialogtitle">'+title+'</h2><button class="iconbtn" data-do="close" aria-label="Sulje">'+icon("close")+'</button></div>'+
     (custom?custom.html:key==="info"?info():'<div class="dialoglist">'+searchBox(key)+'</div>');
  $("#dialog").hidden=$("#veil").hidden=false;
  document.body.classList.add("locked");updateLists();
  $("#dialog button").focus({preventScroll:true});
}
function closeDialog(){
  if(!dialog)return;
  $("#dialog").hidden=$("#veil").hidden=true;$("#dialog").innerHTML="";document.body.classList.remove("locked");dialog="";
  if(focusBefore&&focusBefore.isConnected)focusBefore.focus({preventScroll:true});
}
function info(){
  return '<div class="about"><h3>Luoto 1.6.0 · Suomen rannikon merisää</h3><p>Luoto kokoaa 40 sääaseman, 15 poijun ja 14 vedenkorkeusaseman tiedot. Paina tähteä, niin asema nousee heti listan kärkeen. Valittu sääasema, suosikit ja mittausten välimuisti säilyvät tässä selaimessa. Luoto ei kysy sijaintiasi.</p><p>Asemakohtaiset maisemat ovat kuvituksia. Kuvissa näkyvä sää ja vuorokaudenaika eivät kerro havaintohetken oloista.</p>'+
    '<h3>Havaintojen tulkinta</h3><p>Ajat ovat Suomen aikaa. Luoto tarkistaa havainnot noin viiden minuutin ja ennusteet puolen tunnin välein sivun ollessa näkyvissä. Viiva merkitsee puuttuvaa tietoa. Kaikki poijut eivät ole käytössä talvella.</p>'+
    '<p>Automaattivalinta suosii lähintä enintään kolme tuntia vanhaa poijuhavaintoa '+buoyRadius+' km:n säteellä. Etäisyys on linnuntietä sääasemalta. Oranssi väri korostaa yli 30 km:n etäisyyttä tai vanhaa mittausta.</p>'+
    '<p>Ennuste-välilehdellä voit valita WAM-mallin aaltoennusteen aseman oletuspisteeseen tai aaltopoijun kohdalle '+buoyRadius+' km:n säteellä. Selain muistaa valinnan sääasemittain. Valinta ei muuta tuuliennustetta eikä havaintojen poijua.</p>'+
    '<p>Asemaluettelon sääkuvake perustuu enintään 30 minuuttia vanhaan havaintoon. Jos havaintoa ei ole, merkintä ”Enn.” kertoo seuraavan tasatunnin ennusteesta. Kaikki asemat eivät mittaa pilvisyyttä, sadetta tai näkyvyyttä. Havaintojen sade ilmoitetaan viimeisen 10 minuutin keskimääräisenä voimakkuutena. Luoto näyttää myös viimeisten 15 minuutin aikana '+Marine.lightningRadius+' km:n säteellä havaitun salamoinnin.</p>'+
    '<p>Sääennuste koskee sääaseman sijaintia. Pilvisyys kertoo pilvien peittämän osuuden taivaasta. Sateen ja ukkosen prosentit ovat todennäköisyyksiä. Sademäärä kertoo ennustehetkeä edeltävän tunnin kertymän. Sumu esitetään FMI:n sumuennusteen mukaan.</p>'+
    '<p>Hs on merkitsevä aallonkorkeus. Yksittäiset aallot voivat olla korkeampia. Aaltojen jakso on poijuhavainnoissa huippujakso ja ennusteessa keskimääräinen jaksonaika. MW tarkoittaa teoreettista keskivettä. Suunnat kertovat, mistä tuuli tai aallot tulevat.</p>'+
    '<p>Veden lämpötila voi olla syvemmällä erilainen. Tarkista ennen lähtöä <a href="https://www.ilmatieteenlaitos.fi/merisaa-ja-itameri">merisää</a> ja <a href="https://www.ilmatieteenlaitos.fi/varoitukset">varoitukset</a>. Luoto ei arvioi sukellusturvallisuutta.</p>'+
    '<h3>Aineistot</h3><p><a href="https://www.ilmatieteenlaitos.fi/avoin-data-lisenssi">Ilmatieteen laitoksen avoin data</a> · <a href="https://creativecommons.org/licenses/by/4.0/deed.fi">CC BY 4.0</a>. Asemat on ryhmitelty, havaintoja ja malliennusteita on pyöristetty ja piirretty kuvaajiksi. Lämpötilamuutosten tulkinta on Luodon oma. Karttapohja on muokattu <a href="https://www.naturalearthdata.com/">Natural Earthin</a> aineistosta.</p>'+
    WaterView.about()+
    '<h3>Alkuperäiset aprs.fi-asemat</h3><p>Havainnot tulevat Ilmatieteen laitokselta. Nämä linkit avaavat aprs.fi:n omat asemasivut.</p><div class="aprs">'+catalog.sites.filter(s=>s.call).map(s=>'<a target="_blank" rel="noopener" href="https://aprs.fi/'+(s.call==="HARMAJA"?"weather":"info")+'/a/'+s.call+'">'+s.call+' ↗</a>').join("")+'</div><p><a href="https://github.com/leimis40/luoto">Luoto GitHubissa ↗</a></p></div>';
}
function compass(angle){
  let ticks="";
  for(let i=0;i<60;i++){
    const length=i%5===0?10:5;
    ticks+='<path d="M92 6v'+length+'" transform="rotate('+i*6+' 92 92)" stroke="'+(i===0?"#ffb16d":i%5===0?"#b8d5e0":"#648b9e")+'" stroke-width="'+(i%5===0?2:1.4)+'"/>';
  }
  return '<svg class="rose" role="img" aria-label="Tuulen tulosuunta '+dir(angle)+' '+deg(angle)+'" viewBox="0 0 184 184"><circle cx="92" cy="92" r="91" fill="#06202ee6" stroke="#90d5db55"/>'+ticks+
    '<g fill="#c6dce5" font-size="12" text-anchor="middle" font-weight="650"><text x="92" y="33">P</text><text x="157" y="96">I</text><text x="92" y="159">E</text><text x="27" y="96">L</text></g>'+
    (finite(angle)?'<g transform="rotate('+angle+' 92 92)"><path d="M92 17L81 2H103Z" fill="#62f3d9"/><path d="M66 8Q92 0 118 8" stroke="#62f3d9" stroke-width="2"/></g>':"")+
    '<g text-anchor="middle"><text x="92" y="96" font-size="31" font-weight="700" fill="#f3fbff">'+deg(angle)+'</text><text x="92" y="117" font-size="14" font-weight="600" fill="#6fe8d5">'+dir(angle)+'</text></g></svg>';
}
function heading(full=false){
  return '<div class="siteHead"><div class="titleline"><h1><span class="srOnly">'+pages[page].heading+' – </span><button class="sitename" data-do="site" aria-label="Vaihda sääasemaa, '+site.name+'">'+site.name+icon("down",21)+'</button></h1>'+star(site)+'</div><div class="meta">'+icon("pin",15)+site.city+' · '+site.area+
    (full && view.obs[0]?'<span class="obsTime '+(now()-view.obs[0]>1800?"amber":"")+'">'+(now()-view.obs[0]>1800?"Vanha · "+date(view.obs[0]):"Havainto "+clock(view.obs[0]))+'</span>':"")+'</div></div>';
}
function hero(){
  const [stamp,w,g,a,temp,pressure,rh]=view.obs;
  return '<div class="hero panel" style="--maisema:url(maisemat/'+site.id+'.webp)">'+heading(true)+'<div class="wind"><div><div class="windlabel">'+icon("wind",19)+' Keskituuli</div><strong>'+round(w)+'</strong> <span>m/s</span></div><div class="gust">Puuska<b>'+val(g,"m/s")+'</b></div></div>'+compass(a)+
    '<div class="weatherRow"><span title="Ilman lämpötila">'+icon("temp",18)+val(temp,"°C")+'</span><span title="Ilmankosteus">'+icon("water",17)+val(rh,"%",0)+'</span><span title="Ilmanpaine">'+icon("pressure",18)+val(pressure,"hPa",0)+'</span></div></div>';
}
function tile(key){
  const p=view[key],r=p?p.row:[],wave=key==="wave",water=key==="water";
  const col=wave?2:1,unit=wave?"m":water?"°C":"cm";
  const old=r[0]&&now()-r[0]>3*H;
  const info=wave?deg(r[3])+" · "+val(r[4],"s"):water?"6 h &nbsp;"+delta(view.analysis.d6,"°C"):"24 h &nbsp;"+delta(p?Marine.change(p.rows,24,1200):null,"cm");
  return '<button class="panel tile '+key+'" data-do="'+key+'"><span class="tileLabel">'+icon(key,21)+types[key]+(wave?" · Hs":key==="level"?" · MW":"")+icon("right",16)+'</span><span class="reading"><strong>'+round(r[col])+' <em>'+unit+'</em></strong>'+spark(p?p.rows:[],col,key)+'</span><span class="difference">'+info+'</span><span class="tileMeta"><span>'+(p?p.name:'Valitse mittausasema')+'</span>'+(p?'<span class="'+(p.km>30?"amber":"")+'">'+km(p.km)+'</span>':"")+'</span><span class="tileAge '+(old?"amber":"")+'">'+(old?"Vanha · "+date(r[0]):r[0]?"Havainto "+clock(r[0]):Marine.pending.size?"Haetaan mittauksia…":"Ei havaintoa")+'</span></button>';
}
function windStation(){
  if(!view.water)return null;
  const near=catalog.sites.map(s=>({...s,km:distance(s.pos,view.water.pos)})).filter(s=>s.km<=60).sort((a,b)=>a.km-b.km);
  return near.find(s=>Marine.windContext(series("weather",s.id),view.analysis.time).filter(b=>finite(b.speed)).length>=3)||near[0];
}
function monitor(){
  const d=view.analysis,hit=d.event,cold=hit&&hit.delta<0,fresh=d.time&&now()-d.time<=3*H;
  const title=hit?(cold?"Mahdollinen kumpuaminen":"Pintavesi lämpenee nopeasti"):"Kumpuamisen seuranta";
  const station=expanded?windStation():null,items=station&&fresh?Marine.windContext(series("weather",station.id),d.time):[];
  const sub=!d.time?"Ei pintavesihavaintoa":!fresh?"Vanha havainto · "+date(d.time):
    hit?delta(hit.delta,"°C")+" / "+hit.hours+" h · "+round(hit.initial)+" → "+val(hit.final,"°C"):"6 h &nbsp;"+delta(d.d6,"°C")+'<i></i>24 h &nbsp;'+delta(d.d24,"°C");
  const history=d.recent&&!cold?'<span class="amber">Aiempi lasku '+date(d.recent.end)+' · '+delta(d.recent.delta,"°C")+" / "+d.recent.hours+' h</span>':"";
  let detail="";
  if(expanded){
    detail='<div class="detail"><p>'+(view.water?view.water.name+" · "+date(d.time)+"<br>Muutos 6 h &nbsp; "+delta(d.d6,"°C")+" &nbsp; · &nbsp; 24 h &nbsp; "+delta(d.d24,"°C"):"Ei valittua poijua")+'</p>'+
      (items.some(b=>finite(b.speed))?'<b>Tuuli 48 h · '+station.name+" · "+km(station.km)+' poijulta</b><div class="blocks">'+items.map((b,i)=>'<div><small>'+(48-i*12)+"–"+(36-i*12)+' h sitten</small><b>'+(finite(b.direction)?dir(b.direction):finite(b.speed)?"Vaihteleva":"–")+'</b>'+val(b.speed,"m/s")+'</div>').join("")+'</div>':'<p>Tuulihistoriaa ei ole riittävästi lähimmältä asemalta.</p>')+
      '<p>Luoto korostaa saman poijun vähintään 2 °C:n muutoksen 6 tunnissa tai 3 °C:n muutoksen 24 tunnissa kahdessa peräkkäisessä vertailussa. Yli 90 minuutin mittauskatko katkaisee vertailun. Yli kolme tuntia vanha mittaus ei käynnistä ilmoitusta.</p><p>Pitkään jatkuva tuuli voi nostaa syvemmältä kylmää vettä pintaan. Jäähtyminen voi johtua myös muista syistä. Rajat ovat suuntaa antavia. <a href="https://www.ilmatieteenlaitos.fi/kumpuaminen" target="_blank" rel="noopener">Lue kumpuamisesta ↗</a></p><button class="textbtn" data-do="temperature">Avaa lämpökäyrä '+icon("right",16)+'</button></div>';
  }
  return '<div class="panel monitor '+(cold?"warn":"")+'"><button data-do="monitor" aria-expanded="'+expanded+'">'+icon("upwell",23)+'<b>'+title+'</b><span>'+sub+'</span>'+icon("down",17)+'</button>'+(history?'<div class="prior">'+history+'</div>':"")+detail+'</div>';
}
function render(){
  view=getView();
  const busy=Marine.pending.size>0,errors=Marine.errors;
  const fail=[["recent","sääasemat"],["history:"+site.id,"säähistoria"],["wave","poijut"],["level","vedenkorkeus"]];
  if(page==="ennuste")fail.push(["wind:"+site.id,"tuuli- ja sääennuste"],["wam:"+waveSource.point.id,"aaltoennuste"]);
  if(page==="havainnot")fail.push(["outlook","sääennuste"],["lightning","salamahavainnot"]);
  const missing=fail.filter(f=>errors[f[0]]).map(f=>f[1]);
  const t=Marine.stamps.recent;
  $("#actions").innerHTML='<span class="status '+(missing.length&&!busy?'bad':'')+'">'+(busy?'Päivitetään…':missing.length?'Tarkista tiedot':t?'Päivitetty '+clock(t):'Haetaan…')+'</span><button aria-label="Päivitä tiedot" title="Päivitä tiedot" class="iconbtn '+(busy?'busy':'')+'" data-do="refresh">'+icon("refresh",21)+'</button><button aria-label="Tietoa Luodosta" title="Tietoa Luodosta" class="iconbtn" data-do="info">'+icon("info",20)+'</button>';
  $("#alerts").textContent=missing.length?"Päivitys epäonnistui ("+missing.join(", ")+"). Tarkista havaintoajat ja verkkoyhteys.":"";
  updateLists();
  if(page==="vedenlaatu"){
    WaterView.open(site);
    return;
  }
  WaterView.leave();
  const pickingWave=document.activeElement?.id==="wavePoint";
  $("#main").innerHTML=page==="havainnot"?hero()+'<div class="tiles">'+["water","wave","level"].map(tile).join("")+'</div>'+Weather.dashboard()+monitor()+WaterView.shortcut()+historyPanel():
      '<div class="subHead">'+heading()+'</div>'+(page==="ennuste"?forecastPanel():mapPanel());
  if(pickingWave)$("#wavePoint")?.focus({preventScroll:true});
  draw();
}
function draw(){
  if(page==="havainnot") drawHistory();
  else if(page==="ennuste")drawForecast();
  else if(page==="vedenlaatu")WaterView.resize();
  else drawMap();
}
let raf;
function update(){ cancelAnimationFrame(raf);raf=requestAnimationFrame(render) }
function background(k,points,mode,force=false){return Marine.query(k,points,mode,force).then(update)}
function refresh(force=false) {
  if(force&&now()-fetchStart<30){if(page==="vedenlaatu"){WaterView.refresh(true);return}notify("Päivitysten vähimmäisväli on 30 sekuntia.");return}
  fetchStart=now();
  background("weather",catalog.sites,"recent",force);
  background("wind",catalog.sites,"outlook",force);
  background("weather",[site],"history",force);
  background("wave",catalog.buoys,"wave",force).then(()=>{view=getView();if(expanded)loadWind()});
  background("level",catalog.gauges,"level",force);
  loadForecast(force);
  if(page==="vedenlaatu")WaterView.refresh(force);
  update();
}
function loadWind(){
  if(!view.water || !view.analysis.time || now()-view.analysis.time>3*H)return;
  const near=catalog.sites.map(s=>({...s,km:distance(s.pos,view.water.pos)})).filter(s=>s.km<=60).sort((a,b)=>a.km-b.km);
  const target=view.water.id, stamp=view.analysis.time;
  async function fetchHistory(){
    for(const s of near.slice(0,3)){
      if(!expanded||!view.water||target!==view.water.id)break;
      await background("weather",[s],"history");
      if(Marine.windContext(series("weather",s.id),stamp).filter(b=>finite(b.speed)).length>=3)break;
    }
  }
  fetchHistory();
}
function loadForecast(force=false){
  if(page==="havainnot")background("lightning",catalog.sites,"lightning",force);
  if(page!=="ennuste")return;
  background("wind",[site],"wind",force);
  loadWaveForecast(force);
}
function loadWaveForecast(force=false){
  background("wam",[waveSource.point],"wam",force);
}
function pick(kind,id){
  closeDialog();
  if(kind==="site"){
    site=lookup(id);waveSource=getWaveSource(site);selection={};metric="wind";expanded=false;forecastIndex=0;
    Marine.save("site",id);
    background("weather",[site],"history");
    loadForecast();
  } else {
    selection[kind]=id;
    metric=kind==="wave"?"waves":kind;
    view=getView();if(expanded)loadWind();
  }
  if(page!=="kartta"||kind!=="site")mapMode=kind;
  render();
  if(page==="kartta"){
    const info=$(".mapInfo");
    if(info&&info.getBoundingClientRect().top<0)info.scrollIntoView({block:"start"});
  } else if(kind==="site")window.scrollTo(0,0);
}
function toggleStar(id) {
  const remove=favorites.includes(id);
  favorites=remove?favorites.filter(x=>x!==id):[id,...favorites];
  if(!Marine.save("favorites",favorites))notify("Suosikit säilyvät vain tämän istunnon ajan.");
  const old=$(".titleline .star");
  if(old)old.outerHTML=star(site);
  updateLists();
  if(!remove){
    $$("[data-list]").forEach(el=>{el.scrollTop=0});
    if(!dialog&&window.scrollY>100&&$("#rail").offsetWidth)window.scrollTo(0,0);
  }
}
function navigateTo(key){
  if(!views.includes(key))return;
  if(key!==page){
    const path=pages[key].path;
    try { history.pushState(null,"",path) }
    catch(e){ location.assign(path);return }
  }
  changePage();
}
function changePage(){
  page=currentPage();
  setPageInfo();
  mapMode="water";zoom=0;
  loadForecast();
  closeDialog();render();window.scrollTo(0,0);
}
document.addEventListener("input",e=>{if(e.target.dataset.search)updateLists()});
document.addEventListener("change",e=>{
  if(e.target.id!=="wavePoint")return;
  waveSource.point=waveSource.buoys.find(b=>b.id===e.target.value)||site;
  Marine.save("wavePoint:"+site.id,waveSource.point.id);
  loadWaveForecast();
  render();
});
document.addEventListener("click",e=>{
  const link=e.target.closest("a[data-page]");
  if(link&&!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){
    e.preventDefault();
    if(link.closest(".wxPanel"))forecastIndex=0;
    navigateTo(link.dataset.page);
    return;
  }
  if(e.target.id==="veil"){closeDialog();return}
  const btn=e.target.closest("button");if(!btn)return;
  const d=btn.dataset,act=d.do;
  if(d.star){toggleStar(d.star);return}
  if(d.kind){pick(d.kind,d.pick);return}
  if(d.metric){metric=d.metric;replaceHistory();return}
  if(d.days){days=+d.days;replaceHistory();return}
  if(d.forecast){showHourly(d.forecast);return}
  if(d.hour!==undefined){setHour(+d.hour);if(btn.closest("tbody"))$("#fc").scrollIntoView({block:"start"});return}
  if(act==="prev"||act==="next"){setHour(forecastIndex+(act==="next"?1:-1));return}
  if(d.map||d.zoom||d.station){mapAction(d);return}
  if(act==="close")closeDialog();
  if(act==="refresh")refresh(true);
  if(act==="monitor"){
    expanded=!expanded;
    if(expanded)loadWind();
    $(".monitor").outerHTML=monitor();
  }
  if(act==="maphistory"){
    metric="water";days=3;
    navigateTo("havainnot");
    $("#history")?.scrollIntoView({block:"start"});
    return;
  }
  if(act==="temperature"){
    metric="water";days=3;replaceHistory();$("#history").scrollIntoView({block:"start",behavior:"smooth"});
  }
  if(act==="info"||types[act])modal(act);
});
document.addEventListener("keydown",e=>{
  if(!dialog)return;
  if(e.key==="Escape")closeDialog();
  if(e.key==="Tab"){
    const focusables=$$("#dialog button,#dialog input,#dialog a");
    const a=focusables[0],b=last(focusables);
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
    else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
  }
});
let resizeTimer;
window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(draw,100)});
// Both events can fire for a single Back action involving an old hash URL.
function syncLocation(){if(page!==currentPage())changePage()}
window.addEventListener("popstate",syncLocation);
window.addEventListener("hashchange",syncLocation);
window.addEventListener("online",()=>refresh());
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&now()-fetchStart>=300)refresh()});
window.addEventListener("DOMContentLoaded",()=>{
  setPageInfo();
  $("#rail").innerHTML='<div class="bar"><h2>Sääasemat</h2><span class="count">40</span></div>'+searchBox("site");
  render();refresh();
  setInterval(()=>{if(!document.hidden){if(now()-fetchStart>=300)refresh();else if(page==="ennuste"||page==="kartta"&&mapMode==="water")update()}},60000);
});
