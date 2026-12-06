// Мини-апп урока v3. Настройки в window.LESSON:
//   video   – путь к mp4 (свой плеер, лучший вариант: грузится с GitHub, без тормозов YouTube в РФ)
//   youtube – id ролика YouTube, если mp4 нет
//   offerAt – доля урока, после которой открывается кнопка в личку
//   hours   – сколько часов живёт доступ с первого открытия (на этом устройстве)
(function(){
  var L = window.LESSON, tg = window.Telegram && Telegram.WebApp, B = document.body;
  var K = "lesson3-" + L.id, st = {};
  try{ st = JSON.parse(localStorage.getItem(K) || "{}") || {} }catch(e){}
  function save(){ try{ localStorage.setItem(K, JSON.stringify(st)) }catch(e){} }
  if (!st.first){ st.first = Date.now(); save() }
  var max = st.max || 0;

  if (tg){ tg.ready(); tg.expand(); try{ tg.setHeaderColor("#0b3b8c"); tg.setBackgroundColor("#134fb0") }catch(e){} }

  // владелец (Кирилл): урок открыт всегда. Сравниваем sha256 от Telegram id, сам id в коде не лежит
  var owner = false;
  try{
    var me = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (me && L.owner && window.crypto && crypto.subtle)
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(me.id))).then(function(buf){
        var hex = Array.prototype.map.call(new Uint8Array(buf), function(b){ return ("0"+b.toString(16)).slice(-2) }).join("");
        if (hex === L.owner){ owner = true; B.classList.remove("expired"); B.classList.add("owner");
          var tm = document.querySelector(".timer"); if (tm) tm.style.display = "none" }
      });
  }catch(e){}

  // таймер доступа
  var end = st.first + (L.hours || 24) * 3600e3, tEl = document.getElementById("left");
  function tick(){
    var ms = end - Date.now();
    if (ms <= 0 && !owner){ B.classList.add("expired"); try{ vid && vid.pause() }catch(e){} return }
    var s = Math.floor(ms/1000), h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60;
    tEl.textContent = [h,m,x].map(function(n){ return (n<10?"0":"")+n }).join(":");
  }
  tick(); setInterval(tick, 1000);

  // досмотр и оффер
  var bar = document.getElementById("bar"), pct = document.getElementById("pct");
  function open(){
    if (B.classList.contains("open")) return;
    B.classList.add("open");
    if (tg && tg.HapticFeedback) try{ tg.HapticFeedback.notificationOccurred("success") }catch(e){}
  }
  function paint(){
    bar.style.width = Math.round(max*100) + "%";
    pct.textContent = max >= .98 ? "Урок досмотрен ✓" : "Ты посмотрел " + Math.round(max*100) + "% урока";
    if (max >= L.offerAt) open();
  }
  function seen(p){ if (p > max){ max = p; st.max = max; save() } paint() }
  paint();
  if (/[?&]demo/.test(location.search)) open();
  if (/[?&]expired/.test(location.search)) B.classList.add("expired");

  // кнопки
  function dm(){ var u = "https://t.me/" + L.dm + "?text=" + encodeURIComponent(L.msg || L.word);
    if (tg && tg.openTelegramLink) tg.openTelegramLink(u); else location.href = u }
  [].forEach.call(document.querySelectorAll("[data-dm]"), function(b){ b.addEventListener("click", dm) });
  [].forEach.call(document.querySelectorAll("[data-watch]"), function(b){ b.addEventListener("click", function(){
    document.getElementById("player").scrollIntoView({behavior:"smooth", block:"center"}); if (vid && vid.paused) vid.play() }) });

  // нижняя кнопка, когда кнопка под плеером ушла из виду
  var ctaEl = document.getElementById("cta");
  if (ctaEl && "IntersectionObserver" in window) new IntersectionObserver(function(e){
    B.classList.toggle("cta-off", !e[0].isIntersecting) }).observe(ctaEl);

  // плеер
  var box = document.getElementById("player"), vid = null;
  function fmt(t){ t = Math.max(0, Math.floor(t||0)); return Math.floor(t/60) + ":" + ("0"+t%60).slice(-2) }

  if (L.video){
    vid = document.createElement("video");
    vid.src = L.video; vid.preload = "metadata"; vid.playsInline = true; vid.setAttribute("playsinline", "");
    if (L.poster) vid.poster = L.poster;
    box.insertBefore(vid, box.firstChild);
    var seek = document.getElementById("seek"), cur = document.getElementById("cur"), dur = document.getElementById("dur");
    var playI = document.getElementById("pi"), rate = document.getElementById("rate"), idleT;
    function toggle(){ vid.paused ? vid.play() : vid.pause() }
    function idle(){ box.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(function(){ box.classList.add("idle") }, 2500) }
    vid.addEventListener("play", function(){ box.classList.add("playing"); playI.innerHTML = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'; idle() });
    vid.addEventListener("pause", function(){ box.classList.remove("playing","idle"); playI.innerHTML = '<path d="M8 5v14l11-7z"/>' });
    vid.addEventListener("loadedmetadata", function(){ dur.textContent = fmt(vid.duration); if (st.pos && st.pos < vid.duration - 5) vid.currentTime = st.pos });
    vid.addEventListener("timeupdate", function(){
      cur.textContent = fmt(vid.currentTime);
      if (vid.duration){ seek.value = vid.currentTime / vid.duration * 1000; seen(vid.currentTime / vid.duration) }
      st.pos = vid.currentTime; save();
    });
    seek.addEventListener("input", function(){ if (vid.duration) vid.currentTime = seek.value / 1000 * vid.duration });
    document.getElementById("bp").onclick = toggle;
    document.getElementById("pp").onclick = toggle;
    document.getElementById("rw").onclick = function(){ vid.currentTime -= 15; idle() };
    document.getElementById("ff").onclick = function(){ vid.currentTime += 15; idle() };
    var rates = [1, 1.25, 1.5, 2], ri = 0;
    rate.onclick = function(){ ri = (ri+1) % rates.length; vid.playbackRate = rates[ri]; rate.textContent = rates[ri] + "×"; idle() };
    vid.addEventListener("click", toggle);
    box.addEventListener("touchstart", idle, {passive:true}); box.addEventListener("mousemove", idle);
    return;
  }

  document.getElementById("ctrl").remove(); document.getElementById("bp").remove();
  if (!L.youtube){ document.getElementById("soon").hidden = false; return }
  var y = document.createElement("div"); y.id = "yt"; box.insertBefore(y, box.firstChild);
  var s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
  window.onYouTubeIframeAPIReady = function(){
    var p = new YT.Player("yt", { videoId: L.youtube, playerVars: { rel:0, modestbranding:1, playsinline:1 },
      events: { onReady: function(){ setInterval(function(){
        var d = p.getDuration && p.getDuration(), t = p.getCurrentTime && p.getCurrentTime();
        if (d > 0) seen(Math.min(1, t/d)) }, 2000) } } });
  };
})();
