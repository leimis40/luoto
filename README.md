# Luoto · Merisää

[Avaa Luoto](https://luoto.pro/)

Suomen rannikon merisää puhelimelle ja tietokoneelle. Sivu perustuu Luodon Sailfish OS -sovellukseen.

- Valitse sääasema luettelosta tai napauta aseman nimeä. Tähti siirtää aseman suosikkien kärkeen. Havainnot-välilehden [maisemakuva](maisemat/) vaihtuu sääaseman mukaan. Kuva on kuvitus, joka ei kuvaa tämänhetkistä säätä.
- Avaa pintavesi, aallokko tai vedenkorkeus valitaksesi mittauspisteen. Kartalta näet pisteiden sijainnin ja etäisyyden sääasemasta.
- Seuraa havaintoja viimeiseltä vuorokaudelta, kolmelta tai seitsemältä päivältä. Pyyhkäise kuvaajaa, vie hiiri sen päälle tai käytä nuolinäppäimiä.
- Vertaa tuulen ja aallokon 48 tunnin ennustetta. Valitse **Aaltoennusteen piste** -valikosta aseman oletuspiste tai aaltopoiju enintään 120 km:n päässä. Esimerkiksi Harmajalla voit verrata Suomenlinnan ja Suomenlahden poijujen sijainneille laskettuja WAM-ennusteita. Selain muistaa valinnan sääasemittain. Tuuliennuste ja Havainnot-välilehden poijuvalinta pysyvät ennallaan. Puuttuvat arvot näkyvät viivana.
- Avaa kumpuamisen seuranta nähdäksesi lämpötilamuutokset ja lähialueen tuulihistorian.

Luoto merkitsee pintaveden nopean viilenemisen, jos saman poijun lämpötila laskee vähintään 2 °C kuudessa tunnissa tai 3 °C vuorokaudessa kahdessa peräkkäisessä vertailussa. Yli 90 minuutin mittauskatko katkaisee vertailun. Yli kolme tuntia vanha mittaus ei tuota ajankohtaista ilmoitusta. Kyseessä on Luodon oma suuntaa antava arvio. Jäähtyminen ei yksin vahvista [kumpuamista](https://www.ilmatieteenlaitos.fi/kumpuaminen).

## [Sää ja 48 tunnin ennuste](https://luoto.pro/ennuste.html)

Havainnot-välilehdellä meriveden lukemien alla näkyvät aseman mittaamat säätiedot ja seuraavan tasatunnin ennuste. Asemaluettelon kuvake kertoo enintään 30 minuuttia vanhasta havainnosta. **Enn.** tarkoittaa, että kuvake perustuu seuraavan tasatunnin ennusteeseen. Kaikki asemat eivät mittaa pilvisyyttä, sadetta tai näkyvyyttä.

- Aseman näkyvyys tarkoittaa näkyvyyttä ilmassa. Mitattu sateen voimakkuus on viimeisten 10 minuutin keskiarvo (mm/h). Luoto näyttää myös viimeisten 15 minuutin aikana enintään 20 km:n päässä sääasemasta havaitun salamoinnin.
- Ennuste-välilehdellä sama tuntivalinta ohjaa tuuli-, aallokko- ja säätietoja. Valitse **Tuntiennuste → Sää**, kun haluat selata lämpötilaa, pilvisyyttä, sadetta, ukkosta ja sumua tunti tunnilta. Sääennuste pysyy sääasemalla myös silloin, kun vaihdat aaltoennusteen poijua.
- Pilvisyys kertoo pilvien peittämän osuuden taivaasta. Sateen ja ukkosen prosentit ovat todennäköisyyksiä. Millimetrit kertovat ennustehetkeä edeltävän tunnin sademäärän. [Sateen todennäköisyys voi olla suuri myös silloin, kun ennusteessa on 0 mm sadetta.](https://www.ilmatieteenlaitos.fi/saaennustekysymyksia)

## [Pintavesikartta](https://luoto.pro/kartta.html)

Kartta avautuu suoraan pintalämpötiloihin. Luvut ovat poijujen mittauksia. Valitse lämpötila nähdäksesi aseman, mittausajan ja lämpötilan muutoksen 6 ja 24 tunnissa. Valkoinen reunus osoittaa valitun poijun.

- Oranssi alanuoli osoittaa mahdollista kumpuamista viimeisimmän tuoreen mittauksen perusteella.
- Vinonuoli ja katkoviiva osoittavat aiemman nopean laskun viimeisten 72 tunnin aikana.
- Kello ja harmaa lukema tarkoittavat yli kolme tuntia vanhaa mittausta. Ontto piste tarkoittaa, ettei poijulta ole viikon ajalta pintalämpötilaa.

## [Vedenlaatu ja virtaukset](https://luoto.pro/vedenlaatu.html)

Versio 1.4.1 tuo selaimeen Sailfish-sovelluksen vedenlaatutiedot ja 60 asteikkoviivan tuulikompassin. Valitse ensin sääasema ja sitten lähialueen näytepiste. Mukana on 132 SYKEn merinäytepistettä. Pisteiden valikoima on koottu 26.12.2026 ja pysyy samana aineiston päivittyessä.

- **Näkyvyys** näyttää viimeisimmän Secchi-mittauksen sekä mallin arvion kuluvalle UTC-päivälle ja neljälle seuraavalle päivälle. Näkösyvyys kuvaa näkyvyyttä pinnalta alaspäin. Sukeltajan vaakasuuntainen näkyvyys voi olla erilainen.
- Satelliittikuvista etsitään sameus ja pintalevä erikseen. Vähintään 14 päivää vanhat havainnot näkyvät harmaina. Haku tarkistaa enintään 16 uutta kuvauspäivää kerrallaan suuretta kohden. Voit jatkaa hakua vanhempiin kuviin. Pilvipeite voi estää tulkinnan. FNU-asteikko on suuntaa antava.
- **Näytteet** näyttää pitoisuudet ja syvyysmittaukset päivämäärineen. Tavanomainen vaihteluväli kattaa saman pisteen ja syvyysvälin keskimmäiset 80 % vertailupäivistä samalta vuodenajalta (±45 päivää) edeltäviltä kymmeneltä vuodelta. Vertailuun tarvitaan vähintään kahdeksan päivää ja kolme eri vuotta. Päivän rinnakkaisnäytteistä käytetään mediaania.
- **Virtaukset** näyttää veden lämpötilan ja virtaukset kuudella mallitasolla 48 tunnin päähän. Nuoli osoittaa veden kulkusuunnan. **Pitoisuudet** näyttää kolmen päivän malliarviot suolaisuudesta, hapesta ja klorofylli-a:sta.
- **Kuvaajat** esittää mittaukset vihreällä, menneiden päivien malliarvot sinisellä ja ennusteen oranssilla. Jos selain on tallentanut ennusteen ennen kohdepäivää, se näkyy jälkikäteen violetilla. Sameudelle näytetään mittaukset ja saatavilla olevat satelliittiarviot. FNU-ennustetta ei ole käytössä.
- Valitse päivä kuvaajasta koskettamalla, hiirellä tai nuolinäppäimillä. Näytepäivät ovat tasavälein, vaikka väliä voi olla kuukausia. Lähintä mallitasoa käytetään enintään 3,5 metrin päässä näytteen keskisyvyydestä. Mittauksen ja mallin ajankohta ja sijainti voivat erota. Tarkista myös tietopainikkeet.

## Sivujen päivittäminen

Etusivun, ennusteen, vedenlaadun ja kartan yhteinen HTML-runko on tiedostossa `index.html`. Tiedostossa `pages.js` ovat sivukohtaiset otsikot, kuvaukset ja ohjetekstit. Lataussivun leipäteksti on tiedostossa `lataukset.html`.

Kun muokkaat näitä tai asemaluetteloa, aja projektin juuressa `node build-pages.cjs`. Komento päivittää sivujen hakutiedot, etusivun staattisen asemaluettelon, kolme muuta säänäkymää sekä sivukartan. Komento `node build-pages.cjs --check` tarkistaa, että tiedostot ovat ajan tasalla. Tallenna myös luodut HTML-tiedostot ja `sitemap.xml` GitHubiin. Palvelimella ei tarvita Node.js:ää.

## Tekniikka ja tietosuoja

Staattinen sivu toimii GitHub Pagesissa suoraan main-haaran juuresta. Paikallinen esikatselu onnistuu komennolla `python3 -m http.server 8271 --bind 127.0.0.1` ja avaamalla selaimessa `http://127.0.0.1:8271/`.

Selain hakee havaintoja ja malliennusteita suoraan Ilmatieteen laitoksen WFS-palvelusta. Tiedot tarkistetaan sivun ollessa näkyvissä noin viiden minuutin välein ja ennusteet puolen tunnin välein. Ajat ovat Suomen aikaa. Vedenlaatu-näkymä hakee tietoja suoraan SYKEn ja Copernicus Marinen rajapinnoista. Merimallin vuorokausi vaihtuu UTC-ajassa. Suosikit, viimeisin sääasema, näytepiste, ennusteet ja välimuisti säilyvät tässä selaimessa. Luoto ei tarvitse sijaintilupaa, API-avainta tai omaa käyttäjätiliä. Kuuden aseman aprs.fi-linkit löytyvät tietonäkymästä.

## Aineistot

- [Ilmatieteen laitoksen avoin data](https://www.ilmatieteenlaitos.fi/avoin-data-lisenssi) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi). Asemat on valikoitu ja ryhmitelty. Havaintoja ja ennusteita on pyöristetty ja muunnettu kuvaajiksi ja muutosluvuiksi.
- [FMI:n havainto- ja ennustekoodit](https://www.ilmatieteenlaitos.fi/latauspalvelun-pikaohje) on muunnettu Luodon sääkuvakkeiksi ja lyhyiksi kuvauksiksi. Selkeän ja puolipilvisen sään havaintokuvakkeen aurinko tai kuu valitaan [NOAA:n aurinkokulmalaskennan](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) perusteella.
- Palvelun tarjoaa [Mirus Electrum Oy](https://mirus-electrum.fi/). Etusivun animoitu atomilogo on sovitettu Luodon tummaan taustaan. Logo pysyy paikallaan, jos laitteessa on käytössä vähennetty liike.
- [SYKE VESLA](https://rajapinnat.ymparisto.fi/api/vesla/2.0/) ja [satelliittitulkinnat](https://www.syke.fi/fi/ymparistotieto/avoimet-rajapinnat/satelliittihavaintojen-rajapinnat) · CC BY 4.0. Näytepisteet on ryhmitelty sääasemittain ja mittaustuloksista laskettu vertailuarvoja. Contains modified Copernicus Sentinel data (Sentinel-2 and Sentinel-3).
- [Copernicus Marine, Itämeren fysiikka](https://doi.org/10.48670/moi-00010) ja [biogeokemia](https://doi.org/10.48670/moi-00009). Contains modified E.U. Copernicus Marine Service Information (2026).
- [Natural Earth](https://www.naturalearthdata.com/) · public domain. Yleistetty kartta on tarkoitettu mittausasemien paikantamiseen. Pieniä saaria voi puuttua.
- DM Sans · SIL Open Font License, katso OFL.txt.
- Ohjelmakoodi · MIT, katso LICENSE.
