import { makeLayer } from "../shared/utils.js";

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

export { mountArts as mount };
