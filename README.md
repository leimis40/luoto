# Luoto · Merisää

[Avaa Luoto](https://leimis40.github.io/luoto/)

Suomen rannikon merisää puhelimelle ja tietokoneelle. Sivu perustuu Luodon Sailfish OS -sovellukseen.

- Valitse sääasema luettelosta tai napauta aseman nimeä. Tähti siirtää aseman suosikkien kärkeen.
- Avaa pintavesi, aallokko tai vedenkorkeus valitaksesi mittauspisteen. Kartalta näet pisteiden sijainnin ja etäisyyden sääasemasta.
- Seuraa havaintoja viimeiseltä vuorokaudelta, kolmelta tai seitsemältä päivältä. Pyyhkäise kuvaajaa, vie hiiri sen päälle tai käytä nuolinäppäimiä.
- Vertaa tuulen ja aallokon 48 tunnin ennustetta. Rannikon aallokkoennusteen piste voi sijaita sääasemasta erillään. Puuttuvat arvot näkyvät viivana.
- Avaa kumpuamisen seuranta nähdäksesi lämpötilamuutokset ja lähialueen tuulihistorian.

Luoto merkitsee pintaveden nopean viilenemisen, jos saman poijun lämpötila laskee vähintään 2 °C kuudessa tunnissa tai 3 °C vuorokaudessa kahdessa peräkkäisessä vertailussa. Yli 90 minuutin mittauskatko katkaisee vertailun. Yli kolme tuntia vanha mittaus ei tuota ajankohtaista ilmoitusta. Kyseessä on Luodon oma suuntaa antava arvio. Jäähtyminen ei yksin vahvista [kumpuamista](https://www.ilmatieteenlaitos.fi/kumpuaminen).

## [Pintavesikartta](https://leimis40.github.io/luoto/#kartta)

Kartta avautuu suoraan pintalämpötiloihin. Luvut ovat poijujen mittauksia. Valitse lämpötila nähdäksesi aseman, mittausajan ja lämpötilan muutoksen 6 ja 24 tunnissa. Valkoinen reunus osoittaa valitun poijun.

- Oranssi alanuoli osoittaa mahdollista kumpuamista viimeisimmän tuoreen mittauksen perusteella.
- Vinonuoli ja katkoviiva osoittavat aiemman nopean laskun viimeisten 72 tunnin aikana.
- Kello ja harmaa lukema tarkoittavat yli kolme tuntia vanhaa mittausta. Ontto piste tarkoittaa, ettei poijulta ole viikon ajalta pintalämpötilaa.

## Tekniikka ja tietosuoja

Staattinen sivu toimii GitHub Pagesissa suoraan main-haaran juuresta. Paikallinen esikatselu onnistuu komennolla `python3 -m http.server 8271 --bind 127.0.0.1` ja avaamalla selaimessa `http://127.0.0.1:8271/`.

Selain hakee havaintoja ja malliennusteita suoraan Ilmatieteen laitoksen WFS-palvelusta. Tiedot tarkistetaan sivun ollessa näkyvissä noin viiden minuutin välein ja ennusteet puolen tunnin välein. Ajat ovat Suomen aikaa. Suosikit, viimeisin sääasema ja välimuisti säilyvät selaimessa. Luoto ei tarvitse sijaintilupaa, API-avainta tai omaa käyttäjätiliä. Kuuden aseman aprs.fi-linkit löytyvät tietonäkymästä.

## Aineistot

- [Ilmatieteen laitoksen avoin data](https://www.ilmatieteenlaitos.fi/avoin-data-lisenssi) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi). Asemat on valikoitu ja ryhmitelty. Havaintoja ja ennusteita on pyöristetty ja muunnettu kuvaajiksi ja muutosluvuiksi.
- [Natural Earth](https://www.naturalearthdata.com/) · public domain. Yleistetty kartta on tarkoitettu mittausasemien paikantamiseen. Pieniä saaria voi puuttua.
- DM Sans · SIL Open Font License, katso OFL.txt.
- Ohjelmakoodi · MIT, katso LICENSE.
