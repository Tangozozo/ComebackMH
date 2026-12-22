(function () {
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Synchronisation profil serveur (/api/profile -> data/profile.json, fallback localStorage — Phase 22)
  function syncProfileFromServer() {
    if (typeof fetch !== "function") return;
    fetch("/api/profile")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) {
        if (!p) return;
        try {
          if (p.studentId && Object.keys(p.studentId).length && !localStorage.getItem("mh_student_id")) {
            localStorage.setItem("mh_student_id", JSON.stringify(p.studentId));
          }
          var kv = p.fearbook && p.fearbook.kv;
          if (kv) {
            Object.keys(kv).forEach(function (k) {
              if (!localStorage.getItem(k) && kv[k]) localStorage.setItem(k, kv[k]);
            });
          }
        } catch (e) {}
      })
      .catch(function () {});
  }
  function pushProfilePatch(patch) {
    if (typeof fetch !== "function") return;
    fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    }).catch(function () {});
  }
  syncProfileFromServer();

  window.MHInteractive = {
    mount: function (pageId) {
      var host = document.getElementById("flash_content");
      if (!host) return;
      host.style.position = "relative";

      if (pageId === "home") mountHomeCda(host);
      else if (pageId === "fearbook") mountFearbook(host);
      else if (pageId === "registration") mountRegistration(host);
      else if (pageId === "academics") mountAcademics(host);
      else if (pageId === "athletics") mountAthletics(host);
      else if (pageId === "lounge") mountLounge(host);
      else if (pageId === "arts") mountArts(host);
      else if (pageId === "videos") mountVideos(host);
    }
  };

  function makeLayer(host, top, left, width, height) {
    var el = document.createElement("div");
    el.id = "mh-interactive-layer";
    el.style.cssText =
      "position:absolute;top:" + top + "px;left:" + left + "px;width:" + width + "px;height:" + height + "px;z-index:20;overflow:hidden;user-select:none;";
    host.appendChild(el);
    return el;
  }

  function makeHotspot(parent, leftPct, topPct, wPct, hPct, title, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);
    b.style.cssText =
      "position:absolute;left:" + leftPct + "%;top:" + topPct + "%;width:" + wPct + "%;height:" + hPct +
      "%;background:transparent;border:none;cursor:pointer;padding:0;outline:none;";
    b.addEventListener("mouseenter", function () {
      b.style.background = "rgba(236, 0, 140, 0.14)";
    });
    b.addEventListener("mouseleave", function () {
      b.style.background = "transparent";
    });
    b.addEventListener("click", onClick);
    parent.appendChild(b);
    return b;
  }

  /* =========================================================================
   * 0. HOME CDA — Carrousel central 4 slides piloté par /mattel_cda/xml/177/feed.xml
   *    (contourne le bug fl.transitions.Tween de cda_si.swf sous Ruffle 0.8.0)
   * ========================================================================= */
  function mountHomeCda(host) {
    var layer = makeLayer(host, 216, 14, 770, 268);
    layer.style.background = "#000000";
    layer.style.border = "2px solid #2a2a2a";

    var slideLink = document.createElement("a");
    slideLink.style.cssText = "position:absolute;left:0;top:0;width:770px;height:268px;display:block;cursor:pointer;text-decoration:none;";
    var slideImg = document.createElement("img");
    slideImg.alt = "Monster High Featured";
    slideImg.style.cssText = "width:770px;height:268px;display:block;border:0;";
    slideLink.appendChild(slideImg);
    layer.appendChild(slideLink);

    var thumbCol = document.createElement("div");
    thumbCol.style.cssText = "position:absolute;right:8px;top:8px;width:96px;height:252px;z-index:25;";
    layer.appendChild(thumbCol);

    var slides = [];
    var cur = 0;
    var timer = null;
    var thumbs = [];

    function show(idx) {
      if (!slides.length) return;
      cur = (idx + slides.length) % slides.length;
      var s = slides[cur];
      slideImg.src = s.img;
      slideLink.href = s.exit;
      slideLink.title = s.title;
      for (var i = 0; i < thumbs.length; i++) {
        thumbs[i].style.borderColor = i === cur ? "#e40a77" : "#000000";
        thumbs[i].style.opacity = i === cur ? "1" : "0.78";
      }
    }

    function startCycle(sec) {
      if (timer) clearInterval(timer);
      timer = setInterval(function () { show(cur + 1); }, Math.max(3, sec || 6) * 1000);
    }

    fetch("/mattel_cda/xml/177/feed.xml")
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        var doc = new DOMParser().parseFromString(txt, "application/xml");
        var nodes = doc.querySelectorAll("group > content");
        var cycle = 6;
        for (var i = 0; i < nodes.length; i++) {
          var n = nodes[i];
          var urlEl = n.querySelector("contentURL");
          var thEl = n.querySelector("thumbURL");
          var exEl = n.querySelector("exitURL");
          var tiEl = n.querySelector("titleText > text");
          var cyEl = n.querySelector("cycleSeconds");
          if (cyEl && Number(cyEl.textContent)) cycle = Number(cyEl.textContent);
          var imgUrl = urlEl ? urlEl.textContent.trim().replace(/^https?:\/\/[^/]+/, "") : "";
          var thUrl = thEl ? thEl.textContent.trim().replace(/^https?:\/\/[^/]+/, "") : "";
          var exUrl = exEl ? exEl.textContent.trim().replace(/^https?:\/\/[^/]+/, "") : "/games";
          var title = tiEl ? tiEl.textContent.replace(/<[^>]+>/g, "").trim() : "Monster High";
          if (imgUrl) slides.push({ img: imgUrl, thumb: thUrl || imgUrl, exit: exUrl, title: title });
        }
        if (!slides.length) return;

        for (var j = 0; j < slides.length; j++) {
          (function (idx) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.title = slides[idx].title;
            btn.style.cssText =
              "position:absolute;left:0;top:" + (idx * 62) + "px;width:96px;height:54px;padding:0;margin:0;border:2px solid #000000;background:#000000;cursor:pointer;overflow:hidden;outline:none;";
            var ti = document.createElement("img");
            ti.src = slides[idx].thumb;
            ti.alt = slides[idx].title;
            ti.style.cssText = "width:92px;height:50px;display:block;border:0;";
            btn.appendChild(ti);
            btn.addEventListener("mouseenter", function () { btn.style.borderColor = "#e40a77"; btn.style.opacity = "1"; });
            btn.addEventListener("mouseleave", function () { if (cur !== idx) { btn.style.borderColor = "#000000"; btn.style.opacity = "0.78"; } });
            btn.addEventListener("click", function (e) { e.stopPropagation(); show(idx); startCycle(cycle); });
            thumbCol.appendChild(btn);
            thumbs.push(btn);
          })(j);
        }

        layer.addEventListener("mouseenter", function () { if (timer) { clearInterval(timer); timer = null; } });
        layer.addEventListener("mouseleave", function () { startCycle(cycle); });
        show(0);
        startCycle(cycle);
      })
      .catch(function () {});
  }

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

  /* =========================================================================
   * 2. REGISTRATION — Gore-ientation 2013 (vidéo locale + dossier kraft + post-it)
   *    Zéro modale sombre moderne, zéro flex/grid, zéro <select>
   * ========================================================================= */
  function mountRegistration(host) {
    var layer = makeLayer(host, 196, 10, 954, 640);

    // 1) Lecteur vidéo Gore-ientation (haut droite) -> lance la vraie anim d'accueil G1 locale (home_intro.swf)
    makeHotspot(layer, 40.5, 7.5, 56.0, 39.0, "Lire la vidéo de bienvenue Monster High G1", function () {
      var prev = document.getElementById("mh-gore-video");
      if (prev) prev.remove();
      var box = document.createElement("div");
      box.id = "mh-gore-video";
      box.style.cssText =
        "position:absolute;left:391px;top:52px;width:526px;height:242px;z-index:28;background:#000000;border:2px solid #111111;overflow:hidden;";
      var closeV = document.createElement("button");
      closeV.type = "button";
      closeV.textContent = "X";
      closeV.title = "Fermer la vidéo";
      closeV.style.cssText =
        "position:absolute;right:6px;top:6px;z-index:30;width:24px;height:24px;background:#70e000;color:#000;font-weight:900;border:2px solid #000;cursor:pointer;font-family:Arial,sans-serif;font-size:13px;line-height:18px;padding:0;";
      closeV.onclick = function () { box.remove(); };
      box.appendChild(closeV);
      layer.appendChild(box);
      if (window.RufflePlayer && typeof window.RufflePlayer.newest === "function") {
        var rp = window.RufflePlayer.newest().createPlayer();
        rp.style.cssText = "width:526px;height:242px;display:block;";
        box.appendChild(rp);
        rp.load({ url: "/assets/en-US/pages/home/home_intro.swf", backgroundColor: "#000000" });
      }
    });

    // 2) Bouton DOWNLOAD (Gore-ientation Packet)
    makeHotspot(layer, 47.5, 65.5, 16.5, 6.5, "Imprimer la lettre de bienvenue", function () {
      window.print();
    });

    // 3) Bouton SHARE (post-it jaune de confirmation)
    makeHotspot(layer, 47.0, 72.5, 16.5, 6.5, "Partager Gore-ientation", function () {
      var note = document.getElementById("mh-share-note");
      if (note) note.remove();
      note = document.createElement("div");
      note.id = "mh-share-note";
      note.style.cssText =
        "position:absolute;left:430px;top:375px;width:210px;padding:10px 12px;z-index:29;background:#fff275;border:2px solid #111111;color:#111;font-family:'Comic Sans MS','Trebuchet MS',cursive,sans-serif;font-size:12px;font-weight:bold;text-align:center;";
      note.textContent = "Gore-ientation link ready! Tell your ghoulfriends!";
      layer.appendChild(note);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(window.location.href).catch(function () {});
      }
      setTimeout(function () { if (note.parentNode) note.parentNode.removeChild(note); }, 2200);
    });

    // 4) Bouton LET'S GO! -> ouvre le bureau Registration 2013 (dossiers kraft, post-it, boutons scotchés)
    makeHotspot(layer, 68.0, 70.5, 20.5, 7.5, "Ouvrir Student Registration (ID, Quiz, Casier)", function () {
      openRegistrationDesk(layer, "id");
    });
  }

  function openRegistrationDesk(layer, initialTab) {
    var existing = document.getElementById("mh-reg-desk");
    if (existing) existing.remove();

    var saved = {};
    try { saved = JSON.parse(localStorage.getItem("mh_student_id") || "{}"); } catch (e) {}
    var savedLocker = { color: "#ec008c", stickers: [] };
    try {
      var rawLk = localStorage.getItem("mh_locker_data");
      if (rawLk) savedLocker = JSON.parse(rawLk);
    } catch (e) {}
    var tab = initialTab || "id";

    var BRICK_BG = "data:image/svg+xml," + encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='32'>" +
      "<rect width='64' height='32' fill='#1c232d'/>" +
      "<rect x='1' y='1' width='30' height='14' fill='#283240'/>" +
      "<rect x='33' y='1' width='30' height='14' fill='#242d3a'/>" +
      "<rect x='17' y='17' width='30' height='14' fill='#242d3a'/>" +
      "<rect x='49' y='17' width='15' height='14' fill='#283240'/>" +
      "<rect x='0' y='17' width='15' height='14' fill='#283240'/>" +
      "</svg>"
    );

    var desk = document.createElement("div");
    desk.id = "mh-reg-desk";
    desk.style.cssText =
      "position:absolute;left:16px;top:16px;width:922px;height:608px;z-index:30;" +
      "background-color:#1c232d;background-repeat:repeat;border:4px solid #000000;color:#111111;" +
      "font-family:'Trebuchet MS',Arial,sans-serif;overflow:hidden;";
    desk.style.backgroundImage = "url(\"" + BRICK_BG + "\")";

    // Bandeau supérieur rose Gore-ientation + 3 onglets bleus scotchés + X vert
    var topBar = document.createElement("div");
    topBar.style.cssText =
      "position:relative;height:52px;background:#ec008c;border-bottom:3px solid #000000;padding:10px 14px;box-sizing:border-box;";
    topBar.innerHTML =
      "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#ffffff;letter-spacing:0.6px;margin-right:18px;vertical-align:middle;'>GORE-IENTATION!</span>" +
      "<button type='button' data-tab='id' class='mh-rtab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:5px 14px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>STUDENT ID</button>" +
      "<button type='button' data-tab='quiz' class='mh-rtab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:5px 14px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>REGISTRATION QUIZ</button>" +
      "<button type='button' data-tab='locker' class='mh-rtab' style='display:inline-block;vertical-align:middle;padding:5px 14px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>LOCKER DECORATOR</button>" +
      "<button type='button' id='mh-reg-close' style='position:absolute;right:12px;top:11px;width:28px;height:28px;background:#70e000;color:#000;font-weight:900;font-size:15px;border:2px solid #000;cursor:pointer;'>X</button>";
    desk.appendChild(topBar);

    var body = document.createElement("div");
    body.style.cssText = "position:relative;width:922px;height:556px;overflow:hidden;";
    desk.appendChild(body);
    layer.appendChild(desk);

    topBar.querySelector("#mh-reg-close").onclick = function () { desk.remove(); };

    var portraits = [
      { label: "Frankie",    icon: "/files/icon_twitter_frankie.png",    art: "/assets/bio-art/frankie_char.img" },
      { label: "Draculaura", icon: "/files/icon_twitter_draculaura.png", art: "/assets/bio-art/draculaura_char.img" },
      { label: "Cleo",       icon: "/files/icon_twitter_cleo.png",       art: "/assets/bio-art/cleo_char.img" },
      { label: "Lagoona",    icon: "/files/icon_twitter_lagoona.png",    art: "/assets/bio-art/lagoona_char.img" },
      { label: "Ghoulia",    icon: "/files/icon_twitter_ghoulia.png",    art: "/assets/bio-art/ghoulia_char.img" },
      { label: "Deuce",      icon: "/files/icon_twitter_deuce.png",      art: "/assets/bio-art/deuce_char.img" }
    ];

    function renderTab(t) {
      tab = t;
      topBar.querySelectorAll(".mh-rtab").forEach(function (btn) {
        var active = btn.getAttribute("data-tab") === tab;
        btn.style.background = active ? "#fff275" : "#00a8e1";
        btn.style.color = "#000000";
      });

      if (tab === "id") {
        var name = saved.name || "New Ghoul";
        var parent = saved.parent || "Frankenstein's Monster";
        var flaw = saved.flaw || "Always fashionably late!";
        var avatar = saved.avatar || "/assets/bio-art/frankie_char.img";

        // Dossier kraft gauche + Carte Student ID scotchée à droite (zéro flex/grid/<select>)
        body.innerHTML =
          "<div style='position:absolute;left:24px;top:24px;width:430px;height:500px;background:#e8c49a;border:3px solid #111;padding:18px 20px;box-sizing:border-box;'>" +
          "<div style='position:absolute;left:-3px;top:-22px;width:170px;height:22px;background:#e8c49a;border:3px solid #111;border-bottom:0;font-weight:900;font-size:11px;line-height:20px;text-align:center;color:#4a2c10;'>STUDENT DOSSIER</div>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#ec008c;margin-bottom:10px;'>CREATE YOUR STUDENT ID</div>" +
          "<div style='font-size:11px;font-weight:bold;color:#222;margin-bottom:3px;'>MONSTER NAME (updates HELLO, &lt;NAME&gt;!):</div>" +
          "<input id='id-name' value='" + escHtml(name) + "' style='width:96%;padding:6px;margin-bottom:10px;border:2px solid #111;background:#fff;font-weight:bold;font-size:13px;user-select:text;'>" +
          "<div style='font-size:11px;font-weight:bold;color:#222;margin-bottom:3px;'>MONSTER PARENT:</div>" +
          "<input id='id-parent' value='" + escHtml(parent) + "' style='width:96%;padding:6px;margin-bottom:10px;border:2px solid #111;background:#fff;font-size:13px;user-select:text;'>" +
          "<div style='font-size:11px;font-weight:bold;color:#222;margin-bottom:3px;'>FREAKY FLAW:</div>" +
          "<input id='id-flaw' value='" + escHtml(flaw) + "' style='width:96%;padding:6px;margin-bottom:12px;border:2px solid #111;background:#fff;font-size:13px;user-select:text;'>" +
          "<div style='font-size:11px;font-weight:bold;color:#222;margin-bottom:6px;'>CHOOSE PORTRAIT:</div>" +
          "<div id='id-portrait-row' style='margin-bottom:16px;height:52px;'></div>" +
          "<button type='button' id='id-save' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:8px 18px;cursor:pointer;margin-right:10px;font-size:13px;'>SAVE ID CARD</button>" +
          "<button type='button' id='id-print' style='background:#fff275;color:#000;font-weight:900;border:2px solid #000;padding:8px 16px;cursor:pointer;font-size:13px;'>PRINT</button>" +
          "</div>" +
          "<div style='position:absolute;left:486px;top:54px;width:404px;background:#ffffff;border:4px solid #000;padding:14px;box-sizing:border-box;'>" +
          "<div style='position:absolute;left:152px;top:-14px;width:100px;height:20px;background:#fff275;border:1px solid #c8b648;'></div>" +
          "<div style='background:#ec008c;color:#fff;font-weight:900;padding:6px 10px;border:2px solid #000;margin-bottom:12px;font-size:14px;'>MONSTER HIGH&#8482; STUDENT ID <span style='float:right;'>2013</span></div>" +
          "<div style='overflow:hidden;'>" +
          "<img id='prev-img' src='" + escHtml(avatar) + "' alt='' style='float:left;width:110px;height:165px;object-fit:contain;background:#eef6fb;border:2px solid #000;margin-right:14px;'>" +
          "<div style='margin-left:128px;font-size:13px;line-height:1.45;color:#111;'>" +
          "<div id='prev-name' style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#000;margin-bottom:4px;'>" + escHtml(name) + "</div>" +
          "<div><b>Parent:</b> <span id='prev-parent'>" + escHtml(parent) + "</span></div>" +
          "<div style='margin-top:6px;'><b>Freaky Flaw:</b><br><span id='prev-flaw'>" + escHtml(flaw) + "</span></div>" +
          "<div style='margin-top:10px;color:#ec008c;font-weight:900;font-size:11px;'>STATUS: OFFICIALLY ENROLLED</div>" +
          "</div></div></div>" +
          "<div style='position:absolute;left:520px;top:330px;width:336px;padding:12px 14px;background:#cca4ff;border:2px solid #111;font-family:\"Comic Sans MS\",\"Trebuchet MS\",cursive,sans-serif;font-size:12.5px;color:#111;'>" +
          "<b>Headmistress Bloodgood says:</b><br>Save your ID card to see your name appear in the top-right Monster High navigation bar!</div>";

        var row = body.querySelector("#id-portrait-row");
        function renderPortraits() {
          row.innerHTML = "";
          portraits.forEach(function (p) {
            var b = document.createElement("button");
            b.type = "button";
            b.title = p.label;
            var act = avatar === p.art;
            b.style.cssText =
              "display:inline-block;width:46px;height:46px;padding:0;margin-right:6px;background:#000;cursor:pointer;vertical-align:top;" +
              "border:3px solid " + (act ? "#ec008c" : "#111") + ";";
            b.innerHTML = "<img src='" + p.icon + "' alt='" + p.label + "' style='width:40px;height:40px;display:block;border:0;'>";
            b.onclick = function () {
              avatar = p.art;
              sync();
              renderPortraits();
            };
            row.appendChild(b);
          });
        }
        function sync() {
          saved = {
            name: body.querySelector("#id-name").value || "New Ghoul",
            parent: body.querySelector("#id-parent").value || "Monster",
            flaw: body.querySelector("#id-flaw").value || "",
            avatar: avatar
          };
          body.querySelector("#prev-name").textContent = saved.name;
          body.querySelector("#prev-parent").textContent = saved.parent;
          body.querySelector("#prev-flaw").textContent = saved.flaw;
          body.querySelector("#prev-img").src = saved.avatar;
        }
        ["id-name", "id-parent", "id-flaw"].forEach(function (k) {
          body.querySelector("#" + k).addEventListener("input", sync);
        });
        body.querySelector("#id-save").onclick = function () {
          sync();
          try { localStorage.setItem("mh_student_id", JSON.stringify(saved)); } catch (e) {}
          pushProfilePatch({ studentId: saved });
          this.textContent = "SAVED!";
          var self = this;
          setTimeout(function () { self.textContent = "SAVE ID CARD"; }, 1200);
        };
        body.querySelector("#id-print").onclick = function () { window.print(); };
        renderPortraits();
      } else if (tab === "quiz") {
        // Feuille de cahier lignée + post-it violet/jaune (zéro grid/flex)
        body.innerHTML =
          "<div style='position:absolute;left:28px;top:22px;width:540px;height:508px;background:#ffffff;border:3px solid #111;padding:18px 22px 16px 34px;box-sizing:border-box;'>" +
          "<div style='position:absolute;left:22px;top:0;bottom:0;width:2px;background:#f4a8c8;'></div>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:25px;color:#ec008c;margin-bottom:10px;border-bottom:2px solid #00a8e1;'>REGISTRATION QUIZ — CLASS SCHEDULE</div>" +
          "<div style='margin-bottom:12px;font-size:13px;line-height:1.5;'><b>1. Favorite way to spend a Friday night?</b><br>" +
          "<label><input type='radio' name='q1' value='science' checked> Mixing potions in the Mad Science lab</label><br>" +
          "<label><input type='radio' name='q1' value='fear'> Practicing fearleading routines</label><br>" +
          "<label><input type='radio' name='q1' value='arts'> Sketching or jamming to Fright Song</label></div>" +
          "<div style='margin-bottom:12px;font-size:13px;line-height:1.5;'><b>2. Pick your Creepateria lunch:</b><br>" +
          "<label><input type='radio' name='q2' value='science' checked> Pudding 'n worms</label><br>" +
          "<label><input type='radio' name='q2' value='fear'> Extra-spicy hot wings</label><br>" +
          "<label><input type='radio' name='q2' value='arts'> Vegan cupcakes with sprinkles</label></div>" +
          "<div style='margin-bottom:16px;font-size:13px;line-height:1.5;'><b>3. Which hallway locker spot is yours?</b><br>" +
          "<label><input type='radio' name='q3' value='science' checked> Right next to Mad Science</label><br>" +
          "<label><input type='radio' name='q3' value='fear'> By the Casketball gym</label><br>" +
          "<label><input type='radio' name='q3' value='arts'> Near the Student Lounge</label></div>" +
          "<button type='button' id='quiz-go' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:8px 20px;cursor:pointer;font-size:13px;'>GET MY SCHEDULE!</button>" +
          "</div>" +
          "<div id='quiz-res' style='position:absolute;left:596px;top:46px;width:296px;min-height:220px;background:#fff275;border:3px solid #111;padding:16px;box-sizing:border-box;font-family:\"Comic Sans MS\",\"Trebuchet MS\",cursive,sans-serif;font-size:13px;line-height:1.5;color:#111;'>" +
          "<b>YOUR MONSTER HIGH SCHEDULE</b><br><br>Answer the 3 questions and click <b>GET MY SCHEDULE!</b> to receive your official Gore-ientation track!</div>";

        body.querySelector("#quiz-go").onclick = function () {
          var counts = { science: 0, fear: 0, arts: 0 };
          ["q1", "q2", "q3"].forEach(function (q) {
            var checked = body.querySelector("input[name='" + q + "']:checked");
            if (checked) counts[checked.value]++;
          });
          var best = counts.fear >= counts.science && counts.fear >= counts.arts ? "fear" : counts.arts > counts.science ? "arts" : "science";
          var schedules = {
            science: "<b>MAD SCIENCE TRACK (Mr. Hackington)</b><br><br>Period 1: Mad Science<br>Period 2: Biteology<br>Period 3: Clawculus<br>Club: Dead Languages Society!",
            fear: "<b>FEARLEADING & ATHLETICS (Coach Igor)</b><br><br>Period 1: Physical Deaducation<br>Period 2: Casketball<br>Period 3: Skulltimate Roller Maze<br>Club: Fearleading Squad!",
            arts: "<b>CREATIVE MONSTER TRACK (The Arts)</b><br><br>Period 1: Monster Literature<br>Period 2: Music & Lyrics<br>Period 3: Home Ick<br>Club: Digital Fearbook Staff!"
          };
          body.querySelector("#quiz-res").innerHTML = schedules[best];
          pushProfilePatch({ quizResults: { match: best } });
        };
      } else {
        // LOCKER DECORATOR — casier métallique + stickers Skullettes officiels persistants
        var skullettes = [
          { label: "Frankie",    src: "/assets/bio-art/frankie_skullette.png" },
          { label: "Draculaura", src: "/assets/bio-art/draculaura_skullette.png" },
          { label: "Cleo",       src: "/assets/bio-art/cleo_skullette.png" },
          { label: "Lagoona",    src: "/assets/bio-art/lagoona_skullette.png" },
          { label: "Ghoulia",    src: "/assets/bio-art/ghoulia_skullette.png" },
          { label: "Abbey",      src: "/assets/bio-art/abbey_skullette.png" }
        ];
        var safeColor = /^#[0-9a-fA-F]{3,6}$/.test(savedLocker.color || "") ? savedLocker.color : "#ec008c";
        body.innerHTML =
          "<div id='locker-box' style='position:absolute;left:52px;top:26px;width:270px;height:498px;background:" + safeColor + ";border:4px solid #000;cursor:crosshair;overflow:hidden;'>" +
          "<div style='position:absolute;top:20px;left:24px;right:24px;height:48px;border-top:5px solid #000;border-bottom:5px solid #000;opacity:0.4;'></div>" +
          "<div style='position:absolute;top:36px;left:24px;right:24px;height:5px;background:#000;opacity:0.4;'></div>" +
          "<div style='position:absolute;right:18px;top:218px;width:16px;height:48px;background:#222;border:2px solid #000;'></div>" +
          "</div>" +
          "<div style='position:absolute;left:364px;top:26px;width:518px;background:#e8c49a;border:3px solid #111;padding:18px 20px;box-sizing:border-box;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#ec008c;margin-bottom:8px;'>LOCKER DECORATOR</div>" +
          "<div style='font-size:12px;font-weight:bold;margin-bottom:8px;'>1. PICK LOCKER PAINT COLOR:</div>" +
          "<div style='margin-bottom:16px;height:36px;'>" +
          ["#ec008c", "#00a8e1", "#7b2cbf", "#70e000", "#1a1a1a"].map(function (c) {
            return "<button type='button' class='lk-col' data-c='" + c + "' style='display:inline-block;width:36px;height:36px;margin-right:8px;background:" + c + ";border:3px solid #000;cursor:pointer;'></button>";
          }).join("") +
          "</div>" +
          "<div style='font-size:12px;font-weight:bold;margin-bottom:8px;'>2. PICK OFFICIAL SKULLETTE STICKER & CLICK INSIDE YOUR LOCKER:</div>" +
          "<div id='lk-stk-row' style='margin-bottom:16px;height:58px;'>" +
          skullettes.map(function (s, i) {
            return "<button type='button' class='lk-stk' data-s='" + s.src + "' title='" + s.label + "' style='display:inline-block;width:54px;height:54px;padding:3px;margin-right:8px;background:" + (i === 0 ? "#fff275" : "#ffffff") + ";border:2px solid #000;cursor:pointer;vertical-align:top;'><img src='" + s.src + "' alt='" + s.label + "' style='width:44px;height:44px;object-fit:contain;display:block;'></button>";
          }).join("") +
          "</div>" +
          "<button type='button' id='lk-save' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:8px 18px;cursor:pointer;margin-right:10px;'>SAVE LOCKER</button>" +
          "<button type='button' id='lk-clear' style='background:#fff275;color:#000;font-weight:900;border:2px solid #000;padding:8px 16px;cursor:pointer;'>CLEAR STICKERS</button>" +
          "</div>" +
          "<div style='position:absolute;left:364px;top:310px;width:518px;padding:14px 18px;background:#cca4ff;border:2px solid #111;font-family:\"Comic Sans MS\",\"Trebuchet MS\",cursive,sans-serif;font-size:13px;color:#111;'>" +
          "<b>TIP:</b> Click anywhere on your locker door to slap down official Monster High Skullette stickers! Your locker is saved automatically to your local profile.</div>";

        var activeSticker = skullettes[0].src;
        var box = body.querySelector("#locker-box");
        function drawPlacedStickers() {
          box.querySelectorAll(".placed-stk").forEach(function (el) { el.remove(); });
          (savedLocker.stickers || []).forEach(function (st) {
            var sp = document.createElement("img");
            sp.className = "placed-stk";
            sp.src = st.src;
            sp.style.cssText = "position:absolute;left:" + st.x + "px;top:" + st.y + "px;width:52px;height:52px;object-fit:contain;pointer-events:none;";
            box.appendChild(sp);
          });
        }
        function persistLocker() {
          try { localStorage.setItem("mh_locker_data", JSON.stringify(savedLocker)); } catch (e) {}
          pushProfilePatch({ locker: savedLocker });
        }
        drawPlacedStickers();

        body.querySelectorAll(".lk-col").forEach(function (b) {
          b.onclick = function () {
            savedLocker.color = b.getAttribute("data-c");
            box.style.background = savedLocker.color;
            persistLocker();
          };
        });
        body.querySelectorAll(".lk-stk").forEach(function (b) {
          b.onclick = function () {
            activeSticker = b.getAttribute("data-s");
            body.querySelectorAll(".lk-stk").forEach(function (x) { x.style.background = "#ffffff"; });
            b.style.background = "#fff275";
          };
        });
        box.onclick = function (e) {
          var rect = box.getBoundingClientRect();
          savedLocker.stickers = savedLocker.stickers || [];
          savedLocker.stickers.push({
            src: activeSticker,
            x: Math.round(e.clientX - rect.left - 26),
            y: Math.round(e.clientY - rect.top - 26)
          });
          drawPlacedStickers();
          persistLocker();
        };
        body.querySelector("#lk-save").onclick = function () {
          persistLocker();
          this.textContent = "SAVED!";
          var self = this;
          setTimeout(function () { self.textContent = "SAVE LOCKER"; }, 1200);
        };
        body.querySelector("#lk-clear").onclick = function () {
          savedLocker.stickers = [];
          drawPlacedStickers();
          persistLocker();
        };
      }
    }

    topBar.querySelectorAll(".mh-rtab").forEach(function (btn) {
      btn.onclick = function () { renderTab(btn.getAttribute("data-tab")); };
    });
    renderTab(tab);
  }

  /* =========================================================================
   * 3. ACADEMICS — Salle de classe / Tableau noir + 4 fiches profs papier déchiré
   *    + Honor Roll interactif + Course List / Emploi du temps imprimable (0 flex/grid)
   * ========================================================================= */
  function mountAcademics(host) {
    var layer = makeLayer(host, 206, 16, 942, 624);

    var board = document.createElement("div");
    board.id = "mh-acad-board";
    board.style.cssText =
      "position:absolute;left:0;top:0;width:942px;height:624px;background:#1a3628;border:8px solid #6b4222;box-sizing:border-box;overflow:hidden;font-family:'Trebuchet MS',Arial,sans-serif;color:#ffffff;";
    layer.appendChild(board);

    // Bandeau supérieur tableau noir + 3 onglets scotchés
    var topBar = document.createElement("div");
    topBar.style.cssText =
      "position:relative;height:54px;background:#11251b;border-bottom:3px solid #6b4222;padding:10px 16px;box-sizing:border-box;";
    topBar.innerHTML =
      "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:26px;color:#ec008c;letter-spacing:0.6px;margin-right:22px;vertical-align:middle;'>ACADEMICS</span>" +
      "<button type='button' data-atab='faculty' class='mh-atab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 16px;background:#fff275;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>FACULTY</button>" +
      "<button type='button' data-atab='honor' class='mh-atab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 16px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>HONOR ROLL</button>" +
      "<button type='button' data-atab='courses' class='mh-atab' style='display:inline-block;vertical-align:middle;padding:6px 16px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>COURSE LIST</button>";
    board.appendChild(topBar);

    var body = document.createElement("div");
    body.style.cssText = "position:relative;width:926px;height:554px;overflow:hidden;";
    board.appendChild(body);

    var faculty = [
      { id: "hackington",    name: "Mr. Hackington",         subj: "Mad Science", img: "/assets/section-art/hackington.jpg" },
      { id: "kindergrubber", name: "Ms. Kindergrubber",      subj: "Home Ick",    img: "/assets/section-art/kindergrubber.jpg" },
      { id: "mummy",         name: "Mr. Mummy",              subj: "Clawculus",   img: "/assets/section-art/mummy.jpg" },
      { id: "bloodgood",     name: "Headmistress Bloodgood", subj: "Principal",   img: null,
        bio: "Headmistress of Monster High. Keeps her head on straight (most of the time) while guiding every ghoul and manster.",
        quote: "\"Be Unique. Be Yourself. Be a Monster.\"" }
    ];

    function openFacultyCard(f) {
      var prev = document.getElementById("mh-faculty-popup");
      if (prev) prev.remove();
      var backdrop = document.createElement("div");
      backdrop.id = "mh-faculty-popup";
      backdrop.style.cssText =
        "position:absolute;left:0;top:0;width:926px;height:554px;z-index:35;background:rgba(10,18,14,0.72);";

      if (f.img) {
        // Vraie fiche papier déchiré officielle 2013 (croix verte X + bouton PRINT bleu déjà sur la carte)
        var card = document.createElement("div");
        card.style.cssText =
          "position:absolute;left:243px;top:24px;width:440px;height:506px;background:#ffffff;border:3px solid #111;overflow:hidden;";
        card.innerHTML = "<img src='" + f.img + "' alt='" + f.name + "' style='width:440px;height:506px;object-fit:contain;display:block;background:#ffffff;'>";
        var xBtn = makeHotspot(card, 88, 1, 11, 9, "Fermer", function () { backdrop.remove(); });
        xBtn.style.pointerEvents = "auto";
        var pBtn = makeHotspot(card, 24, 84, 52, 13, "Imprimer la fiche prof", function () { window.print(); });
        pBtn.style.pointerEvents = "auto";
        backdrop.appendChild(card);
      } else {
        // Fiche papier déchiré Headmistress Bloodgood calibrée 1:1 sur hackington.jpg
        var cardB = document.createElement("div");
        cardB.style.cssText =
          "position:absolute;left:243px;top:36px;width:440px;height:482px;background:#ffffff;border:3px solid #111;padding:24px 26px;box-sizing:border-box;color:#111111;font-family:'Trebuchet MS',Arial,sans-serif;";
        cardB.innerHTML =
          "<button type='button' id='mh-fb-close' style='position:absolute;right:12px;top:12px;width:30px;height:30px;background:#70e000;color:#000;font-weight:900;font-size:16px;border:2px solid #000;cursor:pointer;'>X</button>" +
          "<div style='overflow:hidden;margin-bottom:20px;'>" +
          "<div style='float:left;width:128px;height:148px;background:#cca4ff;border:3px solid #000;margin-right:18px;text-align:center;padding-top:16px;box-sizing:border-box;'>" +
          "<img src='/assets/bio-art/draculaura_skullette.png' alt='' style='width:78px;height:78px;display:block;margin:0 auto 6px;'>" +
          "<div style='font-size:11px;font-weight:900;color:#111;'>PRINCIPAL</div></div>" +
          "<div style='margin-left:150px;'>" +
          "<div style='color:#b81878;font-size:21px;font-weight:900;line-height:1.15;margin-bottom:8px;'>Headmistress<br>Bloodgood</div>" +
          "<div style='font-size:13px;font-weight:bold;line-height:1.4;color:#222;'>Monster High Administration<br>Nightmare Equine Studies</div>" +
          "</div></div>" +
          "<div style='color:#b81878;font-weight:900;font-size:15px;margin-bottom:6px;'>Favorite Quote:</div>" +
          "<div style='font-size:15px;font-weight:bold;margin-bottom:16px;line-height:1.35;'>" + f.quote + "</div>" +
          "<div style='font-size:13px;line-height:1.45;color:#222;margin-bottom:28px;'>" + f.bio + "</div>" +
          "<div style='text-align:center;'><button type='button' id='mh-fb-print' style='background:#00a8e1;color:#000;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:20px;padding:6px 46px;border:3px solid #000;cursor:pointer;transform:rotate(-1.5deg);'>PRINT</button></div>";
        backdrop.appendChild(cardB);
        cardB.querySelector("#mh-fb-close").onclick = function () { backdrop.remove(); };
        cardB.querySelector("#mh-fb-print").onclick = function () { window.print(); };
      }

      backdrop.onclick = function (e) { if (e.target === backdrop) backdrop.remove(); };
      body.appendChild(backdrop);
    }

    var courses = [
      { id: "mad_science",  name: "Mad Science",          prof: "Mr. Hackington",    room: "Lab 101" },
      { id: "home_ick",     name: "Home Ick",             prof: "Ms. Kindergrubber", room: "Room 204" },
      { id: "clawculus",    name: "Clawculus & Geometry", prof: "Mr. Mummy",         room: "Room 313" },
      { id: "biteology",    name: "Biteology",            prof: "Mr. Hackington",    room: "Lab 102" },
      { id: "dead_lang",    name: "Dead Languages",       prof: "Mr. Rotter",        room: "Room 118" },
      { id: "monster_lit",  name: "Monster Literature",   prof: "Mrs. Kindergrubber",room: "Library" },
      { id: "phys_dead",    name: "Physical Deaducation", prof: "Coach Igor",        room: "Catacombs Gym" },
      { id: "oceanography", name: "Oceanography",         prof: "Ms. Tidal",         room: "Pool Deck" }
    ];

    function renderAcadTab(tab) {
      topBar.querySelectorAll(".mh-atab").forEach(function (b) {
        var act = b.getAttribute("data-atab") === tab;
        b.style.background = act ? "#fff275" : "#00a8e1";
      });

      if (tab === "faculty") {
        body.innerHTML =
          "<div style='padding:14px 20px 8px;font-family:\"Comic Sans MS\",\"Trebuchet MS\",cursive,sans-serif;font-size:15px;color:#dff7e8;'>Click any Monster High faculty dossier on the chalkboard to inspect &amp; print their official card!</div>" +
          "<div id='acad-fac-row' style='position:relative;height:480px;padding:8px 18px;'></div>";
        var row = body.querySelector("#acad-fac-row");
        faculty.forEach(function (f, i) {
          var leftPx = 18 + i * 224;
          var card = document.createElement("button");
          card.type = "button";
          card.style.cssText =
            "position:absolute;left:" + leftPx + "px;top:16px;width:206px;height:426px;padding:10px;background:#ffffff;border:3px solid #000;cursor:pointer;text-align:center;color:#111;box-sizing:border-box;";
          card.innerHTML =
            "<div style='position:absolute;left:56px;top:-11px;width:90px;height:18px;background:" + (i % 2 === 0 ? "#fff275" : "#cca4ff") + ";border:1px solid #333;'></div>" +
            (f.img
              ? "<img src='" + f.img + "' alt='" + f.name + "' style='width:180px;height:310px;object-fit:contain;display:block;margin:6px auto 8px;border:1px solid #ccc;background:#fff;'>"
              : "<div style='width:180px;height:310px;margin:6px auto 8px;background:#cca4ff;border:2px solid #000;padding-top:78px;box-sizing:border-box;'><img src='/assets/bio-art/draculaura_skullette.png' alt='' style='width:84px;height:84px;display:block;margin:0 auto 14px;'><div style='font-weight:900;font-size:15px;color:#111;'>HEADMISTRESS<br>BLOODGOOD</div></div>") +
            "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:19px;color:#ec008c;line-height:1.1;'>" + f.name + "</div>" +
            "<div style='font-size:12px;font-weight:bold;color:#00a8e1;margin-top:3px;'>" + f.subj + "</div>";
          card.onclick = function () { openFacultyCard(f); };
          row.appendChild(card);
        });
      } else if (tab === "honor") {
        var honorList = [
          { name: "Ghoulia Yelps™",  gpa: "4.00", note: "Top of Class — Valedictorian", icon: "/files/icon_twitter_ghoulia.png" },
          { name: "Frankie Stein™",  gpa: "3.95", note: "History & Voltage Excellence",  icon: "/files/icon_twitter_frankie.png" },
          { name: "Cleo de Nile™",   gpa: "3.88", note: "Geometry & Fearleading Captain", icon: "/files/icon_twitter_cleo.png" },
          { name: "Lagoona Blue™",   gpa: "3.85", note: "Oceanography Honors",            icon: "/files/icon_twitter_lagoona.png" },
          { name: "Draculaura™",     gpa: "3.80", note: "Creative Writing Award",         icon: "/files/icon_twitter_draculaura.png" }
        ];
        var myHonor = "";
        try { myHonor = localStorage.getItem("mh_honor_name") || ""; } catch (e) {}
        if (myHonor) {
          honorList.unshift({ name: myHonor, gpa: "4.00", note: "Monster High Honor Student!", icon: "/files/icon_twitter_clawdeen.png" });
        }

        body.innerHTML =
          "<div style='position:absolute;left:28px;top:22px;width:540px;height:500px;background:#132a1e;border:3px dashed #b8dfc6;padding:18px 22px;box-sizing:border-box;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:28px;color:#fff275;margin-bottom:12px;border-bottom:2px solid #b8dfc6;padding-bottom:4px;'>MONSTER HIGH HONOR ROLL</div>" +
          honorList.map(function (h) {
            return "<div style='overflow:hidden;padding:8px 0;border-bottom:1px dashed #3d6b52;'>" +
              "<img src='" + h.icon + "' alt='' style='float:left;width:42px;height:42px;border:2px solid #fff;margin-right:12px;'>" +
              "<div style='float:right;background:#ec008c;color:#fff;font-weight:900;font-size:13px;padding:4px 10px;border:2px solid #000;'>GPA " + h.gpa + "</div>" +
              "<div style='font-weight:900;font-size:15px;color:#ffffff;'>" + escHtml(h.name) + "</div>" +
              "<div style='font-size:12px;color:#b8dfc6;'>" + escHtml(h.note) + "</div></div>";
          }).join("") +
          "</div>" +
          "<div style='position:absolute;left:596px;top:40px;width:302px;background:#fff275;border:3px solid #000;padding:18px;box-sizing:border-box;color:#111;font-family:\"Comic Sans MS\",\"Trebuchet MS\",cursive,sans-serif;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#ec008c;margin-bottom:8px;'>JOIN THE HONOR ROLL!</div>" +
          "<div style='font-size:12.5px;margin-bottom:10px;'>Enter your monster name to pin yourself on the chalkboard Honor Roll:</div>" +
          "<input id='honor-in' type='text' value='" + escHtml(myHonor) + "' placeholder='Your monster name...' style='width:94%;padding:6px;border:2px solid #000;margin-bottom:12px;font-weight:bold;user-select:text;'>" +
          "<button type='button' id='honor-add' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:7px 16px;cursor:pointer;'>PIN MY NAME!</button>" +
          "</div>";

        body.querySelector("#honor-add").onclick = function () {
          var v = (body.querySelector("#honor-in").value || "").trim().slice(0, 32);
          try { localStorage.setItem("mh_honor_name", v); } catch (e) {}
          if (v) pushProfilePatch({ username: v });
          renderAcadTab("honor");
        };
      } else {
        var picked = {};
        try { picked = JSON.parse(localStorage.getItem("mh_course_sched") || "{}"); } catch (e) {}
        if (!Object.keys(picked).length) { picked.mad_science = true; picked.clawculus = true; picked.monster_lit = true; }

        body.innerHTML =
          "<div style='position:absolute;left:24px;top:20px;width:536px;height:508px;background:#ffffff;border:3px solid #000;padding:16px 20px;box-sizing:border-box;color:#111;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#ec008c;border-bottom:2px solid #00a8e1;margin-bottom:10px;'>OFFICIAL COURSE LIST (CLICK TO ADD)</div>" +
          courses.map(function (c) {
            var on = Boolean(picked[c.id]);
            return "<button type='button' class='mh-crs' data-cid='" + c.id + "' style='display:block;width:100%;text-align:left;padding:7px 10px;margin-bottom:6px;cursor:pointer;border:2px solid #000;background:" + (on ? "#fff275" : "#f4f9fc") + ";color:#111;font-family:Trebuchet MS,sans-serif;'>" +
              "<span style='float:right;font-weight:900;color:" + (on ? "#ec008c" : "#00a8e1") + ";'>" + (on ? "ENROLLED" : "+ ADD") + "</span>" +
              "<b>" + c.name + "</b> — " + c.prof + " <span style='color:#666;font-size:11px;'>(" + c.room + ")</span></button>";
          }).join("") +
          "</div>" +
          "<div style='position:absolute;left:584px;top:20px;width:316px;height:508px;background:#e8c49a;border:3px solid #000;padding:16px 18px;box-sizing:border-box;color:#111;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#ec008c;margin-bottom:10px;'>MY CLASS SCHEDULE</div>" +
          "<div id='sched-list' style='background:#fff;border:2px solid #000;padding:10px;min-height:340px;margin-bottom:14px;font-size:13px;line-height:1.6;'></div>" +
          "<button type='button' id='sched-print' style='background:#00a8e1;color:#000;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:19px;padding:6px 26px;border:3px solid #000;cursor:pointer;'>PRINT SCHEDULE</button>" +
          "</div>";

        var listBox = body.querySelector("#sched-list");
        var chosen = courses.filter(function (c) { return picked[c.id]; });
        listBox.innerHTML = chosen.length
          ? chosen.map(function (c, i) { return "<div><b>Period " + (i + 1) + ":</b> " + c.name + "<br><span style='font-size:11px;color:#555;'>" + c.prof + " · " + c.room + "</span></div>"; }).join("<hr style='border:0;border-top:1px dashed #ccc;margin:6px 0;'>")
          : "<i>Click courses on the left to build your Monster High schedule!</i>";

        body.querySelectorAll(".mh-crs").forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute("data-cid");
            picked[id] = !picked[id];
            try { localStorage.setItem("mh_course_sched", JSON.stringify(picked)); } catch (e) {}
            renderAcadTab("courses");
          };
        });
        body.querySelector("#sched-print").onclick = function () { window.print(); };
      }
    }

    topBar.querySelectorAll(".mh-atab").forEach(function (b) {
      b.onclick = function () { renderAcadTab(b.getAttribute("data-atab")); };
    });
    renderAcadTab("faculty");
  }

  /* =========================================================================
   * 4. ATHLETICS — Gymnase Coach Igor + Scoreboard local + 4 Équipes + Printables
   *    Zéro flex/grid, 100 % style Monster High 2013
   * ========================================================================= */
  function mountAthletics(host) {
    var layer = makeLayer(host, 206, 16, 942, 624);

    var gym = document.createElement("div");
    gym.id = "mh-ath-gym";
    gym.style.cssText =
      "position:absolute;left:0;top:0;width:942px;height:624px;background:#241c2c;border:6px solid #000;box-sizing:border-box;overflow:hidden;font-family:'Trebuchet MS',Arial,sans-serif;color:#ffffff;";
    layer.appendChild(gym);

    var topBar = document.createElement("div");
    topBar.style.cssText =
      "position:relative;height:54px;background:#120d18;border-bottom:3px solid #ec008c;padding:10px 16px;box-sizing:border-box;";
    topBar.innerHTML =
      "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:26px;color:#00a8e1;letter-spacing:0.6px;margin-right:22px;vertical-align:middle;'>ATHLETICS</span>" +
      "<button type='button' data-gtab='board' class='mh-gtab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 16px;background:#fff275;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>SCOREBOARD &amp; GAMES</button>" +
      "<button type='button' data-gtab='teams' class='mh-gtab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 16px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>MONSTER TEAMS</button>" +
      "<button type='button' data-gtab='print' class='mh-gtab' style='display:inline-block;vertical-align:middle;padding:6px 16px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>PRINTABLES</button>";
    gym.appendChild(topBar);

    var body = document.createElement("div");
    body.style.cssText = "position:relative;width:930px;height:558px;overflow:hidden;";
    gym.appendChild(body);

    var scores = { "casketball-queen": 1450, "catacombs": 3200 };
    try {
      var savedSc = JSON.parse(localStorage.getItem("mh_ath_scores") || "null");
      if (savedSc) scores = Object.assign(scores, savedSc);
    } catch (e) {}

    if (typeof fetch === "function") {
      fetch("/api/profile")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (p) {
          if (p && p.scores) {
            if (p.scores["casketball-queen"]) scores["casketball-queen"] = Math.max(scores["casketball-queen"], Number(p.scores["casketball-queen"]));
            if (p.scores["catacombs"]) scores["catacombs"] = Math.max(scores["catacombs"], Number(p.scores["catacombs"]));
            if (activeTab === "board") renderGymTab("board");
          }
        })
        .catch(function () {});
    }

    var activeTab = "board";
    var sportsGames = [
      { slug: "casketball-queen", name: "Casketball Queen",      thumb: "/files/game_casketball-Queen135x85_g.jpg", href: "/games/casketball-queen" },
      { slug: "catacombs",        name: "Creeptastic Catacombs", thumb: "/files/135x85_trick-or-trance.jpg",        href: "/catacombs/" },
      { slug: "freaky-footwork",  name: "Freaky Footwork",       thumb: "/files/soccer.png",                        href: "/games/freaky-footwork" },
      { slug: "pom-pom-panic",    name: "Pom-Pom Panic!",        thumb: "/files/promo_pompom_0.jpg",                href: "/games/pom-pom-panic" }
    ];

    var teams = [
      { name: "FEARLEADING SQUAD", captain: "Cleo de Nile™", members: "Cleo, Frankie, Draculaura, Ghoulia", motto: "\"We've got spirit, yes we do! We're Monster High, how 'boo' you?\"", color: "#ec008c", icon: "/files/icon_twitter_cleo.png" },
      { name: "CASKETBALL TEAM",   captain: "Deuce Gorgon™", members: "Deuce, Clawd, Cleo, Manny Taur",     motto: "\"Slam-dunking since 1899 — watch out for the snake-eye pass!\"",     color: "#70e000", icon: "/files/icon_twitter_deuce.png" },
      { name: "SKULLTIMATE ROLLER MAZE", captain: "Lagoona Blue™", members: "Lagoona, Operetta, Ghoulia, Abbey", motto: "\"Fast skates, sharp turns, zero fear in the Catacombs track!\"", color: "#00a8e1", icon: "/files/icon_twitter_lagoona.png" },
      { name: "MONSTER HIGH SWIM TEAM",  captain: "Lagoona Blue™", members: "Lagoona, Gil Webber, Draculaura",   motto: "\"Making a splash in the Monster High pool every scaremester!\"",     color: "#ff9900", icon: "/files/icon_twitter_frankie.png" }
    ];

    function renderGymTab(tab) {
      activeTab = tab;
      topBar.querySelectorAll(".mh-gtab").forEach(function (b) {
        b.style.background = b.getAttribute("data-gtab") === tab ? "#fff275" : "#00a8e1";
      });

      if (tab === "board") {
        body.innerHTML =
          // Coach Igor à gauche
          "<div style='position:absolute;left:18px;top:18px;width:248px;height:520px;background:#16111c;border:3px solid #000;text-align:center;padding:10px;box-sizing:border-box;'>" +
          "<img src='/assets/section-art/igor.jpg' alt='Coach Igor' style='width:222px;height:396px;object-fit:contain;display:block;margin:0 auto 10px;background:#2a2232;border:2px solid #000;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:21px;color:#fff275;'>COACH IGOR</div>" +
          "<div style='font-size:12px;color:#d6cce0;margin-top:4px;'>&ldquo;You can't hide from fitness!&rdquo;</div>" +
          "</div>" +
          // Tableau des scores LED en haut à droite
          "<div style='position:absolute;left:284px;top:18px;width:626px;height:212px;background:#0b0b0e;border:4px solid #6b4222;padding:14px 18px;box-sizing:border-box;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:23px;color:#ff3a9e;margin-bottom:10px;border-bottom:2px solid #333;padding-bottom:4px;'>GYM SCOREBOARD — LOCAL HIGH SCORES</div>" +
          "<div style='overflow:hidden;margin-bottom:10px;'>" +
          "<div style='float:left;width:280px;background:#181820;border:2px solid #333;padding:10px;box-sizing:border-box;'>" +
          "<div style='font-size:11px;color:#00a8e1;font-weight:900;'>CASKETBALL QUEEN</div>" +
          "<div style='font-family:Courier New,monospace;font-size:28px;font-weight:900;color:#ffe600;letter-spacing:2px;' id='sc-cb'>" + scores["casketball-queen"] + "</div>" +
          "</div>" +
          "<div style='float:right;width:280px;background:#181820;border:2px solid #333;padding:10px;box-sizing:border-box;'>" +
          "<div style='font-size:11px;color:#ec008c;font-weight:900;'>CREEPTASTIC CATACOMBS</div>" +
          "<div style='font-family:Courier New,monospace;font-size:28px;font-weight:900;color:#70e000;letter-spacing:2px;' id='sc-cat'>" + scores["catacombs"] + "</div>" +
          "</div></div>" +
          "<div style='font-size:11.5px;color:#cccccc;'>Log your new high score: " +
          "<input id='sc-val' type='number' min='0' max='999999' placeholder='Score...' style='width:96px;padding:3px 6px;border:2px solid #000;font-weight:bold;user-select:text;margin:0 6px;'>" +
          "<button type='button' id='sc-save-cb' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:3px 10px;cursor:pointer;margin-right:6px;'>+ CASKETBALL</button>" +
          "<button type='button' id='sc-save-cat' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:3px 10px;cursor:pointer;'>+ CATACOMBS</button>" +
          "</div></div>" +
          // 4 jeux sportifs officiels cliquables en bas à droite
          "<div style='position:absolute;left:284px;top:246px;width:626px;height:292px;background:#1a1422;border:3px solid #000;padding:14px 16px;box-sizing:border-box;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#fff275;margin-bottom:10px;'>PLAY OFFICIAL SPORTS GAMES</div>" +
          "<div id='ath-games-row' style='position:relative;height:224px;'></div></div>";

        var grow = body.querySelector("#ath-games-row");
        sportsGames.forEach(function (g, i) {
          var col = i % 2;
          var row = Math.floor(i / 2);
          var a = document.createElement("a");
          a.href = g.href;
          a.style.cssText =
            "position:absolute;left:" + (col * 300) + "px;top:" + (row * 112) + "px;width:288px;height:100px;background:#ffffff;border:3px solid #000;padding:7px;box-sizing:border-box;text-decoration:none;color:#111;display:block;";
          a.innerHTML =
            "<img src='" + g.thumb + "' alt='" + g.name + "' style='float:left;width:128px;height:80px;border:2px solid #000;margin-right:10px;object-fit:cover;'>" +
            "<div style='font-weight:900;font-size:13.5px;color:#ec008c;margin-top:6px;'>" + g.name + "</div>" +
            "<div style='display:inline-block;margin-top:10px;background:#00a8e1;color:#000;font-weight:900;font-size:11px;padding:3px 10px;border:2px solid #000;'>PLAY NOW &raquo;</div>";
          grow.appendChild(a);
        });

        function recordScore(slug) {
          var v = parseInt(body.querySelector("#sc-val").value, 10);
          if (!Number.isFinite(v) || v <= 0) return;
          scores[slug] = Math.max(scores[slug] || 0, v);
          try { localStorage.setItem("mh_ath_scores", JSON.stringify(scores)); } catch (e) {}
          var patch = { scores: {} };
          patch.scores[slug] = scores[slug];
          pushProfilePatch(patch);
          renderGymTab("board");
        }
        body.querySelector("#sc-save-cb").onclick = function () { recordScore("casketball-queen"); };
        body.querySelector("#sc-save-cat").onclick = function () { recordScore("catacombs"); };
      } else if (tab === "teams") {
        body.innerHTML = "<div id='ath-teams-wrap' style='position:relative;width:930px;height:558px;'></div>";
        var wrap = body.querySelector("#ath-teams-wrap");
        teams.forEach(function (t, i) {
          var col = i % 2;
          var row = Math.floor(i / 2);
          var card = document.createElement("div");
          card.style.cssText =
            "position:absolute;left:" + (26 + col * 448) + "px;top:" + (24 + row * 260) + "px;width:426px;height:236px;background:#ffffff;border:3px solid #000;padding:16px;box-sizing:border-box;color:#111;";
          card.innerHTML =
            "<div style='background:" + t.color + ";color:#fff;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:21px;padding:5px 10px;border:2px solid #000;margin-bottom:12px;'>" + t.name + "</div>" +
            "<img src='" + t.icon + "' alt='' style='float:left;width:64px;height:64px;border:2px solid #000;margin-right:14px;'>" +
            "<div style='font-size:13px;line-height:1.45;'><b>Captain:</b> " + t.captain + "<br><b>Roster:</b> " + t.members + "</div>" +
            "<div style='clear:both;margin-top:14px;padding:8px 10px;background:#fff275;border:2px dashed #111;font-family:\"Comic Sans MS\",\"Trebuchet MS\",cursive,sans-serif;font-size:12px;'>" + t.motto + "</div>";
          wrap.appendChild(card);
        });
      } else {
        var printables = [
          { title: "Fearleading Tryouts Poster", desc: "Official Monster High Fear Squad tryouts flyer!", img: "/files/promo_pompom_0.jpg", file: "monster-high-fearleading-poster.jpg" },
          { title: "Casketball Score Sheet",     desc: "Track your Casketball Queen matches & high scores.", img: "/files/game_casketball-Queen135x85_g.jpg", file: "monster-high-casketball-sheet.jpg" },
          { title: "Coach Igor's Fitness Award", desc: "\"You can't hide from fitness!\" Official gym badge.", img: "/assets/section-art/igor.jpg", file: "coach-igor-fitness-award.jpg" }
        ];
        body.innerHTML =
          "<div style='padding:18px 24px;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#fff275;'>ATHLETICS PRINTABLES &amp; DOWNLOADS</div>" +
          "<div id='ath-pr-row' style='position:relative;height:460px;'></div>";
        var prow = body.querySelector("#ath-pr-row");
        printables.forEach(function (p, i) {
          var c = document.createElement("div");
          c.style.cssText =
            "position:absolute;left:" + (24 + i * 302) + "px;top:12px;width:282px;height:420px;background:#ffffff;border:3px solid #000;padding:14px;box-sizing:border-box;color:#111;text-align:center;";
          c.innerHTML =
            "<img src='" + p.img + "' alt='" + p.title + "' style='width:246px;height:210px;object-fit:contain;background:#16111c;border:2px solid #000;display:block;margin:0 auto 12px;'>" +
            "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:20px;color:#ec008c;margin-bottom:6px;'>" + p.title + "</div>" +
            "<div style='font-size:12.5px;color:#333;margin-bottom:18px;min-height:42px;'>" + p.desc + "</div>" +
            "<a href='" + p.img + "' download='" + p.file + "' style='display:inline-block;background:#00a8e1;color:#000;font-weight:900;font-size:12px;padding:7px 14px;border:2px solid #000;text-decoration:none;margin-right:8px;'>DOWNLOAD</a>" +
            "<button type='button' class='ath-pr-btn' style='background:#fff275;color:#000;font-weight:900;font-size:12px;padding:7px 14px;border:2px solid #000;cursor:pointer;'>PRINT</button>";
          c.querySelector(".ath-pr-btn").onclick = function () { window.print(); };
          prow.appendChild(c);
        });
      }
    }

    topBar.querySelectorAll(".mh-gtab").forEach(function (b) {
      b.onclick = function () { renderGymTab(b.getAttribute("data-gtab")); };
    });
    renderGymTab("board");
  }

  /* =========================================================================
   * 5. STUDENT LOUNGE — Teen Scream Magazine feuilletable + On the Air with
   *    C.A. Cupid™ + Hangouts (Sweet 1600, Catacombs, Fearbook) — 0 flex/grid
   * ========================================================================= */
  function mountLounge(host) {
    var layer = makeLayer(host, 206, 16, 942, 624);

    var hub = document.createElement("div");
    hub.id = "mh-lounge-hub";
    hub.style.cssText =
      "position:absolute;left:0;top:0;width:942px;height:624px;background:#1c0b24;border:6px solid #000;box-sizing:border-box;overflow:hidden;font-family:'Trebuchet MS',Arial,sans-serif;color:#ffffff;";
    layer.appendChild(hub);

    var topBar = document.createElement("div");
    topBar.style.cssText =
      "position:relative;height:54px;background:#0e0514;border-bottom:3px solid #ec008c;padding:10px 16px;box-sizing:border-box;";
    topBar.innerHTML =
      "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:25px;color:#ec008c;letter-spacing:0.6px;margin-right:20px;vertical-align:middle;'>STUDENT LOUNGE</span>" +
      "<button type='button' data-ltab='mag' class='mh-ltab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 14px;background:#fff275;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>TEEN SCREAM MAGAZINE</button>" +
      "<button type='button' data-ltab='cupid' class='mh-ltab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 14px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>ON THE AIR WITH C.A. CUPID</button>" +
      "<button type='button' data-ltab='hang' class='mh-ltab' style='display:inline-block;vertical-align:middle;padding:6px 14px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>HANGOUTS</button>";
    hub.appendChild(topBar);

    var body = document.createElement("div");
    body.style.cssText = "position:relative;width:930px;height:558px;overflow:hidden;";
    hub.appendChild(body);

    var magPages = [
      {
        title: "COVER — TEEN SCREAM ISSUE #2",
        img: "/files/cda_slide_3.jpg",
        kicker: "OFFICIAL MONSTER HIGH MAGAZINE",
        copy: "Welcome to the Student Lounge edition of Teen Scream! Flip through the pages for the latest Scaris fashion scoops, Ghostly Gossip from Spectra Vondergeist, and Draculaura's Sweet 1600 highlights!"
      },
      {
        title: "PAGE 2 — SCARIS: CITY OF FRIGHTS FASHION",
        img: "/files/cda_slide_4.jpg",
        kicker: "CLAWDEEN'S STYLE REPORT",
        copy: "Polka dots, wrought-iron heels, and dramatic berets are taking over the Monster High hallways this scaremester! Rochelle Goyle & Catrine DeMew share their top Scaris lookbook secrets."
      },
      {
        title: "PAGE 3 — FREAKY FAB 13 CELEBRATION",
        img: "/files/cda_slide_2.jpg",
        kicker: "SPECIAL EVENT",
        copy: "It's your lucky day at Monster High! Friday the 13th is the biggest holiday of the year — check the Digital Fearbook and play Dawn of the Dance to rack up School Spirit points!"
      },
      {
        title: "PAGE 4 — CLASS OF 2013 SPOTLIGHT",
        img: "/files/cda_slide_1.jpg",
        kicker: "MEET THE STUDENT BODIES",
        copy: "From Frankie's 15-day anniversary to Cleo's Fearleading tryouts, visit the Students roster to read all 24 official bios and check everyone's GFF & BF badges!"
      },
      {
        title: "BACK COVER — DIGITAL FEARBOOK",
        img: "/assets/fearbook-pages/toc.jpg",
        kicker: "SIGN & VOTE NOW!",
        copy: "Don't forget to cast your votes in Most Likely, customize your My Memories polaroid, and sign your ghoulfriends' Autographs pages in the official Monster High Digital Fearbook!"
      }
    ];
    var magIdx = 0;

    var cupidQA = [
      {
        from: "Frankie Stein™",
        q: "Every time I get nervous around a cute manster, my bolts spark! Help!",
        a: "Oh sweet ghoul, those sparks are your superpower! True love is all about electricity — own your freaky flaws and the right monster will find your voltage totally captivating."
      },
      {
        from: "Draculaura™",
        q: "Clawd and I want the spookiest date night ever for my Sweet 1600th!",
        a: "Nothing beats a moonlight picnic under the Catacombs arches with vegan cupcakes! Just remember: it's the heart behind the date, not the price tag, that makes a vampire swoon."
      },
      {
        from: "Deuce Gorgon™",
        q: "Cleo got mad because I forgot our 500th-day anniversary. What do I do?",
        a: "Never underestimate a royal apology! Cook her favorite Greek Monster Fusion with extra golden grapes, and tell her she's still the queen of your heart."
      },
      {
        from: "Lagoona Blue™",
        q: "My boyfriend's parents don't understand freshwater vs. saltwater monsters!",
        a: "Love knows no depth, darling! Give them time to see how happy you make each other — patience and kindness dissolve even the toughest waves."
      }
    ];
    var activeQA = 0;
    var customAnswer = "";

    function renderLoungeTab(tab) {
      topBar.querySelectorAll(".mh-ltab").forEach(function (b) {
        b.style.background = b.getAttribute("data-ltab") === tab ? "#fff275" : "#00a8e1";
      });

      if (tab === "mag") {
        var pg = magPages[magIdx];
        body.innerHTML =
          "<div style='position:absolute;left:28px;top:20px;width:874px;height:466px;background:#ffffff;border:4px solid #000;padding:18px 22px;box-sizing:border-box;color:#111;'>" +
          "<div style='background:#ec008c;color:#fff;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:23px;padding:6px 14px;border:2px solid #000;margin-bottom:14px;'>" +
          pg.title + "<span style='float:right;font-family:Trebuchet MS,sans-serif;font-size:13px;line-height:24px;'>PAGE " + (magIdx + 1) + " / " + magPages.length + "</span></div>" +
          "<img src='" + pg.img + "' alt='" + pg.title + "' style='width:822px;height:262px;object-fit:cover;border:3px solid #000;display:block;margin:0 auto 14px;background:#000;'>" +
          "<div style='font-size:12px;font-weight:900;color:#00a8e1;margin-bottom:4px;'>" + pg.kicker + "</div>" +
          "<div style='font-size:14px;line-height:1.45;color:#111;'>" + pg.copy + "</div>" +
          "</div>" +
          "<div style='position:absolute;left:28px;top:498px;width:874px;text-align:center;'>" +
          "<button type='button' id='mag-prev' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:7px 20px;cursor:pointer;margin-right:16px;'>&laquo; PREV PAGE</button>" +
          "<span style='font-weight:900;color:#fff275;font-size:13px;'>ISSUE #2 · SPRING 2013</span>" +
          "<button type='button' id='mag-next' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:7px 20px;cursor:pointer;margin-left:16px;'>NEXT PAGE &raquo;</button>" +
          "</div>";

        body.querySelector("#mag-prev").onclick = function () {
          magIdx = (magIdx - 1 + magPages.length) % magPages.length;
          renderLoungeTab("mag");
        };
        body.querySelector("#mag-next").onclick = function () {
          magIdx = (magIdx + 1) % magPages.length;
          renderLoungeTab("mag");
        };
      } else if (tab === "cupid") {
        var curQ = cupidQA[activeQA];
        body.innerHTML =
          // Studio C.A. Cupid à gauche
          "<div style='position:absolute;left:20px;top:20px;width:300px;height:518px;background:#2a0820;border:3px solid #000;padding:14px;box-sizing:border-box;text-align:center;'>" +
          "<div style='background:#ec008c;color:#fff;font-weight:900;font-size:13px;padding:4px 8px;border:2px solid #000;margin-bottom:10px;'>ON THE AIR · LIVE FROM THE CATACOMBS</div>" +
          "<img src='/assets/section-art/radio_cupid.jpg' alt='On the Air with C.A. Cupid' style='width:266px;height:190px;object-fit:cover;border:2px solid #000;display:block;margin:0 auto 10px;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#ff8ad4;margin-bottom:8px;'>C.A. CUPID&#8482;</div>" +
          "<div style='font-size:11.5px;color:#ffd8ee;margin-bottom:10px;'>Select a caller letter below or ask your own monster love question!</div>" +
          cupidQA.map(function (item, i) {
            return "<button type='button' class='cup-q' data-qi='" + i + "' style='display:block;width:100%;text-align:left;padding:6px 8px;margin-bottom:6px;cursor:pointer;border:2px solid #000;background:" + (i === activeQA && !customAnswer ? "#fff275" : "#441034") + ";color:" + (i === activeQA && !customAnswer ? "#000" : "#fff") + ";font-weight:bold;font-size:12px;'>Letter from " + item.from + "</button>";
          }).join("") +
          "</div>" +
          // Réponse radio + formulaire question à droite
          "<div style='position:absolute;left:336px;top:20px;width:574px;height:316px;background:#ffffff;border:3px solid #000;padding:18px 20px;box-sizing:border-box;color:#111;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#ec008c;border-bottom:2px solid #ec008c;margin-bottom:12px;'>" + (customAnswer ? "LIVE CALLER QUESTION" : "DEAR C.A. CUPID — FROM " + curQ.from.toUpperCase()) + "</div>" +
          "<div style='padding:10px 12px;background:#fff275;border:2px dashed #111;font-size:13.5px;font-weight:bold;margin-bottom:14px;'>" + (customAnswer ? escHtml(customAnswer.q) : "&ldquo;" + escHtml(curQ.q) + "&rdquo;") + "</div>" +
          "<div style='font-size:12px;font-weight:900;color:#ec008c;margin-bottom:4px;'>C.A. CUPID'S ADVICE:</div>" +
          "<div style='font-size:14px;line-height:1.5;color:#111;'>" + (customAnswer ? escHtml(customAnswer.a) : escHtml(curQ.a)) + "</div>" +
          "</div>" +
          "<div style='position:absolute;left:336px;top:352px;width:574px;height:186px;background:#cca4ff;border:3px solid #000;padding:14px 18px;box-sizing:border-box;color:#111;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:21px;color:#111;margin-bottom:6px;'>ASK C.A. CUPID A QUESTION!</div>" +
          "<textarea id='cup-in' placeholder='Dear C.A. Cupid, my crush at Monster High...' style='width:98%;height:68px;border:2px solid #000;padding:6px;font-size:12.5px;resize:none;user-select:text;margin-bottom:8px;box-sizing:border-box;'></textarea>" +
          "<button type='button' id='cup-send' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:6px 18px;cursor:pointer;'>SEND ON AIR!</button>" +
          "</div>";

        body.querySelectorAll(".cup-q").forEach(function (b) {
          b.onclick = function () {
            customAnswer = "";
            activeQA = parseInt(b.getAttribute("data-qi"), 10) || 0;
            renderLoungeTab("cupid");
          };
        });
        body.querySelector("#cup-send").onclick = function () {
          var qText = (body.querySelector("#cup-in").value || "").trim();
          if (!qText) return;
          var tips = [
            "Trust your monster instincts, darling! Be 100% yourself — true ghoulfriends and crushes always fall for authentic hearts.",
            "My arrows never miss when you lead with kindness! Invite them to the Creepateria or Student Lounge and let the sparks fly.",
            "Remember what I always say on the air: love is scary-sweet when you embrace every freaky flaw!"
          ];
          customAnswer = { q: qText, a: tips[qText.length % tips.length] };
          pushProfilePatch({ fearbook: { kv: { mh_cupid_last_q: qText } } });
          renderLoungeTab("cupid");
        };
      } else {
        var hangouts = [
          { title: "Draculaura's Sweet 1600",   desc: "Help plan the spookiest 1600th birthday party!",   img: "/assets/section-art/sweet1600.jpg",  href: "/games/sweet-1600" },
          { title: "Creeptastic Catacombs",     desc: "Explore the tunnels beneath Monster High!",        img: "/assets/section-art/catacombs.jpg",  href: "/catacombs/" },
          { title: "Digital Fearbook",          desc: "Flip all 40 pages, vote Most Likely & sign!",      img: "/assets/fearbook-pages/cp12.jpg",    href: "/fearbook" },
          { title: "Teen Scream Photo Shoot",   desc: "Style the ghouls for the Teen Scream cover!",      img: "/files/mh_promo_image.jpg",          href: "/games/photoshoot" }
        ];
        body.innerHTML = "<div id='lounge-hang-wrap' style='position:relative;width:930px;height:558px;'></div>";
        var wrap = body.querySelector("#lounge-hang-wrap");
        hangouts.forEach(function (h, i) {
          var col = i % 2;
          var row = Math.floor(i / 2);
          var a = document.createElement("a");
          a.href = h.href;
          a.style.cssText =
            "position:absolute;left:" + (26 + col * 448) + "px;top:" + (22 + row * 262) + "px;width:426px;height:240px;background:#ffffff;border:3px solid #000;padding:12px;box-sizing:border-box;text-decoration:none;color:#111;display:block;";
          a.innerHTML =
            "<img src='" + h.img + "' alt='" + h.title + "' style='width:396px;height:142px;object-fit:cover;border:2px solid #000;display:block;margin-bottom:8px;background:#000;'>" +
            "<span style='float:right;background:#00a8e1;color:#000;font-weight:900;font-size:12px;padding:6px 14px;border:2px solid #000;margin-top:4px;'>OPEN &raquo;</span>" +
            "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:21px;color:#ec008c;'>" + h.title + "</div>" +
            "<div style='font-size:12px;color:#333;'>" + h.desc + "</div>";
          wrap.appendChild(a);
        });
      }
    }

    topBar.querySelectorAll(".mh-ltab").forEach(function (b) {
      b.onclick = function () { renderLoungeTab(b.getAttribute("data-ltab")); };
    });
    renderLoungeTab("mag");
  }

  /* =========================================================================
   * 6. THE ARTS — Lecteur audio 2013 + Paroles officielles + Wallpapers & Icons
   *    100 % offline, zéro flex/grid, zéro lightbox moderne
   * ========================================================================= */
  function mountArts(host) {
    var layer = makeLayer(host, 206, 16, 942, 624);

    var studio = document.createElement("div");
    studio.id = "mh-arts-studio";
    studio.style.cssText =
      "position:absolute;left:0;top:0;width:942px;height:624px;background:#1a0e24;border:6px solid #000;box-sizing:border-box;overflow:hidden;font-family:'Trebuchet MS',Arial,sans-serif;color:#ffffff;";
    layer.appendChild(studio);

    var topBar = document.createElement("div");
    topBar.style.cssText =
      "position:relative;height:54px;background:#0e0614;border-bottom:3px solid #ec008c;padding:10px 16px;box-sizing:border-box;";
    topBar.innerHTML =
      "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:26px;color:#ec008c;letter-spacing:0.6px;margin-right:22px;vertical-align:middle;'>THE ARTS</span>" +
      "<button type='button' data-arttab='music' class='mh-arttab' style='display:inline-block;vertical-align:middle;margin-right:8px;padding:6px 16px;background:#fff275;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>MUSIC &amp; LYRICS</button>" +
      "<button type='button' data-arttab='gallery' class='mh-arttab' style='display:inline-block;vertical-align:middle;padding:6px 16px;background:#00a8e1;color:#000;font-weight:900;font-size:12px;border:2px solid #000;cursor:pointer;'>WALLPAPERS &amp; ICONS</button>";
    studio.appendChild(topBar);

    var body = document.createElement("div");
    body.style.cssText = "position:relative;width:930px;height:558px;overflow:hidden;";
    studio.appendChild(body);

    var tracks = [
      { id: "fright", title: "Monster High Fright Song", sheet: "/assets/section-art/fright_song.jpg", audio: "/games-swf/dawn-of-dance-game/play.monsterhigh.com/en-ca/mp3/MH_Freaky_64k.mp3" },
      { id: "weare",  title: "We Are Monster High",      sheet: "/assets/section-art/we_are_mh.jpg",   audio: "/files/we_are_monster_high.mp3" }
    ];
    var activeTrack = tracks[0];
    var audioEl = document.createElement("audio");
    audioEl.preload = "metadata";
    audioEl.src = activeTrack.audio;
    studio.appendChild(audioEl);

    function fmtTime(sec) {
      if (!Number.isFinite(sec) || sec < 0) return "00:00";
      var m = Math.floor(sec / 60);
      var s = Math.floor(sec % 60);
      return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    }

    function renderArtsTab(tab) {
      topBar.querySelectorAll(".mh-arttab").forEach(function (b) {
        b.style.background = b.getAttribute("data-arttab") === tab ? "#fff275" : "#00a8e1";
      });

      if (tab === "music") {
        body.innerHTML =
          // Lecteur audio 2013 à gauche
          "<div style='position:absolute;left:20px;top:20px;width:308px;height:518px;background:#12081a;border:3px solid #000;padding:16px;box-sizing:border-box;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:23px;color:#00a8e1;margin-bottom:10px;border-bottom:2px solid #ec008c;padding-bottom:4px;'>MONSTER STEREO DECK</div>" +
          "<div style='background:#000;border:2px solid #444;padding:10px;margin-bottom:14px;'>" +
          "<div id='art-now' style='font-weight:900;font-size:13px;color:#fff275;margin-bottom:6px;'>" + activeTrack.title + "</div>" +
          "<div style='height:10px;background:#261a30;border:1px solid #555;margin-bottom:6px;overflow:hidden;'><div id='art-bar' style='height:10px;width:0%;background:#ec008c;'></div></div>" +
          "<div id='art-time' style='font-family:Courier New,monospace;font-size:12px;color:#00a8e1;'>00:00 / 00:00</div>" +
          "</div>" +
          "<div style='margin-bottom:18px;text-align:center;'>" +
          "<button type='button' id='art-play' style='background:#70e000;color:#000;font-weight:900;border:2px solid #000;padding:6px 14px;cursor:pointer;margin-right:6px;'>PLAY</button>" +
          "<button type='button' id='art-pause' style='background:#fff275;color:#000;font-weight:900;border:2px solid #000;padding:6px 14px;cursor:pointer;margin-right:6px;'>PAUSE</button>" +
          "<button type='button' id='art-stop' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:6px 14px;cursor:pointer;'>STOP</button>" +
          "</div>" +
          "<div style='font-size:11px;font-weight:900;color:#ccc;margin-bottom:8px;'>SELECT OFFICIAL SONG &amp; LYRIC SHEET:</div>" +
          tracks.map(function (t) {
            var on = t.id === activeTrack.id;
            return "<button type='button' class='art-trk' data-tid='" + t.id + "' style='display:block;width:100%;text-align:left;padding:9px 10px;margin-bottom:8px;cursor:pointer;border:2px solid #000;background:" + (on ? "#ec008c" : "#261436") + ";color:#fff;font-weight:900;font-size:12.5px;'>&#9835; " + t.title + "</button>";
          }).join("") +
          "<div style='margin-top:20px;text-align:center;'>" +
          "<button type='button' id='art-print' style='background:#00a8e1;color:#000;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:19px;padding:6px 24px;border:2px solid #000;cursor:pointer;'>PRINT LYRICS</button>" +
          "</div></div>" +
          // Feuille de paroles officielle en grand à droite
          "<div style='position:absolute;left:344px;top:20px;width:566px;height:518px;background:#ffffff;border:3px solid #000;padding:10px;box-sizing:border-box;overflow:auto;text-align:center;'>" +
          "<img id='art-sheet' src='" + activeTrack.sheet + "' alt='" + activeTrack.title + "' style='max-width:100%;max-height:492px;object-fit:contain;display:block;margin:0 auto;'>" +
          "</div>";

        var bar = body.querySelector("#art-bar");
        var timeEl = body.querySelector("#art-time");
        audioEl.ontimeupdate = function () {
          if (!bar || !timeEl) return;
          var pct = audioEl.duration ? Math.min(100, (audioEl.currentTime / audioEl.duration) * 100) : 0;
          bar.style.width = pct.toFixed(1) + "%";
          timeEl.textContent = fmtTime(audioEl.currentTime) + " / " + fmtTime(audioEl.duration);
        };
        body.querySelector("#art-play").onclick = function () { audioEl.play().catch(function () {}); };
        body.querySelector("#art-pause").onclick = function () { audioEl.pause(); };
        body.querySelector("#art-stop").onclick = function () { audioEl.pause(); audioEl.currentTime = 0; };
        body.querySelector("#art-print").onclick = function () { window.print(); };
        body.querySelectorAll(".art-trk").forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute("data-tid");
            activeTrack = tracks.find(function (t) { return t.id === id; }) || tracks[0];
            audioEl.pause();
            audioEl.src = activeTrack.audio;
            renderArtsTab("music");
          };
        });
      } else {
        var wallpapers = [
          { title: "Monster High Class of 2013", img: "/files/cda_slide_1.jpg", file: "mh-wallpaper-class-2013.jpg" },
          { title: "Freaky Fab 13",              img: "/files/cda_slide_2.jpg", file: "mh-wallpaper-freaky-fab-13.jpg" },
          { title: "Monster High Magazine",      img: "/files/cda_slide_3.jpg", file: "mh-wallpaper-magazine-2013.jpg" },
          { title: "Scaris: City of Frights",    img: "/files/cda_slide_4.jpg", file: "mh-wallpaper-scaris.jpg" }
        ];
        var icons = [
          { name: "Frankie",    img: "/files/icon_twitter_frankie.png" },
          { name: "Draculaura", img: "/files/icon_twitter_draculaura.png" },
          { name: "Clawdeen",   img: "/files/icon_twitter_clawdeen.png" },
          { name: "Cleo",       img: "/files/icon_twitter_cleo.png" },
          { name: "Lagoona",    img: "/files/icon_twitter_lagoona.png" },
          { name: "Deuce",      img: "/files/icon_twitter_deuce.png" },
          { name: "Ghoulia",    img: "/files/icon_twitter_ghoulia.png" },
          { name: "Frankie Skullette",    img: "/assets/bio-art/frankie_skullette.png" },
          { name: "Draculaura Skullette", img: "/assets/bio-art/draculaura_skullette.png" },
          { name: "Cleo Skullette",       img: "/assets/bio-art/cleo_skullette.png" },
          { name: "Lagoona Skullette",    img: "/assets/bio-art/lagoona_skullette.png" },
          { name: "Abbey Skullette",      img: "/assets/bio-art/abbey_skullette.png" }
        ];

        body.innerHTML =
          "<div style='padding:14px 20px 6px;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#fff275;'>OFFICIAL G1 WALLPAPERS (1-CLICK DOWNLOAD)</div>" +
          "<div style='position:relative;height:218px;margin:0 20px;'>" +
          wallpapers.map(function (w, i) {
            return "<div style='position:absolute;left:" + (i * 224) + "px;top:4px;width:214px;height:204px;background:#fff;border:3px solid #000;padding:8px;box-sizing:border-box;text-align:center;color:#111;'>" +
              "<img src='" + w.img + "' alt='" + w.title + "' style='width:192px;height:112px;object-fit:cover;border:2px solid #000;display:block;margin:0 auto 8px;'>" +
              "<div style='font-weight:900;font-size:12px;margin-bottom:8px;white-space:nowrap;overflow:hidden;'>" + w.title + "</div>" +
              "<a href='" + w.img + "' download='" + w.file + "' style='display:inline-block;background:#00a8e1;color:#000;font-weight:900;font-size:11px;padding:4px 12px;border:2px solid #000;text-decoration:none;'>DOWNLOAD HD</a></div>";
          }).join("") +
          "</div>" +
          "<div style='padding:12px 20px 6px;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#00a8e1;'>OFFICIAL AVATARS &amp; SKULLETTE ICONS (CLICK TO DOWNLOAD)</div>" +
          "<div style='margin:0 20px;background:#12081a;border:3px solid #000;padding:12px;'>" +
          icons.map(function (ic) {
            var fn = "mh-icon-" + ic.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png";
            return "<a href='" + ic.img + "' download='" + fn + "' title='Download " + ic.name + "' style='display:inline-block;width:62px;height:62px;margin:4px 5px;background:#fff;border:2px solid #000;padding:4px;box-sizing:border-box;vertical-align:top;text-align:center;'>" +
              "<img src='" + ic.img + "' alt='" + ic.name + "' style='width:50px;height:50px;object-fit:contain;display:block;border:0;'></a>";
          }).join("") +
          "</div>";
      }
    }

    topBar.querySelectorAll(".mh-arttab").forEach(function (b) {
      b.onclick = function () { renderArtsTab(b.getAttribute("data-arttab")); };
    });
    renderArtsTab("music");
  }

  /* =========================================================================
   * 7. VIDEOS — Lecteur Webisodes G1 2013 (#000000, bannière bleue/rose,
   *    Volumes 1 à 4 + vrai video_schedule.xml + lecture locale site/videos/)
   * ========================================================================= */
  function mountVideos(host) {
    var layer = makeLayer(host, 206, 16, 942, 624);

    var theater = document.createElement("div");
    theater.id = "mh-videos-theater";
    theater.style.cssText =
      "position:absolute;left:0;top:0;width:942px;height:624px;background:#000000;border:6px solid #00a8e1;box-sizing:border-box;overflow:hidden;font-family:'Trebuchet MS',Arial,sans-serif;color:#ffffff;";
    layer.appendChild(theater);

    var topBar = document.createElement("div");
    topBar.style.cssText =
      "position:relative;height:54px;background:#ec008c;border-bottom:4px solid #00a8e1;padding:9px 14px;box-sizing:border-box;";
    topBar.innerHTML =
      "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:27px;color:#ffffff;letter-spacing:0.8px;margin-right:16px;vertical-align:middle;text-shadow:2px 2px 0 #000;'>VIDEOS</span>" +
      "<button type='button' data-vtab='vol1' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:6px;padding:6px 11px;background:#fff275;color:#000;font-weight:900;font-size:11.5px;border:2px solid #000;cursor:pointer;'>VOL. 1</button>" +
      "<button type='button' data-vtab='vol2' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:6px;padding:6px 11px;background:#00a8e1;color:#000;font-weight:900;font-size:11.5px;border:2px solid #000;cursor:pointer;'>VOL. 2</button>" +
      "<button type='button' data-vtab='vol3' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:6px;padding:6px 11px;background:#00a8e1;color:#000;font-weight:900;font-size:11.5px;border:2px solid #000;cursor:pointer;'>VOL. 3</button>" +
      "<button type='button' data-vtab='vol4' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:6px;padding:6px 11px;background:#00a8e1;color:#000;font-weight:900;font-size:11.5px;border:2px solid #000;cursor:pointer;'>VOL. 4</button>" +
      "<button type='button' data-vtab='schedule' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:6px;padding:6px 11px;background:#00a8e1;color:#000;font-weight:900;font-size:11.5px;border:2px solid #000;cursor:pointer;'>SCHEDULE 2013</button>" +
      "<button type='button' data-vtab='import' class='mh-vtab' style='display:inline-block;vertical-align:middle;padding:6px 11px;background:#111;color:#fff275;font-weight:900;font-size:11.5px;border:2px solid #000;cursor:pointer;'>IMPORT LOCAL</button>";
    theater.appendChild(topBar);

    var body = document.createElement("div");
    body.style.cssText = "position:relative;width:930px;height:558px;background:#000000;overflow:hidden;";
    theater.appendChild(body);

    // Catalogue officiel des webisodes Monster High G1 (Vol. 1 à Vol. 4, 2010–2013)
    var CATALOG = {
      vol1: [
        { slug: "welcome-to-monster-high-intro", ep: "00", title: "Welcome to Monster High (Official G1 Flash Intro)", year: "2010", swf: "/assets/en-US/pages/home/home_intro.swf" },
        { slug: "jaundice-brothers", ep: "01", title: "Jaundice Brothers", year: "2010" },
        { slug: "talon-show", ep: "02", title: "Talon Show", year: "2010" },
        { slug: "fear-squad", ep: "03", title: "Fear Squad", year: "2010" },
        { slug: "substitute-creature", ep: "04", title: "Substitute Creature", year: "2010" },
        { slug: "party-planners", ep: "05", title: "Party Planners", year: "2010" },
        { slug: "blue-lagoona", ep: "06", title: "Blue Lagoona", year: "2010" },
        { slug: "copy-canine", ep: "07", title: "Copy Canine", year: "2010" },
        { slug: "the-hot-boy", ep: "08", title: "The Hot Boy", year: "2010" },
        { slug: "bad-scare-day", ep: "09", title: "Bad Scare Day", year: "2010" },
        { slug: "photo-finished", ep: "10", title: "Photo Finished", year: "2010" }
      ],
      vol2: [
        { slug: "scream-building", ep: "01", title: "Scream Building", year: "2011" },
        { slug: "why-we-fright", ep: "02", title: "Why We Fright", year: "2011" },
        { slug: "fear-a-mid-power", ep: "03", title: "Fear-a-Mid Power", year: "2011" },
        { slug: "beast-friends", ep: "04", title: "Beast Friends", year: "2011" },
        { slug: "varsity-boos", ep: "05", title: "Varsity Boos", year: "2011" },
        { slug: "gloomsday", ep: "06", title: "Gloomsday", year: "2011" },
        { slug: "falling-spirits", ep: "07", title: "Falling Spirits", year: "2011" },
        { slug: "fatal-error", ep: "08", title: "Fatal Error", year: "2011" },
        { slug: "screech-to-the-beach", ep: "09", title: "Screech to the Beach", year: "2011" },
        { slug: "witch-trials", ep: "10", title: "Witch Trials", year: "2011" }
      ],
      vol3: [
        { slug: "dodgeskull", ep: "01", title: "Dodgeskull", year: "2011" },
        { slug: "hoodoo-that-voodoo-that-you-do", ep: "02", title: "HooDoo That Voodoo That You Do", year: "2012" },
        { slug: "i-only-have-eye-for-you", ep: "03", title: "I Only Have Eye for You", year: "2012" },
        { slug: "fright-on", ep: "04", title: "Fright On! (Special)", year: "2012" },
        { slug: "why-do-ghouls-fall-in-love", ep: "05", title: "Why Do Ghouls Fall in Love?", year: "2012" },
        { slug: "home-ick", ep: "06", title: "Home Ick", year: "2012" },
        { slug: "ghostly-gossip", ep: "07", title: "Ghostly Gossip", year: "2012" },
        { slug: "hiss-teria", ep: "08", title: "Hiss-teria", year: "2012" },
        { slug: "phantom-of-the-oprea", ep: "09", title: "Phantom of the Oprea", year: "2012" },
        { slug: "the-ghoul-next-door", ep: "10", title: "The Ghoul Next Door", year: "2012" }
      ],
      vol4: [
        { slug: "freaky-fridate", ep: "01", title: "Freaky Fridate", year: "2013" },
        { slug: "the-ghoulest-season", ep: "02", title: "The Ghoulest Season", year: "2013" },
        { slug: "all-that-spazz", ep: "03", title: "All That Spazz", year: "2013" },
        { slug: "scare-itage", ep: "04", title: "Scare-itage", year: "2013" },
        { slug: "tough-as-scales", ep: "05", title: "Tough As Scales", year: "2013" },
        { slug: "tree-of-unlife", ep: "06", title: "Tree of Unlife", year: "2013" },
        { slug: "no-ghouls-allowed", ep: "07", title: "No Ghouls Allowed", year: "2013" },
        { slug: "i-scream-you-scream", ep: "08", title: "I Scream You Scream", year: "2013" }
      ]
    };

    var localFiles = [];
    var scheduleItems = [];
    var activeTab = "vol1";
    var activeEpIdx = 0;

    function findLocalFile(ep, volKey) {
      for (var i = 0; i < localFiles.length; i++) {
        var f = localFiles[i];
        if (f.slug === ep.slug || f.slug.indexOf(ep.slug) !== -1 || ep.slug.indexOf(f.slug) !== -1) {
          if (f.volume === volKey || f.volume === "local" || f.volume === "specials") return f;
        }
      }
      return null;
    }

    function getPlaylist(volKey) {
      var base = (CATALOG[volKey] || []).map(function (ep) {
        var lf = findLocalFile(ep, volKey);
        return {
          slug: ep.slug,
          ep: ep.ep,
          title: ep.title,
          year: ep.year,
          swf: ep.swf || null,
          url: lf ? lf.url : null,
          localName: lf ? lf.name : null
        };
      });
      var matchedUrls = {};
      base.forEach(function (x) { if (x.url) matchedUrls[x.url] = true; });
      localFiles.forEach(function (f) {
        if (matchedUrls[f.url]) return;
        if (f.volume === volKey || (volKey === "vol4" && (f.volume === "local" || f.volume === "specials"))) {
          base.push({
            slug: f.slug,
            ep: "MP4",
            title: f.name.replace(/\.(?:mp4|webm)$/i, ""),
            year: "Local",
            swf: null,
            url: f.url,
            localName: f.name
          });
        }
      });
      return base;
    }

    function renderVideoTab(tab) {
      activeTab = tab;
      topBar.querySelectorAll(".mh-vtab").forEach(function (b) {
        var act = b.getAttribute("data-vtab") === tab;
        if (b.getAttribute("data-vtab") === "import") {
          b.style.background = act ? "#fff275" : "#111111";
          b.style.color = act ? "#000000" : "#fff275";
        } else {
          b.style.background = act ? "#fff275" : "#00a8e1";
          b.style.color = "#000000";
        }
      });

      if (tab === "schedule") {
        body.innerHTML =
          "<div style='position:absolute;left:24px;top:20px;width:882px;height:518px;background:#101016;border:3px solid #ec008c;padding:18px 22px;box-sizing:border-box;overflow:auto;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:26px;color:#00a8e1;border-bottom:2px solid #ec008c;padding-bottom:6px;margin-bottom:14px;'>OFFICIAL 2013 VIDEO SCHEDULE (video_schedule.xml)</div>" +
          "<div style='font-size:12.5px;color:#cccccc;margin-bottom:14px;'>Calendrier authentique extrait directement de <code>/assets/en-US/global/xml/video_schedule.xml</code> (printemps 2013).</div>" +
          (scheduleItems.length
            ? scheduleItems.map(function (it) {
                return "<div style='overflow:hidden;padding:9px 12px;margin-bottom:8px;background:#1b1524;border:2px solid #333;'>" +
                  "<span style='float:left;width:72px;background:#ec008c;color:#fff;font-weight:900;font-size:13px;text-align:center;padding:3px 6px;border:2px solid #000;margin-right:14px;'>" + escHtml(it.date) + "</span>" +
                  "<span style='font-weight:900;font-size:15px;color:#fff275;line-height:26px;'>" + escHtml(it.copy) + "</span></div>";
              }).join("")
            : "<div style='color:#ff8ad4;font-weight:bold;'>Chargement du calendrier officiel...</div>") +
          "</div>";
        return;
      }

      if (tab === "import") {
        body.innerHTML =
          "<div style='position:absolute;left:24px;top:20px;width:882px;height:518px;background:#101016;border:3px solid #00a8e1;padding:18px 22px;box-sizing:border-box;overflow:auto;color:#ffffff;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:25px;color:#ec008c;border-bottom:2px solid #00a8e1;padding-bottom:6px;margin-bottom:14px;'>GUIDE D'IMPORT AUTOMATIQUE — WEBISODES G1 LOCAUX</div>" +
          "<div style='font-size:13px;line-height:1.55;margin-bottom:14px;color:#e6e6e6;'>" +
          "Par respect du droit d'auteur (DMCA), les fichiers MP4 des webisodes ne sont pas distribués sur GitHub. Placez vos copies personnelles (référence communautaire : <b style='color:#00a8e1;'>ghoulsarchive-g1.carrd.co</b>) dans <code style='color:#fff275;'>site/videos/</code> pour une lecture 100 % hors-ligne avec streaming HTTP 206.</div>" +
          "<div style='background:#000;border:2px solid #ec008c;padding:12px 14px;margin-bottom:14px;font-family:Courier New,monospace;font-size:12.5px;color:#70e000;'>" +
          "# Import automatique avec classement Vol. 1 à Vol. 4 :<br>" +
          "node tools/import-videos.mjs \"C:\\Chemin\\Vers\\Vos\\Webisodes\"<br><br>" +
          "# Aperçu sans copier (--dry-run) :<br>" +
          "node tools/import-videos.mjs \"C:\\Chemin\\Vers\\Vos\\Webisodes\" --dry-run</div>" +
          "<div style='font-size:12.5px;color:#ccc;margin-bottom:16px;'><b>Arborescence reconnue automatiquement :</b> <code>site/videos/vol1/*.mp4</code>, <code>vol2/</code>, <code>vol3/</code>, <code>vol4/</code>, <code>specials/</code> (formats <b>.mp4</b> et <b>.webm</b>).<br>" +
          "<b>Fichiers locaux actuellement détectés :</b> <span style='color:#fff275;font-weight:900;'>" + localFiles.length + "</span></div>" +
          "<button type='button' id='vid-refresh' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:8px 18px;cursor:pointer;font-size:13px;'>ACTUALISER LA LISTE LOCALE</button>" +
          "</div>";
        body.querySelector("#vid-refresh").onclick = function () {
          fetchLocalVideos(function () { renderVideoTab("import"); });
        };
        return;
      }

      var list = getPlaylist(tab);
      if (activeEpIdx >= list.length) activeEpIdx = 0;
      var cur = list[activeEpIdx] || null;

      body.innerHTML =
        // Lecteur principal à gauche (#000000, cadre bleu/rose)
        "<div style='position:absolute;left:16px;top:16px;width:560px;height:526px;background:#0a0a0e;border:3px solid #ec008c;box-sizing:border-box;padding:10px;'>" +
        "<div id='vid-stage' style='position:relative;width:534px;height:360px;background:#000000;border:2px solid #00a8e1;overflow:hidden;'></div>" +
        "<div style='margin-top:10px;padding:10px 12px;background:#14101c;border:2px solid #333;height:122px;box-sizing:border-box;'>" +
        "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:22px;color:#fff275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" + (cur ? escHtml(cur.title) : "Select a Webisode") + "</div>" +
        "<div style='font-size:12px;color:#00a8e1;font-weight:bold;margin:4px 0 10px;'>" +
        (cur ? escHtml(tab.toUpperCase() + " · EP " + cur.ep + " · " + cur.year) : "") +
        (cur && cur.url ? " · <span style='color:#70e000;'>MP4 LOCAL PRÊT</span>" : cur && cur.swf ? " · <span style='color:#70e000;'>FLASH G1 LOCAL</span>" : " · <span style='color:#ff8ad4;'>NON IMPORTÉ LOCALEMENT</span>") +
        "</div>" +
        "<button type='button' id='vid-prev' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:5px 14px;cursor:pointer;margin-right:8px;font-size:12px;'>&laquo; PREV</button>" +
        "<button type='button' id='vid-next' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:5px 14px;cursor:pointer;margin-right:8px;font-size:12px;'>NEXT &raquo;</button>" +
        "<button type='button' id='vid-go-imp' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:5px 12px;cursor:pointer;font-size:11.5px;float:right;'>GUIDE D'IMPORT</button>" +
        "</div></div>" +
        // Playlist du volume à droite
        "<div style='position:absolute;left:590px;top:16px;width:324px;height:526px;background:#100c16;border:3px solid #00a8e1;box-sizing:border-box;'>" +
        "<div style='background:#00a8e1;color:#000;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:20px;padding:6px 10px;border-bottom:2px solid #000;'>" +
        escHtml(tab.toUpperCase()) + " PLAYLIST <span style='float:right;font-family:Trebuchet MS,sans-serif;font-size:12px;font-weight:900;line-height:22px;'>" + list.length + " EP</span></div>" +
        "<div id='vid-list' style='height:480px;overflow-y:auto;padding:8px;box-sizing:border-box;'></div></div>";

      var stage = body.querySelector("#vid-stage");
      if (cur && cur.url) {
        var v = document.createElement("video");
        v.controls = true;
        v.preload = "metadata";
        v.src = cur.url;
        v.style.cssText = "width:534px;height:360px;background:#000;display:block;";
        stage.appendChild(v);
      } else if (cur && cur.swf && window.RufflePlayer && typeof window.RufflePlayer.newest === "function") {
        var rp = window.RufflePlayer.newest().createPlayer();
        rp.style.cssText = "width:534px;height:360px;display:block;";
        stage.appendChild(rp);
        rp.load({ url: cur.swf, backgroundColor: "#000000" });
      } else if (cur) {
        stage.innerHTML =
          "<div style='padding:44px 28px;text-align:center;color:#ffffff;'>" +
          "<img src='/assets/bio-art/draculaura_skullette.png' alt='' style='width:68px;height:68px;display:block;margin:0 auto 14px;'>" +
          "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:24px;color:#ec008c;margin-bottom:8px;'>WEBISODE NON IMPORTÉ LOCALEMENT</div>" +
          "<div style='font-size:12.5px;color:#d6d6d6;line-height:1.5;margin-bottom:14px;'>Déposez le fichier MP4 dans :<br><code style='color:#fff275;'>site/videos/" + escHtml(tab) + "/" + escHtml(cur.slug) + ".mp4</code><br>ou lancez <code>node tools/import-videos.mjs</code>.</div>" +
          "<button type='button' id='vid-play-intro' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:7px 14px;cursor:pointer;font-size:12px;'>LIRE L'INTRO FLASH G1 LOCALE</button>" +
          "</div>";
        var introBtn = stage.querySelector("#vid-play-intro");
        if (introBtn) {
          introBtn.onclick = function () {
            activeTab = "vol1";
            activeEpIdx = 0;
            renderVideoTab("vol1");
          };
        }
      }

      var listEl = body.querySelector("#vid-list");
      list.forEach(function (ep, i) {
        var on = i === activeEpIdx;
        var b = document.createElement("button");
        b.type = "button";
        b.style.cssText =
          "display:block;width:100%;text-align:left;padding:8px 9px;margin-bottom:6px;cursor:pointer;border:2px solid #000;box-sizing:border-box;" +
          "background:" + (on ? "#ec008c" : "#1c1526") + ";color:#ffffff;font-family:Trebuchet MS,sans-serif;";
        b.innerHTML =
          "<span style='float:right;font-size:10px;font-weight:900;padding:2px 5px;border:1px solid #000;background:" + (ep.url || ep.swf ? "#70e000;color:#000" : "#333;color:#ccc") + ";'>" + (ep.url ? "MP4" : ep.swf ? "FLASH" : "LOCAL") + "</span>" +
          "<div style='font-size:10.5px;font-weight:900;color:" + (on ? "#fff275" : "#00a8e1") + ";'>EP " + escHtml(ep.ep) + " · " + escHtml(ep.year) + "</div>" +
          "<div style='font-size:12.5px;font-weight:bold;margin-top:2px;padding-right:44px;'>" + escHtml(ep.title) + "</div>";
        b.onclick = function () {
          activeEpIdx = i;
          renderVideoTab(tab);
        };
        listEl.appendChild(b);
      });

      body.querySelector("#vid-prev").onclick = function () {
        if (!list.length) return;
        activeEpIdx = (activeEpIdx - 1 + list.length) % list.length;
        renderVideoTab(tab);
      };
      body.querySelector("#vid-next").onclick = function () {
        if (!list.length) return;
        activeEpIdx = (activeEpIdx + 1) % list.length;
        renderVideoTab(tab);
      };
      body.querySelector("#vid-go-imp").onclick = function () { renderVideoTab("import"); };
    }

    function fetchLocalVideos(cb) {
      if (typeof fetch !== "function") { if (cb) cb(); return; }
      fetch("/api/videos")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && Array.isArray(d.files)) localFiles = d.files;
          if (cb) cb();
        })
        .catch(function () { if (cb) cb(); });
    }

    if (typeof fetch === "function") {
      fetch("/assets/en-US/global/xml/video_schedule.xml")
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (xmlText) {
          if (!xmlText) return;
          var doc = new DOMParser().parseFromString(xmlText, "application/xml");
          scheduleItems = Array.prototype.slice.call(doc.querySelectorAll("videos > item")).map(function (it) {
            return {
              date: (it.querySelector("date") && it.querySelector("date").textContent || "").trim(),
              copy: (it.querySelector("copy") && it.querySelector("copy").textContent || "").trim()
            };
          });
          if (activeTab === "schedule") renderVideoTab("schedule");
        })
        .catch(function () {});
    }

    topBar.querySelectorAll(".mh-vtab").forEach(function (b) {
      b.onclick = function () {
        activeEpIdx = 0;
        renderVideoTab(b.getAttribute("data-vtab"));
      };
    });

    fetchLocalVideos(function () { renderVideoTab("vol1"); });
  }
})();
