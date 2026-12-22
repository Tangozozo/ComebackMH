import { escHtml, makeLayer, makeHotspot, pushProfilePatch, bindEscapeClose } from "../shared/utils.js";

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
    bindEscapeClose(backdrop, function () { backdrop.remove(); });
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

export { mountAcademics as mount };
