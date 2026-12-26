"use strict";
const WaterInfo=(()=>{
var algae=["–","Ei havaittua kertymää","Mahdollinen kertymä","Todennäköinen kertymä","Selvä kertymä"]
var names={CP:"Klorofylli-a",O2D:"Happi",SAL:"Suolaisuus",TURB:"Sameus"}
var units={CP:"µg/l",O2D:"mg/l",SAL:"‰",TURB:"FNU"}
var note="Tavanomainen vaihteluväli kattaa keskimmäiset 80 % saman pisteen vertailupäivistä. Mukana ovat sama näytesyvyys ja sama vuodenaika (±45 päivää) edeltäviltä 10 vuodelta. Laskenta vaatii vähintään 8 päivää ja 3 eri vuotta. Vaihteluväli ei kerro sukellusturvallisuudesta."
var codes=["SDT","TEMP","O2D","SAL","CP","TURB"]
var shortNames=["Näkösyvyys","Lämpötila","Happi","Suolaisuus","Klorofylli-a","Sameus"]
names.SDT="Näkösyvyys"
names.TEMP="Veden lämpötila"
names.ALGAE="Pintalevä"
names.FLOW="Virtauksen nopeus ja suunta"
names.MIX="Sekoitussyvyys ja lämpötilan muutos"
names.ZSD="Näkösyvyysennuste"
names.NORM="Tavanomainen vaihteluväli"
names.GRAPH="Mittausten ja mallin vertailu"
names.Z="Näyte- ja mallisyvyys"
units.TEMP="°C"
units.SDT="m"
var help={
 SDT:"Valkoinen Secchi-levy lasketaan veteen. Näkösyvyys on se syvyys, jossa levy katoaa pinnalta katsottuna. Suurempi luku tarkoittaa kirkkaampaa vettä. Sukeltajan vaakasuuntainen näkyvyys voi olla erilainen.",
 ZSD:"Copernicus arvioi Secchi-levyn näkyvyyttä metreinä joka päivä klo 12 UTC. Arvio koskee noin kahden kilometrin malliruutua. Näytepäivän mittaus on tehty eri aikaan ja voi poiketa arviosta. Suurempi arvo viittaa kirkkaampaan veteen.",
 TEMP:"Veden lämpötila celsiusasteina näytteen tai mallin ilmoittamalla syvyydellä. Jos vesi kylmenee nopeasti jo muutaman metrin matkalla, välillä voi olla lämpötilan harppauskerros.",
 O2D:"Veteen liuenneen hapen määrä milligrammoina litrassa (mg/l). Vertaa eri syvyyksiä ja saman vuodenajan havaintoja. Syvemmässä vedessä happea voi olla selvästi vähemmän kuin pinnassa.",
 SAL:"Suolaisuus kuvaa liuenneiden suolojen määrää promilleina (‰). Jokivesi laskee usein pintaveden suolaisuutta. Pinnan ja syvemmän veden ero voi kertoa veden kerrostumisesta.",
 CP:"Klorofylli-a on levien yhteyttämispigmentti. Sen määrä mikrogrammoina litrassa (µg/l) kuvaa kasviplanktonin runsautta. Suuri pitoisuus voi heikentää näkyvyyttä. Se ei yksin kerro levälajia tai myrkyllisyyttä.",
 TURB:"FNU kuvaa veden hiukkasten aiheuttamaa valon sirontaa. Pienempi luku tarkoittaa yleensä kirkkaampaa vettä.",
 ALGAE:"Sentinel-3 arvioi, erottuuko veden pinnalla leväkertymä. Pilvet tai jää voivat estää havainnon. Havainto koskee kuvan päivää, eikä se kerro levän myrkyllisyydestä.",
 FLOW:"Nuoli näyttää, minne vesi virtaa. Pohjoinen on 0°, itä 90°, etelä 180° ja länsi 270°. Nopeus on senttimetreinä sekunnissa. Esimerkiksi 10 cm/s on 0,1 m/s. Malli kuvaa laajaa aluetta. Salmessa virtaus voi poiketa tästä huomattavasti.",
 MIX:"Sekoitussyvyys on merimallin arvio veden pinnasta alkavan, tiheydeltään tasaisen kerroksen paksuudesta. Jyrkin lämpötilan lasku etsitään puolestaan vierekkäisten syvyystasojen väliltä. Syvyydet voivat erota toisistaan.",
 Z:"Metrejä veden pinnasta. Kaksi lukua, esimerkiksi 0–4 m, tarkoittaa koko kerroksesta kerättyä näytettä. Mallitaso edustaa yhtä syvyyttä. Viiva tarkoittaa puuttuvaa tietoa.",
 NORM:note,
 GRAPH:"Pisteet osoittavat arvojen päivät. Näytepäivät voivat olla kaukana toisistaan. Viivat yhdistävät arvot lukemisen helpottamiseksi. Menneen päivän malli on jälkikäteen haettu malliarvo. Jos Luoto on tallentanut kyseiselle päivälle ennusteen jo etukäteen, näet sen erikseen. Mallin ja mittauspisteen syvyys, aika ja sijainti voivat erota toisistaan."
}
function dayAge(day,today){
    if(!day||!today)return -1
    function stamp(v){return Date.UTC(+v.slice(0,4),+v.slice(5,7)-1,+v.slice(8,10))}
    return Math.floor((stamp(today)-stamp(day))/86400000)
}
var fnuLabels=["Erittäin kirkas","Kirkas","Melko kirkas","Lievästi samea","Samea","Hyvin samea","Erittäin samea"]
var fnuBands=["alle 0,5","0,5 – alle 1","1 – alle 2","2 – alle 5","5 – alle 10","10 – 20","yli 20"]
var fnuColors=["#55ebaf","#64df9f","#97d883","#f4d369","#ffac63","#ff786e","#fa5766"]
function fnuBand(n){
    if(typeof n!=="number"||!isFinite(n)||n<0)return -1
    var x=+n.toFixed(2)
    return x<0.5?0:x<1?1:x<2?2:x<5?3:x<10?4:x<=20?5:6
}

return {names,units,codes,algae,help,note,fnuLabels,fnuBands,fnuColors,fnuBand,dayAge};
})();
