import { escHtml, makeLayer, makeHotspot, pushProfilePatch, bindEscapeClose } from "../shared/utils.js";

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
    bindEscapeClose(box, function () { box.remove(); });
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
  bindEscapeClose(desk, function () { desk.remove(); });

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

export { mountRegistration as mount };
