import { escHtml, makeLayer } from "../shared/utils.js";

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

export { mountVideos as mount };
