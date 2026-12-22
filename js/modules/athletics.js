import { makeLayer, pushProfilePatch } from "../shared/utils.js";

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

export { mountAthletics as mount };
