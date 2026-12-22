/**
 * build-interactive.mjs — Génère site/js/mh-interactive.js qui rend 100 % interactives
 * les 6 sections du menu principal (FEARBOOK 40 pages tournables + onglets, REGISTRATION
 * interactif ID/Quiz/Casier, ACADEMICS fiches profs pop-up + Print, ATHLETICS & LOUNGE
 * branchés sur les vrais jeux Flash, THE ARTS paroles zoomables) directement sous site_nav.swf.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('site/js/mh-interactive.js');
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const CODE = `(function () {
  window.MHInteractive = {
    mount: function (pageId) {
      var host = document.getElementById("flash_content");
      if (!host) return;
      host.style.position = "relative";

      if (pageId === "fearbook") mountFearbook(host);
      else if (pageId === "registration") mountRegistration(host);
      else if (pageId === "academics") mountAcademics(host);
      else if (pageId === "athletics") mountAthletics(host);
      else if (pageId === "lounge") mountLounge(host);
      else if (pageId === "arts") mountArts(host);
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
    }

    function renderPageOverlay() {
      pageOverlay.innerHTML = "";
      if (inMemories) {
        // Page MY MEMORIES personnalisable (sur le vrai cadre du livre ouvert)
        var mem = document.createElement("div");
        mem.style.cssText =
          "position:absolute;left:11%;top:19%;width:78%;height:65%;pointer-events:auto;display:grid;grid-template-columns:1fr 1fr;gap:26px;padding:18px 22px;background:rgba(215,235,248,0.96);border:3px solid #1b365d;box-shadow:inset 0 0 24px rgba(0,0,0,0.18);font-family:'Comic Sans MS','Trebuchet MS',cursive,sans-serif;";
        var savedName = loadSaved("mh_fb_name", "");
        var savedBff = loadSaved("mh_fb_bff", "");
        var savedNote = loadSaved("mh_fb_note", "");
        var savedCap = loadSaved("mh_fb_cap", "");
        var savedPic = loadSaved("mh_fb_pic", "/assets/bio-art/frankie_char.img");
        mem.innerHTML =
          "<div style='background:#fff;border:2px solid #000;box-shadow:4px 4px 0 rgba(0,0,0,0.35);padding:14px 16px;transform:rotate(-1deg);display:flex;flex-direction:column;gap:8px'>" +
          "<div style='color:#ec008c;font-weight:900;font-size:18px;font-family:Trebuchet MS,sans-serif'>MY MEMORIES — FEARBOOK EDITOR</div>" +
          "<input id='fb-mem-name' type='text' placeholder='Ton nom de monstre...' style='width:100%;border:none;border-bottom:2px dashed #00a8e1;padding:4px 2px;font-size:14px;font-weight:bold;color:#111;background:transparent;outline:none;user-select:text'>" +
          "<input id='fb-mem-bff' type='text' placeholder='Tes BFFs à Monster High...' style='width:100%;border:none;border-bottom:2px dashed #ec008c;padding:4px 2px;font-size:13px;color:#111;background:transparent;outline:none;user-select:text'>" +
          "<textarea id='fb-mem-note' placeholder='Écris ton souvenir Monster High ici...' style='flex:1;width:100%;border:1px dashed #99b;padding:6px;font-size:13px;line-height:1.45;color:#111;background:#fafdff;resize:none;outline:none;user-select:text;font-family:inherit'></textarea>" +
          "</div>" +
          "<div style='background:#fff;border:2px solid #000;box-shadow:4px 4px 0 rgba(0,0,0,0.35);padding:14px 16px;transform:rotate(1deg);display:flex;flex-direction:column;align-items:center;gap:8px'>" +
          "<div style='width:100%;display:flex;justify-content:space-between;align-items:center'>" +
          "<span style='color:#00a8e1;font-weight:900;font-size:15px;font-family:Trebuchet MS,sans-serif'>FAVORITE PHOTO</span>" +
          "<select id='fb-mem-pic' style='border:2px solid #000;font-size:12px;padding:2px 6px'>" +
          "<option value='/assets/bio-art/frankie_char.img'>Frankie Stein</option>" +
          "<option value='/assets/bio-art/draculaura_char.img'>Draculaura</option>" +
          "<option value='/assets/bio-art/cleo_char.img'>Cleo de Nile</option>" +
          "<option value='/assets/bio-art/lagoona_char.img'>Lagoona Blue</option>" +
          "<option value='/assets/bio-art/ghoulia_char.img'>Ghoulia Yelps</option>" +
          "<option value='/assets/bio-art/abbey_char.img'>Abbey Bominable</option>" +
          "</select></div>" +
          "<img id='fb-mem-img' src='" + savedPic + "' style='height:215px;object-fit:contain;background:#f3f7fb;border:2px solid #000;padding:6px;width:100%'>" +
          "<input id='fb-mem-cap' type='text' placeholder='Légende de ta photo...' style='width:100%;border:none;border-bottom:2px solid #ec008c;padding:4px 2px;font-size:13px;text-align:center;color:#111;background:transparent;outline:none;user-select:text'>" +
          "</div>";
        pageOverlay.appendChild(mem);

        var nEl = mem.querySelector("#fb-mem-name");
        var bEl = mem.querySelector("#fb-mem-bff");
        var tEl = mem.querySelector("#fb-mem-note");
        var cEl = mem.querySelector("#fb-mem-cap");
        var pEl = mem.querySelector("#fb-mem-pic");
        var iEl = mem.querySelector("#fb-mem-img");
        nEl.value = savedName;
        bEl.value = savedBff;
        tEl.value = savedNote;
        cEl.value = savedCap;
        pEl.value = savedPic;
        nEl.addEventListener("input", function () { saveVal("mh_fb_name", nEl.value); });
        bEl.addEventListener("input", function () { saveVal("mh_fb_bff", bEl.value); });
        tEl.addEventListener("input", function () { saveVal("mh_fb_note", tEl.value); });
        cEl.addEventListener("input", function () { saveVal("mh_fb_cap", cEl.value); });
        pEl.addEventListener("change", function () {
          iEl.src = pEl.value;
          saveVal("mh_fb_pic", pEl.value);
        });
        return;
      }

      var cur = pages[idx];
      if (!cur) return;

      if (cur.chapter === "class_photos" && cur.file.indexOf("cp12") !== -1) {
        // Champ exact "Enter your Freaky Flaw here!" (max 80 car.) + compteur 80 + bouton SAVE + photo GO!
        var savedFlaw = loadSaved("mh_fb_class_flaw", "");
        var savedPhoto = loadSaved("mh_fb_class_photo", "");

        // Photo de classe personnalisée strictement dans le cadre gris "Your photo here" (laisse GO! 100 % visible)
        if (savedPhoto) {
          var pImg = document.createElement("img");
          pImg.id = "fb-cp-photo";
          pImg.src = savedPhoto;
          pImg.style.cssText =
            "position:absolute;left:14.4%;top:30.6%;width:11.3%;height:13.5%;object-fit:cover;pointer-events:none;border:2px solid #fff;box-sizing:border-box;transform:rotate(-2deg);";
          pageOverlay.appendChild(pImg);
        }

        // Bouton GO! -> choisir une photo depuis son PC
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

        // Compteur de caractères restants (strictement au-dessus de la bordure noire)
        var counter = document.createElement("div");
        counter.id = "fb-flaw-count";
        counter.textContent = String(80 - savedFlaw.length);
        counter.style.cssText =
          "position:absolute;left:38.5%;top:28.1%;width:2.3%;height:2.2%;background:#ffffff;color:#444;font-family:Arial,sans-serif;font-size:11px;font-weight:bold;text-align:right;line-height:13px;pointer-events:none;";
        pageOverlay.appendChild(counter);

        // Vrai champ texte éditable strictement calé sur le cadre noir "Enter your Freaky Flaw here!"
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

        // Bouton SAVE bleu sous la zone Freaky Flaw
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
      } else if (cur.chapter === "toc") {
        // Rendre les 5 titres de la Table of Contents cliquables directement sur la page de droite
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
        // Zone de signature manuscrite libre sur chaque page d'autographes (sauvegardée en localStorage)
        var ta = document.createElement("textarea");
        ta.id = "fb-autograph-input";
        ta.placeholder = "Signe ton autographe ici...";
        var key = "mh_fb_ag_" + cur.file;
        ta.value = loadSaved(key, "");
        ta.style.cssText =
          "position:absolute;left:14%;top:64%;width:31%;height:15%;pointer-events:auto;background:rgba(255,255,255,0.22);border:1.5px dashed rgba(236,0,140,0.45);border-radius:6px;padding:6px 8px;color:#ec008c;font-family:'Comic Sans MS','Segoe Print',cursive,sans-serif;font-size:14px;font-weight:bold;line-height:1.25;resize:none;outline:none;user-select:text;";
        ta.addEventListener("input", function () { saveVal(key, ta.value); });
        pageOverlay.appendChild(ta);
      }
    }

    function updateRibbonTabs() {
      var activeChapter = inMemories ? "my_memories" : (pages[idx] ? pages[idx].chapter : "class_photos");
      var topFold = "linear-gradient(to bottom, rgba(30,0,15,0.55) 0px, rgba(255,215,240,0.28) 4px, rgba(35,0,20,0.45) 9px, transparent 17px)";
      tabBar.querySelectorAll("button[data-ch]").forEach(function (btn) {
        var isAct = btn.getAttribute("data-ch") === activeChapter;
        btn.style.background = isAct
          ? topFold + ", radial-gradient(ellipse at 50% 48%, #fff9c4 0%, #ff85c0 44%, #ec008c 78%, #b8006b 100%)"
          : topFold + ", repeating-linear-gradient(135deg, #f21c97 0px, #f21c97 3px, #d90b82 3px, #d90b82 6px)";
        btn.style.filter = isAct ? "drop-shadow(0 0 5px rgba(255,240,150,0.8))" : "drop-shadow(0 2px 3px rgba(0,0,0,0.8))";
        btn.style.transform = "translateY(0)";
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

    // Les 6 onglets roses vectoriels haute définition alignés au pixel sur les 6 rubans du livre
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
      btn.innerHTML = t.html;
      btn.style.cssText =
        "position:absolute;left:" + t.left + "%;bottom:0;width:" + t.w + "%;height:75px;pointer-events:auto;cursor:pointer;" +
        "border:none;padding:14px 4px 16px;color:#ffffff;" +
        "box-shadow:inset 2px 0 0 rgba(255,165,215,0.28),inset -2px 0 0 rgba(100,0,55,0.48);" +
        "font-family:'Franklin Gothic Demi Cond','Arial Narrow',Impact,sans-serif;font-size:14.5px;font-weight:900;line-height:1.05;letter-spacing:0.3px;" +
        "text-align:center;display:flex;align-items:center;justify-content:center;" +
        "text-shadow:-1.5px -1.5px 0 #111,1.5px -1.5px 0 #111,-1.5px 1.5px 0 #111,1.5px 1.5px 0 #111,0 2px 3px #000;" +
        "clip-path:polygon(0 0,100% 0,100% 100%,50% 82%,0 100%);";
      btn.addEventListener("mouseenter", function () { btn.style.filter = "brightness(1.15) drop-shadow(0 0 6px #ff74c4)"; });
      btn.addEventListener("mouseleave", function () { updateRibbonTabs(); });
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
   * 2. REGISTRATION — Gore-ientation + Student ID Card + Quiz + Locker
   * ========================================================================= */
  function mountRegistration(host) {
    var layer = makeLayer(host, 196, 10, 954, 640);

    // Hotspots alignés sur la vraie image Gore-ientation dans registration_content.swf
    // Bouton DOWNLOAD (Gore-ientation Packet)
    makeHotspot(layer, 47.5, 65.5, 16.5, 6.5, "Imprimer la lettre de bienvenue", function () {
      window.print();
    });
    // Bouton LET'S GO! -> ouvre l'atelier interactif Registration (Student ID / Quiz / Casier)
    makeHotspot(layer, 68.0, 72.0, 20.5, 6.5, "Ouvrir Student Registration (ID, Quiz, Casier)", function () {
      openRegistrationModal(layer);
    });
    // Lecteur vidéo en haut à droite -> lance la vidéo / anim d'accueil
    makeHotspot(layer, 39.5, 6.5, 58.0, 41.5, "Voir le message de bienvenue", function () {
      openRegistrationModal(layer, "id");
    });
  }

  function openRegistrationModal(layer, initialTab) {
    var existing = document.getElementById("mh-reg-modal");
    if (existing) existing.remove();

    var saved = {};
    try { saved = JSON.parse(localStorage.getItem("mh_student_id") || "{}"); } catch (e) {}
    var tab = initialTab || "id";

    var modal = document.createElement("div");
    modal.id = "mh-reg-modal";
    modal.style.cssText =
      "position:absolute;inset:12px;background:#16091f;border:4px solid #000;box-shadow:0 0 0 2px #ec008c;z-index:30;color:#fff;font-family:'Trebuchet MS',Arial,sans-serif;display:flex;flex-direction:column;";

    var header = document.createElement("div");
    header.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;background:#0b0410;padding:8px 14px;border-bottom:3px solid #ec008c;";
    header.innerHTML =
      "<div style='display:flex;gap:8px;align-items:center'>" +
      "<button data-tab='id' class='mh-rtab' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:5px 12px;cursor:pointer'>STUDENT ID CARD</button>" +
      "<button data-tab='quiz' class='mh-rtab' style='background:#2b153c;color:#fff;font-weight:900;border:2px solid #000;padding:5px 12px;cursor:pointer'>REGISTRATION QUIZ</button>" +
      "<button data-tab='locker' class='mh-rtab' style='background:#2b153c;color:#fff;font-weight:900;border:2px solid #000;padding:5px 12px;cursor:pointer'>LOCKER DECORATOR</button>" +
      "</div>" +
      "<button id='mh-reg-close' style='background:#70e000;color:#000;font-weight:900;border:2px solid #000;width:28px;height:28px;cursor:pointer;font-size:16px'>X</button>";
    modal.appendChild(header);

    var body = document.createElement("div");
    body.style.cssText = "flex:1;padding:18px 22px;overflow:auto;";
    modal.appendChild(body);
    layer.appendChild(modal);

    header.querySelector("#mh-reg-close").onclick = function () { modal.remove(); };

    function renderTab(t) {
      tab = t;
      header.querySelectorAll(".mh-rtab").forEach(function (btn) {
        var active = btn.getAttribute("data-tab") === tab;
        btn.style.background = active ? "#ec008c" : "#2b153c";
        btn.style.color = "#fff";
      });

      if (tab === "id") {
        var name = saved.name || "New Ghoul";
        var parent = saved.parent || "Frankenstein's Monster";
        var flaw = saved.flaw || "Always fashionably late!";
        var avatar = saved.avatar || "/assets/bio-art/frankie_char.img";
        body.innerHTML =
          "<div style='display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start'>" +
          "<div>" +
          "<h3 style='color:#00a8e1;margin:0 0 10px'>CREATE YOUR MONSTER HIGH™ STUDENT ID</h3>" +
          "<label style='display:block;font-size:12px;margin-bottom:4px'>Monster Name:</label>" +
          "<input id='id-name' value='" + name.replace(/'/g, "&#39;") + "' style='width:100%;padding:6px;margin-bottom:10px;border:2px solid #000;font-weight:bold'>" +
          "<label style='display:block;font-size:12px;margin-bottom:4px'>Monster Parent:</label>" +
          "<input id='id-parent' value='" + parent.replace(/'/g, "&#39;") + "' style='width:100%;padding:6px;margin-bottom:10px;border:2px solid #000'>" +
          "<label style='display:block;font-size:12px;margin-bottom:4px'>Freaky Flaw:</label>" +
          "<input id='id-flaw' value='" + flaw.replace(/'/g, "&#39;") + "' style='width:100%;padding:6px;margin-bottom:12px;border:2px solid #000'>" +
          "<label style='display:block;font-size:12px;margin-bottom:4px'>Choose Portrait:</label>" +
          "<select id='id-avatar' style='width:100%;padding:6px;margin-bottom:14px;border:2px solid #000'>" +
          "<option value='/assets/bio-art/frankie_char.img'>Frankie Stein</option>" +
          "<option value='/assets/bio-art/draculaura_char.img'>Draculaura</option>" +
          "<option value='/assets/bio-art/cleo_char.img'>Cleo de Nile</option>" +
          "<option value='/assets/bio-art/lagoona_char.img'>Lagoona Blue</option>" +
          "<option value='/assets/bio-art/ghoulia_char.img'>Ghoulia Yelps</option>" +
          "<option value='/assets/bio-art/deuce_char.img'>Deuce Gorgon</option>" +
          "</select>" +
          "<button id='id-save' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:8px 18px;cursor:pointer;margin-right:8px'>SAVE ID CARD</button>" +
          "<button id='id-print' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:8px 14px;cursor:pointer'>PRINT</button>" +
          "</div>" +
          "<div id='id-preview' style='background:#fff;color:#111;border:4px solid #000;box-shadow:6px 6px 0 #000;padding:14px'>" +
          "<div style='background:#ec008c;color:#fff;font-weight:900;padding:5px 10px;border:2px solid #000;margin-bottom:10px;display:flex;justify-content:space-between'><span>MONSTER HIGH™ STUDENT ID</span><span>2013</span></div>" +
          "<div style='display:flex;gap:12px'>" +
          "<img id='prev-img' src='" + avatar + "' style='width:96px;height:145px;object-fit:contain;background:#f2f2f2;border:2px solid #000'>" +
          "<div style='font-size:13px;line-height:1.45'>" +
          "<div style='font-size:18px;font-weight:900' id='prev-name'>" + name + "</div>" +
          "<div><b>Parent:</b> <span id='prev-parent'>" + parent + "</span></div>" +
          "<div style='margin-top:6px'><b>Freaky Flaw:</b><br><span id='prev-flaw'>" + flaw + "</span></div>" +
          "<div style='margin-top:8px;color:#ec008c;font-weight:900;font-size:11px'>STATUS: OFFICIALLY ENROLLED</div>" +
          "</div></div></div></div>";

        body.querySelector("#id-avatar").value = avatar;
        function sync() {
          saved = {
            name: body.querySelector("#id-name").value || "New Ghoul",
            parent: body.querySelector("#id-parent").value || "Monster",
            flaw: body.querySelector("#id-flaw").value || "",
            avatar: body.querySelector("#id-avatar").value
          };
          body.querySelector("#prev-name").textContent = saved.name;
          body.querySelector("#prev-parent").textContent = saved.parent;
          body.querySelector("#prev-flaw").textContent = saved.flaw;
          body.querySelector("#prev-img").src = saved.avatar;
        }
        ["id-name", "id-parent", "id-flaw", "id-avatar"].forEach(function (k) {
          body.querySelector("#" + k).addEventListener("input", sync);
          body.querySelector("#" + k).addEventListener("change", sync);
        });
        body.querySelector("#id-save").onclick = function () {
          sync();
          try { localStorage.setItem("mh_student_id", JSON.stringify(saved)); } catch (e) {}
          this.textContent = "SAVED!";
          var self = this;
          setTimeout(function () { self.textContent = "SAVE ID CARD"; }, 1200);
        };
        body.querySelector("#id-print").onclick = function () { window.print(); };
      } else if (tab === "quiz") {
        body.innerHTML =
          "<h3 style='color:#00a8e1;margin:0 0 12px'>MONSTER HIGH™ REGISTRATION QUIZ — FIND YOUR CLASS SCHEDULE!</h3>" +
          "<div style='display:grid;gap:12px;max-width:680px'>" +
          "<div><b>1. What's your favorite way to spend a Friday night?</b><br>" +
          "<label><input type='radio' name='q1' value='science' checked> Mixing potions in the lab</label><br>" +
          "<label><input type='radio' name='q1' value='fear'> Practicing fearleading routines</label><br>" +
          "<label><input type='radio' name='q1' value='arts'> Sketching or jamming to Fright Song</label></div>" +
          "<div><b>2. Pick your creepateria lunch:</b><br>" +
          "<label><input type='radio' name='q2' value='science' checked> Pudding 'n worms</label><br>" +
          "<label><input type='radio' name='q2' value='fear'> Extra-spicy hot wings</label><br>" +
          "<label><input type='radio' name='q2' value='arts'> Vegan cupcakes with sprinkles</label></div>" +
          "<div><b>3. Which hallway locker spot is yours?</b><br>" +
          "<label><input type='radio' name='q3' value='science' checked> Right next to Mad Science</label><br>" +
          "<label><input type='radio' name='q3' value='fear'> By the Casketball gym</label><br>" +
          "<label><input type='radio' name='q3' value='arts'> Near the Student Lounge</label></div>" +
          "<div><button id='quiz-go' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:8px 18px;cursor:pointer'>GET MY SCHEDULE!</button></div>" +
          "<div id='quiz-res' style='background:#0b0410;border:2px solid #00a8e1;padding:12px;display:none'></div></div>";
        body.querySelector("#quiz-go").onclick = function () {
          var counts = { science: 0, fear: 0, arts: 0 };
          ["q1", "q2", "q3"].forEach(function (q) {
            var checked = body.querySelector("input[name='" + q + "']:checked");
            if (checked) counts[checked.value]++;
          });
          var best = counts.fear >= counts.science && counts.fear >= counts.arts ? "fear" : counts.arts > counts.science ? "arts" : "science";
          var schedules = {
            science: "<b>MAD SCIENCE TRACK (Mr. Hackington)</b> — Period 1: Mad Science · Period 2: Biteology · Period 3: Clawculus · Club: Dead Languages Society!",
            fear: "<b>FEARLEADING & ATHLETICS TRACK (Coach Igor)</b> — Period 1: Physical Deaducation · Period 2: Casketball · Period 3: Skulltimate Roller Maze · Club: Fearleading Squad!",
            arts: "<b>CREATIVE MONSTER TRACK (The Arts)</b> — Period 1: Monster Literature · Period 2: Music & Lyrics · Period 3: Home Ick · Club: Digital Fearbook Staff!"
          };
          var out = body.querySelector("#quiz-res");
          out.innerHTML = schedules[best];
          out.style.display = "block";
        };
      } else {
        var color = saved.lockerColor || "#ec008c";
        body.innerHTML =
          "<h3 style='color:#00a8e1;margin:0 0 10px'>LOCKER DECORATOR — CLICK INSIDE YOUR LOCKER TO PLACE STICKERS!</h3>" +
          "<div style='display:flex;gap:18px;align-items:flex-start'>" +
          "<div id='locker-box' style='position:relative;width:240px;height:420px;background:" + color + ";border:4px solid #000;box-shadow:6px 6px 0 #000;cursor:crosshair;overflow:hidden'>" +
          "<div style='position:absolute;top:18px;left:22px;right:22px;height:44px;border-top:4px solid #000;border-bottom:4px solid #000;opacity:0.35'></div>" +
          "<div style='position:absolute;right:16px;top:190px;width:14px;height:42px;background:#222;border:2px solid #000'></div>" +
          "</div>" +
          "<div>" +
          "<div style='margin-bottom:10px;font-weight:bold'>Locker Color:</div>" +
          "<div style='display:flex;gap:8px;margin-bottom:16px'>" +
          ["#ec008c", "#00a8e1", "#8a2be2", "#70e000", "#111111"].map(function (c) {
            return "<button class='lk-col' data-c='" + c + "' style='width:32px;height:32px;background:" + c + ";border:2px solid #fff;cursor:pointer'></button>";
          }).join("") +
          "</div>" +
          "<div style='margin-bottom:10px;font-weight:bold'>Active Sticker:</div>" +
          "<div style='margin-bottom:16px'>" +
          [
            { src: "/assets/bio-art/frankie_char.img", label: "Frankie" },
            { src: "/assets/bio-art/draculaura_char.img", label: "Draculaura" },
            { src: "/assets/bio-art/cleo_char.img", label: "Cleo" },
            { src: "/assets/bio-art/lagoona_char.img", label: "Lagoona" },
            { src: "/assets/bio-art/ghoulia_char.img", label: "Ghoulia" }
          ].map(function (s, i) {
            return "<button class='lk-stk' data-s='" + s.src + "' style='margin-right:6px;padding:4px 8px;color:#fff;font-weight:bold;background:" + (i === 0 ? "#ec008c" : "#2b153c") + ";border:2px solid #000;cursor:pointer'>" + s.label + "</button>";
          }).join("") +
          "</div>" +
          "<button id='lk-clear' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:6px 14px;cursor:pointer'>CLEAR STICKERS</button>" +
          "</div></div>";

        var activeSticker = "/assets/bio-art/frankie_char.img";
        var box = body.querySelector("#locker-box");
        body.querySelectorAll(".lk-col").forEach(function (b) {
          b.onclick = function () { box.style.background = b.getAttribute("data-c"); };
        });
        body.querySelectorAll(".lk-stk").forEach(function (b) {
          b.onclick = function () {
            activeSticker = b.getAttribute("data-s");
            body.querySelectorAll(".lk-stk").forEach(function (x) { x.style.background = "#2b153c"; });
            b.style.background = "#ec008c";
          };
        });
        box.onclick = function (e) {
          var rect = box.getBoundingClientRect();
          var sp = document.createElement("img");
          sp.className = "placed-stk";
          sp.src = activeSticker;
          sp.style.cssText = "position:absolute;left:" + (e.clientX - rect.left - 24) + "px;top:" + (e.clientY - rect.top - 36) + "px;width:48px;height:72px;object-fit:contain;pointer-events:none;border:2px solid #fff;background:#fff;";
          box.appendChild(sp);
        };
        body.querySelector("#lk-clear").onclick = function () {
          box.querySelectorAll(".placed-stk").forEach(function (el) { el.remove(); });
        };
      }
    }

    header.querySelectorAll(".mh-rtab").forEach(function (btn) {
      btn.onclick = function () { renderTab(btn.getAttribute("data-tab")); };
    });
    renderTab(tab);
  }

  /* =========================================================================
   * 3. ACADEMICS — Fiches profs cliquables en grand + bouton X vert & PRINT
   * ========================================================================= */
  function mountAcademics(host) {
    var layer = makeLayer(host, 214, 22, 930, 610);
    var cards = [
      { left: 2.5,  img: "/assets/section-art/hackington.jpg",    title: "Mr. Hackington — Mad Science" },
      { left: 34.5, img: "/assets/section-art/kindergrubber.jpg", title: "Ms. Kindergrubber — Home Ick" },
      { left: 66.5, img: "/assets/section-art/mummy.jpg",         title: "Mr. Mummy — Math" }
    ];
    cards.forEach(function (c) {
      makeHotspot(layer, c.left, 7.5, 31, 54, "Ouvrir " + c.title, function () {
        openImageModal(layer, c.img, c.title);
      });
    });
  }

  /* =========================================================================
   * 4. ATHLETICS — Lance les vrais jeux Flash Casketball Queen & Catacombs
   * ========================================================================= */
  function mountAthletics(host) {
    var layer = makeLayer(host, 214, 22, 930, 610);
    makeHotspot(layer, 68, 35, 29, 27, "Jouer à Casketball Queen", function () {
      window.location.href = "/games/casketball-queen";
    });
    makeHotspot(layer, 37, 65, 29, 27, "Jouer à Creeptastic Catacombs", function () {
      window.location.href = "/games/catacombs";
    });
  }

  /* =========================================================================
   * 5. STUDENT LOUNGE — Lance les vrais jeux Sweet 1600 & Catacombs + Fearbook
   * ========================================================================= */
  function mountLounge(host) {
    var layer = makeLayer(host, 214, 22, 930, 610);
    makeHotspot(layer, 2.5, 7.5, 46.5, 43, "Jouer à Draculaura's Sweet 1600", function () {
      window.location.href = "/games/sweet-1600";
    });
    makeHotspot(layer, 51, 7.5, 46.5, 43, "Jouer à Creeptastic Catacombs", function () {
      window.location.href = "/games/catacombs";
    });
    makeHotspot(layer, 2.5, 53, 95, 43, "Ouvrir le Digital Fearbook", function () {
      window.location.href = "/fearbook";
    });
  }

  /* =========================================================================
   * 6. THE ARTS — Zoom + impression des feuilles de paroles officielles
   * ========================================================================= */
  function mountArts(host) {
    var layer = makeLayer(host, 214, 22, 930, 610);
    makeHotspot(layer, 2, 7, 54, 88, "Agrandir Monster High Fright Song", function () {
      openImageModal(layer, "/assets/section-art/fright_song.jpg", "Monster High Fright Song");
    });
    makeHotspot(layer, 58, 7, 40, 88, "Agrandir We Are Monster High", function () {
      openImageModal(layer, "/assets/section-art/we_are_mh.jpg", "We Are Monster High");
    });
  }

  function openImageModal(layer, imgSrc, title) {
    var prev = document.getElementById("mh-img-modal");
    if (prev) prev.remove();
    var m = document.createElement("div");
    m.id = "mh-img-modal";
    m.style.cssText =
      "position:absolute;inset:10px;background:rgba(12,4,18,0.95);border:3px solid #ec008c;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;";
    m.innerHTML =
      "<div style='width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:8px'>" +
      "<span style='color:#fff;font-weight:900;font-family:Trebuchet MS,sans-serif'>" + title + "</span>" +
      "<div><button id='mh-im-print' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:4px 12px;cursor:pointer;margin-right:8px'>PRINT</button>" +
      "<button id='mh-im-close' style='background:#70e000;color:#000;font-weight:900;border:2px solid #000;width:28px;height:28px;cursor:pointer'>X</button></div></div>" +
      "<img src='" + imgSrc + "' style='max-width:100%;max-height:520px;object-fit:contain;border:3px solid #000;background:#fff'>";
    layer.appendChild(m);
    m.querySelector("#mh-im-close").onclick = function () { m.remove(); };
    m.querySelector("#mh-im-print").onclick = function () { window.print(); };
  }
})();
`;

fs.writeFileSync(OUT, CODE, 'utf8');
console.log('Generated interactive engine:', OUT, CODE.length, 'bytes');
