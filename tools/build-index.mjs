// Génère site/index.html : coquille Monster High 2013 + démarrage direct de shell.swf via Ruffle
// Usage: node tools/build-index.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

// Pages disponibles dans global_config.xml pour naviguer directement
const HTML = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Monster High — Bienvenue à Monster High (2013)</title>
  <link rel="shortcut icon" href="/sites/all/themes/monsterhigh/favicon.ico" type="image/x-icon" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      min-height: 100%;
      background: #000 radial-gradient(circle at 50% 0%, #2a0a24 0%, #0a040c 55%, #000 100%);
      color: #f3e6f5;
      font-family: "Trebuchet MS", Verdana, Arial, sans-serif;
    }
    #page {
      width: 990px;
      margin: 0 auto;
      padding: 12px 8px 32px;
    }
    #topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px 10px;
      font-size: 12px;
      color: #d8b4e2;
      border-bottom: 1px solid #3a1236;
      margin-bottom: 10px;
    }
    #topbar .brand {
      font-weight: bold;
      letter-spacing: 0.5px;
      color: #ff2a85;
      text-transform: uppercase;
    }
    #topbar .nav-links a {
      color: #7ee8fa;
      text-decoration: none;
      margin-left: 12px;
    }
    #topbar .nav-links a:hover { color: #ff2a85; text-decoration: underline; }
    #stage-wrap {
      width: 974px;
      height: 1000px;
      margin: 0 auto;
      background: #0d0510;
      box-shadow: 0 0 40px rgba(255, 42, 133, 0.25);
      border: 1px solid #3d1438;
      position: relative;
    }
    #flash_content {
      width: 974px;
      height: 1000px;
    }
    #footer {
      text-align: center;
      margin-top: 16px;
      font-size: 11px;
      color: #88708d;
    }
  </style>
  <script>
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = {
      publicPath: "/ruffle/",
      autoplay: "on",
      unmuteOverlay: "visible",
      warnOnUnsupportedContent: false,
      letterbox: "off",
      quality: "high",
      allowScriptAccess: true,
      logLevel: "info"
    };
  </script>
  <script src="/ruffle/ruffle.js"></script>
</head>
<body>
  <div id="page">
    <div id="topbar">
      <span class="brand">Monster High G1 — Archive 2013</span>
      <span class="nav-links">
        <a href="/?page=home">Accueil</a>
        <a href="/?page=students">Étudiants</a>
        <a href="/?page=explore">Explorer</a>
        <a href="/?page=games">Jeux</a>
        <a href="/?page=fearbook">Fearbook</a>
        <a href="/?page=arts">Arts</a>
        <a href="/?page=lounge">Lounge</a>
      </span>
    </div>
    <div id="stage-wrap">
      <div id="flash_content"></div>
    </div>
    <div id="footer">
      Archive locale autonome ComebackMH (époque 2012–2013) — propulsée par Ruffle
    </div>
  </div>
  <script>
    window.addEventListener("DOMContentLoaded", function () {
      var params = new URLSearchParams(window.location.search);
      var segments = window.location.pathname.split("/").filter(Boolean);
      var pathPage = segments[0] === "bios" && segments[1]
        ? "bios_" + segments[1]
        : (segments[0] || "");
      var pageId = params.get("page") || pathPage || "home";
      if (pageId === "index.html") pageId = "home";
      var pageFolder = pageId;
      var ruffle = window.RufflePlayer.newest();
      var player = ruffle.createPlayer();
      player.style.width = "974px";
      player.style.height = "1000px";
      document.getElementById("flash_content").appendChild(player);

      player.load({
        url: "/assets/en-US/global/swf/shell.swf",
        parameters: {
          config: "xml/global_config.xml",
          page: pageId,
          uid: "",
          ouid: "",
          language: "en-US",
          globalbasepath: "/assets/en-US/global/",
          pagebasepath: "/assets/en-US/pages/" + pageFolder + "/",
          assetsPath: "/assets/en-US/pages/" + pageFolder + "/",
          configURL: "/mattel_cda/xml/177/feed.xml",
          fontsFolder: "cda/swf/"
        },
        allowScriptAccess: true,
        wmode: "opaque",
        backgroundColor: "#000000"
      });
    });
  </script>
</body>
</html>
`;

await fs.writeFile(path.join(SITE_DIR, 'index.html'), HTML, 'utf8');
console.log('site/index.html généré !');

// Génère aussi site/play-game.html : lecteur Ruffle local pour les vrais SWF de mini-jeux officiels
const PLAY_GAME_HTML = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Monster High — Jeu Officiel G1 (Ruffle)</title>
  <link rel="shortcut icon" href="/sites/all/themes/monsterhigh/favicon.ico" type="image/x-icon" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      min-height: 100%;
      background: #000 radial-gradient(circle at 50% 0%, #2a0a24 0%, #0a040c 55%, #000 100%);
      color: #f3e6f5;
      font-family: "Trebuchet MS", Verdana, Arial, sans-serif;
    }
    #page { width: 990px; margin: 0 auto; padding: 12px 8px 32px; }
    #topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 6px 10px 10px; font-size: 12px; color: #d8b4e2;
      border-bottom: 1px solid #3a1236; margin-bottom: 10px;
    }
    #topbar .brand { font-weight: bold; color: #ff2a85; text-transform: uppercase; }
    #topbar a { color: #7ee8fa; text-decoration: none; margin-left: 12px; }
    #topbar a:hover { color: #ff2a85; text-decoration: underline; }
    #game-bar {
      display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;
      padding: 8px 10px; background: #140818; border: 1px solid #3d1438;
    }
    #game-bar a {
      font-size: 11px; font-weight: bold; color: #f3e6f5; text-decoration: none;
      padding: 4px 10px; background: #260f2c; border: 1px solid #5a1f52; border-radius: 3px;
    }
    #game-bar a:hover, #game-bar a.active { background: #ff2a85; border-color: #ff69ab; color: #fff; }
    #stage-wrap {
      width: 974px; height: 680px; margin: 0 auto; background: #000;
      box-shadow: 0 0 40px rgba(255, 42, 133, 0.25); border: 1px solid #3d1438;
    }
    #flash_game { width: 974px; height: 680px; }
    #footer { text-align: center; margin-top: 14px; font-size: 11px; color: #88708d; }
  </style>
  <script>
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = {
      publicPath: "/ruffle/",
      autoplay: "on",
      unmuteOverlay: "visible",
      warnOnUnsupportedContent: false,
      quality: "high",
      allowScriptAccess: true
    };
  </script>
  <script src="/ruffle/ruffle.js"></script>
</head>
<body>
  <div id="page">
    <div id="topbar">
      <span class="brand" id="gameTitle">Monster High G1 — Jeu Officiel</span>
      <span>
        <a href="/home">Accueil</a>
        <a href="/bios">Étudiants</a>
        <a href="/games">← Retour aux Jeux</a>
      </span>
    </div>
    <div id="game-bar">
      <a href="/games/photoshoot" data-slug="photoshoot">Freaky-Fab Photo Shoot</a>
      <a href="/games/monster-freakout" data-slug="monster-freakout">Monster Freakout</a>
      <a href="/games/casketball-queen" data-slug="casketball-queen">Casketball Queen</a>
      <a href="/games/ghoul-juice" data-slug="ghoul-juice">Ghoul Juice</a>
      <a href="/games/drivers-dread" data-slug="drivers-dread">Driver's Dread</a>
      <a href="/catacombs/" data-slug="catacombs">Catacomb Adventures</a>
      <a href="/games/sweet-1600" data-slug="sweet-1600">Sweet 1600</a>
      <a href="/games/scavenger-hunt" data-slug="scavenger-hunt">Scavenger Hunt</a>
    </div>
    <div id="stage-wrap"><div id="flash_game"></div></div>
    <div id="footer">Vrai SWF officiel Monster High G1 — propulsé en local par Ruffle</div>
  </div>
  <script>
    window.addEventListener("DOMContentLoaded", function () {
      var p = window.location.pathname.replace(/\\/+$/, "");
      var slug = "photoshoot";
      if (p === "/catacombs" || p === "/node/5445") slug = "catacombs";
      else if (p.startsWith("/games/")) slug = p.slice("/games/".length);

      document.querySelectorAll("#game-bar a").forEach(function (a) {
        if (a.getAttribute("data-slug") === slug) a.classList.add("active");
      });
      document.getElementById("gameTitle").textContent = "Monster High G1 — " + slug;

      var ruffle = window.RufflePlayer.newest();
      var player = ruffle.createPlayer();
      player.style.width = "974px";
      player.style.height = "680px";
      document.getElementById("flash_game").appendChild(player);
      player.load({ url: "/games-swf/" + slug + ".swf", backgroundColor: "#000000" });
    });
  </script>
</body>
</html>
`;

await fs.writeFile(path.join(SITE_DIR, 'play-game.html'), PLAY_GAME_HTML, 'utf8');
console.log('site/play-game.html généré !');
