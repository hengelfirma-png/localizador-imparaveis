(function () {
  // Loads leaflet.js (~148KB, mapa sem WebGL) from text chunks.
  // Synchronous on purpose: the fallback map needs window.L ready when
  // the app decides the MapLibre map failed. Same pattern as
  // hatchmaps-loader.js. Falls back to a single leaflet.js file (APK).
  var N = 2, parts = [], i;
  function loadSync(url) {
    var x = new XMLHttpRequest();
    x.open("GET", url, false);
    x.send(null);
    if (x.status === 200 || x.status === 0) return x.responseText;
    throw new Error("chunk " + url + " status " + x.status);
  }
  function inject(code) {
    var sc = document.createElement("script");
    sc.textContent = code;
    document.head.appendChild(sc);
  }
  function loadChunks() {
    parts = [];
    for (i = 0; i < N; i++) {
      parts.push(loadSync("leaflet/part-" + String(i).padStart(2, "0") + ".txt"));
    }
    inject(parts.join(""));
  }
  try {
    loadChunks();
    window.__leafletLoaded = true;
  } catch (e) {
    try {
      inject(loadSync("leaflet.js"));
      window.__leafletLoaded = true;
    } catch (e2) {
      window.__leafletError = String(e2);
      var ps = [];
      for (i = 0; i < N; i++) {
        ps.push(fetch("leaflet/part-" + String(i).padStart(2, "0") + ".txt").then(function (r) { return r.text(); }));
      }
      Promise.all(ps).then(function (a) { inject(a.join("")); window.__leafletLoaded = true; }).catch(function () {});
    }
  }
})();
