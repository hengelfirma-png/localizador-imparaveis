(function () {
  // Loads hatchmaps.js (MapLibre bundle, ~1.3MB) from text chunks.
  // Synchronous on purpose: the map helpers and the app run right after
  // this script, and they need window.HatchMaps to exist already.
  var N = 14, parts = [], i, ok = true;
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
  try {
    for (i = 0; i < N; i++) {
      parts.push(loadSync("hatchmaps/part-" + String(i).padStart(2, "0") + ".txt"));
    }
    inject(parts.join(""));
    window.__hmLoaded = true;
  } catch (e) {
    window.__hmError = String(e);
    // Async fallback: fetch all chunks and inject when ready.
    var ps = [];
    for (i = 0; i < N; i++) {
      ps.push(fetch("hatchmaps/part-" + String(i).padStart(2, "0") + ".txt").then(function (r) { return r.text(); }));
    }
    Promise.all(ps).then(function (a) { inject(a.join("")); window.__hmLoaded = true; }).catch(function () {});
  }
})();
