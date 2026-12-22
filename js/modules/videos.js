import { escHtml, makeLayer } from "../shared/utils.js";

/* =========================================================================
 * 7. VIDEOS — Lecteur Webisodes G1 2013 (#000000, bannière bleue/rose,
 *    Playlist complète VF (Saisons 1-6) + Volumes 1-4 VO Mattel Imagine +
 *    priorité lecture locale site/videos/ + vrai video_schedule.xml)
 * ========================================================================= */
var VF_PLAYLIST_ID = "PL5Ve9sAocyn7HZMKrbGm6wIDZCR_Np4R-";

function extractYouTubeTarget(input) {
  var s = String(input || "").trim();
  var mList = s.match(/[?&]list=([a-zA-Z0-9_-]{12,})/);
  if (mList) return { listId: mList[1] };
  if (/^(?:PL|UU|OL)[a-zA-Z0-9_-]{10,}$/.test(s)) return { listId: s };
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return { videoId: s };
  var mVid = s.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return mVid ? { videoId: mVid[1] } : null;
}

function mountVideos(host) {
  var layer = makeLayer(host, 206, 16, 942, 624);

  var theater = document.createElement("div");
  theater.id = "mh-videos-theater";
  theater.style.cssText =
    "position:absolute;left:0;top:0;width:942px;height:624px;background:#000000;border:6px solid #00a8e1;box-sizing:border-box;overflow:hidden;font-family:'Trebuchet MS',Arial,sans-serif;color:#ffffff;";
  layer.appendChild(theater);

  var topBar = document.createElement("div");
  topBar.style.cssText =
    "position:relative;height:54px;background:#ec008c;border-bottom:4px solid #00a8e1;padding:9px 12px;box-sizing:border-box;";
  topBar.innerHTML =
    "<span style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:26px;color:#ffffff;letter-spacing:0.8px;margin-right:12px;vertical-align:middle;text-shadow:2px 2px 0 #000;'>VIDEOS</span>" +
    "<button type='button' data-vtab='vf' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:5px;padding:6px 10px;background:#fff275;color:#000;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>VF (S1-S6)</button>" +
    "<button type='button' data-vtab='vol1' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:5px;padding:6px 10px;background:#00a8e1;color:#000;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>VOL. 1</button>" +
    "<button type='button' data-vtab='vol2' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:5px;padding:6px 10px;background:#00a8e1;color:#000;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>VOL. 2</button>" +
    "<button type='button' data-vtab='vol3' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:5px;padding:6px 10px;background:#00a8e1;color:#000;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>VOL. 3</button>" +
    "<button type='button' data-vtab='vol4' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:5px;padding:6px 10px;background:#00a8e1;color:#000;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>VOL. 4</button>" +
    "<button type='button' data-vtab='schedule' class='mh-vtab' style='display:inline-block;vertical-align:middle;margin-right:5px;padding:6px 10px;background:#00a8e1;color:#000;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>SCHEDULE</button>" +
    "<button type='button' data-vtab='import' class='mh-vtab' style='display:inline-block;vertical-align:middle;padding:6px 10px;background:#111;color:#fff275;font-weight:900;font-size:11px;border:2px solid #000;cursor:pointer;'>+ YOUTUBE / LOCAL</button>";
  theater.appendChild(topBar);

  var body = document.createElement("div");
  body.style.cssText = "position:relative;width:930px;height:558px;background:#000000;overflow:hidden;";
  theater.appendChild(body);

  // Catalogue officiel : Playlist intégrale VF (Saisons 1-6) + Vol. 1-4 VO Mattel Imagine
  var CATALOG = {
    vf: [
      { slug: "vf-playlist-s1-s6", ep: "S1-S6", title: "Tous les épisodes (Saisons 1-2-3-4-5-6) [VF]", year: "VF", ytList: VF_PLAYLIST_ID },
      { slug: "s1e01-les-tokio-mortel", ep: "S1E01", title: "Les Tokio Mortel", year: "VF", ytId: "soPUJCtA4KY" },
      { slug: "s1e02-un-entrainement-qui-tue", ep: "S1E02", title: "Un entraînement qui tue", year: "VF", ytId: "nNX4E2O8PM4" },
      { slug: "s1e03-un-show-a-hurler", ep: "S1E03", title: "Un show à hurler", year: "VF", ytId: "WWL7G4kRIbQ" },
      { slug: "s1e04-le-remplacant", ep: "S1E04", title: "Le Remplaçant", year: "VF", ytId: "0fS7yGdUZu4" },
      { slug: "s1e05-les-anniversaires", ep: "S1E05", title: "Les anniversaires", year: "VF", ytId: "l4w8ySS-DGs" },
      { slug: "s1e06-lagoona-dans-sa-bulle", ep: "S1E06", title: "Lagoona dans sa bulle", year: "VF", ytId: "fHtgHmvoVAs" },
      { slug: "s1e06b-nouvelle-eleve-p1", ep: "S1E06", title: "Une nouvelle élève à Monster High (Part 1)", year: "VF", ytId: "VkDcbzVtRnc" },
      { slug: "s1e07-nouvelle-eleve-p2", ep: "S1E07", title: "Une nouvelle élève à Monster High (Part 2)", year: "VF", ytId: "YU_zjy5t7Lc" },
      { slug: "s1e07b-abominable-examen", ep: "S1E07", title: "L'abominable examen", year: "VF", ytId: "tYGTAuNl0_Q" },
      { slug: "s1e08-coup-de-foudre", ep: "S1E08", title: "Coup de foudre", year: "VF", ytId: "jGSE48MejKE" },
      { slug: "s1e09-electricite-dans-lair", ep: "S1E09", title: "De l'électricité dans l'air", year: "VF", ytId: "GmWEe-VFNOg" },
      { slug: "s1e10-reines-de-lhorreur", ep: "S1E10", title: "Les reines de l'horreur", year: "VF", ytId: "hoyN2niqq-8" },
      { slug: "s1e11-cyrano-de-ghoulia", ep: "S1E11", title: "Cyrano de Ghoulia", year: "VF", ytId: "HruAGeY9cNA" },
      { slug: "s1e12-visage-de-lhorreur", ep: "S1E12", title: "Le visage de l'horreur", year: "VF", ytId: "GKHVSSJblvs" },
      { slug: "s1e13-laudition", ep: "S1E13", title: "L'audition", year: "VF", ytId: "WxVkVCEqebY" }
    ],
    vol1: [
      { slug: "vol1-full-marathon", ep: "FULL", title: "Every Episode In Volume 1! (Official Mattel Imagine)", year: "2010", ytId: "yxEitPMMUDg" },
      { slug: "jaundice-brothers", ep: "01", title: "Jaundice Brothers", year: "2010", ytId: "Rqo8WiYzkAA" },
      { slug: "welcome-to-monster-high-intro", ep: "SWF", title: "Welcome to Monster High (Official G1 Flash Intro)", year: "2010", swf: "/assets/en-US/pages/home/home_intro.swf" },
      { slug: "talon-show", ep: "02", title: "Talon Show", year: "2010", ytFallback: "yxEitPMMUDg" },
      { slug: "fear-squad", ep: "03", title: "Fear Squad", year: "2010", ytFallback: "yxEitPMMUDg" },
      { slug: "substitute-creature", ep: "04", title: "Substitute Creature", year: "2010", ytFallback: "yxEitPMMUDg" },
      { slug: "party-planners", ep: "05", title: "Party Planners", year: "2010", ytFallback: "yxEitPMMUDg" },
      { slug: "blue-lagoona", ep: "06", title: "Blue Lagoona", year: "2010", ytFallback: "yxEitPMMUDg" }
    ],
    vol2: [
      { slug: "vol2-full-part1", ep: "PT 1", title: "Volume 2 FULL Episodes Part 1! (Mattel Imagine)", year: "2011", ytId: "rsuPNEiFSzE" },
      { slug: "vol2-full-part2", ep: "PT 2", title: "Volume 2 FULL Episodes Part 2! (Mattel Imagine)", year: "2011", ytId: "I-hClxUi5gw" },
      { slug: "scream-building", ep: "01", title: "Scream Building", year: "2011", ytFallback: "rsuPNEiFSzE" },
      { slug: "why-we-fright", ep: "02", title: "Why We Fright", year: "2011", ytFallback: "rsuPNEiFSzE" },
      { slug: "fear-a-mid-power", ep: "03", title: "Fear-a-Mid Power", year: "2011", ytFallback: "rsuPNEiFSzE" },
      { slug: "beast-friends", ep: "04", title: "Beast Friends", year: "2011", ytFallback: "rsuPNEiFSzE" },
      { slug: "gloomsday", ep: "06", title: "Gloomsday", year: "2011", ytFallback: "I-hClxUi5gw" }
    ],
    vol3: [
      { slug: "vol3-full-part1", ep: "PT 1", title: "Volume 3 FULL Episodes Part 1! (Mattel Imagine)", year: "2012", ytId: "8pnNoTahlr0" },
      { slug: "vol3-full-part3", ep: "PT 3", title: "Volume 3 FULL Episodes Part 3! (Mattel Imagine)", year: "2012", ytId: "2s1WEa2ZuWo" },
      { slug: "dodgeskull", ep: "01", title: "Dodgeskull", year: "2011", ytFallback: "8pnNoTahlr0" },
      { slug: "hoodoo-that-voodoo-that-you-do", ep: "02", title: "HooDoo That Voodoo That You Do", year: "2012", ytFallback: "8pnNoTahlr0" },
      { slug: "home-ick", ep: "04", title: "Home Ick", year: "2012", ytFallback: "2s1WEa2ZuWo" },
      { slug: "ghostly-gossip", ep: "05", title: "Ghostly Gossip", year: "2012", ytFallback: "2s1WEa2ZuWo" }
    ],
    vol4: [
      { slug: "vol4-full-part1", ep: "PT 1", title: "Volume 4 FULL Episodes Part 1! (Mattel Imagine)", year: "2013", ytId: "Kk-qwTFsDGA" },
      { slug: "vol4-full-part2", ep: "PT 2", title: "Volume 4 FULL Episodes Part 2! (Mattel Imagine)", year: "2013", ytId: "opoDOPpajMg" },
      { slug: "freaky-fridate", ep: "01", title: "Freaky Fridate", year: "2013", ytFallback: "Kk-qwTFsDGA" },
      { slug: "the-ghoulest-season", ep: "02", title: "The Ghoulest Season", year: "2013", ytFallback: "Kk-qwTFsDGA" },
      { slug: "all-that-spazz", ep: "03", title: "All That Spazz", year: "2013", ytFallback: "Kk-qwTFsDGA" },
      { slug: "scare-itage", ep: "04", title: "Scare-itage", year: "2013", ytFallback: "Kk-qwTFsDGA" },
      { slug: "tough-as-scales", ep: "05", title: "Tough As Scales", year: "2013", ytFallback: "opoDOPpajMg" },
      { slug: "tree-of-unlife", ep: "06", title: "Tree of Unlife", year: "2013", ytFallback: "opoDOPpajMg" },
      { slug: "no-ghouls-allowed", ep: "07", title: "No Ghouls Allowed", year: "2013", ytFallback: "opoDOPpajMg" },
      { slug: "i-scream-you-scream", ep: "08", title: "I Scream You Scream", year: "2013", ytFallback: "opoDOPpajMg" }
    ]
  };

  var localFiles = [];
  var scheduleItems = [];
  var activeTab = "vf";
  var activeEpIdx = 0;
  var customTarget = null;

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
        ytId: ep.ytId || null,
        ytList: ep.ytList || null,
        ytFallback: ep.ytFallback || null,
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
          ytId: null,
          ytList: null,
          ytFallback: null,
          url: f.url,
          localName: f.name
        });
      }
    });
    return base;
  }

  function mountYouTubeIframe(container, target, title) {
    container.innerHTML = "";
    var iframe = document.createElement("iframe");
    iframe.width = "534";
    iframe.height = "360";
    if (target.listId) {
      iframe.src = "https://www.youtube-nocookie.com/embed/videoseries?list=" + encodeURIComponent(target.listId) + "&rel=0&modestbranding=1&enablejsapi=1";
    } else {
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(target.videoId) + "?rel=0&modestbranding=1&enablejsapi=1";
    }
    iframe.title = title || "Monster High YouTube Player";
    iframe.setAttribute("frameborder", "0");
    iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "true");
    iframe.style.cssText = "width:534px;height:360px;border:0;display:block;background:#000;";
    container.appendChild(iframe);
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
        "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:25px;color:#ec008c;border-bottom:2px solid #00a8e1;padding-bottom:6px;margin-bottom:12px;'>LECTURE YOUTUBE DIRECTE &amp; IMPORT LOCAL</div>" +
        "<div style='background:#181024;border:2px solid #ec008c;padding:12px 14px;margin-bottom:14px;'>" +
        "<div style='font-weight:900;font-size:13px;color:#fff275;margin-bottom:6px;'>1. COLLER UNE VIDÉO OU UNE PLAYLIST YOUTUBE :</div>" +
        "<input id='yt-custom-in' type='text' placeholder='URL vidéo, URL playlist (?list=PL...) ou ID YouTube' style='width:72%;padding:7px;border:2px solid #000;font-size:12.5px;user-select:text;margin-right:8px;'>" +
        "<button type='button' id='yt-custom-go' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:7px 14px;cursor:pointer;font-size:12.5px;'>LIRE SUR YOUTUBE</button>" +
        "<div id='yt-custom-err' style='font-size:11.5px;color:#ff8ad4;margin-top:5px;'></div>" +
        "</div>" +
        "<div style='font-size:12.5px;line-height:1.5;margin-bottom:10px;color:#e6e6e6;'>" +
        "<b>2. MODE 100 % HORS-LIGNE (OPTIONNEL) :</b> si un fichier <code>.mp4</code> ou <code>.webm</code> est présent dans <code style='color:#fff275;'>site/videos/</code>, il est automatiquement prioritaire sur YouTube (streaming HTTP 206).</div>" +
        "<div style='background:#000;border:2px solid #00a8e1;padding:10px 12px;margin-bottom:12px;font-family:Courier New,monospace;font-size:12px;color:#70e000;'>" +
        "npm run import:videos -- \"C:\\Chemin\\Vers\\Vos\\Webisodes\"</div>" +
        "<div style='font-size:12.5px;color:#ccc;margin-bottom:12px;'><b>Fichiers locaux détectés :</b> <span style='color:#fff275;font-weight:900;'>" + localFiles.length + "</span></div>" +
        "<button type='button' id='vid-refresh' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:7px 16px;cursor:pointer;font-size:12.5px;'>ACTUALISER LA LISTE LOCALE</button>" +
        "</div>";
      body.querySelector("#yt-custom-go").onclick = function () {
        var raw = body.querySelector("#yt-custom-in").value;
        var tgt = extractYouTubeTarget(raw);
        if (!tgt) {
          body.querySelector("#yt-custom-err").textContent = "URL ou ID YouTube invalide (vidéo ou playlist ?list=PL...).";
          return;
        }
        customTarget = tgt;
        renderVideoTab("vf");
      };
      body.querySelector("#vid-refresh").onclick = function () {
        fetchLocalVideos(function () { renderVideoTab("import"); });
      };
      return;
    }

    var list = getPlaylist(tab);
    if (activeEpIdx >= list.length) activeEpIdx = 0;
    var cur = list[activeEpIdx] || null;
    var ytTarget = customTarget ||
      (cur && cur.ytList ? { listId: cur.ytList } :
       cur && cur.ytId ? { videoId: cur.ytId } :
       cur && cur.ytFallback ? { videoId: cur.ytFallback } : null);

    var modeLabel = customTarget
      ? "<span style='color:#ff4d4d;'>YOUTUBE PERSONNALISÉ</span>"
      : cur && cur.url
        ? "<span style='color:#70e000;'>MP4 LOCAL (OFFLINE)</span>"
        : cur && cur.swf
          ? "<span style='color:#70e000;'>FLASH G1 LOCAL</span>"
          : cur && cur.ytList
            ? "<span style='color:#ff4d4d;'>PLAYLIST YOUTUBE INTÉGRALE (S1–S6 VF)</span>"
            : cur && cur.ytId
              ? "<span style='color:#ff4d4d;'>YOUTUBE DIRECT</span>"
              : "<span style='color:#00a8e1;'>YOUTUBE MARATHON " + escHtml(tab.toUpperCase()) + "</span>";

    body.innerHTML =
      "<div style='position:absolute;left:16px;top:16px;width:560px;height:526px;background:#0a0a0e;border:3px solid #ec008c;box-sizing:border-box;padding:10px;'>" +
      "<div id='vid-stage' style='position:relative;width:534px;height:360px;background:#000000;border:2px solid #00a8e1;overflow:hidden;'></div>" +
      "<div style='margin-top:10px;padding:10px 12px;background:#14101c;border:2px solid #333;height:122px;box-sizing:border-box;'>" +
      "<div style='font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:21px;color:#fff275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" + (customTarget ? "YouTube (" + escHtml(customTarget.listId || customTarget.videoId) + ")" : cur ? escHtml(cur.title) : "Select a Webisode") + "</div>" +
      "<div style='font-size:11.5px;color:#00a8e1;font-weight:bold;margin:4px 0 10px;'>" +
      (cur ? escHtml(tab.toUpperCase() + " · " + cur.ep + " · " + cur.year) + " · " : "") + modeLabel +
      "</div>" +
      "<button type='button' id='vid-prev' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:5px 14px;cursor:pointer;margin-right:8px;font-size:12px;'>&laquo; PREV</button>" +
      "<button type='button' id='vid-next' style='background:#00a8e1;color:#000;font-weight:900;border:2px solid #000;padding:5px 14px;cursor:pointer;margin-right:8px;font-size:12px;'>NEXT &raquo;</button>" +
      "<button type='button' id='vid-go-imp' style='background:#ec008c;color:#fff;font-weight:900;border:2px solid #000;padding:5px 12px;cursor:pointer;font-size:11.5px;float:right;'>+ LIEN YOUTUBE / LOCAL</button>" +
      "</div></div>" +
      "<div style='position:absolute;left:590px;top:16px;width:324px;height:526px;background:#100c16;border:3px solid #00a8e1;box-sizing:border-box;'>" +
      "<div style='background:#00a8e1;color:#000;font-family:\"HouseofTerrorRegular\",\"Arial Narrow\",Impact,sans-serif;font-size:20px;padding:6px 10px;border-bottom:2px solid #000;'>" +
      escHtml(tab === "vf" ? "PLAYLIST VF (S1-S6)" : tab.toUpperCase() + " PLAYLIST") + " <span style='float:right;font-family:Trebuchet MS,sans-serif;font-size:12px;font-weight:900;line-height:22px;'>" + list.length + "</span></div>" +
      "<div id='vid-list' style='height:480px;overflow-y:auto;padding:8px;box-sizing:border-box;'></div></div>";

    var stage = body.querySelector("#vid-stage");
    if (customTarget) {
      mountYouTubeIframe(stage, customTarget, "Monster High YouTube");
    } else if (cur && cur.url) {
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
    } else if (ytTarget) {
      mountYouTubeIframe(stage, ytTarget, cur ? cur.title : "Monster High Webisode");
    }

    var listEl = body.querySelector("#vid-list");
    list.forEach(function (ep, i) {
      var on = !customTarget && i === activeEpIdx;
      var badge = ep.url ? "MP4" : ep.swf ? "FLASH" : ep.ytList ? "LIST" : "YT";
      var badgeStyle = ep.url || ep.swf ? "#70e000;color:#000" : "#cc0000;color:#fff";
      var b = document.createElement("button");
      b.type = "button";
      b.style.cssText =
        "display:block;width:100%;text-align:left;padding:8px 9px;margin-bottom:6px;cursor:pointer;border:2px solid #000;box-sizing:border-box;" +
        "background:" + (on ? "#ec008c" : "#1c1526") + ";color:#ffffff;font-family:Trebuchet MS,sans-serif;";
      b.innerHTML =
        "<span style='float:right;font-size:10px;font-weight:900;padding:2px 5px;border:1px solid #000;background:" + badgeStyle + ";'>" + badge + "</span>" +
        "<div style='font-size:10.5px;font-weight:900;color:" + (on ? "#fff275" : "#00a8e1") + ";'>" + escHtml(ep.ep) + " · " + escHtml(ep.year) + "</div>" +
        "<div style='font-size:12.5px;font-weight:bold;margin-top:2px;padding-right:44px;'>" + escHtml(ep.title) + "</div>";
      b.onclick = function () {
        customTarget = null;
        activeEpIdx = i;
        renderVideoTab(tab);
      };
      listEl.appendChild(b);
    });

    body.querySelector("#vid-prev").onclick = function () {
      if (!list.length) return;
      customTarget = null;
      activeEpIdx = (activeEpIdx - 1 + list.length) % list.length;
      renderVideoTab(tab);
    };
    body.querySelector("#vid-next").onclick = function () {
      if (!list.length) return;
      customTarget = null;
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
      customTarget = null;
      activeEpIdx = 0;
      renderVideoTab(b.getAttribute("data-vtab"));
    };
  });

  fetchLocalVideos(function () { renderVideoTab("vf"); });
}

export { mountVideos as mount };
