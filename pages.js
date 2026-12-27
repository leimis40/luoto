"use strict";

// The same Finnish text is served in HTML and used when navigating without reloading.
const LuotoPages = (() => {
  const root = "https://luoto.pro/";
  const pages = {
    havainnot: {
      path: "./",
      heading: "Suomen rannikon merisää",
      title: "Merisää Suomen rannikolla – tuuli, aallokko ja pintavesi | Luoto",
      description: "Katso Suomen rannikon merisää, tuulenpuuskat, aallonkorkeus ja meriveden lämpötila. Vertaa havaintoja seitsemältä päivältä ja tarkista 48 tunnin ennuste.",
      guide: `<h2>Mistä rannikon merisää mitataan?</h2>
      <p>Luoto kokoaa Ilmatieteen laitoksen havaintoja 40 sääasemalta, 15 poijulta ja 14 vedenkorkeusasemalta. Valitse asema Suomenlahdelta, Saaristomereltä, Ahvenanmaalta, Selkämereltä, Merenkurkusta tai Perämereltä.</p>
      <p>Esimerkiksi Helsingin Harmajalla tuuli mitataan sääasemalla, mutta pintaveden lämpötila ja aallonkorkeus voivat tulla Suomenlinnan poijulta. Tarkista kunkin lukeman kohdalta mittauspaikka, etäisyys ja havaintoaika.</p>
      <p>Katso <a href="ennuste.html" data-page="ennuste">tuuli- ja aaltoennuste</a> tai vertaa <a href="kartta.html" data-page="kartta">meriveden lämpötiloja kartalla</a>.</p>`
    },
    ennuste: {
      path: "ennuste.html",
      heading: "Tuuli- ja aaltoennuste 48 tunniksi",
      title: "Tuuli- ja aaltoennuste 48 h Suomen rannikolle | Luoto",
      description: "Katso rannikon 48 tunnin merisääennuste tunneittain. Vertaa keskituulta, puuskia, aallonkorkeutta, aaltojen suuntaa ja jaksonaikaa sekä sateen ja sumun ennustetta.",
      guide: `<h2>Miten luen 48 tunnin merisääennustetta?</h2>
      <p>Valitse tunti kuvaajasta ja vertaa keskituulta puuskiin. Tuulen ja aaltojen suunta kertoo, mistä ne tulevat. Jaksonaika kertoo sekunteina, kuinka pitkä aika aaltojen välillä keskimäärin kuluu.</p>
      <p>Aaltoennusteen pisteen voi vaihtaa lähistön poijun kohdalle. Tuuliennuste pysyy valitulla sääasemalla. Näin voit verrata esimerkiksi Hangon edustan aallokkoa eri kohdissa samalle tunnille.</p>
      <p>Vertaa ennustetta <a href="./" data-page="havainnot">viimeisimpiin mittauksiin</a> ja tarkista <a href="kartta.html" data-page="kartta">poijun paikka kartalta</a>.</p>`
    },
    vedenlaatu: {
      path: "vedenlaatu.html",
      heading: "Vedenlaatu ja merivirtaukset",
      title: "Vedenlaatu, näkösyvyys ja merivirtaukset Itämerellä | Luoto",
      description: "Vertaa Suomen rannikon näkösyvyyttä, sameutta ja vesinäytteitä malliennusteisiin. Katso meriveden lämpötila ja virtaukset eri syvyyksillä.",
      guide: `<h2>Mitä näkösyvyys kertoo sukeltajalle?</h2>
      <p>Näkösyvyys kertoo, kuinka syvältä vaalea Secchi-levy erottuu pinnalta katsottuna. Vaakanäkyvyys sukellussyvyydessä voi olla erilainen. Sameus ilmoitetaan FNU-yksiköissä, eikä sitä voi muuntaa tarkasti näkyvyydeksi metreinä.</p>
      <p>Katso aina näytteen päivämäärä. Suomen ympäristökeskuksen (Syke) mittaus voi olla kuukausia vanha. Copernicus Marinen ennuste kuvaa mallin arviota valitulle ajalle ja syvyydelle. Kuvaajista näet mittaukset ja malliarvot erikseen.</p>
      <p>Katso myös <a href="kartta.html" data-page="kartta">pintalämpötila ja mahdollinen kumpuaminen</a> sekä <a href="ennuste.html" data-page="ennuste">aallokko seuraavien 48 tunnin aikana</a>.</p>`
    },
    kartta: {
      path: "kartta.html",
      heading: "Meriveden lämpötila kartalla",
      title: "Meriveden lämpötila ja kumpuaminen kartalla | Luoto",
      description: "Katso Suomen rannikon pintaveden lämpötilat kartalta. Seuraa veden viilenemistä 6 ja 24 tunnin aikana ja löydä merkkejä mahdollisesta kumpuamisesta.",
      guide: `<h2>Mistä tunnistaa mahdollisen kumpuamisen?</h2>
      <p>Tuuli voi siirtää lämmintä pintavettä pois rannikolta, jolloin syvemmältä nousee kylmempää vettä. Valitse kartalta poiju ja avaa lämpökäyrä nähdäksesi, milloin vesi viileni.</p>
      <p>Luoto merkitsee mahdollisen kumpuamisen oranssilla alanuolella, kun saman poijun lämpötila laskee vähintään 2 °C kuudessa tunnissa tai 3 °C vuorokaudessa kahdessa peräkkäisessä vertailussa. Nopea viileneminen voi johtua myös muista syistä.</p>
      <p>Harmaa lukema on yli kolme tuntia vanha. Vertaa pintavettä <a href="vedenlaatu.html" data-page="vedenlaatu">lämpötilaan ja virtauksiin eri syvyyksillä</a> tai tarkista <a href="./" data-page="havainnot">sääaseman tuulihistoria</a>.</p>`
    },
    lataukset: {
      path: "lataukset.html",
      title: "Lataa Luoto Sailfish OS -puhelimeen | Merisää ja RPM-asennus",
      description: "Lataa Luodon RPM-paketti Jolla- tai muuhun Sailfish OS -puhelimeen. Katso asennus- ja päivitysohjeet sekä sovelluskuvat."
    }
  };

  function meta(key) {
    const {path, title, description} = pages[key];
    const url = new URL(path, root).href;
    const site = {"@type":"WebSite", "@id":root+"#website", url:root, name:"Luoto", alternateName:"Luoto.pro", inLanguage:"fi",
      publisher:{"@type":"Organization", name:"Mirus Electrum Oy", url:"https://mirus-electrum.fi/"}};
    const webPage = {"@type":"WebPage", "@id":url+"#webpage", url, name:title, description, inLanguage:"fi", isPartOf:{"@id":site["@id"]}};
    return {title, description, url, json:JSON.stringify({"@context":"https://schema.org","@graph":[site, webPage]})};
  }

  return {pages, meta};
})();
if (typeof module !== "undefined" && module.exports) module.exports = LuotoPages;
