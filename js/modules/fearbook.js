import { makeLayer, makeHotspot, pushProfilePatch } from "../shared/utils.js";

/* =========================================================================
 * 1. FEARBOOK — 40 vraies doubles-pages tournables + 6 onglets roses natifs
 *    + My Memories éditable + Autographs signables + liens Table of Contents
 * ========================================================================= */
function mountFearbook(host) {
  // Ratio exact 975x640 -> 954x626 (zéro rognage sur les pointes des rubans roses en bas)
  var layer = makeLayer(host, 224, 10, 954, 626);
  var img = document.createElement("img");
  img.style.cssText =
    "width:954px;height:626px;object-fit:contain;display:block;";
  layer.appendChild(img);

  // Conteneur dynamique pour les zones interactives propres à chaque page (TOC, My Memories, Autographs)
  var pageOverlay = document.createElement("div");
  pageOverlay.id = "fb-page-overlay";
  pageOverlay.style.cssText = "position:absolute;inset:0;pointer-events:none;";
  layer.appendChild(pageOverlay);

  // Barre vectorielle ultra-nette des 6 onglets roses (couvre 100 % des anciens rubans jusqu'au bord du livre)
  var tabBar = document.createElement("div");
  tabBar.id = "fb-ribbon-bar";
  tabBar.style.cssText =
    "position:absolute;left:0;right:0;bottom:0;height:78px;z-index:25;pointer-events:none;";
  layer.appendChild(tabBar);

  var pages = [];
  var chapters = {};
  var idx = 1; // démarre sur Class Photos (CP12)
  var inMemories = false;

  function loadSaved(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function saveVal(key, val) {
    try { localStorage.setItem(key, val); } catch (e) {}
    var kv = {};
    kv[key] = val;
    pushProfilePatch({ fearbook: { kv: kv } });
  }

  function renderPageOverlay() {
    pageOverlay.innerHTML = "";
    if (inMemories) {
      // Page MY MEMORIES — vrai cahier ligné à gauche + Polaroid scotché & vignettes portraits à droite (zéro flex/grid/<select>)
      var mem = document.createElement("div");
      mem.id = "fb-memories-spread";
      mem.style.cssText = "position:absolute;left:0;top:0;width:954px;height:626px;pointer-events:none;";

      var savedName = loadSaved("mh_fb_name", "");
      var savedBff = loadSaved("mh_fb_bff", "");
      var savedNote = loadSaved("mh_fb_note", "");
      var savedCap = loadSaved("mh_fb_cap", "");
      var savedPic = loadSaved("mh_fb_pic", "/assets/bio-art/frankie_char.img");

      var photoChoices = [
        { label: "Frankie",    icon: "/files/icon_twitter_frankie.png",    art: "/assets/bio-art/frankie_char.img" },
        { label: "Draculaura", icon: "/files/icon_twitter_draculaura.png", art: "/assets/bio-art/draculaura_char.img" },
        { label: "Clawdeen",   icon: "/files/icon_twitter_clawdeen.png",   art: "/assets/bio-art/clawd_char.img" },
        { label: "Cleo",       icon: "/files/icon_twitter_cleo.png",       art: "/assets/bio-art/cleo_char.img" },
        { label: "Lagoona",    icon: "/files/icon_twitter_lagoona.png",    art: "/assets/bio-art/lagoona_char.img" },
        { label: "Ghoulia",    icon: "/files/icon_twitter_ghoulia.png",    art: "/assets/bio-art/ghoulia_char.img" }
      ];

      // Page gauche : feuille de cahier lignée 2013
      var leftPage = document.createElement("div");
      leftPage.style.cssText =
        "position:absolute;left:118px;top:128px;width:336px;height:368px;pointer-events:auto;" +
        "background:#ffffff;border:2px solid #1a1a1a;padding:16px 18px 14px 28px;box-sizing:border-box;" +
        "font-family:'Comic Sans MS','Trebuchet MS',cursive,sans-serif;";
      leftPage.innerHTML =
        "<div style='position:absolute;left:18px;top:0;bottom:0;width:2px;background:#f4a8c8;'></div>" +
        "<div style='position:absolute;left:120px;top:-11px;width:96px;height:18px;background:#fff4a3;border:1px solid #d4c468;'></div>" +
        "<div style='color:#ec008c;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;letter-spacing:0.5px;margin-bottom:8px;border-bottom:2px solid #00a8e1;padding-bottom:3px;'>MY MEMORIES</div>" +
        "<div style='font-size:11px;font-weight:bold;color:#00a8e1;margin-bottom:2px;'>MONSTER NAME:</div>" +
        "<input id='fb-mem-name' type='text' placeholder='Enter your monster name...' style='width:96%;border:0;border-bottom:1px dashed #6688aa;padding:3px 2px;margin-bottom:8px;font-size:13px;font-weight:bold;color:#111;background:transparent;outline:none;user-select:text;'>" +
        "<div style='font-size:11px;font-weight:bold;color:#ec008c;margin-bottom:2px;'>MY GHOULFRIENDS (BFFs):</div>" +
        "<input id='fb-mem-bff' type='text' placeholder='Frankie, Draculaura, Clawdeen...' style='width:96%;border:0;border-bottom:1px dashed #ec008c;padding:3px 2px;margin-bottom:8px;font-size:12px;color:#111;background:transparent;outline:none;user-select:text;'>" +
        "<div style='font-size:11px;font-weight:bold;color:#111;margin-bottom:3px;'>FAVORITE MONSTER HIGH MEMORY:</div>" +
        "<textarea id='fb-mem-note' placeholder='Write your freaky-fab memory here...' style='width:96%;height:158px;border:1px dashed #88a4bc;padding:6px;box-sizing:border-box;font-size:12.5px;line-height:1.45;color:#111;background:#f8fcff;resize:none;outline:none;user-select:text;font-family:inherit;'></textarea>";
      mem.appendChild(leftPage);

      // Page droite : Polaroid scotché + sélecteur par portraits officiels 48x48
      var rightPage = document.createElement("div");
      rightPage.style.cssText =
        "position:absolute;left:502px;top:128px;width:332px;height:368px;pointer-events:auto;" +
        "background:#f6fbff;border:2px solid #1a1a1a;padding:14px 16px;box-sizing:border-box;text-align:center;" +
        "font-family:'Comic Sans MS','Trebuchet MS',cursive,sans-serif;";
      rightPage.innerHTML =
        "<div style='position:absolute;left:118px;top:-11px;width:96px;height:18px;background:#7ce0ff;border:1px solid #2898c0;'></div>" +
        "<div style='background:#ffffff;border:2px solid #111111;padding:8px 8px 10px;margin:0 auto 10px;width:274px;box-sizing:border-box;'>" +
        "<img id='fb-mem-img' src='" + savedPic + "' alt='Memory photo' style='width:254px;height:190px;object-fit:contain;display:block;margin:0 auto;background:#eaf4fb;border:1px solid #222222;'>" +
        "<input id='fb-mem-cap' type='text' placeholder='Add a polaroid caption...' style='width:96%;border:0;border-bottom:2px solid #ec008c;padding:5px 2px 2px;margin-top:6px;font-size:12.5px;font-weight:bold;text-align:center;color:#111;background:transparent;outline:none;user-select:text;'>" +
        "</div>" +
        "<div style='font-size:11px;font-weight:bold;color:#00a8e1;margin-bottom:5px;letter-spacing:0.3px;'>CHOOSE YOUR GHOUL PHOTO:</div>" +
        "<div id='fb-mem-thumbs' style='text-align:center;height:48px;'></div>";
      mem.appendChild(rightPage);
      pageOverlay.appendChild(mem);

      var nEl = leftPage.querySelector("#fb-mem-name");
      var bEl = leftPage.querySelector("#fb-mem-bff");
      var tEl = leftPage.querySelector("#fb-mem-note");
      var cEl = rightPage.querySelector("#fb-mem-cap");
      var iEl = rightPage.querySelector("#fb-mem-img");
      var thumbsBox = rightPage.querySelector("#fb-mem-thumbs");
      nEl.value = savedName;
      bEl.value = savedBff;
      tEl.value = savedNote;
      cEl.value = savedCap;
      nEl.addEventListener("input", function () { saveVal("mh_fb_name", nEl.value); });
      bEl.addEventListener("input", function () { saveVal("mh_fb_bff", bEl.value); });
      tEl.addEventListener("input", function () { saveVal("mh_fb_note", tEl.value); });
      cEl.addEventListener("input", function () { saveVal("mh_fb_cap", cEl.value); });

      function renderMemThumbs() {
        thumbsBox.innerHTML = "";
        photoChoices.forEach(function (ch) {
          var tb = document.createElement("button");
          tb.type = "button";
          tb.title = ch.label;
          var active = savedPic === ch.art;
          tb.style.cssText =
            "display:inline-block;width:42px;height:42px;padding:0;margin:0 3px;cursor:pointer;vertical-align:top;background:#000;" +
            "border:2px solid " + (active ? "#ec008c" : "#111111") + ";outline:none;";
          tb.innerHTML = "<img src='" + ch.icon + "' alt='" + ch.label + "' style='width:38px;height:38px;display:block;border:0;'>";
          tb.addEventListener("click", function () {
            savedPic = ch.art;
            iEl.src = ch.art;
            saveVal("mh_fb_pic", ch.art);
            renderMemThumbs();
          });
          thumbsBox.appendChild(tb);
        });
      }
      renderMemThumbs();
      return;
    }

    var cur = pages[idx];
    if (!cur) return;

    if (cur.chapter === "class_photos" && cur.file.indexOf("cp12") !== -1) {
      // Champ exact "Enter your Freaky Flaw here!" (max 80 car.) + compteur 80 + bouton SAVE + photo GO!
      var savedFlaw = loadSaved("mh_fb_class_flaw", "");
      var savedPhoto = loadSaved("mh_fb_class_photo", "");

      if (savedPhoto) {
        var pImg = document.createElement("img");
        pImg.id = "fb-cp-photo";
        pImg.src = savedPhoto;
        pImg.style.cssText =
          "position:absolute;left:14.4%;top:30.6%;width:11.3%;height:13.5%;object-fit:cover;pointer-events:none;border:2px solid #fff;box-sizing:border-box;";
        pageOverlay.appendChild(pImg);
      }

      var fileIn = document.createElement("input");
      fileIn.type = "file";
      fileIn.accept = "image/*";
      fileIn.style.display = "none";
      fileIn.addEventListener("change", function () {
        var f = fileIn.files && fileIn.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          saveVal("mh_fb_class_photo", String(reader.result));
          renderPageOverlay();
        };
        reader.readAsDataURL(f);
      });
      pageOverlay.appendChild(fileIn);

      var goBtn = makeHotspot(pageOverlay, 16.0, 44.8, 7.8, 4.8, "Choisir ta photo de classe", function () {
        fileIn.click();
      });
      goBtn.style.pointerEvents = "auto";

      var counter = document.createElement("div");
      counter.id = "fb-flaw-count";
      counter.textContent = String(80 - savedFlaw.length);
      counter.style.cssText =
        "position:absolute;left:38.5%;top:28.1%;width:2.3%;height:2.2%;background:#ffffff;color:#444;font-family:Arial,sans-serif;font-size:11px;font-weight:bold;text-align:right;line-height:13px;pointer-events:none;";
      pageOverlay.appendChild(counter);

      var flawTa = document.createElement("textarea");
      flawTa.id = "fb-freaky-flaw";
      flawTa.maxLength = 80;
      flawTa.placeholder = "Enter your Freaky Flaw here!";
      flawTa.value = savedFlaw;
      flawTa.style.cssText =
        "position:absolute;left:27.5%;top:30.9%;width:12.6%;height:8.4%;box-sizing:border-box;pointer-events:auto;background:#ffffff;border:2px solid #222222;padding:3px 4px;color:#111;font-family:'Trebuchet MS',Arial,sans-serif;font-size:11px;font-weight:bold;line-height:1.22;text-align:center;resize:none;outline:none;user-select:text;overflow:hidden;";
      flawTa.addEventListener("input", function () {
        counter.textContent = String(80 - flawTa.value.length);
        saveVal("mh_fb_class_flaw", flawTa.value);
      });
      pageOverlay.appendChild(flawTa);

      var saveBtn = makeHotspot(pageOverlay, 31.2, 40.9, 9.6, 4.6, "Enregistrer ton Freaky Flaw", function () {
        saveVal("mh_fb_class_flaw", flawTa.value);
        counter.style.color = "#ec008c";
        counter.textContent = "OK";
        setTimeout(function () {
          counter.style.color = "#444";
          counter.textContent = String(80 - flawTa.value.length);
        }, 900);
      });
      saveBtn.style.pointerEvents = "auto";
    } else if (cur.chapter === "most_likely") {
      // Votes MOST LIKELY interactifs : clic sur l'un des 2 personnages -> comptabilisation + pourcentage + /polls/xml/update
      var pollKey = "mh_fb_ml_" + cur.file.replace(/[^a-z0-9]/gi, "_");
      var stored = { left: 14, right: 11, voted: "" };
      try {
        var raw = localStorage.getItem(pollKey);
        if (raw) stored = JSON.parse(raw);
      } catch (e) {}

      var badges = [];
      function renderVotes() {
        var total = Math.max(1, (stored.left || 0) + (stored.right || 0));
        var pctL = Math.round(((stored.left || 0) / total) * 100);
        var pctR = 100 - pctL;
        var sides = [
          { side: "left",  pct: pctL, leftPx: 148, topPx: 468 },
          { side: "right", pct: pctR, leftPx: 544, topPx: 468 }
        ];
        badges.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
        badges = [];
        sides.forEach(function (s) {
          var box = document.createElement("div");
          box.className = "fb-vote-badge";
          var isMine = stored.voted === s.side;
          box.style.cssText =
            "position:absolute;left:" + s.leftPx + "px;top:" + s.topPx + "px;width:230px;height:28px;pointer-events:none;" +
            "background:#ffffff;border:2px solid " + (isMine ? "#ec008c" : "#111111") + ";padding:2px 6px;box-sizing:border-box;" +
            "font-family:'Trebuchet MS',Arial,sans-serif;font-size:11px;font-weight:bold;color:#111111;";
          if (stored.voted) {
            box.innerHTML =
              "<div style='height:8px;background:#e6eef4;border:1px solid #111;margin-bottom:2px;overflow:hidden;'>" +
              "<div style='height:8px;width:" + s.pct + "%;background:" + (isMine ? "#ec008c" : "#00a8e1") + ";'></div></div>" +
              "<div style='line-height:12px;'>" + s.pct + "% " + (isMine ? "— YOUR VOTE!" : "OF VOTES") + "</div>";
          } else {
            box.style.lineHeight = "20px";
            box.style.textAlign = "center";
            box.style.background = "#fff5a8";
            box.textContent = "CLICK CHARACTER TO VOTE!";
          }
          pageOverlay.appendChild(box);
          badges.push(box);
        });
      }

      function castVote(side) {
        if (stored.voted === side) return;
        if (stored.voted === "left" && stored.left > 0) stored.left--;
        if (stored.voted === "right" && stored.right > 0) stored.right--;
        stored[side] = (stored[side] || 0) + 1;
        stored.voted = side;
        saveVal(pollKey, JSON.stringify(stored));
        if (typeof fetch === "function") {
          fetch("/polls/xml/update", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: "poll_id=" + encodeURIComponent(pollKey + "_" + side)
          }).catch(function () {});
        }
        renderVotes();
      }

      var leftVote = makeHotspot(pageOverlay, 12, 26, 36, 52, "Voter pour le personnage de gauche", function () { castVote("left"); });
      var rightVote = makeHotspot(pageOverlay, 52, 26, 36, 52, "Voter pour le personnage de droite", function () { castVote("right"); });
      leftVote.style.pointerEvents = "auto";
      rightVote.style.pointerEvents = "auto";
      renderVotes();
    } else if (cur.chapter === "toc") {
      var tocLinks = [
        { top: 58.0, label: "Class Photos",     chapter: "class_photos" },
        { top: 61.8, label: "My Memories",      chapter: "my_memories" },
        { top: 65.6, label: "Most Likely",      chapter: "most_likely" },
        { top: 69.4, label: "Sports and Clubs", chapter: "sports_and_clubs" },
        { top: 73.2, label: "Autographs",       chapter: "autographs" }
      ];
      tocLinks.forEach(function (l) {
        var b = makeHotspot(pageOverlay, 58, l.top, 26, 3.6, l.label, function () {
          if (l.chapter === "my_memories") openMemories();
          else if (chapters[l.chapter] !== undefined) show(chapters[l.chapter], 1);
        });
        b.style.pointerEvents = "auto";
      });
    } else if (cur.chapter === "autographs") {
      var ta = document.createElement("textarea");
      ta.id = "fb-autograph-input";
      ta.placeholder = "Signe ton autographe ici...";
      var key = "mh_fb_ag_" + cur.file;
      ta.value = loadSaved(key, "");
      ta.style.cssText =
        "position:absolute;left:14%;top:64%;width:31%;height:15%;pointer-events:auto;background:rgba(255,255,255,0.22);border:1.5px dashed rgba(236,0,140,0.45);padding:6px 8px;color:#ec008c;font-family:'Comic Sans MS','Segoe Print',cursive,sans-serif;font-size:14px;font-weight:bold;line-height:1.25;resize:none;outline:none;user-select:text;";
      ta.addEventListener("input", function () { saveVal(key, ta.value); });
      pageOverlay.appendChild(ta);
    }
  }

  // Sprites SVG haute précision des rubans roses (zéro clip-path / radial-gradient / drop-shadow / flex)
  var RIBBON_IDLE_SVG = "data:image/svg+xml," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 136 76' preserveAspectRatio='none'>" +
    "<polygon points='2,0 134,0 134,74 68,60 2,74' fill='#e6007e' stroke='#7a0044' stroke-width='2'/>" +
    "<line x1='8' y1='4' x2='8' y2='66' stroke='#ff8ac8' stroke-width='1.5' stroke-dasharray='4,4'/>" +
    "<line x1='128' y1='4' x2='128' y2='66' stroke='#ff8ac8' stroke-width='1.5' stroke-dasharray='4,4'/>" +
    "<rect x='2' y='0' width='132' height='10' fill='#4a0028' fill-opacity='0.45'/>" +
    "</svg>"
  );
  var RIBBON_ACTIVE_SVG = "data:image/svg+xml," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 136 76' preserveAspectRatio='none'>" +
    "<polygon points='2,0 134,0 134,74 68,60 2,74' fill='#ff289e' stroke='#fff29c' stroke-width='2.5'/>" +
    "<polygon points='68,8 82,26 116,20 92,38 118,54 80,50 68,62 56,50 18,54 44,38 20,20 54,26' fill='#fff6b0' fill-opacity='0.65'/>" +
    "<rect x='2' y='0' width='132' height='9' fill='#4a0028' fill-opacity='0.35'/>" +
    "</svg>"
  );

  function updateRibbonTabs() {
    var activeChapter = inMemories ? "my_memories" : (pages[idx] ? pages[idx].chapter : "class_photos");
    tabBar.querySelectorAll("button[data-ch]").forEach(function (btn) {
      var isAct = btn.getAttribute("data-ch") === activeChapter;
      var bgImg = btn.querySelector("img.fb-rib-bg");
      if (bgImg) bgImg.src = isAct ? RIBBON_ACTIVE_SVG : RIBBON_IDLE_SVG;
    });
  }

  function openMemories() {
    inMemories = true;
    if (pages[chapters.toc || 0]) img.src = pages[chapters.toc || 0].file;
    renderPageOverlay();
    updateRibbonTabs();
  }

  function show(newIdx) {
    if (!pages.length) return;
    inMemories = false;
    idx = ((newIdx % pages.length) + pages.length) % pages.length;
    img.src = pages[idx].file;
    renderPageOverlay();
    updateRibbonTabs();
  }

  fetch("/assets/fearbook-pages/manifest.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      pages = data.pages || [];
      chapters = data.chapters || {};
      show(chapters.class_photos !== undefined ? chapters.class_photos : 0, 0);
    });

  // Flèche bleue gauche (page précédente) & droite (page suivante)
  makeHotspot(layer, 7.2, 68, 6.5, 13, "Page précédente", function () { show(idx - 1, -1); });
  makeHotspot(layer, 86.2, 68, 6.5, 13, "Page suivante", function () { show(idx + 1, 1); });

  // Bouton CLOSE BOOK (haut gauche) -> Table of Contents
  makeHotspot(layer, 2.5, 13, 13.5, 8.5, "Table of Contents", function () {
    show(chapters.toc !== undefined ? chapters.toc : 0, 0);
  });

  // Les 6 onglets roses via sprites SVG 2013 alignés au pixel sur les 6 rubans du livre
  var tabDefs = [
    { left: 6.1,  w: 13.7, label: "Table of Contents", html: "TABLE OF<br>CONTENTS", chapter: "toc" },
    { left: 20.3, w: 13.8, label: "Class Photos",      html: "CLASS<br>PHOTOS",     chapter: "class_photos" },
    { left: 34.7, w: 14.0, label: "My Memories",       html: "MY MEMORIES",         chapter: "my_memories" },
    { left: 49.2, w: 14.0, label: "Most Likely",       html: "MOST<br>LIKELY",      chapter: "most_likely" },
    { left: 63.6, w: 14.1, label: "Sports and Clubs",  html: "SPORTS AND<br>CLUBS", chapter: "sports_and_clubs" },
    { left: 78.2, w: 14.3, label: "Autographs",        html: "AUTOGRAPHS",          chapter: "autographs" }
  ];
  tabDefs.forEach(function (t) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.title = t.label;
    btn.setAttribute("aria-label", t.label);
    btn.setAttribute("data-ch", t.chapter);
    btn.style.cssText =
      "position:absolute;left:" + t.left + "%;bottom:0;width:" + t.w + "%;height:75px;pointer-events:auto;cursor:pointer;" +
      "border:0;padding:0;margin:0;background:transparent;outline:none;overflow:visible;";
    btn.innerHTML =
      "<img class='fb-rib-bg' src='" + RIBBON_IDLE_SVG + "' alt='' style='position:absolute;left:0;top:0;width:100%;height:75px;display:block;border:0;pointer-events:none;'>" +
      "<span style='position:relative;z-index:2;display:block;padding-top:18px;color:#ffffff;font-family:\"Franklin Gothic Demi Cond\",\"Arial Narrow\",Impact,sans-serif;font-size:14px;font-weight:900;line-height:1.05;letter-spacing:0.3px;text-align:center;text-shadow:-1px -1px 0 #111,1px -1px 0 #111,-1px 1px 0 #111,1px 1px 0 #111;'>" + t.html + "</span>";
    btn.addEventListener("mouseenter", function () { btn.style.top = "-2px"; });
    btn.addEventListener("mouseleave", function () { btn.style.top = "0"; });
    btn.addEventListener("click", function () {
      if (t.chapter === "my_memories") openMemories();
      else if (chapters[t.chapter] !== undefined) show(chapters[t.chapter], 1);
    });
    tabBar.appendChild(btn);
  });
  updateRibbonTabs();

  // Navigation clavier ← / → (désactivée pendant la saisie dans un champ texte)
  window.addEventListener("keydown", function (e) {
    var tag = (document.activeElement && document.activeElement.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowLeft") show(idx - 1, -1);
    else if (e.key === "ArrowRight") show(idx + 1, 1);
  });
}

export { mountFearbook as mount };
