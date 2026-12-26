"use strict";
const WaterChart = (function(){
  const {names,units}=WaterInfo;
  const styles=[
    ["observed","Mitattu","#60e9cf"],["model","Mallihistoria","#82bdff"],
    ["forecast","Ennuste","#ffb16d"],["archived","Tallennettu","#dca5ff"],["sat","Satelliitti","#c5cbd1"]
  ];
  const fi=(s,short=false)=>`${+s.slice(8)}.${+s.slice(5,7)}.${short?"":s.slice(0,4)}`;
  function draw(root,data,code,daily,utc,cursor){
    const rows=daily?data.recent:data.rows,unit=units[code],digits=["TURB","SAL","CP"].includes(code)?2:1;
    const series=styles.filter(([field])=>rows.some(r=>finite(r[field])));
    if(!series.length){
      root.innerHTML='<p class="wNote">Tälle jaksolle ei löytynyt arvoja. Kokeile toista ajanjaksoa tai näytepistettä.</p>';return;
    }
    const w=Math.max(230,root.clientWidth),h=w<470?222:255,L=43,R=w-13,T=14,B=h-31;
    const values=rows.flatMap(r=>series.map(([k])=>r[k])).filter(finite);
    const min=Math.min(...values),max=Math.max(...values),pad=Math.max((max-min)*.12,10**(-digits)*2);
    const low=Math.max(code==="TEMP"?-3:0,min-pad),high=max+pad;
    const x=i=>rows.length===1?(L+R)/2:L+(R-L)*i/(rows.length-1);
    const y=n=>B-(B-T)*(n-low)/(high-low);
    const fmt=n=>val(n,unit,digits);
    let g="";
    for(let i=0;i<5;i++){
      const v=low+(high-low)*i/4,pos=y(v);
      g+=`<path d="M${L} ${pos}H${R}" stroke="#2d4d60"/><text x="${L-8}" y="${pos+4}" text-anchor="end">${round(v,high-low<.6?2:1)}</text>`;
    }
    const labels=Math.min(rows.length,Math.max(2,Math.floor((R-L)/(daily?53:83))));
    for(let k=0;k<labels;k++){
      const i=labels===1?0:Math.round((rows.length-1)*k/(labels-1));
      const d=fi(rows[i].day,daily).replace(/\.20(\d\d)$/,".$1");
      g+=`<text x="${Math.min(w-32,Math.max(32,x(i)))}" y="${B+23}" text-anchor="middle">${d}</text>`;
    }
    for(const [key,,color] of series.slice().reverse()){
      let line="",points="",linked=false;
      rows.forEach((r,i)=>{
        const v=r[key];
        if(!finite(v)){if(daily||key!=="observed")linked=false;return}
        const a=x(i),b=y(v);
        if(key!=="sat")line+=(linked?"L":"M")+a+" "+b;
        linked=true;
        points+=key==="observed"?`<circle cx="${a}" cy="${b}" r="3.6" fill="${color}" stroke="#0d2535"/>`:
          `<rect x="${a-3}" y="${b-3}" width="6" height="6" rx=".8" fill="${color}" ${key==="forecast"?`transform="rotate(45 ${a} ${b})"`:""}/>`;
      });
      g+=`<path d="${line}" fill="none" stroke="${color}" stroke-width="2.4" ${key==="archived"?'stroke-dasharray="4 4"':""}/>${points}`;
    }
    root.innerHTML=`<div class="wLegend">${series.map(([,label,color])=>`<span style="--key:${color}">${label}</span>`).join("")}</div>
      <svg class="wPlot" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" tabindex="0" role="slider" aria-label="${names[code]} · valitse päivä" aria-valuemin="1" aria-valuemax="${rows.length}">
        ${g}<g class="wMark"></g></svg><div class="wRead" aria-live="polite"></div>
      <p class="wNote">${daily?"Kuusi edellistä päivää, tänään ja neljä seuraavaa päivää.":"Päivien välit vaihtelevat. Pisteet on asetettu tasavälein."} Valitse päivä kuvaajasta tai nuolinäppäimillä.</p>`;
    const plot=root.querySelector("svg"),read=root.querySelector(".wRead");
    let index=rows.findIndex(r=>r.day===cursor.day);
    if(index<0)index=daily?rows.findIndex(r=>r.day===utc):rows.map(r=>finite(r.observed)).lastIndexOf(true);
    function select(i){
      index=Math.max(0,Math.min(rows.length-1,i));
      const row=rows[index],a=x(index);
      cursor.day=row.day;
      const active=series.filter(([k])=>finite(row[k]));
      plot.querySelector(".wMark").innerHTML=`<path d="M${a} ${T}V${B}" stroke="#e9f8ff"/>`+
        active.map(([k,,c])=>`<circle cx="${a}" cy="${y(row[k])}" r="5" stroke="white" stroke-width="1.5" fill="${c}"/>`).join("");
      const comparison=finite(row.model)?row.model:row.forecast;
      const diff=finite(row.observed)&&finite(comparison)?`<span>${finite(row.model)?"Malli":"Ennuste"} − mittaus <b>${comparison>row.observed?"+":""}${fmt(comparison-row.observed)}</b></span>`:"";
      const old=finite(row.sat)&&WaterInfo.dayAge(row.day,WaterData.localDay())>=14;
      read.innerHTML=`<b>${fi(row.day)}</b>`+(active.length?active.map(([k,title,c])=>`<span style="color:${c}">${title}${k==="sat"&&old?" · vanha havainto":""} <b>${fmt(row[k])}</b></span>`).join(""):"Ei arvoja")+diff+
        (finite(row.saved)?`<small>Ennuste tallennettu ${fi(new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Helsinki"}).format(row.saved*1000))} klo ${clock(row.saved)}</small>`:"");
      plot.setAttribute("aria-valuenow",index+1);
      plot.setAttribute("aria-valuetext",read.innerText);
    }
    select(index<0?rows.findIndex(r=>series.some(([k])=>finite(r[k]))):index);
    const point=e=>{
      const rect=plot.getBoundingClientRect(),a=(e.clientX-rect.left)*w/rect.width;
      const i=Math.round((a-L)*(rows.length-1)/(R-L));if(i!==index)select(i);
    };
    plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);point(e)};
    plot.onpointermove=e=>{if(e.pointerType==="mouse"||plot.hasPointerCapture(e.pointerId))point(e)};
    plot.onkeydown=e=>{
      const target={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:rows.length-1}[e.key];
      if(finite(target)){e.preventDefault();select(target)}
    };
  }
  return {draw,fi};
})();
