/* FMI WaWa observations and SmartSymbol forecasts use different code tables.
   https://www.ilmatieteenlaitos.fi/latauspalvelun-pikaohje */
"use strict";
const Weather=(()=>{
  // Only for the sun/moon icon on observed skies. NOAA solar position approximation.
  function night(t,[lat,lon]){
    const year=new Date(t*1000).getUTCFullYear(),start=Date.UTC(year,0,1);
    const a=2*Math.PI*(t*1000-start-43200000)/(Date.UTC(year+1,0,1)-start);
    const {sin,cos,PI}=Math,rad=PI/180;
    const eq=229.18*(.000075+.001868*cos(a)-.032077*sin(a)-.014615*cos(2*a)-.040849*sin(2*a));
    const decl=.006918-.399912*cos(a)+.070257*sin(a)-.006758*cos(2*a)+.000907*sin(2*a)-.002697*cos(3*a)+.00148*sin(3*a);
    const hour=(t%86400/240+eq/4+lon-180)*rad;
    return sin(lat*rad)*sin(decl)+cos(lat*rad)*cos(decl)*cos(hour)<0;
  }
  const sky={
    1:["clear","Selkeää"],2:["part","Melkein selkeää"],4:["part","Puolipilvistä"],
    6:["cloud","Melko pilvistä"],7:["cloud","Pilvistä"],9:["fog","Sumua"],
    11:["rain","Tihkusadetta"],14:["sleet","Jäätävää tihkua"],17:["sleet","Jäätävää sadetta"]
  };
  function predicted(w){
    const c=w.symbol%100;
    let state=sky[c];
    if(c===1&&w.symbol<100)state=["clear","Aurinkoista"];
    if([21,24,27].includes(c))state=["rain","Sadekuuroja"];
    if(c>=31&&c<=39)state=["rain",["Heikkoa sadetta","Vesisadetta","Voimakasta sadetta"][(c-31)%3]];
    if(c>=41&&c<=49)state=["sleet","Räntäsadetta"];
    if(c>=51&&c<=59)state=["snow","Lumisadetta"];
    if([61,64,67].includes(c))state=["sleet","Raekuuroja"];
    if([71,74,77].includes(c))state=["thunder","Ukkoskuuroja"];
    if(!state&&w.fog>0)state=sky[9];
    return state?[...state,w.symbol>=100]:[];
  }
  function observed(row,pos){
    const time=row[0],cloud=row[7],code=row[9],rate=row[10];
    if(code===4||code===5)return ["fog","Auerta tai savua"];
    if(code===10)return ["fog","Utua"];
    // Codes 20–25 refer to phenomena that have already ended.
    if(code>=30&&code<=34)return sky[9];
    if(code>=40&&code<=42)return ["rain","Sadetta"];
    if(code>=50&&code<=53)return sky[11];
    if(code>=54&&code<=56)return sky[14];
    if(code>=60&&code<=63)return ["rain","Vesisadetta"];
    if(code>=64&&code<=66)return sky[17];
    if(code===67||code===68)return ["sleet","Räntää"];
    if(code>=70&&code<=73)return ["snow","Lumisadetta"];
    if(code>=74&&code<=78)return ["snow","Jää- tai lumijyväsiä"];
    if(code>=80&&code<=84)return ["rain","Sadekuuroja"];
    if(code>=85&&code<=87)return ["snow","Lumikuuroja"];
    if(code===89)return ["sleet","Raekuuroja"];
    if(code>=90&&code<=96)return ["thunder","Ukkosta"];
    if(!finite(code)&&rate>0)return ["rain","Sadetta"];
    if(!Number.isInteger(cloud)||cloud<0||cloud>8)return [];
    const key=[1,2,2,4,4,4,6,6,7][cloud];
    return [...sky[key],night(time,pos)];
  }

  const sun='<g stroke="#ffcd75"><circle cx="18" cy="18" r="7" fill="#ffbf52"/><path d="M18 3v4m0 22v4M3 18h4m22 0h4M7.4 7.4l2.8 2.8m15.6 15.6 2.8 2.8m0-21.2-2.8 2.8M10.2 25.8l-2.8 2.8"/></g>';
  const moon='<path d="M26 23A12 12 0 0 1 13 5a13 13 0 1 0 16 17Z" fill="#d2d8ff" stroke="#e1e6ff"/>';
  const cloud='<path d="M10 22a6.5 6.5 0 0 1-1-13 9 9 0 0 1 17 2 5.5 5.5 0 0 1 0 11Z" fill="#7faac7" stroke="#d3eaf8"/>';
  const marks={
    rain:'<path stroke="#78cbff" d="m12 26-2 4m9-4-3 7m10-7-2 4"/>',
    snow:'<path stroke="#ebf8ff" d="M10 27h.2M18 31h.2M26 27h.2" stroke-width="4"/>',
    sleet:'<path stroke="#ebf8ff" d="M10 28h.2M25 28h.2" stroke-width="3"/><path stroke="#78cbff" d="m19 26-3 7"/>',
    thunder:'<path fill="#ffd46a" stroke="#ffd46a" d="m19 17-6 9h6l-2 7 8-11h-7Z"/>',
    fog:'<path stroke="#c5dce9" d="M7 26h20M12 31h18"/>'
  };
  function pictogram([kind,label,dark],description=""){
    if(!kind)return "";
    const light=dark?moon:sun;
    const body=kind==="clear"?light:marks[kind]?cloud+marks[kind]:
      (kind==="part"?'<g transform="translate(9 0) scale(.74)">'+light+'</g>':"")+
      '<g transform="translate(0 '+(kind==="part"?8:4)+')">'+cloud+'</g>';
    const alt=description||label;
    return '<svg class="wxIcon" viewBox="0 0 36 36" role="img" aria-label="'+alt+'" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>'+alt+'</title>'+body+'</svg>';
  }
  function station(point){
    const state=now()-point.row[0]<=1800?observed(point.row,point.pos):[];
    if(state.length)return pictogram(state);
    const next=Marine.nextWeather(point.id),symbol=predicted(next);
    if(!symbol.length)return "";
    return '<span class="wxEstimate">'+pictogram(symbol,"Ennuste "+clock(next.time)+" · "+symbol[1])+'<small>Enn.</small></span>';
  }

  const pct=n=>!finite(n)?"–":n>0&&n<1?"&lt;1 %":n>99&&n<100?"&gt;99 %":val(n,"%",0);
  const mm=(n,unit="mm")=>n>0&&n<.1?"&lt;0,1 "+unit:val(n,unit);
  const fogText=w=>w.fog===2?"Sakeaa":w.fog===1||w.symbol%100===9?"Sumua":w.fog===0?"Ei":"–";
  const stat=(label,value,extra="")=>'<div><dt>'+label+'</dt><dd>'+value+extra+'</dd></div>';
  function summary(w,heading=""){
    const state=predicted(w);
    const rain=finite(w.amount)?' <small>'+mm(w.amount)+'</small>':"";
    return '<div class="wxForecast"><div class="wxTitle">'+pictogram(state)+'<div>'+heading+
      '<b>'+(state[1]||"Sää")+'</b> '+val(w.temp,"°C")+'</div></div>'+
      '<dl>'+stat("Pilvisyys",pct(w.cloud))+stat("Sade",pct(w.rain),rain)+stat("Ukkonen",pct(w.thunder))+
      stat("Sumu",fogText(w))+'</dl></div>';
  }
  function dashboard(){
    const row=view.obs,time=row[0],cloud=row[7],visibility=row[8],rate=row[10];
    const state=observed(row,site.pos),flash=Marine.latestFlash(site.id);
    const {time:hour,...w}=Marine.nextWeather(site.id);
    const measured=[];
    if(finite(cloud))measured.push("Pilvisyys <b>"+pct(cloud*12.5)+"</b>");
    if(finite(visibility))measured.push("Näkyvyys <b>"+(visibility<1000?val(visibility,"m",0):km(visibility/1000))+"</b>");
    if(finite(rate))measured.push("Sade <b>"+mm(rate,"mm/h")+"</b>");
    const old=now()-time>1800;
    const observation=state.length||measured.length?'<div class="wxObserved"><span class="'+(old?"amber":"")+'">'+
      (old?"Vanha havainto "+date(time):"Havainto "+clock(time))+'</span>'+
      (state.length?'<b>'+pictogram(state)+state[1]+'</b>':"")+measured.map(m=>'<span>'+m+'</span>').join("")+'</div>':"";
    const lightning=flash?'<p class="wxFlash">'+pictogram(["thunder","Salamointia"])+'Salamointia '+Marine.lightningRadius+' km:n säteellä · viimeisin klo '+clock(flash)+'</p>':"";
    const next=Object.values(w).some(finite)?summary(w,'<small>Ennuste '+clock(hour)+'</small>'):
      '<span class="wxMissing">'+(Marine.pending.has("outlook")?"Haetaan sääennustetta…":"Tunnin sääennuste puuttuu")+'</span>';
    return '<section class="panel wxPanel" aria-label="Sää asemalla">'+lightning+observation+
      '<a href="ennuste.html" data-page="ennuste">'+next+icon("right",16)+'</a></section>';
  }
  function cells(w){
    const state=predicted(w);
    return '<td><span class="wxCondition">'+pictogram(state)+'<span>'+(state[1]||"–")+'</span></span></td>'+
      '<td>'+round(w.temp)+'</td><td>'+pct(w.cloud)+'</td><td>'+pct(w.rain)+' <small>'+mm(w.amount)+'</small></td>'+
      '<td>'+pct(w.thunder)+'</td><td>'+fogText(w)+'</td>';
  }
  return {station,summary,dashboard,cells};
})();
