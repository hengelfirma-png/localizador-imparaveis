
    (function () {
      "use strict";

      /* ================= Config ================= */
      /* O código do grupo NÃO vai escrito nesta página: guardamos só o
         hash SHA-256 dele. O código que o motorista digita é conferido
         pelo hash e é ele que monta os tópicos do grupo — quem abre o
         link sem ser do grupo não descobre o código lendo a página. */
      var CODE_HASH = "3786330db8fc31380ff91b53bd2a1836540198a9eb7d81b779e4cea5b781bd56";
      var enteredCode = ""; /* código digitado/restaurado neste aparelho */
      var TOPIC_BASE = ""; /* montado a partir do código digitado, ao entrar */
      function setGroupCode(code) {
        enteredCode = String(code || "").trim().toUpperCase();
        TOPIC_BASE = "os-imparaveis/" + enteredCode + "/";
      }
      function codeMatches(code) {
        var c = String(code || "").trim().toUpperCase();
        return !!c && sha256Hex(c) === CODE_HASH;
      }

      /* ================= Vários grupos =================
         Além do grupo Os Imparáveis (código guardado só por hash, nunca
         escrito na página), cada aparelho pode criar MAIS UM grupo (ex.:
         família). O grupo criado tem um código curto gerado na hora; quem
         cria é o administrador dele. Os grupos que a pessoa participa
         ficam salvos no aparelho e ela troca de grupo sem digitar o
         código de novo. */
      var MAIN_GROUP_NAME = "Os Imparáveis";
      var GROUPS_KEY = "imparaveis_groups_v1";
      var CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; /* sem 0/O/1/I pra não confundir */
      var myGroups = []; /* [{code, name, mine, creatorId}] */
      var groupInfo = null; /* {name, code, creator, ts} do grupo atual, vindo do servidor */
      var probing = false; /* procurando um grupo criado pelo código digitado */
      var probeTimer = null;
      var probeCb = null;
      function loadGroups() {
        try {
          var raw = localStorage.getItem(GROUPS_KEY);
          if (!raw) { myGroups = []; return; }
          var g = JSON.parse(raw);
          myGroups = Array.isArray(g) ? g.filter(function (x) { return x && typeof x.code === "string" && typeof x.name === "string"; }) : [];
        } catch (e) { myGroups = []; }
      }
      function saveGroups() {
        try { localStorage.setItem(GROUPS_KEY, JSON.stringify(myGroups)); } catch (e) {}
      }
      function findGroup(code) {
        var c = String(code || "").trim().toUpperCase();
        for (var i = 0; i < myGroups.length; i++) if (myGroups[i].code === c) return myGroups[i];
        return null;
      }
      function addGroup(g) {
        if (!findGroup(g.code)) myGroups.push(g);
        saveGroups();
      }
      function removeGroup(code) {
        var c = String(code || "").trim().toUpperCase();
        myGroups = myGroups.filter(function (g) { return g.code !== c; });
        saveGroups();
      }
      function createdGroup() {
        for (var i = 0; i < myGroups.length; i++) if (myGroups[i].mine) return myGroups[i];
        return null;
      }
      function isMainGroupCode(code) { return codeMatches(code); }
      function currentGroupName() {
        if (isMainGroupCode(enteredCode)) return MAIN_GROUP_NAME;
        var g = findGroup(enteredCode);
        if (g) return g.name;
        if (groupInfo && groupInfo.name) return groupInfo.name;
        return "Grupo " + enteredCode;
      }
      function isCreatorOfCurrent() { var g = findGroup(enteredCode); return !!(g && g.mine); }
      function genGroupCode() {
        var code = "";
        do {
          code = "";
          for (var i = 0; i < 6; i++) code += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
        } while (codeMatches(code) || findGroup(code));
        return code;
      }
      function topicInfo() { return TOPIC_BASE + "info"; }
      /* Ficha do grupo criado, guardada no servidor: é ela que prova que o
         código existe quando outra pessoa digita o código pra entrar. */
      function publishGroupInfo() {
        if (!isCreatorOfCurrent()) return;
        var g = findGroup(enteredCode);
        if (!g) return;
        pub(topicInfo(), JSON.stringify({ name: g.name, code: g.code, creator: myId, ts: Date.now() }), true);
      }
      var sha256Hex = function a(b) { function c(a, b) { return a >>> b | a << 32 - b } for (var d, e, f = Math.pow, g = f(2, 32), h = "length", i = "", j = [], k = 8 * b[h], l = a.h = a.h || [], m = a.k = a.k || [], n = m[h], o = {}, p = 2; 64 > n; p++) if (!o[p]) { for (d = 0; 313 > d; d += p) o[d] = p; l[n] = f(p, .5) * g | 0, m[n++] = f(p, 1 / 3) * g | 0 } for (b += "\x80"; b[h] % 64 - 56;) b += "\x00"; for (d = 0; d < b[h]; d++) { if (e = b.charCodeAt(d), e >> 8) return; j[d >> 2] |= e << (3 - d) % 4 * 8 } for (j[j[h]] = k / g | 0, j[j[h]] = k, e = 0; e < j[h];) { var q = j.slice(e, e += 16), r = l; for (l = l.slice(0, 8), d = 0; 64 > d; d++) { var s = q[d - 15], t = q[d - 2], u = l[0], v = l[4], w = l[7] + (c(v, 6) ^ c(v, 11) ^ c(v, 25)) + (v & l[5] ^ ~v & l[6]) + m[d] + (q[d] = 16 > d ? q[d] : q[d - 16] + (c(s, 7) ^ c(s, 18) ^ s >>> 3) + q[d - 7] + (c(t, 17) ^ c(t, 19) ^ t >>> 10) | 0), x = (c(u, 2) ^ c(u, 13) ^ c(u, 22)) + (u & l[1] ^ u & l[2] ^ l[1] & l[2]); l = [w + x | 0].concat(l), l[4] = l[4] + w | 0 } for (d = 0; 8 > d; d++) l[d] = l[d] + r[d] | 0 } for (d = 0; 8 > d; d++) for (e = 3; e + 1; e--) { var y = l[d] >> 8 * e & 255; i += (16 > y ? 0 : "") + y.toString(16) } return i };
      var BROKERS = [
        { url: "wss://test.mosquitto.org:8081/mqtt", label: "servidor principal" },
        { url: "wss://broker.emqx.io:8084/mqtt", label: "servidor reserva" }
      ];
      var SERVICES = [
        { id: "uber", label: "Uber", color: "#9aa7bd" },
        { id: "indrive", label: "inDrive", color: "#2fbf71" },
        { id: "taxi", label: "Táxi", color: "#f5b301" },
        { id: "particular", label: "Particular", color: "#4da3ff" },
        { id: "radiotaxi", label: "Rádio táxi", color: "#ff9f43" },
        { id: "ifood", label: "iFood", color: "#ff5a52" },
        { id: "lalamove", label: "Lalamove", color: "#ff7a1a" },
        { id: "outro", label: "Outro", color: "#c792ea" }
      ];
      var DURATIONS = [
        { label: "30 min", ms: 30 * 60 * 1000 },
        { label: "1h", ms: 60 * 60 * 1000 },
        { label: "2h", ms: 2 * 60 * 60 * 1000 },
        { label: "4h", ms: 4 * 60 * 60 * 1000 },
        { label: "8h", ms: 8 * 60 * 60 * 1000 },
        { label: "Até eu encerrar", ms: 0 }
      ];
      var STALE_MS = 20 * 60 * 1000;
      /* Sessão de 7 dias salva neste aparelho/navegador: quem já entrou
         volta direto ao reabrir o site, sem digitar tudo de novo. */
      var SESSION_KEY = "imparaveis_session_v1";
      var SESSION_MS = 7 * 24 * 60 * 60 * 1000;

      function svcById(id) { for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].id === id) return SERVICES[i]; return { id: id, label: id, color: "#9aa7bd" }; }
      function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
      function normName(s) { return String(s || "").trim().toLowerCase().replace(/\s+/g, " "); }
      function isAdminName(name) { var n = normName(name); return n === "hengel" || n === "hengel zembruski"; }
      function initials(name) {
        var parts = String(name || "?").trim().split(/\s+/);
        var a = parts[0] ? parts[0].charAt(0) : "?";
        var b = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
        return (a + b).toUpperCase();
      }
      function firstName(name) {
        var parts = String(name || "Motorista").trim().split(/\s+/);
        return parts[0] || "Motorista";
      }
      /* Online de verdade: mandou posição há menos de 90 segundos. */
      function isOnlineNow(d) { return !!(d && d.ts && (Date.now() - d.ts) < 90000); }
      function fmtClock(ts) { var d = new Date(ts); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
      function fmtAgo(ts) {
        var s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
        if (s < 45) return "agora mesmo";
        var m = Math.floor(s / 60);
        if (m < 60) return "há " + m + " min";
        var h = Math.floor(m / 60);
        return "há " + h + "h " + (m % 60) + "min";
      }
      function fmtDur(ms) {
        var s = Math.max(0, Math.round(ms / 1000));
        var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
        if (h > 0) return h + "h " + ("0" + m).slice(-2) + "min";
        if (m > 0) return m + " min";
        return ss + " s";
      }

      /* ================= State ================= */
      var myId = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
      var me = { name: "", services: [], car: "", carColor: "", plate: "", isAdmin: false };
      var sharing = false;
      var shareUntil = 0; // 0 = até encerrar
      var myPos = null;   // {lat,lng,ts}
      var geoWatchId = null;
      var wakeLock = null;

      var sessionExpiresAt = 0; // 0 = sem sessão salva
      var sessionPersisted = false;

      var client = null;
      var brokerIdx = 0;
      var connectAttempts = 0;
      var connected = false;
      var entered = false;
      var enteredAt = 0;       // quando entrei no grupo (pra não confundir a sincronização inicial com "entrou agora")
      var mqttConnectedAt = 0; // última conexão/reconexão ao servidor ao vivo

      /* Popup rápido de entrada + popup de pânico com sirene */
      var joinQueue = [];
      var joinShowing = false;
      var joinTimer = null;
      var panicAlertId = null;          // motorista cujo alerta está no popup agora
      var dismissedPanics = new Set();  // "id:ts" de alertas que eu já fechei no popup
      var audioCtx = null;
      var sirenNodes = null;
      var ownSirenTimer = null;

      var drivers = new Map(); // id -> {id,name,services,lat,lng,ts,until,panic}
      var trails = new Map(); // id -> [{lat,lng,ts}] posições de hoje, pra rota e km do dia
      var dmThreads = new Map(); // outroId -> [{mine,text,ts,fromName}]
      var dmUnread = new Map(); // outroId -> qtd de mensagens não lidas
      var selectedDriverId = null; // motorista com a ficha aberta
      var lastTrailPub = 0, lastTrailPubCount = 0;
      /* Persistência da rota e do tempo de compartilhamento neste aparelho:
         se o navegador descartar a aba em segundo plano, a página recarrega
         e tudo que vivia só na memória (rota do dia, horário de término)
         zerava. Gravado no aparelho, volta de onde parou. */
      /* Rota e tempo de compartilhamento são guardados POR GRUPO: quem
         participa de dois grupos tem a rota de cada um separada. */
      var TRAIL_KEY_BASE = "imparaveis_trail_v1";
      var SHARE_KEY_BASE = "imparaveis_share_v1";
      function trailKey() { return TRAIL_KEY_BASE + "_" + (enteredCode || "nogroup"); }
      function shareKey() { return SHARE_KEY_BASE + "_" + (enteredCode || "nogroup"); }
      /* Migração única: a versão anterior guardava tudo sem o código do
         grupo; ao entrar no grupo principal, traz o que estava salvo. */
      function migrateLegacyKeys() {
        if (!isMainGroupCode(enteredCode)) return;
        try {
          if (!localStorage.getItem(trailKey()) && localStorage.getItem(TRAIL_KEY_BASE)) {
            localStorage.setItem(trailKey(), localStorage.getItem(TRAIL_KEY_BASE));
          }
          if (!localStorage.getItem(shareKey()) && localStorage.getItem(SHARE_KEY_BASE)) {
            localStorage.setItem(shareKey(), localStorage.getItem(SHARE_KEY_BASE));
          }
        } catch (e) {}
      }
      var trailSyncPending = true; /* esperando a rota guardada no servidor chegar, pra não apagar ela publicando uma rota menor */
      var ownTrailHighWater = 0; /* maior nº de pontos da minha rota de hoje já visto */
      var trailSaveAt = 0;
      var trailDirty = false;
      var knownPanicIds = new Set();
      var promotedAdminNames = new Set(); // nomes (normalizados) promovidos a admin pelo Hengel
      function driverIsAdmin(d) {
        if (isMainGroupCode(enteredCode)) return isAdminName(d.name) || promotedAdminNames.has(normName(d.name));
        /* Num grupo criado: o criador (pelo id dele, guardado na ficha do
           grupo) é administrador, e quem ele promover também. */
        if (groupInfo && groupInfo.creator && d.id === groupInfo.creator) return true;
        if (d.id === myId && isCreatorOfCurrent()) return true;
        return promotedAdminNames.has(normName(d.name));
      }

      var mapHandle = null;
      var mapFailed = false;
      var mapSig = "";
      var lastMapBuild = 0;

      /* Mapa da rota de hoje dentro da ficha do motorista */
      var detailMapHandle = null;
      var detailMapSig = "";
      var detailMapLastBuild = 0;

      /* ================= DOM ================= */
      function $(id) { return document.getElementById(id); }
      var toastTimer = null;
      function toast(msg) {
        var t = $("toast"); t.textContent = msg; t.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3400);
      }

      /* ================= Sirene (som do pânico) =================
         Sirene sintetizada no próprio aparelho, no volume máximo que o
         navegador permite pra página. O áudio só destrava depois do
         primeiro toque do usuário na tela (regra do navegador) — por
         isso todo toque na página tenta destravar. */
      function ensureAudio() {
        if (!audioCtx) {
          try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
        }
        if (audioCtx && audioCtx.state === "suspended") {
          try { audioCtx.resume(); } catch (e) {}
        }
      }
      document.addEventListener("pointerdown", ensureAudio, false);
      document.addEventListener("keydown", ensureAudio, false);
      function startSiren() {
        ensureAudio();
        if (!audioCtx || sirenNodes) return;
        try {
          var osc = audioCtx.createOscillator();
          osc.type = "square";
          osc.frequency.value = 880;
          var lfo = audioCtx.createOscillator();
          lfo.type = "sine";
          lfo.frequency.value = 0.7; /* sobe e desce como sirene de viatura */
          var lfoGain = audioCtx.createGain();
          lfoGain.gain.value = 260;
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          var gain = audioCtx.createGain();
          gain.gain.value = 0.9; /* volume máximo */
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          lfo.start();
          sirenNodes = { osc: osc, lfo: lfo, gain: gain };
        } catch (e) { sirenNodes = null; }
      }
      function stopSiren() {
        if (!sirenNodes) return;
        try { sirenNodes.osc.stop(); } catch (e) {}
        try { sirenNodes.lfo.stop(); } catch (e) {}
        try { sirenNodes.gain.disconnect(); } catch (e) {}
        sirenNodes = null;
      }
      /* Quem aperta o próprio pânico ouve uma confirmação curta da sirene. */
      function playOwnSirenBurst() {
        startSiren();
        clearTimeout(ownSirenTimer);
        ownSirenTimer = setTimeout(function () { if (!panicAlertId) stopSiren(); }, 3000);
      }

      /* ================= Popup rápido: motorista entrou ================= */
      function queueJoinPopup(name) {
        joinQueue.push(name);
        if (!joinShowing) nextJoinPopup();
      }
      function nextJoinPopup() {
        var name = joinQueue.shift();
        if (!name) { joinShowing = false; return; }
        joinShowing = true;
        var el = $("joinPopup");
        $("joinPopupText").innerHTML = "<strong>" + esc(firstName(name)) + "</strong>&nbsp;entrou no grupo · online agora 🟢";
        el.classList.add("show");
        clearTimeout(joinTimer);
        joinTimer = setTimeout(function () {
          el.classList.remove("show");
          joinTimer = setTimeout(nextJoinPopup, 350);
        }, 3200);
      }
      function maybeJoinPopup(d) {
        /* Nos primeiros segundos depois de entrar/conectar chegam as
           posições guardadas de quem já estava online — isso é
           sincronização, não é "entrou agora", então não abre popup. */
        var since = Math.max(enteredAt || 0, mqttConnectedAt || 0);
        if (!since || Date.now() - since < 15000) return;
        if (d.ts && Date.now() - d.ts > 3 * 60 * 1000) return;
        queueJoinPopup(d.name || "Motorista");
      }

      /* ================= Popup de pânico (tela cheia, piscando) ================= */
      function panicKey(d) { return d.id + ":" + (d.panic && d.panic.ts ? d.panic.ts : 0); }
      function syncPanicOverlay() {
        var overlay = $("panicOverlay");
        if (!overlay) return;
        var current = panicAlertId ? drivers.get(panicAlertId) : null;
        if (!current || !current.panic || current.id === myId) panicAlertId = null;
        if (!panicAlertId) {
          var candidate = null;
          drivers.forEach(function (d) {
            if (!d.panic || d.id === myId) return;
            if (dismissedPanics.has(panicKey(d))) return;
            if (!candidate || (d.panic.ts || 0) > (candidate.panic.ts || 0)) candidate = d;
          });
          if (candidate) panicAlertId = candidate.id;
        }
        if (!panicAlertId) {
          overlay.classList.add("hidden");
          stopSiren();
          return;
        }
        var d = drivers.get(panicAlertId);
        $("panicOverlayName").textContent = "PÂNICO — " + (d.name || "Motorista");
        var bits = ["está pedindo ajuda agora!"];
        if (d.car) bits.push("🚗 " + d.car + (d.carColor ? " " + d.carColor : "") + (d.plate ? " · placa " + d.plate : ""));
        if (d.panic.ts) bits.push("Alerta às " + fmtClock(d.panic.ts));
        $("panicOverlaySub").textContent = bits.join("\n");
        var rUrl = routeUrl(d);
        var routeBtn = $("panicOverlayRoute");
        if (rUrl) { routeBtn.href = rUrl; routeBtn.classList.remove("hidden"); }
        else routeBtn.classList.add("hidden");
        $("panicOverlayClear").classList.toggle("hidden", !me.isAdmin);
        overlay.classList.remove("hidden");
        startSiren();
      }
      function dismissPanicAlert() {
        if (panicAlertId) {
          var d = drivers.get(panicAlertId);
          if (d && d.panic) dismissedPanics.add(panicKey(d));
        }
        panicAlertId = null;
        $("panicOverlay").classList.add("hidden");
        stopSiren();
        ensureAudio();
        syncPanicOverlay(); /* se tiver outro alerta pendente, mostra ele */
      }
      $("panicOverlayClose").addEventListener("click", dismissPanicAlert);
      $("panicOverlayClear").addEventListener("click", function () {
        if (!me.isAdmin || !panicAlertId) return;
        var d = drivers.get(panicAlertId);
        if (d && d.panic) {
          clearRetained(topicPanic(d.id));
          d.panic = null;
          knownPanicIds.delete(d.id);
          toast("Alerta de " + d.name + " encerrado.");
        }
        panicAlertId = null;
        renderAll(true);
      });

      /* ================= Location permission ================= */
      var locState = "unknown"; // granted | prompt | denied | unsupported | unknown
      function setLocUI() {
        var gate = $("locStatusGate"), gateText = $("locStatusGateText");
        var helpGate = $("locHelpGate"), helpMain = $("locHelpMain");
        var banner = $("locBanner");
        var btnGate = $("btnAllowLocGate"), btnMain = $("btnAllowLocMain");
        if (!gate) return;
        gate.classList.remove("ok", "denied", "waiting");
        if (locState === "granted") {
          gate.classList.add("ok");
          gateText.textContent = "Localização permitida ✓ — você vai aparecer no mapa do grupo.";
          btnGate.textContent = "✓ Localização permitida";
          btnMain.textContent = "✓ Localização permitida";
          helpGate.classList.remove("show");
          helpMain.classList.remove("show");
          banner.classList.remove("show");
        } else if (locState === "denied") {
          gate.classList.add("denied");
          gateText.textContent = "Localização bloqueada neste navegador/aplicativo. Libere no passo a passo e toque no botão de novo.";
          btnGate.textContent = "📍 Tentar permitir de novo";
          btnMain.textContent = "📍 Tentar permitir de novo";
          helpGate.classList.add("show");
          helpMain.classList.add("show");
          banner.classList.toggle("show", !!(entered && sharing));
        } else if (locState === "unsupported") {
          gate.classList.add("denied");
          gateText.textContent = "Este aparelho/navegador não oferece localização. Tente abrir o link no Chrome ou no Safari.";
          banner.classList.toggle("show", !!(entered && sharing));
        } else {
          gate.classList.add("waiting");
          gateText.textContent = "Toque no botão e, quando o navegador perguntar, toque em Permitir — sem isso você não aparece no mapa.";
          banner.classList.toggle("show", !!(entered && sharing && !myPos));
        }
      }
      function inEmbeddedFrame() { try { return window.self !== window.top; } catch (e) { return true; } }
      /* O estado de localização SÓ muda a partir de um pedido real de GPS
         (getCurrentPosition). Nada de consultar a Permissions API na abertura:
         dentro da janela de outro aplicativo ela responde "denied" mesmo com
         tudo liberado no celular, e a tela já nascia "bloqueada" sem o
         navegador nunca ter perguntado nada. */
      function onGeoSuccess(pos) {
        locState = "granted";
        myPos = { lat: pos.coords.latitude, lng: pos.coords.longitude, ts: Date.now() };
        setLocUI();
        if (entered) {
          if (!sharing) { startSharing(); }
          else { upsertSelf(); publishPos(); updateShareStatus(); }
        }
      }
      function onGeoError(err, startedAt) {
        if (err && err.code === 1) {
          locState = "denied";
          setLocUI();
          var instant = startedAt && (Date.now() - startedAt) < 1500;
          if (instant && inEmbeddedFrame()) {
            toast("Esta janela, aberta dentro de outro aplicativo, não repassa sua localização pra página. Abra o link direto no Chrome ou no Safari — mesmo grupo, mesmo código.");
          } else if (instant) {
            toast("O navegador respondeu \"bloqueado\" sem mostrar pergunta nenhuma — ele guardou uma negação antiga deste site. Siga o passo a passo na tela pra resetar e liberar.");
          } else {
            toast("Localização bloqueada. Siga o passo a passo na tela pra liberar.");
          }
        } else if (err && err.code === 3) {
          if (locState !== "denied") locState = "prompt";
          setLocUI();
          toast("O GPS demorou demais pra responder. Confira se a localização do celular está ligada e toque no botão de novo.");
        } else {
          if (locState !== "denied") locState = "prompt";
          setLocUI();
          toast("Não consegui pegar seu GPS agora. Confira se o GPS do celular está ligado e tente de novo.");
        }
      }
      function requestLocation() {
        if (!navigator.geolocation) {
          locState = "unsupported"; setLocUI();
          toast("Este navegador não oferece localização. Abra o link no Chrome ou no Safari.");
          return;
        }
        toast("Pedindo sua localização… se aparecer a pergunta do navegador, toque em Permitir.");
        var startedAt = Date.now();
        navigator.geolocation.getCurrentPosition(function (pos) {
          onGeoSuccess(pos);
          toast("Localização permitida! Você aparece no mapa do grupo.");
        }, function (err) {
          if (err && err.code === 3) {
            /* GPS de alta precisão demorou: tenta de novo com precisão normal,
               que responde bem mais rápido na maioria dos aparelhos. */
            navigator.geolocation.getCurrentPosition(function (pos) {
              onGeoSuccess(pos);
              toast("Localização permitida! Você aparece no mapa do grupo.");
            }, function (err2) { onGeoError(err2, startedAt); },
            { enableHighAccuracy: false, timeout: 25000, maximumAge: 60000 });
            return;
          }
          onGeoError(err, startedAt);
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      }
      $("btnAllowLocGate").addEventListener("click", requestLocation);
      $("btnAllowLocMain").addEventListener("click", requestLocation);
      if (inEmbeddedFrame()) {
        var ehG = $("embedHintGate"), ehM = $("embedHintMain");
        if (ehG) ehG.style.display = "block";
        if (ehM) ehM.style.display = "block";
        var obG = $("btnOpenBrowserGate"), obM = $("btnOpenBrowserMain");
        if (obG) obG.style.display = "flex";
        if (obM) obM.style.display = "flex";
      }
      setLocUI();

      /* ================= Gate ================= */
      var selectedServices = new Set();
      var selectedDuration = DURATIONS[1].ms; // 1h padrão

      SERVICES.forEach(function (svc) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", "false");
        b.innerHTML = '<span class="dot" style="background:' + svc.color + '"></span>' + esc(svc.label);
        b.addEventListener("click", function () {
          if (selectedServices.has(svc.id)) { selectedServices.delete(svc.id); b.setAttribute("aria-pressed", "false"); }
          else { selectedServices.add(svc.id); b.setAttribute("aria-pressed", "true"); }
        });
        $("serviceChips").appendChild(b);
      });
      DURATIONS.forEach(function (d) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "chip" + (d.ms === selectedDuration ? " sel" : "");
        b.textContent = d.label;
        b.addEventListener("click", function () {
          selectedDuration = d.ms;
          Array.prototype.forEach.call($("durationChips").children, function (c) { c.classList.remove("sel"); });
          b.classList.add("sel");
        });
        $("durationChips").appendChild(b);
      });

      $("plateInput").addEventListener("input", function () {
        var el = $("plateInput");
        var v = el.value.toUpperCase();
        if (el.value !== v) el.value = v;
      });

      /* Copiar o código do grupo (botão e o próprio código são clicáveis) */
      var copyResetTimer = null;
      function copyGroupCode() {
        function done() {
          var b = $("btnCopyCode");
          if (b) {
            b.textContent = "✓ Copiado!";
            b.classList.add("copied");
            clearTimeout(copyResetTimer);
            copyResetTimer = setTimeout(function () { b.textContent = "📋 Copiar"; b.classList.remove("copied"); }, 2200);
          }
          toast("Código " + enteredCode + " copiado!");
        }
        function fallbackCopy() {
          var ta = document.createElement("textarea");
          ta.value = enteredCode;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { ta.setSelectionRange(0, ta.value.length); } catch (e) {}
          var ok = false;
          try { ok = document.execCommand("copy"); } catch (e) {}
          document.body.removeChild(ta);
          if (ok) done();
          else toast("Código do grupo: " + enteredCode);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(enteredCode).then(done, fallbackCopy);
        } else {
          fallbackCopy();
        }
      }
      $("btnCopyCode").addEventListener("click", copyGroupCode);
      $("codeTextBtn").addEventListener("click", copyGroupCode);

      /* ================= Sessão de 7 dias (salva neste aparelho) ================= */
      function fmtDateTime(ts) {
        var d = new Date(ts);
        return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + " às " + fmtClock(ts);
      }
      function sessionRemainingText() {
        if (!sessionExpiresAt) return "";
        var ms = sessionExpiresAt - Date.now();
        if (ms <= 0) return "expirada";
        var days = Math.floor(ms / (24 * 60 * 60 * 1000));
        var hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
        if (days >= 1) return "faltam " + days + (days === 1 ? " dia" : " dias");
        if (hours >= 1) return "faltam " + hours + "h";
        var mins = Math.max(1, Math.floor(ms / 60000));
        return "faltam " + mins + " min";
      }
      function updateSessionUI() {
        var el = $("settingsSession");
        if (!el) return;
        if (!sessionExpiresAt) { el.textContent = "—"; return; }
        if (!sessionPersisted) { el.textContent = "Não salvou — este navegador não permitiu gravar"; return; }
        el.textContent = "Logado até " + fmtDateTime(sessionExpiresAt) + " (" + sessionRemainingText() + ")";
      }
      function saveSession() {
        try {
          localStorage.setItem(SESSION_KEY, JSON.stringify({
            v: 1,
            code: enteredCode,
            id: myId,
            name: me.name,
            car: me.car,
            carColor: me.carColor,
            plate: me.plate,
            services: me.services,
            durationMs: selectedDuration,
            expiresAt: sessionExpiresAt
          }));
          sessionPersisted = true;
          return true;
        } catch (e) {
          /* Navegador/janela que não permite gravar (ex.: janela dentro de
             outro aplicativo): a sessão só dura enquanto a página estiver
             aberta, e a tela avisa isso nas configurações. */
          sessionPersisted = false;
          return false;
        }
      }
      function readSavedSession() {
        try {
          var raw = localStorage.getItem(SESSION_KEY);
          if (!raw) return null;
          var s = JSON.parse(raw);
          if (!s || !s.name || !s.car || !s.carColor || !s.plate) return null;
          if (!Array.isArray(s.services) || !s.services.length) return null;
          if (typeof s.expiresAt !== "number") return null;
          return s;
        } catch (e) { return null; }
      }
      function clearSavedSession() {
        sessionExpiresAt = 0;
        sessionPersisted = false;
        try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
      }
      function syncDurationChips() {
        Array.prototype.forEach.call($("durationChips").children, function (c, i) {
          c.classList.toggle("sel", !!(DURATIONS[i] && DURATIONS[i].ms === selectedDuration));
        });
      }
      function prefillGate(s) {
        $("codeInput").value = s.code || "";
        $("nameInput").value = s.name || "";
        $("carInput").value = s.car || "";
        $("carColorInput").value = s.carColor || "";
        $("plateInput").value = s.plate || "";
        selectedServices.clear();
        (s.services || []).forEach(function (id) { selectedServices.add(id); });
        Array.prototype.forEach.call($("serviceChips").children, function (c, i) {
          c.setAttribute("aria-pressed", selectedServices.has(SERVICES[i].id) ? "true" : "false");
        });
        if (typeof s.durationMs === "number") { selectedDuration = s.durationMs; syncDurationChips(); }
      }
      function enterGroup(name, car, carColor, plate, servicesArr, restoredExpiresAt) {
        me.name = name;
        me.car = car;
        me.carColor = carColor;
        me.plate = plate;
        me.services = servicesArr.slice();
        /* Troca de grupo: limpa tudo que era do grupo anterior (motoristas,
           rotas, conversas, alertas e admins promovidos daquele grupo). */
        drivers.clear(); trails.clear(); dmThreads.clear(); dmUnread.clear();
        knownPanicIds.clear(); dismissedPanics.clear(); panicAlertId = null;
        promotedAdminNames.clear(); groupInfo = null; selectedDriverId = null;
        trailSyncPending = true; ownTrailHighWater = 0;
        migrateLegacyKeys();
        restoreMyTrail();
        me.isAdmin = isMainGroupCode(enteredCode)
          ? isAdminName(name)
          : (isCreatorOfCurrent() || promotedAdminNames.has(normName(name)));
        entered = true;
        enteredAt = Date.now();
        ensureAudio();
        if (restoredExpiresAt) {
          sessionExpiresAt = restoredExpiresAt;
          sessionPersisted = true;
        } else {
          sessionExpiresAt = Date.now() + SESSION_MS;
          saveSession();
        }
        $("screen-gate").classList.add("hidden");
        $("screen-main").classList.remove("hidden");
        $("meLine").textContent = meLineText();
        $("codeTextBtn").textContent = enteredCode || "••••••";
        $("groupNameTitle").textContent = currentGroupName();
        $("settingsGroupName").textContent = currentGroupName();
        $("settingsCar").textContent = me.car || "—";
        $("settingsCarColor").textContent = me.carColor || "—";
        $("settingsPlate").textContent = me.plate || "—";
        if (isMainGroupCode(enteredCode)) {
          $("adminRowMain").classList.remove("hidden");
          $("adminRowSecond").classList.remove("hidden");
          $("settingsAdmin").textContent = "Hengel Zembruski";
          $("adminHint").innerHTML = "Você entrou como administrador. Só administradores podem encerrar alertas dos colegas, remover motoristas e limpar os alertas do grupo. Pra dar os mesmos poderes ao Leonardo Fernandes, toque em <strong>“Promover a administrador”</strong> na ficha dele na lista de motoristas.";
          $("btnLeave").textContent = "Sair do grupo e apagar meus dados deste aparelho";
        } else {
          $("adminRowMain").classList.remove("hidden");
          $("adminRowSecond").classList.add("hidden");
          $("settingsAdmin").textContent = isCreatorOfCurrent() ? "Você (criador do grupo)" : "Criador do grupo";
          $("adminHint").innerHTML = "Você é o administrador deste grupo: pode encerrar alertas, remover alguém e promover outro familiar a administrador tocando em <strong>“Promover a administrador”</strong> na ficha dele.";
          $("btnLeave").textContent = myGroups.length > 1 ? "Sair deste grupo" : "Sair do grupo e apagar meus dados deste aparelho";
        }
        if (me.isAdmin) $("adminTools").classList.remove("hidden");
        else $("adminTools").classList.add("hidden");
        renderMyGroupsUI();
        updateSessionUI();
        window.scrollTo(0, 0);
        connectMqtt();
        startSharing();
        renderAll(true);
        if (restoredExpiresAt) {
          toast("Bem-vindo de volta, " + me.name.split(" ")[0] + "! Você entrou direto — sua sessão vale até " + fmtDateTime(sessionExpiresAt) + ".");
        } else if (!sessionPersisted) {
          toast("Você entrou! Mas este navegador não permitiu salvar sua sessão de 7 dias — abrindo pelo Chrome/Safari, ela salva.");
        }
      }

      function meLineText() {
        var base = me.name + " · " + me.services.map(function (id) { return svcById(id).label; }).join(" + ");
        if (me.car) base += " · " + me.car + (me.carColor ? " " + me.carColor : "");
        if (me.plate) base += " · " + me.plate;
        if (me.isAdmin) base += " · Administrador";
        return base;
      }

      $("gateForm").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var err = $("gateError");
        function fail(msg) { err.textContent = msg; err.classList.add("show"); }
        err.classList.remove("show");
        var code = $("codeInput").value.trim().toUpperCase();
        var name = $("nameInput").value.trim();
        var car = $("carInput").value.trim().replace(/\s+/g, " ");
        var carColor = $("carColorInput").value.trim().replace(/\s+/g, " ");
        var plate = $("plateInput").value.trim().toUpperCase().replace(/\s+/g, " ");
        /* Valida os dados do perfil e entra no grupo já escolhido. */
        function proceed() {
          if (!name) { fail("Digite seu nome pra o grupo saber quem é você."); return; }
          if (!car) { fail("Informe o modelo do seu carro (ex.: Prisma, Voyage, Onix). Sem o carro, você não entra no grupo."); $("carInput").focus(); return; }
          if (!carColor) { fail("Informe a cor do seu carro (ex.: prata, branco, preto). Sem a cor, você não entra no grupo."); $("carColorInput").focus(); return; }
          if (!plate) { fail("Informe a placa do seu carro. Sem a placa, você não entra no grupo."); $("plateInput").focus(); return; }
          if (selectedServices.size === 0) { fail("Marque pelo menos um serviço que você está fazendo."); return; }
          enterGroup(name, car, carColor, plate, Array.from(selectedServices), 0);
        }
        if (codeMatches(code)) {
          /* Grupo principal Os Imparáveis: código conferido pelo hash. */
          setGroupCode(code);
          addGroup({ code: code, name: MAIN_GROUP_NAME, mine: false, creatorId: "" });
          proceed();
          return;
        }
        var known = findGroup(code);
        if (known) { setGroupCode(code); proceed(); return; }
        if (/^[A-Z0-9]{6}$/.test(code)) {
          /* Código de um grupo criado por outra pessoa (ex.: família):
             procura o grupo no servidor antes de entrar. */
          var btn = $("enterBtn");
          btn.disabled = true;
          btn.textContent = "Procurando o grupo…";
          probeGroup(code, function (ok, info) {
            btn.disabled = false;
            btn.textContent = "Entrar e compartilhar localização";
            if (!ok) { fail("Código não encontrado. Confira o código com quem criou o grupo e tente de novo."); return; }
            addGroup({ code: code, name: (info && info.name) || ("Grupo " + code), mine: false, creatorId: (info && info.creator) || "" });
            setGroupCode(code);
            proceed();
          });
          return;
        }
        fail("Código do grupo incorreto. Confira o código com o grupo e tente de novo.");
      });

      /* ================= Criar / trocar / excluir grupo ================= */
      function profileFromGate() {
        return {
          name: $("nameInput").value.trim(),
          car: $("carInput").value.trim().replace(/\s+/g, " "),
          carColor: $("carColorInput").value.trim().replace(/\s+/g, " "),
          plate: $("plateInput").value.trim().toUpperCase().replace(/\s+/g, " "),
          services: Array.from(selectedServices)
        };
      }
      function syncCreateCard() {
        var mine = createdGroup();
        $("createGroupForm").classList.toggle("hidden", !!mine);
        $("createGroupDone").classList.toggle("hidden", !mine);
        if (mine) {
          $("createGroupDoneText").innerHTML = "Você já criou o grupo <strong>" + esc(mine.name) + "</strong> (código <strong>" + esc(mine.code) + "</strong>) neste aparelho. Limite: 1 grupo criado por pessoa — pra criar outro, exclua o atual.";
        }
      }
      function createMyGroup() {
        var errEl = $("createGroupError");
        function fail(m) { errEl.textContent = m; errEl.classList.add("show"); }
        errEl.classList.remove("show");
        if (createdGroup()) { fail("Você já tem um grupo criado neste aparelho. Exclua o atual pra criar outro."); return; }
        var gname = $("newGroupNameInput").value.trim().replace(/\s+/g, " ");
        if (!gname) { fail("Dê um nome pro grupo (ex.: Família Zembruski)."); $("newGroupNameInput").focus(); return; }
        var p = profileFromGate();
        if (!p.name) { fail("Preencha seu nome no formulário acima primeiro."); $("nameInput").focus(); return; }
        if (!p.car) { fail("Preencha o modelo do seu carro no formulário acima primeiro."); $("carInput").focus(); return; }
        if (!p.carColor) { fail("Preencha a cor do seu carro no formulário acima primeiro."); $("carColorInput").focus(); return; }
        if (!p.plate) { fail("Preencha a placa do seu carro no formulário acima primeiro."); $("plateInput").focus(); return; }
        if (!p.services.length) { fail("Marque pelo menos um serviço no formulário acima primeiro."); return; }
        var code = genGroupCode();
        var g = { code: code, name: gname, mine: true, creatorId: myId };
        addGroup(g);
        setGroupCode(code);
        enterGroup(p.name, p.car, p.carColor, p.plate, p.services, 0);
        showCreatedCode(g);
        syncCreateCard();
        toast("Grupo “" + gname + "” criado! Compartilhe o código com a família.");
      }
      function waShareText(g) {
        return "Entra no meu grupo " + g.name + " no Localizador Os Imparáveis! Abre o link https://localizador-imparaveis.vercel.app e digita o código " + g.code + " — aí a gente se vê no mapa ao vivo. 📍";
      }
      function fillCreatedCode(g) {
        $("createdCodeBig").textContent = g.code;
        $("createdCodeName").textContent = g.name + " · você é o administrador";
        $("btnShareCreatedWa").href = "https://wa.me/?text=" + encodeURIComponent(waShareText(g));
      }
      function showCreatedCode(g) {
        fillCreatedCode(g);
        $("createdCodeBox").classList.remove("hidden");
        var box = $("createdCodeBox");
        if (box.scrollIntoView) box.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      function copyCreatedCode() {
        var g = createdGroup();
        if (!g) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(g.code).then(function () { toast("Código " + g.code + " copiado!"); }, function () { toast("Código do grupo: " + g.code); });
        } else toast("Código do grupo: " + g.code);
      }
      function deleteCreatedGroup() {
        var g = createdGroup();
        if (!g) return;
        if (!window.confirm("Excluir o grupo “" + g.name + "” (" + g.code + ")? A família não vai mais conseguir entrar com esse código. Você pode criar outro depois.")) return;
        var wasCurrent = enteredCode === g.code;
        if (wasCurrent && client && connected) clearRetained(topicInfo());
        removeGroup(g.code);
        $("createdCodeBox").classList.add("hidden");
        syncCreateCard();
        renderMyGroupsUI();
        if (!wasCurrent) { toast("Grupo excluído. Você já pode criar outro."); return; }
        /* Saí do grupo excluído: volta pro grupo principal se participo dele,
           senão sai de tudo e apaga a sessão. */
        var main = null;
        for (var i = 0; i < myGroups.length; i++) if (isMainGroupCode(myGroups[i].code)) { main = myGroups[i]; break; }
        if (main && me.name && me.car) {
          switchGroup(main.code);
          toast("Grupo excluído. Você voltou para Os Imparáveis.");
        } else {
          leaveGroup();
          toast("Grupo excluído.");
        }
      }
      function switchGroup(code) {
        if (!findGroup(code) && !codeMatches(code)) return;
        if (enteredCode === code && entered) return;
        if (entered) {
          stopSharing(true);
          try { if (client) client.end(true); } catch (e) {}
          client = null; connected = false;
        }
        setGroupCode(code);
        saveSession(); /* a sessão passa a apontar pro grupo atual */
        enterGroup(me.name, me.car, me.carColor, me.plate, me.services.slice(), sessionExpiresAt || 0);
      }
      function renderMyGroupsUI() {
        var list = $("myGroupsList");
        if (!list) return;
        var mine = createdGroup();
        $("createLimitNote").style.display = mine ? "block" : "none";
        var html = "";
        if (!myGroups.length) {
          html = '<p class="hint">Você só participa do grupo Os Imparáveis.</p>';
        } else {
          myGroups.forEach(function (g) {
            var cur = g.code === enteredCode;
            html += '<div class="group-row"><div class="gname"><b>' + esc(g.name) + '</b><span>código ' + esc(g.code) +
              (g.mine ? ' · <span class="badge-mine">criado por você</span>' : '') +
              (cur ? ' · <span class="badge-cur">atual</span>' : '') + '</span></div>';
            if (!cur) html += '<button type="button" class="btn btn-mini" data-switch="' + esc(g.code) + '">Trocar</button>';
            html += '</div>';
          });
        }
        list.innerHTML = html;
        Array.prototype.forEach.call(list.querySelectorAll("[data-switch]"), function (b) {
          b.addEventListener("click", function () { switchGroup(b.getAttribute("data-switch")); });
        });
        var showCode = !!(mine && mine.code === enteredCode);
        $("createdCodeBox").classList.toggle("hidden", !showCode);
        if (showCode) fillCreatedCode(mine);
      }
      /* Volta pra tela de entrada sem apagar a sessão, pra criar o grupo. */
      function goToGateKeepSession() {
        if (entered) {
          stopSharing(true);
          entered = false;
          try { if (client) client.end(true); } catch (e) {}
          client = null; connected = false;
          drivers.clear(); trails.clear(); dmThreads.clear(); dmUnread.clear();
          if (mapHandle) { try { mapHandle.destroy(); } catch (e) {} mapHandle = null; mapSig = ""; }
          $("driverDetail").classList.add("hidden");
          $("panicOverlay").classList.add("hidden");
          stopSiren();
        }
        prefillGate({ code: enteredCode, name: me.name, car: me.car, carColor: me.carColor, plate: me.plate, services: me.services, durationMs: selectedDuration });
        syncCreateCard();
        $("screen-main").classList.add("hidden");
        $("screen-gate").classList.remove("hidden");
        window.scrollTo(0, 0);
        var cc = $("createGroupCard");
        if (cc && cc.scrollIntoView) cc.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      $("btnCreateGroup").addEventListener("click", createMyGroup);
      $("btnCopyCreatedCode").addEventListener("click", copyCreatedCode);
      $("btnDeleteCreated").addEventListener("click", deleteCreatedGroup);
      $("btnDeleteCreatedGate").addEventListener("click", deleteCreatedGroup);
      $("btnCreateFromMain").addEventListener("click", goToGateKeepSession);

      /* ================= MQTT ================= */
      function topicPos(id) { return TOPIC_BASE + "drivers/" + id + "/pos"; }
      function topicPanic(id) { return TOPIC_BASE + "drivers/" + id + "/panic"; }
      function topicTrail(id) { return TOPIC_BASE + "drivers/" + id + "/trail"; }
      function topicDm(id) { return TOPIC_BASE + "dm/" + id; }
      function topicAudio(id) { return TOPIC_BASE + "drivers/" + id + "/audio"; } /* só pra limpar áudios antigos ao remover */
      function topicControl() { return TOPIC_BASE + "control"; }

      function setConn(state, text) {
        var pill = $("connPill");
        pill.classList.remove("on", "warn");
        if (state === "on") pill.classList.add("on");
        if (state === "warn") pill.classList.add("warn");
        $("connText").textContent = text;
      }

      /* Procura um grupo criado pelo código digitado: conecta no servidor e
         espera a ficha do grupo (mensagem guardada). Se não chegar nada em
         8 segundos, o código não existe ou foi digitado errado. */
      function probeGroup(code, cb) {
        probing = true;
        probeCb = cb;
        groupInfo = null;
        setGroupCode(code);
        connectMqtt();
        clearTimeout(probeTimer);
        probeTimer = setTimeout(function () { if (probing) finishProbe(false); }, 8000);
      }
      function finishProbe(ok) {
        if (!probing) return;
        probing = false;
        clearTimeout(probeTimer);
        var cb = probeCb; probeCb = null;
        try { if (client) client.end(true); } catch (e) {}
        client = null; connected = false;
        var info = ok ? groupInfo : null;
        if (cb) cb(ok, info);
      }

      function connectMqtt() {
        if (typeof mqtt === "undefined") {
          setConn("warn", "Sem conexão com o servidor");
          toast("Não foi possível carregar a conexão ao vivo. Verifique sua internet e recarregue a página.");
          return;
        }
        var broker = BROKERS[brokerIdx];
        setConn("warn", "Conectando…");
        try { if (client) { client.end(true); } } catch (e) {}
        client = mqtt.connect(broker.url, {
          clientId: "imparaveis-" + myId + "-" + Math.random().toString(36).slice(2, 6),
          reconnectPeriod: 3000,
          connectTimeout: 10000,
          /* keepalive bem folgado: com o app minimizado, o navegador congela
             os temporizadores e o ping da conexão não sai. Com 30s, o
             servidor derrubava a conexão em ~45s de segundo plano e o
             motorista sumia do mapa (era o "recarrega tudo" ao voltar).
             Com 240s, o servidor só desiste depois de ~6 minutos sem
             nenhum sinal — tempo de sobra pra minimizar e voltar. */
          keepalive: 240,
          will: { topic: topicPos(myId), payload: "", qos: 1, retain: true }
        });
        client.on("connect", function () {
          connected = true; connectAttempts = 0;
          mqttConnectedAt = Date.now();
          trailSyncPending = true; /* esperar a rota guardada chegar antes de publicar a minha */
          setConn("on", "Conectado · ao vivo");
          if (probing) {
            client.subscribe([topicInfo()], { qos: 1 });
            return;
          }
          client.subscribe([TOPIC_BASE + "drivers/+/pos", TOPIC_BASE + "drivers/+/panic", TOPIC_BASE + "drivers/+/trail", topicDm(myId), topicControl(), TOPIC_BASE + "admins", topicInfo()], { qos: 1 }, function () {
            publishGroupInfo();
            if (sharing) publishPos();
          });
        });
        client.on("reconnect", function () { setConn("warn", "Reconectando…"); });
        client.on("offline", function () { connected = false; setConn("warn", "Sem sinal · tentando de novo"); });
        client.on("close", function () { connected = false; });
        client.on("error", function () {
          connectAttempts++;
          if (!connected && connectAttempts >= 2 && brokerIdx < BROKERS.length - 1) {
            brokerIdx++;
            connectAttempts = 0;
            setConn("warn", "Trocando de servidor…");
            connectMqtt();
          }
        });
        client.on("message", onMessage);
      }

      function pub(topic, payload, retain) {
        if (!client || !connected) return false;
        try {
          client.publish(topic, payload, { qos: 1, retain: !!retain }, function (err) {
            if (err) toast("Falha ao enviar. Verifique a conexão.");
          });
          return true;
        } catch (e) { return false; }
      }
      function clearRetained(topic) { pub(topic, "", true); }

      function publishAdmins() {
        pub(TOPIC_BASE + "admins", JSON.stringify({ names: Array.from(promotedAdminNames), ts: Date.now() }), true);
      }
      function updateAdminUI() {
        var wasAdmin = me.isAdmin;
        me.isAdmin = isMainGroupCode(enteredCode)
          ? (isAdminName(me.name) || promotedAdminNames.has(normName(me.name)))
          : (isCreatorOfCurrent() || promotedAdminNames.has(normName(me.name)));
        $("adminTools").classList.toggle("hidden", !me.isAdmin);
        if (entered) {
          $("meLine").textContent = meLineText();
        }
        if (me.isAdmin && !wasAdmin && entered) toast("Você agora é administrador do grupo!");
      }

      function onMessage(topic, payloadBuf) {
        var payload = payloadBuf ? payloadBuf.toString() : "";
        if (topic === topicInfo()) {
          if (payload) {
            try {
              var gi = JSON.parse(payload);
              if (gi && gi.code === enteredCode) {
                groupInfo = gi;
                var g0 = findGroup(enteredCode);
                if (g0 && gi.name && g0.name !== gi.name) { g0.name = gi.name; saveGroups(); }
                if (entered) { $("groupNameTitle").textContent = currentGroupName(); $("settingsGroupName").textContent = currentGroupName(); }
              }
            } catch (e) {}
          }
          if (probing) finishProbe(true);
          return;
        }
        if (topic === TOPIC_BASE + "admins") {
          promotedAdminNames.clear();
          if (payload) {
            try {
              var adm = JSON.parse(payload);
              (adm.names || []).forEach(function (n) { promotedAdminNames.add(normName(n)); });
            } catch (e) {}
          }
          updateAdminUI();
          renderAll(false);
          return;
        }
        if (topic === topicControl()) {
          if (!payload) return;
          try {
            var ctl = JSON.parse(payload);
            if (ctl.type === "kick" && ctl.id === myId && entered) {
              stopSharing(true);
              toast("Você foi removido do grupo pelo administrador.");
              leaveGroup();
            }
          } catch (e) {}
          return;
        }
        var dmMatch = topic.match(/dm\/([^/]+)$/);
        if (dmMatch) {
          if (dmMatch[1] !== myId || !payload) return;
          var dm; try { dm = JSON.parse(payload); } catch (e) { return; }
          if (!dm || !dm.text || dm.fromId === myId) return;
          handleIncomingDm(dm);
          return;
        }
        var m = topic.match(/drivers\/([^/]+)\/(pos|panic|trail)$/);
        if (!m) return;
        var id = m[1], kind = m[2];
        if (kind === "pos") {
          if (!payload) { drivers.delete(id); knownPanicIds.delete(id); renderAll(true); return; }
          var p; try { p = JSON.parse(payload); } catch (e) { return; }
          if (typeof p.lat !== "number" || typeof p.lng !== "number") return;
          var isNewDriver = id !== myId && !drivers.has(id);
          var d = drivers.get(id) || { id: id };
          d.name = p.name || d.name || "Motorista";
          if (p.car) d.car = p.car;
          if (p.carColor) d.carColor = p.carColor;
          if (p.plate) d.plate = p.plate;
          d.services = Array.isArray(p.services) ? p.services : (d.services || []);
          d.lat = p.lat; d.lng = p.lng; d.ts = p.ts || Date.now();
          d.until = p.until || 0;
          drivers.set(id, d);
          addTrailPoint(id, p.lat, p.lng, d.ts);
          renderAll(false);
          if (isNewDriver) maybeJoinPopup(d);
        } else if (kind === "panic") {
          var dr = drivers.get(id) || { id: id, name: "Motorista", services: [] };
          if (!payload) {
            dr.panic = null; drivers.set(id, dr);
            if (knownPanicIds.has(id)) knownPanicIds.delete(id);
            renderAll(true); return;
          }
          var pk; try { pk = JSON.parse(payload); } catch (e) { return; }
          var isNew = !dr.panic;
          dr.panic = pk; if (pk.name) dr.name = pk.name;
          if (pk.car) dr.car = pk.car;
          if (pk.carColor) dr.carColor = pk.carColor;
          if (pk.plate) dr.plate = pk.plate;
          if (typeof pk.lat === "number") { dr.lat = pk.lat; dr.lng = pk.lng; }
          drivers.set(id, dr);
          if (isNew && id !== myId) {
            knownPanicIds.add(id);
            if (navigator.vibrate) { try { navigator.vibrate([220, 90, 220, 90, 450]); } catch (e) {} }
          }
          renderAll(true);
        } else if (kind === "trail") {
          if (!payload) { trails.delete(id); if (selectedDriverId === id) refreshDetailStats(); return; }
          var tr; try { tr = JSON.parse(payload); } catch (e) { return; }
          if (tr && Array.isArray(tr.points)) {
            mergeTrail(id, tr.points);
            if (id === myId) trailSyncPending = false;
            if (selectedDriverId === id) { refreshDetailStats(); maybeBuildMap(false); }
          }
        }
      }

      /* ================= Sharing ================= */
      /* Liga (ou religa) a vigia do GPS. Usada ao começar a compartilhar e
         ao voltar do segundo plano: navegador de celular pode matar a vigia
         em silêncio enquanto o app está minimizado, e sem religar a posição
         congela até a pessoa recarregar a página na mão. Com quiet=true
         (retorno do segundo plano), erro de GPS não vira aviso na tela. */
      function startGeoWatch(quiet) {
        if (!navigator.geolocation) {
          locState = "unsupported";
          setLocUI();
          if (!quiet) toast("Este aparelho não oferece localização pelo navegador.");
          return;
        }
        if (geoWatchId !== null) { navigator.geolocation.clearWatch(geoWatchId); geoWatchId = null; }
        /* Pedido de posição: se o navegador puder perguntar, ele pergunta.
           Se responder "bloqueado" na hora, sem pergunta, onGeoError explica
           o motivo provável (negação antiga guardada ou janela de outro app). */
        var reqAt = Date.now();
        navigator.geolocation.getCurrentPosition(function (pos) {
          onGeoSuccess(pos);
        }, function (err) {
          if (quiet) {
            if (err && err.code === 1) { locState = "denied"; setLocUI(); updateShareStatus(); }
          } else {
            onGeoError(err, reqAt);
          }
        }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        geoWatchId = navigator.geolocation.watchPosition(function (pos) {
          if (locState !== "granted") { locState = "granted"; setLocUI(); }
          myPos = { lat: pos.coords.latitude, lng: pos.coords.longitude, ts: Date.now() };
          upsertSelf();
          publishPos();
        }, function (err) {
          if (err && err.code === 1) {
            locState = "denied";
            setLocUI();
            updateShareStatus();
          }
        }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 });
      }

      function startSharing() {
        sharing = true;
        /* Continua de onde parou: se já tinha um compartilhamento salvo
           hoje (a aba foi descartada em segundo plano e a página
           recarregou), reaproveita o horário de término em vez de
           recomeçar do zero. Só começa uma janela nova quando não há
           nada salvo ou a anterior já venceu. */
        var saved = readSavedShare();
        shareUntil = saved ? saved.until : (selectedDuration > 0 ? Date.now() + selectedDuration : 0);
        saveShareState();
        $("btnShareAgain").classList.add("hidden");
        $("btnStop").classList.remove("hidden");
        startGeoWatch(false);
        requestWakeLock();
        updateShareStatus();
        setLocUI();
      }

      function upsertSelf() {
        if (!myPos) return;
        var d = drivers.get(myId) || { id: myId };
        d.name = me.name; d.services = me.services; d.car = me.car; d.carColor = me.carColor; d.plate = me.plate;
        d.lat = myPos.lat; d.lng = myPos.lng; d.ts = myPos.ts;
        d.until = shareUntil;
        drivers.set(myId, d);
        addTrailPoint(myId, myPos.lat, myPos.lng, myPos.ts);
        renderAll(false);
      }

      function publishPos() {
        if (!sharing || !myPos) return;
        pub(topicPos(myId), JSON.stringify({
          id: myId, name: me.name, services: me.services, car: me.car, carColor: me.carColor, plate: me.plate,
          lat: myPos.lat, lng: myPos.lng, ts: Date.now(), until: shareUntil
        }), true);
      }

      function stopSharing(silent) {
        if (!sharing && !silent) { /* still allow clearing */ }
        maybePublishTrail(true); /* guarda a rota final de hoje antes de sair do mapa */
        clearShareState();
        saveMyTrail(true);
        sharing = false;
        if (geoWatchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(geoWatchId); geoWatchId = null; }
        if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
        clearRetained(topicPos(myId));
        clearRetained(topicPanic(myId));
        var d = drivers.get(myId);
        if (d) { d.panic = null; }
        myPos = null;
        drivers.delete(myId);
        panicArmed = false;
        updatePanicBtn();
        updateShareStatus();
        setLocUI();
        $("btnStop").classList.add("hidden");
        $("btnShareAgain").classList.remove("hidden");
        renderAll(true);
        if (!silent) toast("Compartilhamento encerrado. Você saiu do mapa do grupo.");
      }

      function requestWakeLock() {
        if ("wakeLock" in navigator) {
          navigator.wakeLock.request("screen").then(function (wl) { wakeLock = wl; }).catch(function () {});
        }
      }
      /* ============ Voltar do segundo plano sem "recarregar" ============
         Minimizar NÃO fecha o app: quando a pessoa volta, a página retoma
         de onde parou, sem precisar recarregar nada. Ao voltar pra tela:
         1) se a conexão caiu enquanto o navegador congelava os
            temporizadores, manda reconectar na hora (não espera o
            temporizador de reconexão);
         2) religa a vigia do GPS se ficou um tempo fora ou se a posição
            ficou velha — o navegador pode ter matado a vigia em silêncio;
         3) republica a posição e a rota pro grupo e pede a tela acesa
            de novo (o wake lock se perde ao minimizar). */
      var hiddenAt = 0;
      function resumeApp(restored) {
        if (!entered) return;
        var awayMs = hiddenAt ? Date.now() - hiddenAt : 0;
        hiddenAt = 0;
        if (!client) { connectMqtt(); }
        else if (!connected) { try { client.reconnect(); } catch (e) { connectMqtt(); } }
        if (sharing) {
          requestWakeLock();
          var posStale = !myPos || (Date.now() - myPos.ts > 60000);
          if (restored || awayMs > 20000 || posStale) startGeoWatch(true);
          publishPos();
          maybePublishTrail(false);
          updateShareStatus();
          setLocUI();
        }
      }
      /* Minimizar NÃO pausa nada: a vigia do GPS continua ligada, o
         compartilhamento continua ativo e a rota e o tempo são gravados
         no aparelho na hora, pra nada se perder se o navegador descartar
         a aba. Só param de marcar quem aperta Sair ou fecha o navegador. */
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") { hiddenAt = Date.now(); saveMyTrail(true); saveShareState(); return; }
        if (document.visibilityState === "visible") resumeApp(false);
      });
      window.addEventListener("pagehide", function () { saveMyTrail(true); saveShareState(); });
      /* Página restaurada da memória do navegador (volta instantânea, sem
         baixar nada de novo): as conexões podem ter morrido enquanto ela
         estava guardada — retoma do mesmo jeito. */
      window.addEventListener("pageshow", function (ev) { if (ev.persisted) resumeApp(true); });
      window.addEventListener("focus", function () {
        if (document.visibilityState === "visible") resumeApp(false);
      });

      function updateShareStatus() {
        var pulse = $("sharePulse"), txt = $("shareText");
        if (sharing) {
          pulse.classList.remove("off");
          if (!myPos) {
            txt.innerHTML = "Procurando seu GPS…<br /><small>Permita a localização e aguarde alguns segundos.</small>";
          } else if (shareUntil > 0) {
            txt.innerHTML = "Você está compartilhando · termina às " + fmtClock(shareUntil) + "<br /><small>Restam " + fmtDur(shareUntil - Date.now()) + " · posição enviada a cada 5 segundos.</small>";
          } else {
            txt.innerHTML = "Você está compartilhando · até você encerrar<br /><small>Posição enviada a cada 5 segundos pro grupo.</small>";
          }
        } else {
          pulse.classList.add("off");
          txt.innerHTML = "Você não está compartilhando agora.<br /><small>Você some do mapa até compartilhar de novo.</small>";
        }
      }

      /* publish loop + expiry + clocks */
      setInterval(function () { if (sharing) { publishPos(); maybePublishTrail(false); saveMyTrail(false); } }, 5000);
      setInterval(function () {
        if (entered && sessionExpiresAt && Date.now() >= sessionExpiresAt) {
          leaveGroup();
          toast("Sua sessão de 7 dias acabou. Entre de novo pra continuar no grupo.");
          return;
        }
        if (sharing && shareUntil > 0 && Date.now() >= shareUntil) {
          stopSharing(true);
          toast("Seu tempo de compartilhamento acabou. Você saiu do mapa.");
          return;
        }
        if (entered) updateSessionUI();
        if (sharing) { updateShareStatus(); setLocUI(); }
        sweepStale();
        renderTimes();
      }, 15000);

      function sweepStale() {
        var now = Date.now(), changed = false;
        drivers.forEach(function (d, id) {
          if (id === myId) return;
          if ((d.until && d.until < now) || (d.ts && now - d.ts > STALE_MS)) { drivers.delete(id); changed = true; }
        });
        if (changed) renderAll(true);
      }

      /* ================= Panic ================= */
      var panicArmed = false, panicArmTimer = null;
      function myPanic() { var d = drivers.get(myId); return d && d.panic ? d.panic : null; }

      function updatePanicBtn() {
        var btn = $("panicBtn"), title = $("panicBtnTitle"), sub = $("panicBtnSub");
        btn.classList.remove("armed", "active");
        if (myPanic()) {
          btn.classList.add("active");
          title.textContent = "⚠ ALERTA ATIVO";
          sub.textContent = "Toque para encerrar o seu alerta";
        } else if (panicArmed) {
          btn.classList.add("armed");
          title.textContent = "⚠ TOQUE DE NOVO PRA ENVIAR";
          sub.textContent = "O grupo inteiro vai receber seu alerta com sua localização";
        } else {
          title.textContent = "🆘 PÂNICO";
          sub.textContent = "Toque 2 vezes para alertar o grupo inteiro";
        }
      }

      $("panicBtn").addEventListener("click", function () {
        if (myPanic()) {
          clearRetained(topicPanic(myId));
          var d = drivers.get(myId); if (d) d.panic = null;
          if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
          toast("Seu alerta de pânico foi encerrado.");
          updatePanicBtn(); renderAll(true);
          return;
        }
        if (!panicArmed) {
          panicArmed = true; updatePanicBtn();
          if (navigator.vibrate) { try { navigator.vibrate(40); } catch (e) {} }
          clearTimeout(panicArmTimer);
          panicArmTimer = setTimeout(function () { panicArmed = false; updatePanicBtn(); }, 3500);
          return;
        }
        /* second tap -> send */
        panicArmed = false; clearTimeout(panicArmTimer);
        var lat = myPos ? myPos.lat : null, lng = myPos ? myPos.lng : null;
        var payload = { id: myId, name: me.name, services: me.services, car: me.car, carColor: me.carColor, plate: me.plate, lat: lat, lng: lng, ts: Date.now() };
        pub(topicPanic(myId), JSON.stringify(payload), true);
        var d2 = drivers.get(myId) || { id: myId, name: me.name, services: me.services, car: me.car, plate: me.plate };
        d2.panic = payload; drivers.set(myId, d2);
        if (navigator.vibrate) { try { navigator.vibrate([150, 60, 150]); } catch (e) {} }
        playOwnSirenBurst(); /* confirmação sonora de que o alerta saiu */
        toast("ALERTA ENVIADO pro grupo inteiro!");
        updatePanicBtn(); renderAll(true);
      });

      /* ================= Rota do dia e km ================= */
      function sameDay(ts) {
        var d = new Date(ts), n = new Date();
        return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
      }
      function distKm(a, b) {
        var R = 6371, rad = Math.PI / 180;
        var dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
        var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
      }
      function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
      /* Grava minha rota de hoje no aparelho (no máximo 1x a cada 10s, pra
         não pesar). Forçado ao minimizar/fechar e ao encerrar. */
      function saveMyTrail(force) {
        if (!trailDirty && !force) return;
        var now = Date.now();
        if (!force && now < trailSaveAt) return;
        trailSaveAt = now + 10000;
        trailDirty = false;
        try {
          var arr = trailFor(myId);
          if (!arr.length) { try { localStorage.removeItem(trailKey()); } catch (e) {} return; }
          var pts = arr.slice(-800).map(function (p) { return { lat: p.lat, lng: p.lng, ts: p.ts }; });
          localStorage.setItem(trailKey(), JSON.stringify({ id: myId, day: dayKey(now), points: pts }));
        } catch (e) {}
      }
      /* Restaura minha rota de hoje do aparelho (só vale pro mesmo
         motorista e pro mesmo dia). */
      function restoreMyTrail() {
        try {
          var raw = localStorage.getItem(trailKey());
          if (!raw) return;
          var s = JSON.parse(raw);
          if (!s || s.id !== myId || !Array.isArray(s.points)) return;
          if (s.day !== dayKey(Date.now())) { try { localStorage.removeItem(trailKey()); } catch (e) {} return; }
          var pts = s.points.filter(function (p) { return p && typeof p.lat === "number" && typeof p.lng === "number" && typeof p.ts === "number" && sameDay(p.ts); });
          if (pts.length) { trails.set(myId, pts); ownTrailHighWater = Math.max(ownTrailHighWater, pts.length); }
        } catch (e) {}
      }
      /* Guarda até quando vai o compartilhamento atual, pra continuar de
         onde parou em vez de recomeçar do zero. */
      function saveShareState() {
        try { localStorage.setItem(shareKey(), JSON.stringify({ id: myId, until: shareUntil, durationMs: selectedDuration, day: dayKey(Date.now()) })); } catch (e) {}
      }
      function readSavedShare() {
        try {
          var raw = localStorage.getItem(shareKey());
          if (!raw) return null;
          var s = JSON.parse(raw);
          if (!s || s.id !== myId || typeof s.durationMs !== "number" || typeof s.until !== "number") return null;
          if (s.day !== dayKey(Date.now())) return null;
          if (s.durationMs !== selectedDuration) return null;
          if (s.until !== 0 && s.until <= Date.now()) return null;
          return s;
        } catch (e) { return null; }
      }
      function clearShareState() { try { localStorage.removeItem(shareKey()); } catch (e) {} }
      function trailFor(id) { return trails.get(id) || []; }
      function fmtKm(km) { return km.toFixed(1).replace(".", ",") + " km"; }
      function trailStats(id) {
        var arr = trailFor(id);
        var km = 0;
        for (var i = 1; i < arr.length; i++) km += distKm(arr[i - 1], arr[i]);
        return {
          points: arr.length, km: km,
          firstTs: arr.length ? arr[0].ts : 0,
          lastTs: arr.length ? arr[arr.length - 1].ts : 0
        };
      }
      function addTrailPoint(id, lat, lng, ts) {
        if (typeof lat !== "number" || typeof lng !== "number") return;
        ts = ts || Date.now();
        if (!sameDay(ts)) return;
        var arr = trails.get(id);
        if (!arr) { arr = []; trails.set(id, arr); }
        var last = arr[arr.length - 1];
        if (last) {
          /* Ignora tremida do GPS parado: só conta ponto novo se andou
             pelo menos ~15 m ou se já passou 1 minuto. */
          if (distKm(last, { lat: lat, lng: lng }) < 0.015 && (ts - last.ts) < 60000) return;
          if (ts < last.ts) return;
        }
        arr.push({ lat: lat, lng: lng, ts: ts });
        if (id === myId) { ownTrailHighWater = Math.max(ownTrailHighWater, arr.length); trailDirty = true; }
        if (arr.length > 1500) arr.splice(0, arr.length - 1500);
        if (selectedDriverId === id) refreshDetailStats();
      }
      function mergeTrail(id, points) {
        var byTs = {};
        trailFor(id).forEach(function (p) { byTs[p.ts] = p; });
        (points || []).forEach(function (p) {
          if (p && typeof p.lat === "number" && typeof p.lng === "number" && typeof p.ts === "number" && sameDay(p.ts)) {
            byTs[p.ts] = { lat: p.lat, lng: p.lng, ts: p.ts };
          }
        });
        var merged = Object.keys(byTs).map(function (k) { return byTs[k]; });
        merged.sort(function (a, b) { return a.ts - b.ts; });
        if (merged.length > 1500) merged = merged.slice(merged.length - 1500);
        trails.set(id, merged);
        if (id === myId) { ownTrailHighWater = Math.max(ownTrailHighWater, merged.length); trailDirty = true; }
      }
      function maybePublishTrail(force) {
        var arr = trailFor(myId);
        if (!arr.length || !connected) return;
        if (arr.length && !sameDay(arr[0].ts)) ownTrailHighWater = 0; /* virou o dia: a maior rota de ontem não vale mais */
        /* Nunca apagar a rota guardada no servidor publicando uma rota
           menor: ao voltar do segundo plano com a memória vazia, o
           primeiro ponto sozinho não pode apagar a rota do dia. */
        if (arr.length < ownTrailHighWater) return;
        /* Depois de conectar, esperar a rota guardada no servidor chegar
           (ou 10 segundos) antes de publicar, pra não apagar a rota do
           dia com uma cópia menor. */
        if (!force && trailSyncPending && mqttConnectedAt && (Date.now() - mqttConnectedAt < 10000)) return;
        var now = Date.now();
        if (!force && now - lastTrailPub < 25000 && arr.length - lastTrailPubCount < 15) return;
        lastTrailPub = now; lastTrailPubCount = arr.length;
        var pts = arr.map(function (p) {
          return { lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5, ts: p.ts };
        });
        pub(topicTrail(myId), JSON.stringify({ id: myId, name: me.name, points: pts }), true);
      }
      function trailSvg(id) {
        var arr = trailFor(id);
        if (arr.length < 2) {
          return '<p>A rota de hoje ainda está curta demais pra desenhar — conforme o motorista anda com o compartilhamento ligado, o traçado e os km vão aparecendo aqui.</p>';
        }
        var W = 320, H = 150, pad = 16;
        var minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
        arr.forEach(function (p) {
          if (p.lat < minLat) minLat = p.lat; if (p.lat > maxLat) maxLat = p.lat;
          if (p.lng < minLng) minLng = p.lng; if (p.lng > maxLng) maxLng = p.lng;
        });
        var dLat = (maxLat - minLat) || 0.001, dLng = (maxLng - minLng) || 0.001;
        var pts = arr.map(function (p) {
          var x = pad + ((p.lng - minLng) / dLng) * (W - pad * 2);
          var y = H - pad - ((p.lat - minLat) / dLat) * (H - pad * 2);
          return x.toFixed(1) + "," + y.toFixed(1);
        }).join(" ");
        var first = arr[0], last = arr[arr.length - 1];
        var fx = pad + ((first.lng - minLng) / dLng) * (W - pad * 2), fy = H - pad - ((first.lat - minLat) / dLat) * (H - pad * 2);
        var lx = pad + ((last.lng - minLng) / dLng) * (W - pad * 2), ly = H - pad - ((last.lat - minLat) / dLat) * (H - pad * 2);
        return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Desenho da rota de hoje">' +
          '<polyline points="' + pts + '" fill="none" stroke="#f5b301" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
          '<circle cx="' + fx.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="6" fill="#2fbf71" stroke="#fff" stroke-width="2"/>' +
          '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="6" fill="#f5b301" stroke="#fff" stroke-width="2"/>' +
          '<text x="' + fx.toFixed(1) + '" y="' + (fy - 10).toFixed(1) + '" fill="#a7b3cc" font-size="11" font-weight="700" text-anchor="middle">início ' + fmtClock(first.ts) + "</text>" +
          '<text x="' + lx.toFixed(1) + '" y="' + (ly + 20).toFixed(1) + '" fill="#a7b3cc" font-size="11" font-weight="700" text-anchor="middle">agora</text>' +
          "</svg>";
      }
      /* O trailSvg acima ficou só como reserva, pra quando o mapa de
         verdade não carrega neste aparelho. A rota de hoje agora é
         mostrada num mapa interativo com ruas (estilo claro, tipo
         Google Maps), com o trajeto amarelo desenhado por cima. */
      function trailLegendHtml(id) {
        var arr = trailFor(id);
        if (arr.length < 2) return "";
        var st = trailStats(id);
        return '<span><span class="lg-dot" style="background:#2fbf71"></span>Início ' + fmtClock(arr[0].ts) + "</span>" +
          '<span><span class="lg-dot" style="background:#f5b301"></span>Posição atual ' + fmtClock(arr[arr.length - 1].ts) + "</span>" +
          "<span>🛣️ " + fmtKm(st.km) + " hoje</span>";
      }
      function trailSectionHtml(d) {
        var arr = trailFor(d.id);
        if (arr.length < 2) {
          return '<p>A rota de hoje ainda está curta demais pra desenhar — conforme o motorista anda com o compartilhamento ligado, o mapa com as ruas, o traçado e os km vão aparecendo aqui.</p>';
        }
        return '<div id="detailTrailMap" class="trail-map" role="img" aria-label="Mapa com ruas mostrando a rota de hoje"></div>' +
          '<div id="detailTrailFallback" class="hidden"></div>' +
          '<div class="trail-legend" id="detailTrailLegend">' + trailLegendHtml(d.id) + "</div>" +
          '<p class="trail-map-hint">Mapa com <strong>ruas e nomes</strong>, igual ao do Google Maps: dá pra arrastar e dar zoom com dois dedos. A <strong>linha amarela</strong> é o trajeto que ele fez hoje.</p>';
      }
      function trailGoogleMapsUrl(id) {
        var arr = trailFor(id);
        if (arr.length < 2) return null;
        function c(n) { return Math.round(n * 1e6) / 1e6; }
        var first = arr[0], last = arr[arr.length - 1];
        var url = "https://www.google.com/maps/dir/?api=1&origin=" + c(first.lat) + "," + c(first.lng) +
          "&destination=" + c(last.lat) + "," + c(last.lng) + "&travelmode=driving";
        if (arr.length > 2) {
          var mids = [];
          var step = Math.max(1, Math.floor(arr.length / 9));
          for (var i = step; i < arr.length - 1 && mids.length < 8; i += step) mids.push(c(arr[i].lat) + "," + c(arr[i].lng));
          if (mids.length) url += "&waypoints=" + mids.join("|");
        }
        return url;
      }
      function destroyDetailMap() {
        if (detailMapHandle) { try { detailMapHandle.destroy(); } catch (e) {} detailMapHandle = null; }
        detailMapSig = ""; detailMapLastBuild = 0;
      }
      function onDetailMapUnavailable() {
        var el = $("detailTrailMap");
        if (el) el.classList.add("hidden");
        var fb = $("detailTrailFallback");
        if (fb && selectedDriverId) {
          fb.classList.remove("hidden");
          fb.innerHTML = trailSvg(selectedDriverId) + '<p style="margin-top:8px">O mapa com ruas não carregou neste aparelho — o desenho acima é só o traçado, sem as ruas. Toque em <strong>“Abrir a rota no Google Maps”</strong> aqui embaixo pra ver o trajeto sobre as ruas.</p>';
        }
      }
      function mountDetailTrailMap(force) {
        var el = $("detailTrailMap");
        if (!el || !selectedDriverId) return;
        var d = drivers.get(selectedDriverId);
        var arr = trailFor(selectedDriverId);
        if (!d || arr.length < 2) return;
        var sig = selectedDriverId + ":" + arr.length + ":" + arr[arr.length - 1].ts;
        var now = Date.now();
        if (!force && sig === detailMapSig) return;
        if (!force && detailMapHandle && now - detailMapLastBuild < 12000) return;
        detailMapSig = sig; detailMapLastBuild = now;
        if (detailMapHandle) { try { detailMapHandle.destroy(); } catch (e) {} detailMapHandle = null; }
        el.classList.remove("hidden");
        var fb = $("detailTrailFallback");
        if (fb) { fb.classList.add("hidden"); fb.innerHTML = ""; }
        if (!window.MapHelpers || !MapHelpers.mountMap) { onDetailMapUnavailable(); return; }
        var first = arr[0], last = arr[arr.length - 1];
        var places = [{ label: "Início", lat: first.lat, lng: first.lng, _kind: "start" }];
        if (distKm(first, last) > 0.02) places.push({ label: d.name, lat: last.lat, lng: last.lng, _kind: "end" });
        /* Pontos extremos da rota entram como bolinhas só pra o mapa
           enquadrar o trajeto inteiro na tela. */
        var iMinLat = 0, iMaxLat = 0, iMinLng = 0, iMaxLng = 0;
        arr.forEach(function (p, i) {
          if (p.lat < arr[iMinLat].lat) iMinLat = i;
          if (p.lat > arr[iMaxLat].lat) iMaxLat = i;
          if (p.lng < arr[iMinLng].lng) iMinLng = i;
          if (p.lng > arr[iMaxLng].lng) iMaxLng = i;
        });
        [iMinLat, iMaxLat, iMinLng, iMaxLng].forEach(function (i) {
          var p = arr[i];
          var jaTem = places.some(function (pl) { return pl.lat === p.lat && pl.lng === p.lng; });
          if (!jaTem) places.push({ label: d.name, lat: p.lat, lng: p.lng, _kind: "dot" });
        });
        detailMapHandle = MapHelpers.mountMap(el, {
          places: places,
          baseStyle: "light",
          overlays: [{
            id: "trail-detail",
            data: {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: arr.map(function (p) { return [p.lng, p.lat]; })
              }
            },
            layers: [
              { id: "trail-detail-casing", type: "line", source: "trail-detail", paint: { "line-color": "#14213d", "line-width": 8, "line-opacity": 0.9 } },
              { id: "trail-detail-line", type: "line", source: "trail-detail", paint: { "line-color": "#f5b301", "line-width": 4.5, "line-opacity": 1 } }
            ]
          }],
          marker: function (place) {
            if (place._kind === "start") return '<span class="trail-pin trail-pin--start">Início</span>';
            if (place._kind === "end") return '<span class="trail-pin trail-pin--end">Agora</span>';
            return '<span class="trail-dot"></span>';
          }
        }, onDetailMapUnavailable);
        if (!detailMapHandle) onDetailMapUnavailable();
      }

      /* ================= Mensagens privadas ================= */
      function threadFor(id) {
        var t = dmThreads.get(id);
        if (!t) { t = []; dmThreads.set(id, t); }
        return t;
      }
      function handleIncomingDm(dm) {
        threadFor(dm.fromId).push({ mine: false, text: String(dm.text).slice(0, 500), ts: dm.ts || Date.now(), fromName: dm.fromName || "Motorista" });
        if (selectedDriverId !== dm.fromId) {
          dmUnread.set(dm.fromId, (dmUnread.get(dm.fromId) || 0) + 1);
          if (navigator.vibrate) { try { navigator.vibrate(80); } catch (e) {} }
          toast("💬 " + (dm.fromName || "Motorista") + ": " + String(dm.text).slice(0, 60));
        } else {
          renderDriverDetail();
        }
        renderDmInbox();
        renderList();
      }
      function sendDm(toId) {
        var input = $("dmInput");
        if (!input) return;
        var text = input.value.trim();
        if (!text) { input.focus(); return; }
        var d = drivers.get(toId);
        var payload = { fromId: myId, fromName: me.name, toId: toId, toName: d ? d.name : "", text: text.slice(0, 500), ts: Date.now() };
        var ok = pub(topicDm(toId), JSON.stringify(payload), false);
        threadFor(toId).push({ mine: true, text: payload.text, ts: payload.ts, fromName: me.name });
        input.value = "";
        renderDriverDetail();
        renderDmInbox();
        toast(ok ? "Mensagem privada enviada!" : "Sem conexão agora — a mensagem não foi enviada.");
      }
      function renderDmInbox() {
        var card = $("dmInboxCard"), list = $("dmInboxList");
        if (!card || !list) return;
        var entries = [];
        dmThreads.forEach(function (msgs, otherId) {
          if (msgs.length) entries.push({ id: otherId, msgs: msgs });
        });
        entries.sort(function (a, b) { return b.msgs[b.msgs.length - 1].ts - a.msgs[a.msgs.length - 1].ts; });
        card.classList.toggle("hidden", entries.length === 0);
        list.innerHTML = "";
        entries.forEach(function (e) {
          var d = drivers.get(e.id);
          var last = e.msgs[e.msgs.length - 1];
          var unread = dmUnread.get(e.id) || 0;
          var btn = document.createElement("button");
          btn.type = "button"; btn.className = "dm-inbox-row";
          btn.innerHTML = '<span style="flex:1;min-width:0"><span class="dm-who">' + esc(d ? d.name : (last.mine ? "Motorista" : last.fromName)) + "</span>" +
            (unread ? '<span class="unread-badge">' + unread + "</span>" : "") +
            '<br /><span class="dm-last">' + (last.mine ? "Você: " : "") + esc(last.text) + "</span></span>" +
            '<span class="driver-updated">' + fmtClock(last.ts) + "</span>";
          btn.addEventListener("click", function () { openDriverDetail(e.id); });
          list.appendChild(btn);
        });
      }

      /* ================= Ficha do motorista ================= */
      function openDriverDetail(id) {
        selectedDriverId = id;
        dmUnread.delete(id);
        renderDmInbox();
        renderDriverDetail();
        renderList();
        setTimeout(function () { maybeBuildMap(true); }, 60);
      }
      function closeDriverDetail() {
        selectedDriverId = null;
        destroyDetailMap();
        $("driverDetail").classList.add("hidden");
        setTimeout(function () { maybeBuildMap(true); }, 60);
      }
      function detailStatsHtml(d) {
        var st = trailStats(d.id);
        return '<div class="stat-box"><div class="sv">' + fmtKm(st.km) + '</div><div class="sk">rodados hoje</div></div>' +
          '<div class="stat-box"><div class="sv">' + (st.firstTs ? fmtClock(st.firstTs) : "—") + '</div><div class="sk">na rua desde</div></div>' +
          '<div class="stat-box"><div class="sv">' + st.points + '</div><div class="sk">pontos na rota de hoje</div></div>' +
          '<div class="stat-box"><div class="sv">' + fmtAgo(d.ts || Date.now()) + '</div><div class="sk">última posição</div></div>';
      }
      function refreshDetailStats() {
        if (!selectedDriverId) return;
        var d = drivers.get(selectedDriverId);
        if (!d) return;
        var statsEl = $("detailStats");
        if (statsEl) statsEl.innerHTML = detailStatsHtml(d);
        var arr = trailFor(d.id);
        var hasMap = !!$("detailTrailMap");
        if ((arr.length >= 2) !== hasMap) { renderDriverDetail(); return; }
        var legend = $("detailTrailLegend");
        if (legend) legend.innerHTML = trailLegendHtml(d.id);
        mountDetailTrailMap(false);
      }
      function dmThreadHtml(otherId) {
        var msgs = threadFor(otherId);
        if (!msgs.length) return '<p class="dm-empty">Nenhuma mensagem ainda. Manda a primeira aqui embaixo — só você e ele veem.</p>';
        return msgs.map(function (m) {
          return '<div class="dm-msg ' + (m.mine ? "mine" : "them") + '">' + esc(m.text) +
            '<span class="dm-when">' + (m.mine ? "Você" : esc(m.fromName || "")) + " · " + fmtClock(m.ts) + "</span></div>";
        }).join("");
      }
      function renderDriverDetail() {
        var overlay = $("driverDetail"), box = $("driverDetailContent");
        if (!selectedDriverId) { overlay.classList.add("hidden"); return; }
        var d = drivers.get(selectedDriverId);
        if (!d) { closeDriverDetail(); return; }
        var isMe = d.id === myId;
        var badges = (d.services || []).map(function (id) {
          var s = svcById(id);
          return '<span class="badge"><span class="dot" style="background:' + s.color + '"></span>' + esc(s.label) + "</span>";
        }).join("");
        var html = '<div class="detail-head"><div class="detail-avatar' + (isMe ? " me" : "") + '">' + esc(initials(d.name)) + "</div>" +
          '<div style="min-width:0"><div class="driver-name">' + esc(d.name) +
          (isMe ? '<span class="you">VOCÊ</span>' : "") +
          (driverIsAdmin(d) ? '<span class="admin-tag">ADMIN</span>' : "") +
          '</div><div class="driver-updated">' + (isOnlineNow(d) ? '<span class="online-tag"><span class="odot"></span>Online agora</span> · ' : "") + "atualizado " + fmtAgo(d.ts || Date.now()) + "</div></div>" +
          '<button type="button" class="detail-close" id="detailClose" aria-label="Fechar">✕</button></div>';
        if (d.car || d.carColor || d.plate) {
          html += '<div class="car-line">🚗 ' + esc(d.car || "Carro não informado") +
            (d.carColor ? " · " + esc(d.carColor) : "") +
            (d.plate ? ' <span class="plate-badge">' + esc(d.plate) + "</span>" : "") + "</div>";
        }
        if (badges) html += '<div class="badges">' + badges + "</div>";
        if (d.panic) html += '<p class="panic-line">🚨 Em alerta de pânico desde ' + fmtClock(d.panic.ts || Date.now()) + "</p>";
        html += '<div class="stat-grid" id="detailStats">' + detailStatsHtml(d) + "</div>";
        html += '<h3 class="detail-sec-title">🛣️ Rota de hoje — no mapa, com ruas</h3><div class="trail-box" id="detailTrailBox">' + trailSectionHtml(d) + "</div>" +
          '<p class="hint">A rota e os km são montados com as posições de <strong>hoje</strong> e sincronizados entre os aparelhos do grupo enquanto o motorista está compartilhando — quem entra no meio do turno recebe a rota do dia dele até ali, e ela continua atualizando ao vivo.</p>';
        html += '<div class="driver-actions">';
        var rUrl = routeUrl(d);
        if (!isMe && rUrl) html += '<a class="btn btn-route" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(rUrl) + '">🧭 Rota até ele</a>';
        var gUrl = trailGoogleMapsUrl(d.id);
        if (gUrl) html += '<a class="btn btn-route" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(gUrl) + '">🗺️ Abrir a rota no Google Maps</a>';
        html += '<button type="button" class="btn btn-mini" id="detailShowMap">🗺️ Ver no mapa grande</button>';
        html += "</div>";
        if (!isMe) {
          html += '<h3 class="detail-sec-title">💬 Mensagem privada pra ' + esc(d.name.split(" ")[0]) + '</h3>' +
            '<div class="dm-thread" id="dmThread">' + dmThreadHtml(d.id) + "</div>" +
            '<div class="dm-form"><textarea id="dmInput" maxlength="500" placeholder="Escreve a mensagem privada…" aria-label="Mensagem privada"></textarea>' +
            '<button type="button" class="btn btn-primary" id="dmSend">Enviar</button></div>' +
            '<p class="hint">Mensagem direta pelo próprio app, só entre você e ele — não vai pro grupo.</p>';
        } else {
          html += '<h3 class="detail-sec-title">💬 Suas mensagens privadas</h3>' +
            '<p class="dm-empty">As conversas que os colegas abrirem com você aparecem na caixa <strong>“Mensagens privadas”</strong>, logo abaixo da lista de motoristas. Toque numa conversa pra responder.</p>';
        }
        destroyDetailMap();
        box.innerHTML = html;
        overlay.classList.remove("hidden");
        $("detailClose").addEventListener("click", closeDriverDetail);
        overlay.onclick = function (ev) { if (ev.target === overlay) closeDriverDetail(); };
        var showMap = $("detailShowMap");
        if (showMap) showMap.addEventListener("click", function () {
          closeDriverDetail();
          var mw = $("mapWrap");
          if (mw) mw.scrollIntoView({ block: "start", behavior: "smooth" });
        });
        mountDetailTrailMap(true);
        var send = $("dmSend");
        if (send) send.addEventListener("click", function () { sendDm(d.id); });
        var thread = $("dmThread");
        if (thread) thread.scrollTop = thread.scrollHeight;
      }

      $("btnStop").addEventListener("click", function () { stopSharing(); });
      $("btnShareAgain").addEventListener("click", function () { startSharing(); toast("Compartilhando de novo. Você voltou pro mapa!"); });

      /* ================= Admin / leave ================= */
      $("btnClearAllPanics").addEventListener("click", function () {
        if (!me.isAdmin) return;
        drivers.forEach(function (d) { if (d.panic) { clearRetained(topicPanic(d.id)); d.panic = null; } });
        knownPanicIds.clear();
        renderAll(true);
        toast("Todos os alertas de pânico foram encerrados.");
      });

      function leaveGroup() {
        stopSharing(true);
        var leavingCode = enteredCode;
        removeGroup(leavingCode);
        try { localStorage.removeItem(trailKey()); } catch (e) {}
        try { localStorage.removeItem(shareKey()); } catch (e) {}
        /* Ainda participo de outro grupo? Volta pra ele sem apagar a sessão.
           Se era o último grupo, apaga tudo como antes. */
        if (myGroups.length) {
          var next = myGroups[0];
          entered = false;
          try { if (client) client.end(true); } catch (e) {}
          client = null; connected = false;
          drivers.clear(); knownPanicIds.clear();
          trails.clear(); dmThreads.clear(); dmUnread.clear();
          selectedDriverId = null;
          destroyDetailMap();
          $("driverDetail").classList.add("hidden");
          panicAlertId = null;
          dismissedPanics.clear();
          $("panicOverlay").classList.add("hidden");
          stopSiren();
          if (mapHandle) { try { mapHandle.destroy(); } catch (e) {} mapHandle = null; mapSig = ""; }
          setGroupCode(next.code);
          saveSession();
          enterGroup(me.name, me.car, me.carColor, me.plate, me.services.slice(), sessionExpiresAt || 0);
          toast("Você saiu do grupo anterior e voltou para " + next.name + ".");
          return;
        }
        clearSavedSession();
        try { localStorage.removeItem(GROUPS_KEY); } catch (e) {}
        entered = false;
        try { if (client) client.end(true); } catch (e) {}
        client = null; connected = false;
        drivers.clear(); knownPanicIds.clear();
        trails.clear(); dmThreads.clear(); dmUnread.clear();
        try { localStorage.removeItem(trailKey()); } catch (e) {}
        selectedDriverId = null;
        destroyDetailMap();
        $("driverDetail").classList.add("hidden");
        panicAlertId = null;
        dismissedPanics.clear();
        $("panicOverlay").classList.add("hidden");
        stopSiren();
        if (mapHandle) { try { mapHandle.destroy(); } catch (e) {} mapHandle = null; mapSig = ""; }
        $("screen-main").classList.add("hidden");
        $("screen-gate").classList.remove("hidden");
        window.scrollTo(0, 0);
      }
      $("btnLeave").addEventListener("click", leaveGroup);

      /* ================= Rendering ================= */
      function sortedDrivers() {
        var arr = Array.from(drivers.values());
        arr.sort(function (a, b) {
          var pa = a.panic ? 0 : 1, pb = b.panic ? 0 : 1;
          if (pa !== pb) return pa - pb;
          if (a.id === myId) return -1;
          if (b.id === myId) return 1;
          return String(a.name).localeCompare(String(b.name));
        });
        return arr;
      }

      function routeUrl(d) {
        if (typeof d.lat !== "number" || typeof d.lng !== "number") return null;
        if (window.MapHelpers && MapHelpers.mapsDirectionsUrl) {
          return MapHelpers.mapsDirectionsUrl({ label: d.name, lat: d.lat, lng: d.lng }, { travelmode: "driving" });
        }
        return "https://www.google.com/maps/dir/?api=1&destination=" + d.lat + "," + d.lng + "&travelmode=driving";
      }

      function renderAll(forceMap) {
        renderBanner();
        renderList();
        renderDmInbox();
        updatePanicBtn();
        syncPanicOverlay();
        maybeBuildMap(forceMap);
      }
      function renderTimes() { renderList(); }

      function renderBanner() {
        var banner = $("panicBanner");
        var panicking = sortedDrivers().filter(function (d) { return d.panic; });
        if (!panicking.length) { banner.className = ""; banner.innerHTML = ""; return; }
        var parts = panicking.map(function (d) {
          var when = d.panic.ts ? " às " + fmtClock(d.panic.ts) : "";
          return "<p>🚨 <strong>" + esc(d.name) + "</strong> pediu ajuda" + when + ".</p>";
        });
        var clearBtn = "";
        var mine = panicking.some(function (d) { return d.id === myId; });
        if (mine || me.isAdmin) clearBtn = '<button type="button" class="btn" id="bannerClear">Encerrar alerta' + (me.isAdmin && !mine ? " (admin)" : "") + "</button>";
        banner.innerHTML = "<h2>⚠ ALERTA DE PÂNICO NO GRUPO</h2>" + parts.join("") + clearBtn;
        banner.className = "show";
        var bc = $("bannerClear");
        if (bc) bc.addEventListener("click", function () {
          panicking.forEach(function (d) {
            if (d.id === myId || me.isAdmin) { clearRetained(topicPanic(d.id)); d.panic = null; knownPanicIds.delete(d.id); }
          });
          renderAll(true);
        });
      }

      function renderList() {
        var list = $("driverList");
        var arr = sortedDrivers().filter(function (d) { return typeof d.lat === "number" && typeof d.lng === "number"; });
        $("driverCount").textContent = arr.length ? "· " + arr.length + (arr.length === 1 ? " online" : " online") : "";
        $("emptyList").classList.toggle("hidden", arr.length > 0);
        list.innerHTML = "";
        arr.forEach(function (d) {
          var isMe = d.id === myId;
          var card = document.createElement("article");
          card.className = "driver-card" + (d.panic ? " panicking" : "");
          card.setAttribute("data-driver-id", d.id);
          var badges = (d.services || []).map(function (id) {
            var s = svcById(id);
            return '<span class="badge"><span class="dot" style="background:' + s.color + '"></span>' + esc(s.label) + "</span>";
          }).join("");
          if (isOnlineNow(d)) badges = '<span class="badge badge-online"><span class="dot" style="background:var(--green)"></span>Online agora</span>' + badges;
          var html = '<div class="driver-head"><div class="driver-name">' + esc(d.name) +
            (isMe ? '<span class="you">VOCÊ</span>' : "") +
            (driverIsAdmin(d) ? '<span class="admin-tag">ADMIN</span>' : "") +
            '</div><div class="driver-updated">atualizado ' + fmtAgo(d.ts || Date.now()) + "</div></div>";
          if (badges) html += '<div class="badges">' + badges + "</div>";
          if (d.car || d.carColor || d.plate) {
            html += '<div class="car-line">🚗 ' + esc(d.car || "Carro não informado") +
              (d.carColor ? " · " + esc(d.carColor) : "") +
              (d.plate ? ' <span class="plate-badge">' + esc(d.plate) + "</span>" : "") + "</div>";
          }
          if (d.panic) html += '<p class="panic-line">🚨 Em alerta de pânico desde ' + fmtClock(d.panic.ts || Date.now()) + "</p>";
          var stCard = trailStats(d.id);
          if (stCard.points >= 2) html += '<p class="km-line">🛣️ Hoje: <strong>' + fmtKm(stCard.km) + '</strong> · rota com ' + stCard.points + ' pontos — toque pra ver</p>';
          else if (stCard.points === 1) html += '<p class="km-line">🛣️ Rota de hoje começando…</p>';
          html += '<div class="driver-actions">';
          var rUrl = routeUrl(d);
          if (!isMe && rUrl) html += '<a class="btn btn-route" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(rUrl) + '">🧭 Rota até ele</a>';
          if (isMe && rUrl) html += '<a class="btn btn-mini" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(rUrl) + '">Minha posição no Maps</a>';
          html += '<button type="button" class="btn btn-mini" data-act="details">👤 Dados e rota</button>';
          if (!isMe) {
            var un = dmUnread.get(d.id) || 0;
            html += '<button type="button" class="btn btn-mini" data-act="dm">💬 Mensagem' + (un ? '<span class="unread-badge">' + un + "</span>" : "") + "</button>";
          }
          if (d.panic && (isMe || me.isAdmin)) html += '<button type="button" class="btn btn-mini danger" data-act="clear-panic">Encerrar alerta</button>';
          if (!isMe && me.isAdmin && !driverIsAdmin(d)) html += '<button type="button" class="btn btn-mini" data-act="promote">Promover a administrador</button>';
          if (!isMe && me.isAdmin && promotedAdminNames.has(normName(d.name))) html += '<button type="button" class="btn btn-mini" data-act="demote">Tirar de administrador</button>';
          if (!isMe && me.isAdmin) html += '<button type="button" class="btn btn-mini danger" data-act="remove">Remover do grupo</button>';
          html += "</div>";
          card.innerHTML = html;
          var dtBtn = card.querySelector('[data-act="details"]');
          if (dtBtn) dtBtn.addEventListener("click", function (ev) { ev.stopPropagation(); openDriverDetail(d.id); });
          var dmBtn = card.querySelector('[data-act="dm"]');
          if (dmBtn) dmBtn.addEventListener("click", function (ev) { ev.stopPropagation(); openDriverDetail(d.id); });
          card.addEventListener("click", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("a,button")) return;
            openDriverDetail(d.id);
          });
          var cp = card.querySelector('[data-act="clear-panic"]');
          if (cp) cp.addEventListener("click", function () {
            clearRetained(topicPanic(d.id));
            d.panic = null; knownPanicIds.delete(d.id);
            renderAll(true);
            toast("Alerta de " + d.name + " encerrado.");
          });
          var pr = card.querySelector('[data-act="promote"]');
          if (pr) pr.addEventListener("click", function () {
            promotedAdminNames.add(normName(d.name));
            publishAdmins();
            updateAdminUI();
            renderAll(false);
            toast(d.name + " agora é administrador do grupo.");
          });
          var dm = card.querySelector('[data-act="demote"]');
          if (dm) dm.addEventListener("click", function () {
            promotedAdminNames.delete(normName(d.name));
            publishAdmins();
            renderAll(false);
            toast(d.name + " não é mais administrador.");
          });
          var rm = card.querySelector('[data-act="remove"]');
          if (rm) rm.addEventListener("click", function () {
            clearRetained(topicPos(d.id));
            clearRetained(topicPanic(d.id));
            clearRetained(topicAudio(d.id));
            pub(topicControl(), JSON.stringify({ type: "kick", id: d.id, ts: Date.now() }), false);
            if (promotedAdminNames.has(normName(d.name))) { promotedAdminNames.delete(normName(d.name)); publishAdmins(); }
            drivers.delete(d.id);
            renderAll(true);
            toast(d.name + " foi removido do grupo.");
          });
          list.appendChild(card);
        });
      }

      /* ================= Map ================= */
      function maybeBuildMap(force) {
        if (mapFailed) { $("map").classList.add("hidden"); $("mapPlaceholder").classList.add("hidden"); $("mapFallbackNote").classList.remove("hidden"); return; }
        var arr = sortedDrivers().filter(function (d) { return typeof d.lat === "number" && typeof d.lng === "number"; });
        if (!arr.length) {
          if (mapHandle) { try { mapHandle.destroy(); } catch (e) {} mapHandle = null; mapSig = ""; }
          $("map").classList.add("hidden");
          $("mapPlaceholder").classList.remove("hidden");
          return;
        }
        $("mapPlaceholder").classList.add("hidden");
        $("map").classList.remove("hidden");
        var selTrail = selectedDriverId ? trailFor(selectedDriverId) : [];
        var sig = arr.map(function (d) { return d.id + ":" + d.name + ":" + d.lat.toFixed(3) + "," + d.lng.toFixed(3) + (d.panic ? "!" : ""); }).join("|") +
          "#sel:" + (selectedDriverId || "") + ":" + selTrail.length;
        var now = Date.now();
        if (!force && sig === mapSig) return;
        if (!force && mapHandle && now - lastMapBuild < 6000) return;
        mapSig = sig; lastMapBuild = now;
        var places = arr.map(function (d) {
          return { label: d.name, lat: d.lat, lng: d.lng, _panic: !!d.panic, _me: d.id === myId, _name: d.name, _first: firstName(d.name) };
        });
        var overlays;
        if (selectedDriverId && selTrail.length >= 2) {
          overlays = [{
            id: "trail-sel",
            data: {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: selTrail.map(function (p) { return [p.lng, p.lat]; })
              }
            },
            layers: [
              {
                id: "trail-sel-casing",
                type: "line",
                source: "trail-sel",
                paint: { "line-color": "#14213d", "line-width": 8, "line-opacity": 0.9 }
              },
              {
                id: "trail-sel-line",
                type: "line",
                source: "trail-sel",
                paint: { "line-color": "#f5b301", "line-width": 4.5, "line-opacity": 1 }
              }
            ]
          }];
        }
        if (mapHandle) { try { mapHandle.destroy(); } catch (e) {} mapHandle = null; }
        if (!window.MapHelpers || !MapHelpers.mountMap) { onMapUnavailable(); return; }
        mapHandle = MapHelpers.mountMap($("map"), {
          places: places,
          baseStyle: "light",
          overlays: overlays,
          marker: function (place) {
            var cls = "pin" + (place._panic ? " pin--panic" : "") + (place._me ? " pin--me" : "");
            return '<div class="pin-wrap' + (place._panic ? " pin-wrap--panic" : "") + '">' +
              '<span class="pin-name"><span class="odot"></span>' + esc(place._first) + "</span>" +
              '<div class="' + cls + '"><span>' + esc(initials(place._name)) + "</span></div></div>";
          },
          onSelectPlace: function (index) {
            var cards = document.querySelectorAll(".driver-card");
            cards.forEach(function (c) { c.classList.remove("map-selected"); });
            if (index === null || index === undefined) return;
            var d = arr[index];
            if (!d) return;
            var card = document.querySelector('[data-driver-id="' + d.id + '"]');
            if (card) card.classList.add("map-selected");
            openDriverDetail(d.id);
          }
        }, onMapUnavailable);
        if (!mapHandle) onMapUnavailable();
      }

      function onMapUnavailable() {
        mapFailed = true;
        if (mapHandle) { try { mapHandle.destroy(); } catch (e) {} mapHandle = null; }
        $("map").classList.add("hidden");
        $("mapPlaceholder").classList.add("hidden");
        $("mapFallbackNote").classList.remove("hidden");
      }

      /* Grupos salvos neste aparelho (pra trocar sem digitar o código). */
      loadGroups();
      syncCreateCard();

      /* ================= Retorno automático (sessão de 7 dias) ================= */
      (function restoreSession() {
        var s = readSavedSession();
        if (!s) return;
        if (Date.now() >= s.expiresAt) {
          /* Sessão vencida: apaga a sessão, mas já deixa o formulário
             preenchido pra entrar de novo com um toque. */
          clearSavedSession();
          prefillGate(s);
          var hint = $("sessionHint");
          if (hint) hint.innerHTML = "⏰ Sua sessão de 7 dias acabou, por isso pediu pra entrar de novo. <strong>Já preenchi seus dados</strong> — confira os serviços e toque em <strong>Entrar</strong> que a sessão renova por mais 7 dias.";
          return;
        }
        if (!s.code || (!codeMatches(s.code) && !findGroup(s.code))) {
          /* Sessão antiga, de antes do código ficar guardado: não entra
             direto — preenche o formulário e pede o código uma vez. */
          clearSavedSession();
          prefillGate(s);
          var hint2 = $("sessionHint");
          if (hint2) hint2.innerHTML = "🔑 Atualizamos a segurança do grupo: <strong>digite o código do grupo uma vez</strong> e toque em Entrar — seus dados já estão preenchidos e a sessão de 7 dias volta a valer.";
          return;
        }
        setGroupCode(s.code);
        if (codeMatches(s.code)) addGroup({ code: s.code, name: MAIN_GROUP_NAME, mine: false, creatorId: "" });
        if (s.id) myId = s.id;
        restoreMyTrail();
        if (typeof s.durationMs === "number") { selectedDuration = s.durationMs; syncDurationChips(); }
        enterGroup(s.name, s.car, s.carColor, s.plate, s.services, s.expiresAt);
      })();
    })();
    
