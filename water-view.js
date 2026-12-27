"use strict";
const WaterView = (function(){
  const {names,units,codes,algae,help,note,fnuBand,fnuLabels,fnuBands,fnuColors,dayAge}=WaterInfo;
  const {fi}=WaterChart;
  const tabs=["Näkyvyys","Näytteet","Virtaukset","Pitoisuudet","Kuvaajat"];
  let locationId="",points=[],point,tab=0,visit=0,lead=0,code="SDT",level=0,daily=false;
  let task=null,result={},cursor={},pending=new Set();
  const waiting='<span class="wWait" role="status">Haetaan…</span>';
  const escape=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const interval=r=>String(r.z).replace(".",",")+(r.z===r.end?"":"–"+String(r.end).replace(".",","))+" m";
  const ago=d=>{const n=dayAge(d,task.today);return n===0?"tänään":n===1?"eilen":n+" vrk sitten"};
  const more=(key,value,day)=>`<button class="wInfo" data-winfo="${key}" ${finite(value)?`data-wval="${value}"`:""} ${day?`data-wday="${day}"`:""} aria-label="Lisätietoa · ${names[key]}" title="${names[key]}">${icon("info",17)}</button>`;
  const chartLink=(key,label="Mittaukset ja ennuste")=>`<button class="wLink" data-wchart="${key}">${icon("chart",17)}${label}${icon("right",15)}</button>`;
  const fnu=(r={})=>`<button class="wLink" data-winfo="TURB" ${finite(r.value)?`data-wval="${r.value}" data-wday="${r.day}"`:""}>FNU-asteikko ${icon("info",16)}</button>`;
  const block=(s,cls="")=>`<section class="panel wCard ${cls}">${s}</section>`;
  const range=(r,p=1)=>!r?"":finite(r.low)?`${round(r.low,p)}–${round(r.high,p)} ${units[r.code]}`:"Liian vähän vertailupäiviä";
  const sub=(title,key)=>`<div class="wTitle"><h2>${title}</h2>${key?more(key):""}</div>`;
  const buttons=(items,key,active,cls="")=>`<div class="wTabs ${cls}">${items.map(([id,label])=>`<button data-w${key}="${id}" aria-pressed="${active===id}">${label}</button>`).join("")}</div>`;
  const mapRef=loc=>loc?`Mallipiste ${km(distance(point.pos,loc))} näytepisteestä · ${round(loc[0],4)}° N, ${round(loc[1],4)}° E`:"";
  const selection=(id,desc,options,selected)=>`<select id="${id}" aria-label="${desc}">${options.map(([key,title])=>`<option value="${key}" ${key===selected?"selected":""}>${escape(title)}</option>`).join("")}</select>`;
  function explain(d){
    const key=d.winfo,n=+d.wval,band=fnuBand(n);
    const scale=key==="TURB"?`${finite(n)?`<p>${d.wday?fi(d.wday)+" · ":""}<b>${val(n,"FNU",2)} · ${fnuLabels[band]}</b></p>`:""}
      <div class="wScale">${fnuBands.map((b,i)=>`<div style="--key:${fnuColors[i]}" class="${i===band?"wSelected":""}"><span>${b}</span><b>${fnuLabels[i]}</b></div>`).join("")}</div>
      <p>Luodon asteikko on suuntaa antava. Veden väri, valo ja hiukkasten koko vaikuttavat näkyvyyteen. Pelkästä FNU-luvusta ei voi laskea sukeltajan näkyvyyttä metreinä.</p>`:"";
    modal("waterinfo",{title:names[key]+(key==="TURB"?" · FNU-asteikko":""),html:`<div class="about"><p>${help[key]}</p>${scale}</div>`});
  }
  function sight(){
    const sample=WaterData.surface(result.book,"SDT"),forecast=result.secchi;
    const obs=block(`${sub("Mitattu näkösyvyys","SDT")}<div class="wSource">SYKE · Secchi-levy</div>
      ${pending.has("book")?waiting:sample?`<div class="wBig">${val(sample.value,"m",2)}</div>
        <p>${fi(sample.day)} · <span class="${dayAge(sample.day,task.today)>=14?"amber":""}">${ago(sample.day)}</span></p>
        <div class="wNote">Tavanomainen väli ${range(sample)} ${more("NORM")}</div>`:'<p class="wNote">Mittaus puuttuu tältä pisteeltä.</p>'}
      ${chartLink("SDT")}`,"wMeasured");
    const model=block(`${sub("Näkösyvyysennuste","ZSD")}<div class="wSource">Copernicus · Secchi · klo 12 UTC</div>
      ${pending.has("secchi")?waiting:forecast?.rows.some(r=>finite(r.forecast))?
        `<div class="wDays">${forecast.rows.map(r=>`<div><span>${fi(r.day,true)}</span><b>${round(r.forecast)}</b><small>m</small></div>`).join("")}</div>
         <p class="wNote">${mapRef(forecast.loc)}</p>`:'<p class="wNote">Ennustetta ei saatu tälle pisteelle.</p>'}`,"wModel");
    const images=["sat","algae"].map((k,i)=>{
      const r=result[k],old=r?.day&&dayAge(r.day,task.today)>=14;
      const title=i?"Pintalevä":"Sameus";
      return `<div class="wScene ${old?"wOld":""}">
        <div class="wTitle"><b>${title} · Sentinel-${i?"3":"2"}</b>${i?more("ALGAE"):fnu(r)}</div>
        ${pending.has(k)?waiting:r?.day?`<strong>${i?algae[r.value]:val(r.value,"FNU",2)+" · "+fnuLabels[fnuBand(r.value)]}</strong>
          <div>${old?icon("clock",15)+" Vanha havainto · ":""}${fi(r.day)} · ${ago(r.day)}</div>`:
          `<p>${r?.failed?"Haku epäonnistui":r?.more?"Tarkistetuissa kuvissa ei havaintoa":"Ei käyttökelpoista havaintoa"}</p>`}
        </div>`;
    }).join("");
    return `<div class="wPair">${obs}${model}</div>`+block(`${sub("Satelliittihavainnot")}<div class="wPair">${images}</div>
      ${[result.sat,result.algae].some(r=>r?.more)?'<button class="wLink" data-wolder>Hae vanhempia satelliittikuvia '+icon("down",16)+'</button>':""}
      <p class="wNote">Vähintään 14 päivää vanhat havainnot näkyvät harmaina. Pilvet, jää ja kuvauskatkot voivat estää tulkinnan.</p>
      ${chartLink("TURB","Sameuden historia")}`)+
      '<p class="wNote">Näkösyvyys mitataan pinnalta alaspäin. Vaakasuuntainen näkyvyys sukellussyvyydessä voi poiketa siitä.</p>';
  }
  function table(titles,rows){
    return `<div class="wTable"><table><thead><tr>${titles.map(([name,key])=>`<th scope="col"><button data-winfo="${key}">${name} ${icon("info",14)}</button></th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function samples(){
    const b=result.book;
    if(!b)return block(pending.size?waiting:"Näytteitä ei saatu.");
    const r=b.profiles[visit]||b.profiles[0];
    const list=["CP","O2D","SAL","TURB"].map(key=>{
      const a=WaterData.surface(b,key),p=["TURB","SAL"].includes(key)?2:1;
      const out=a&&finite(a.low)&&(a.value<a.low||a.value>a.high);
      return `<div class="wQuality"><div><b>${names[key]}</b>${more(key,a?.value,a?.day)}<small>${a?fi(a.day)+" · "+interval(a):"Ei pintanäytettä"}</small></div>
        <button data-wchart="${key}" class="${out?"amber":""}" aria-label="${names[key]} · ${val(a?.value,units[key],p)} · avaa kuvaaja">${val(a?.value,units[key],p)} ${icon("chart",15)}</button>
        <span>${range(a,p)}${finite(a?.low)?`<small>${a.n} päivää · ${a.years} vuotta</small>`:""}</span></div>`;
    }).join("");
    return block(`${sub("Vesinäytteet","NORM")}<div class="wSource">SYKE · VESLA · viimeisin pintanäyte kustakin suureesta</div>
      <div class="wQuality wHead"><span>Suure</span><span>Mitattu</span><span>Tavanomainen väli</span></div>${list}
      <p class="wNote">Oranssi arvo poikkeaa paikallisesta vaihteluvälistä. ${note}</p>${fnu(WaterData.surface(b,"TURB"))}`)+
      block(`${sub("Mittaukset eri syvyyksillä","Z")}${r?`<div class="wControls"><span>Näytepäivä</span>${selection("wVisit","Näytepäivä",b.profiles.map((p,i)=>[i,fi(p.day)+" · "+p.rows.length+" tasoa"]),visit)}</div>
        ${table([["Syvyys<br>m","Z"],["Vesi<br>°C","TEMP"],["Happi<br>mg/l","O2D"],["Suola<br>‰","SAL"]],r.rows.map(a=>[round(a.z),round(a.temp),round(a.oxygen),round(a.sal,2)]))}`:'<p class="wNote">Ei lämpötilan syvyysmittauksia.</p>'}
        ${chartLink("TEMP","Lämpötilan historia")}`);
  }
  function layers(){
    const a=result.profile,chem=tab===3;
    const choices=chem?[[0,"Tänään"],[1,"Huomenna"],[2,"Ylihuomenna"]]:[[0,"Nyt"],[6,"+6 h"],[12,"+12 h"],[24,"+24 h"],[48,"+48 h"]];
    const heading=sub(chem?"Pitoisuudet eri syvyyksillä":"Lämpötila ja virtaus",chem?"Z":"FLOW")+buttons(choices,"lead",lead);
    if(!a)return block(heading+(pending.size?waiting:"Ennustetta ei saatu."));
    const rows=a.rows,available=rows.some(r=>chem?[r.so,r.o2,r.chl].some(finite):finite(r.thetao)||r.sea_water_velocity);
    const head=chem?[["Syvyys<br>m","Z"],["Suola<br>‰","SAL"],["Happi<br>mg/l","O2D"],["Klorofylli<br>µg/l","CP"]]:
      [["Syvyys<br>m","Z"],["Vesi<br>°C","TEMP"],["Virta<br>cm/s","FLOW"],["Suuntaan","FLOW"]];
    const body=rows.map(r=>{
      const v=r.sea_water_velocity,d=v?.deg;
      return chem?[round(r.z),round(r.so,2),round(r.o2),round(r.chl,2)]:
        [round(r.z),round(r.thetao),round(v?.speed),finite(d)?`<span class="wArrow" style="transform:rotate(${d}deg)">↑</span> ${deg(d)}`:"–"];
    });
    let summary="";
    if(!chem&&available){
      let grad=null,turn=null;
      rows.forEach((v,i)=>{
        if(!i)return;
        const u=rows[i-1],s=rows[0].sea_water_velocity?.deg,t=v.sea_water_velocity?.deg;
        if(finite(u.thetao)&&finite(v.thetao)){
          const drop=u.thetao-v.thetao,k=drop/(v.z-u.z);
          if(drop>=.1&&(!grad||k>grad.k))grad={k,drop,z1:u.z,z2:v.z};
        }
        if(finite(t)&&finite(s)){
          const angle=Math.abs((t-s+540)%360-180);
          if(!turn||angle>turn.angle)turn={angle,z:v.z};
        }
      });
      summary=block(sub("Muutokset syvemmällä","MIX")+
        (finite(a.mlotst)?`<p>Sekoitussyvyys <b>${val(a.mlotst,"m")}</b></p>`:"")+
        (grad?`<p>Jyrkin viileneminen välillä ${round(grad.z1)}–${val(grad.z2,"m")} · ${val(grad.drop,"°C")} (${val(grad.k,"°C/m",2)})</p>`:
        '<p>Mallissa ei näy vähintään 0,1 °C:n laskua vierekkäisten tasojen välillä tai lämpötiloja puuttuu.</p>')+
        (turn?`<p>Virtauksen suurin suuntaero pintaan verrattuna <b>${deg(turn.angle)}</b> syvyydellä ${val(turn.z,"m")}</p>`:""),"wSummary");
    }
    return block(heading+`<div class="wSource">Copernicus · ${chem?fi(WaterData.iso(a.stamp))+" · vuorokausikeskiarvo (UTC)":date(a.stamp)+" · mallin tuntiarvio"}</div>`+
      (available?table(head,body):'<p class="wNote">Ei malliarvoja tälle pisteelle. Kokeile toista lähialueen näytepistettä.</p>')+
      `<p class="wNote">${chem?"":"Nuoli osoittaa, minne vesi virtaa. "}${mapRef(a.loc)}</p>`+
      chartLink(chem?"CP":"TEMP",chem?"Pitoisuuskäyrät":"Lämpökäyrä"))+summary;
  }
  function history(){
    const h=result.history;
    const header=sub(names[code]+" · "+units[code],code)+buttons(codes.map(k=>[k,k==="TEMP"?"Lämpötila":names[k]]),"metric",code,"wMetrics");
    if(!h)return block(header+(pending.size?waiting:"Tietoja ei saatu."));
    const series=h.levels.length&&code!=="SDT"?`<div class="wControls"><span>Näytesyvyys</span>${selection("wDepth","Näytesyvyys",h.levels.map((r,i)=>[i,interval(r)]),h.levels.indexOf(h.sample))}
      ${h.field?`<span>Mallitaso ${val(h.depth,"m")}</span>`:""}${more("Z")}</div>`:"";
    return block(header+series+buttons([[0,h.field?"Näytteet ja ennuste":"Havainnot"],[1,"Päivittäin"]],"period",+daily)+
      `<div id="wChart"></div>`+
      (code==="TURB"?'<p class="wNote">Itämeren mallissa ei ole FNU-ennustetta. Harmaat pisteet kuvaavat saatavilla olevia satelliittiarvioita pintavedestä.</p>'+fnu(h.sample):
        !h.field?'<p class="wNote">Lähin mallitaso on yli 3,5 metrin päässä näytesyvyydestä.</p>':
        `<p class="wNote">${code==="SDT"?"Secchi-arvio on klo 12 UTC.":"Malliarvot ovat vuorokausikeskiarvoja (UTC)."} ${mapRef(h.loc)}</p>
         <p class="wNote">Sininen viiva kuvaa menneiden päivien malliarvoja. Oranssi näyttää kuluvan päivän ja ennusteen. ${h.stored?"Etukäteen tallennettu ennuste näkyy kyseisen päivän jälkeen violetilla.":"Ennustetta ei voitu tallentaa selaimeen."}</p>`)+
      `<button class="wLink" data-winfo="GRAPH">Näin luet kuvaajaa ${icon("info",17)}</button>`);
  }
  function resize(){
    const root=$("#wChart");
    if(root&&task&&result.history)WaterChart.draw(root,result.history,code,daily,task.utc,cursor);
  }
  function show(){
    const root=$("#wContents");if(!root||!task)return;
    const fail=Object.values(result).some(r=>!r||r.failed);
    root.innerHTML=(fail?'<div class="wAlert">Osa tiedoista jäi päivittymättä. Tarkista päiväykset. <button data-wretry>Yritä uudelleen</button></div>':"")+
      [sight,samples,layers,layers,history][tab]();
    $("#wProgress").textContent=pending.size?"Haetaan tietoja…":"Haku klo "+clock(task.start);
    resize();
  }
  function load(force=false){
    task?.cancel();
    const s=task=WaterData.session(point,force);
    result={};cursor={};pending=new Set();
    $("#wBody").innerHTML=buttons(tabs.map((name,i)=>[i,name]),"tab",tab,"wSections")+'<div id="wContents"></div>';
    function request(k,promise){
      pending.add(k);
      promise.catch(()=>null).then(v=>{
        if(s!==task)return;
        result[k]=v;pending.delete(k);show();
      });
    }
    if(!tab){
      request("book",s.book(true));request("secchi",s.secchi());
      request("sat",s.satellite("sat"));request("algae",s.satellite("algae"));
    }else if(tab===1)request("book",s.book(false));
    else if(tab===4)request("history",s.history(code,level));
    else request("profile",s.profile(tab===3,lead));
    show();
  }
  function open(station){
    if(locationId===station.id&&$("#wBody"))return;
    if(locationId!==station.id){
      locationId=station.id;points=waterSites[station.id];
      point=points.find(p=>p.id===Marine.load("waterPoint:"+locationId,0))||points[0];
      level=visit=0;
    }
    $("#main").innerHTML=`<div class="wHeader"><div>${heading()}</div><div class="wPicker"><label for="wSite">Näytepiste · SYKE ${point.id}</label>
      ${selection("wSite","Näytepiste",points.map(p=>[p.id,p.name+" · "+km(p.km)]),point.id)}
      <small>${round(point.pos[0],4)}° N, ${round(point.pos[1],4)}° E · etäisyys sääasemalta</small></div></div>
      <div id="wBody"></div>
      <div class="wCredits"><span id="wProgress"></span> · <a href="https://rajapinnat.ymparisto.fi/api/vesla/2.0/">SYKE / VESLA</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://data.marine.copernicus.eu/product/BALTICSEA_ANALYSISFORECAST_BGC_003_007/description">Copernicus Marine</a><br>Contains modified Copernicus Sentinel data and E.U. Copernicus Marine Service Information (2026).</div>`;
    load();
  }
  function leave(){task?.cancel();task=null}
  function refresh(force){
    if(!task)return;
    if(force||task.today!==WaterData.localDay()||task.utc!==WaterData.iso(now())||
      (tab===2&&Math.floor(task.start/H)!==Math.floor(now()/H))||
      now()-task.start>=[H,12*H,H/2,H,H][tab])load(force);
  }
  document.addEventListener("change",e=>{
    if(page!=="vedenlaatu")return;
    const {id,value}=e.target;
    if(id==="wSite"){
      point=points.find(p=>p.id===+value);
      Marine.save("waterPoint:"+locationId,point.id);visit=level=0;
      $("#wBody").remove();open(site);
    }else if(id==="wDepth"){level=+value;load()}
    else if(id==="wVisit"){visit=+value;show()}
  });
  document.addEventListener("click",e=>{
    const button=e.target.closest("#main button");if(!button||page!=="vedenlaatu")return;
    const d=button.dataset;
    if(d.winfo){explain(d);return}
    if(d.wtab!==undefined){tab=+d.wtab;lead=0;level=0;daily=false;load()}
    if(d.wchart){code=d.wchart;tab=4;level=0;daily=false;load();$("#wBody").scrollIntoView({block:"start"})}
    if(d.wmetric){code=d.wmetric;level=0;if(code==="TURB")daily=false;load()}
    if(d.wlead!==undefined){lead=+d.wlead;load()}
    if(d.wperiod!==undefined){daily=!!+d.wperiod;cursor={};show()}
    if(d.wolder!==undefined)load();
    if(d.wretry!==undefined)load(true);
  });
  const shortcut=()=>`<a class="panel wShortcut" href="vedenlaatu.html" data-page="vedenlaatu">${icon("water",23)}<b>Vedenlaatu ja virtaukset</b><span>Näkösyvyys, mittaukset ja ennusteet</span>${icon("right",19)}</a>`;
  const about=()=>`<h3>Vedenlaatu ja virtaukset</h3><p>40 sääaseman lähelle on valittu 132 näytepistettä. <a href="https://rajapinnat.ymparisto.fi/api/vesla/2.0/">Vesinäytteet</a> ja <a href="https://www.syke.fi/fi/ymparistotieto/avoimet-rajapinnat/satelliittihavaintojen-rajapinnat">satelliittitulkinnat</a> tulevat Suomen ympäristökeskukselta (CC BY 4.0). Tarkista havaintopäivät. Ennusteet ovat Copernicus Marinen <a href="https://doi.org/10.48670/moi-00010">fysiikan</a> ja <a href="https://doi.org/10.48670/moi-00009">biogeokemian</a> malleista. Noin kahden kilometrin malliruutu ei kuvaa tarkasti paikallisia salmia.</p><p>Näytepiste, havainnot ja etukäteen haetut ennusteet tallennetaan tähän selaimeen. Mallien vuorokausi vaihtuu UTC-ajassa.</p>`;
  return {open,leave,refresh,resize,shortcut,about};
})();
