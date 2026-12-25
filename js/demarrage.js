/* Pick & Scroll · Démarrage : chargé en dernier, une fois toutes les rubriques en place */
load();
setInterval(()=>{if(!document.hidden&&$("rd").hidden)load()},10*60*1000);
