(function () {
  // Loads app.js (~110KB) from text chunks. Synchronous on purpose: the app
  // runs right after this script and must be fully loaded first.
  // Same trick as hatchmaps-loader.js: app.js got too big for the
  // Vercel/GitHub CLI argument limit (128KB per arg, base64 included),
  // so it travels as two text parts and is concatenated here, byte-exact.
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
  try {
    for (i = 0; i < N; i++) {
      parts.push(loadSync("app/part-" + String(i).padStart(2, "0") + ".txt"));
    }
    inject(parts.join(""));
    window.__appLoaded = true;
  } catch (e) {
    window.__appError = String(e);
    // Async fallback: fetch all chunks and inject when ready.
    var ps = [];
    for (i = 0; i < N; i++) {
      ps.push(fetch("app/part-" + String(i).padStart(2, "0") + ".txt").then(function (r) { return r.text(); }));
    }
    Promise.all(ps).then(function (a) { inject(a.join("")); window.__appLoaded = true; }).catch(function () {});
  }
})();
