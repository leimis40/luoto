// Run "node build-pages.cjs" after editing pages.js or the shared shell in index.html.
// GitHub Pages serves the resulting HTML directly. No runtime or build service is required.
const {readFileSync, writeFileSync} = require("node:fs");
const {join} = require("node:path");
const {pages, meta} = require("./pages.js");
const read = file => readFileSync(join(__dirname,file),"utf8");
function save(file, content) {
  if(process.argv.includes("--check")) {
    if(read(file)!==content)throw Error(file+" is out of date, run node build-pages.cjs");
  } else writeFileSync(join(__dirname,file),content);
}
const escape = s => s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");

function head(key) {
  const {title,description,url,json}=meta(key);
  return `<!-- page metadata -->
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fi_FI">
  <meta property="og:site_name" content="Luoto">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="https://luoto.pro/luoto-merisaa.png">
  <meta property="og:image:width" content="1080">
  <meta property="og:image:height" content="540">
  <meta property="og:image:alt" content="Luoto ja Harmajan majakka auringonlaskussa">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" type="image/png" sizes="96x96" href="favicon.png">
  <link rel="icon" type="image/svg+xml" sizes="any" href="favicon.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
  <script type="application/ld+json">${json.replaceAll("<","\\u003c")}</script>
  <!-- end metadata -->`;
}

const shell=read("index.html");
// Display the same stations in the initial document as in the interactive list.
const stations=JSON.parse(read("stations.js").split("const catalog = ")[1].trim().replace(/;$/,"")).sites;
const stationList='<div class="stationIndex"><h2>Rannikon sääasemat</h2>\n'+
  [...new Set(stations.map(s=>s.area))].map(area=>
    `      <h3>${escape(area)}</h3><ul>`+stations.filter(s=>s.area===area)
      .map(s=>`<li>${escape(s.name)} · ${escape(s.city)}</li>`).join("")+"</ul>").join("\n")+"\n    </div>";
const urls=[];
for(const [key,section] of Object.entries(pages)) {
  const download=key==="lataukset";
  const file=key==="havainnot"?"index.html":section.path;
  let html=download ? read(file) : shell;
  html=html.replace(/<!-- page metadata -->[\s\S]*?<!-- end metadata -->/,()=>head(key));
  if(!download) {
    html=html.replace(/<main data-view="\w+">/,`<main data-view="${key}">`)
      .replace(/<aside id="rail"[^>]*>[\s\S]*?<\/aside>/,()=>`<aside id="rail" aria-label="Sääasemat">${key==="havainnot"?stationList:""}</aside>`)
      .replace(/<section id="main">[\s\S]*?<\/section>/,`<section id="main"><h1>${escape(section.heading)}</h1></section>`)
      .replace(/<section id="guide"[^>]*>[\s\S]*?<\/section>/,()=>`<section id="guide" class="guide">${section.guide}</section>`)
      .replace(/<nav id="nav"[\s\S]*?<\/nav>/,nav=>nav.replace(/ aria-current="page"/g,"")
        .replace(`data-page="${key}"`,`data-page="${key}" aria-current="page"`));
  }
  if(!html.includes(head(key)) || !html.includes('aria-current="page"') ||
     (!download && !html.includes(section.guide))) throw Error("Missing template markers in "+file);
  save(file,html);
  urls.push(`  <url><loc>${meta(key).url}</loc></url>`);
}
save("sitemap.xml",`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`);
