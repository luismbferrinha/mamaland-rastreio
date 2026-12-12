'use strict';
(function () {
  function b64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function aviso(titulo, h2, p) {
    document.getElementById('msg-h').textContent = titulo;
    if (h2) document.getElementById('msg-t').textContent = h2;
    if (p) document.getElementById('msg-p').textContent = p;
    document.getElementById('msg').hidden = false;
  }
  var leaflet = null;   // o mapa carrega-se depois do conteúdo: a página aparece logo, mesmo em rede fraca
  function carregarLeaflet() {
    if (!leaflet) leaflet = new Promise(function (ok, falha) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'assets/leaflet/leaflet.css';
      document.head.appendChild(l);
      var s = document.createElement('script'); s.src = 'assets/leaflet/leaflet.js'; s.onload = ok; s.onerror = falha;
      document.head.appendChild(s);
    });
    return leaflet;
  }
  function texto(t) { var s = document.createElement('span'); s.textContent = t; return s; }   // nunca HTML
  function mapa(d) {
    var m = L.map('map', {scrollWheelZoom: false});
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {maxZoom: 19, attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'}).addTo(m);
    Object.keys(d.lotes).forEach(function (k) {
      if (k === d.lote) return;
      L.polygon(d.lotes[k].pts, {color: '#F5E4CB', weight: 1, opacity: .8, fillOpacity: 0})
        .bindTooltip(texto(k + (d.lotes[k].nome ? ' · ' + d.lotes[k].nome : ''))).addTo(m);
    });
    var p = L.polygon(d.lotes[d.lote].pts, {color: '#D78733', weight: 3, fillColor: '#D78733', fillOpacity: .25}).addTo(m);
    p.bindTooltip(texto(d.rotulo), {permanent: true, direction: 'center', className: 'lbl'});
    m.fitBounds(p.getBounds(), {padding: [30, 30]});
  }
  async function abrir() {
    var h = decodeURIComponent(location.hash.slice(1)), i = h.lastIndexOf('.');
    if (i < 1) return aviso('Trace your product');
    var id = h.slice(0, i).toUpperCase(), k = h.slice(i + 1), r;
    try {
      r = await fetch('d/' + encodeURIComponent(id) + '.json', {cache: 'no-cache'});
    } catch (e) {
      return aviso('No connection', 'This page could not load',
        'Check that your phone is connected to the internet, then scan the QR code again. ' +
        'The problem is the connection, not your product.');
    }
    try {
      if (!r.ok) throw 0;
      var j = await r.json();
      var key = await crypto.subtle.importKey('raw', b64u(k), 'AES-GCM', false, ['decrypt']);
      var pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64u(j.iv)}, key, b64u(j.ct));
      var d = JSON.parse(new TextDecoder().decode(pt));
    } catch (e) {
      return aviso('Link not recognised', 'This QR code did not open a record',
        'Scan the QR code on the label again, holding the phone steady with the whole code in view. ' +
        'If it still does not open, contact the company that sold you this product and give them the ID ' +
        'printed next to the QR code.');
    }
    document.title = d.titulo;
    document.getElementById('app').innerHTML = d.html;   // conteúdo autenticado (AES-GCM): só a Mamaland o escreve
    var el = document.getElementById('map');
    if (d.lote && el) carregarLeaflet().then(function () { mapa(d); }, function () {});
  }
  window.addEventListener('hashchange', function () { location.reload(); });
  abrir();
})();
