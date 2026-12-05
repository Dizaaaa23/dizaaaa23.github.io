// Мини-апп урока: YouTube-видео (доступ по ссылке), полоса досмотра, оффер после N% урока.
// Настройки урока лежат в window.LESSON на странице. Сервер не нужен.
(function(){
  var L = window.LESSON, tg = window.Telegram && Telegram.WebApp;
  var KEY = "lesson-max-" + L.id, max = 0;
  try{ max = parseFloat(localStorage.getItem(KEY)) || 0 }catch(e){}

  if (tg){
    tg.ready(); tg.expand();
    if (tg.colorScheme) document.documentElement.setAttribute("data-theme", tg.colorScheme);
    try{ tg.setHeaderColor(L.header || (tg.colorScheme === "dark" ? "#0c1117" : "#f3f6fa")) }catch(e){}
  }

  var bar = document.getElementById("bar"), pct = document.getElementById("pct");
  var offer = document.getElementById("offer"), dock = document.getElementById("dock");

  function showOffer(){
    if (document.body.classList.contains("open")) return;
    document.body.classList.add("open");
    if (offer) offer.classList.add("show"); if (dock) dock.classList.add("show");
    if (tg && tg.HapticFeedback) try{ tg.HapticFeedback.notificationOccurred("success") }catch(e){}
  }
  function paint(p){
    bar.style.width = Math.round(p*100) + "%";
    pct.textContent = p >= .98 ? "Урок досмотрен ✓" : "Ты посмотрел " + Math.round(p*100) + "% урока";
    if (p >= L.offerAt) showOffer();
  }
  function save(p){ if (p > max){ max = p; try{ localStorage.setItem(KEY, max) }catch(e){} } paint(max) }
  paint(max);
  if (/[?&]demo/.test(location.search)) showOffer(); // предпросмотр кнопки без просмотра

  // Кнопки: пишем в личку с готовым словом
  function openDm(){
    var url = "https://t.me/" + L.dm + "?text=" + encodeURIComponent(L.word);
    if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else location.href = url;
  }
  [].forEach.call(document.querySelectorAll("[data-dm]"), function(b){ b.addEventListener("click", openDm) });
  [].forEach.call(document.querySelectorAll("[data-link]"), function(b){
    b.addEventListener("click", function(){ var u = b.getAttribute("data-link");
      if (tg && tg.openLink) tg.openLink(u); else window.open(u, "_blank") });
  });

  // Видео
  if (!L.youtube){ document.getElementById("soon").hidden = false; return }
  var s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
  window.onYouTubeIframeAPIReady = function(){
    var p = new YT.Player("yt", {
      videoId: L.youtube, host: "https://www.youtube-nocookie.com",
      playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      events: { onReady: function(){
        setInterval(function(){
          var d = p.getDuration && p.getDuration(), t = p.getCurrentTime && p.getCurrentTime();
          if (d > 0 && t >= 0) save(Math.min(1, t/d));
        }, 2000);
      }}
    });
  };
})();
