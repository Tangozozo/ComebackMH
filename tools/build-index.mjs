// Génère site/index.html et site/play-game.html dans le vrai habillage sobre 2013 (#000000 pur, zéro contour moderne)
// Usage: node tools/build-index.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const HTML = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN"
  "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-US" lang="en-US" dir="ltr">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="keywords" content="monster high, school, videos, monster games, ghost, activities, kids, girls, dolls" />
  <meta name="description" content="Explore the world of Monster High, where scary cool ghouls and guys hang out. Watch our creeperific Monster High videos for kids and play fun monster games featuring your favorite student bodies!" />
  <title>Monster High - Play Games, Watch Videos for Kids | Monster High</title>
  <link rel="shortcut icon" href="/sites/all/themes/monsterhigh/favicon.ico" type="image/x-icon" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/default.css" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/layout.css" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/style.css" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/footer.css" />
  <style type="text/css">
    html, body {
      background-color: #000000;
      color: #cccccc;
    }
    #flash_content {
      width: 974px;
      height: 1000px;
      margin: 0 auto;
      background-color: #000000;
    }
    #footer p.copyright {
      font-size: 10px;
      color: #888888;
      margin: 4px 0;
    }
    #era-bar {
      margin-top: 8px;
      color: #444444;
      font-size: 9px;
    }
    #era-bar a {
      color: #666666;
      margin: 0 4px;
    }
    @media (max-width: 990px) {
      html, body { overflow-x: auto; }
      #page { transform-origin: top left; }
    }
    @media print {
      html, body, #flash_content { background-color: #ffffff !important; height: auto !important; }
      #footer, #era-bar, ruffle-player { display: none !important; }
      #mh-interactive-layer { position: static !important; top: 0 !important; left: 0 !important; overflow: visible !important; }
    }
  </style>
  <script type="text/javascript">
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = {
      publicPath: "/ruffle/",
      autoplay: "on",
      unmuteOverlay: "visible",
      warnOnUnsupportedContent: false,
      letterbox: "off",
      quality: "high",
      maxExecutionDuration: 15,
      allowScriptAccess: true,
      logLevel: "error"
    };
  </script>
  <script type="text/javascript" src="/ruffle/ruffle.js"></script>
  <script type="text/javascript" src="/js/mh-interactive.js"></script>
</head>
<body>
  <div id="page">
    <div id="main">
      <div id="flash_content"></div>
    </div>
    <div id="footer">
      <ul class="ft-inline-wrap clearfix">
        <li class="first"><a href="#about-mattel" title="About Mattel">About Mattel</a>|</li>
        <li><a href="#our-toys" title="Mattel Toys">Our Toys</a>|</li>
        <li><a href="#awards" title="Awards">Awards</a>|</li>
        <li><a href="#customer-service" title="Mattel Customer Service">Customer Service</a>|</li>
        <li><a href="#contact-us" title="Contact Mattel">Contact Us</a>|</li>
        <li><a href="#advertise" title="Advertise with Mattel">Advertise</a>|</li>
        <li><a href="#safety" title="Recall Information">Recall Information</a>|</li>
        <li><a href="#settlement" title="Lead &amp; Magnet Class Action Settlement">Lead &amp; Magnet Class Action Settlement</a>|</li>
        <li><a href="#stores" title="Mattel Store Locations">Store Locations</a>|</li>
        <li><a href="#shop" title="Shop Mattel">Shop</a>|</li>
        <li class="last"><a href="/home" title="Sitemap">Sitemap</a></li>
      </ul>
      <p class="copyright">Use of this site signifies your acceptance of Mattel&#39;s Website <a href="#terms" title="Terms and Conditions"><strong>Updated</strong> Terms and Conditions</a> and <a href="#privacy" title="Privacy Policy"><strong>New</strong> Privacy Policy</a></p>
      <p class="copyright">&copy; 2013 Mattel, Inc. All Rights Reserved.</p>
      <div id="era-bar">
        G1 Era:
        <a href="/home?era=2010" data-era="2010">2010</a>|
        <a href="/home?era=2011" data-era="2011">2011</a>|
        <a href="/home?era=2012" data-era="2012">2012</a>|
        <a href="/home?era=2013" data-era="2013">2013</a>|
        <a href="/home?era=2014" data-era="2014">2014</a>|
        <a href="/home?era=2015" data-era="2015">2015</a>
        &nbsp;&middot;&nbsp;Lang:
        <a href="?lang=en" data-lang="en">EN</a>|
        <a href="?lang=fr" data-lang="fr">FR</a>
      </div>
    </div>
  </div>
  <script type="text/javascript">
    window.addEventListener("DOMContentLoaded", function () {
      var params = new URLSearchParams(window.location.search);
      var mEra = document.cookie.match(/(?:^|;\s*)mh_era=([a-z0-9_-]+)/i);
      var activeEra = params.get("era") || (mEra ? mEra[1] : "2013");
      var mLang = document.cookie.match(/(?:^|;\s*)mh_lang=(en|fr)/i);
      var activeLang = (params.get("lang") || (mLang ? mLang[1] : "en")).toLowerCase();
      document.querySelectorAll("#era-bar a[data-era]").forEach(function (a) {
        if (a.getAttribute("data-era") === activeEra) {
          a.style.color = "#ec008c";
          a.style.fontWeight = "bold";
        }
      });
      document.querySelectorAll("#era-bar a[data-lang]").forEach(function (a) {
        if (a.getAttribute("data-lang") === activeLang) {
          a.style.color = "#00a8e1";
          a.style.fontWeight = "bold";
        }
      });
      var segments = window.location.pathname.split("/").filter(Boolean);
      var pathPage = segments[0] === "bios" && segments[1]
        ? "bios_" + segments[1]
        : (segments[0] || "");
      var pageId = params.get("page") || pathPage || "home";
      if (pageId === "index.html") pageId = "home";
      if (pageId === "bios" || pageId.indexOf("bios_") === 0) {
        document.title = "Monster High Students - Draculaura, Frankie Stein & More Character Profiles | Monster High";
      }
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
          uid: "1337",
          ouid: "1337",
          language: activeLang === "fr" ? "fr" : "en-US",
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
      if (window.MHInteractive) window.MHInteractive.mount(pageId);
    });
  </script>
</body>
</html>
`;

const PLAY_GAME_HTML = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN"
  "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <title>Games | Monster High</title>
  <link rel="shortcut icon" href="/sites/all/themes/monsterhigh/favicon.ico" type="image/x-icon" />
  <style type="text/css">
    html, body {
      margin: 0;
      padding: 0;
      background-color: #000000;
      color: #999999;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11px;
    }
    #page {
      width: 975px;
      margin: 0 auto;
      padding-top: 10px;
    }
    #subnav {
      padding: 8px 4px;
      border-bottom: 1px solid #222222;
      margin-bottom: 6px;
      overflow: hidden;
      clear: both;
    }
    #subnav a {
      color: #cccccc;
      text-decoration: none;
      margin-right: 10px;
      font-weight: bold;
    }
    #subnav a:hover, #subnav a.active {
      color: #ec008c;
      text-decoration: underline;
    }
    #flash_game {
      width: 974px;
      height: 680px;
      background-color: #000000;
    }
    #footer {
      width: 974px;
      margin: 12px auto 24px;
      padding-top: 8px;
      border-top: 1px solid #1a1a1a;
      text-align: center;
      color: #666666;
    }
  </style>
  <script type="text/javascript">
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = {
      publicPath: "/ruffle/",
      autoplay: "on",
      unmuteOverlay: "visible",
      warnOnUnsupportedContent: false,
      quality: "high",
      allowScriptAccess: true,
      logLevel: "error"
    };
  </script>
  <script type="text/javascript" src="/ruffle/ruffle.js"></script>
  <script type="text/javascript" src="/js/mh-interactive.js"></script>
</head>
<body>
  <div id="page">
    <div id="subnav">
      <div>
        <a href="/games">&laquo; Back to Games</a>
        <a href="/home">Home</a>
        <a href="/bios">Students</a>
      </div>
      <div id="game-links"></div>
    </div>
    <div id="flash_game"></div>
    <div id="footer">&copy;2013 Mattel, Inc. All Rights Reserved.</div>
  </div>
  <script type="text/javascript">
    window.addEventListener("DOMContentLoaded", function () {
      var p = window.location.pathname.replace(/\\/+$/, "");
      var slug = "photoshoot";
      if (p === "/catacombs" || p === "/node/5445") slug = "catacombs";
      else if (p === "/dawn-of-dance-game") slug = "dawn-of-dance-game";
      else if (p.startsWith("/games/")) slug = p.slice("/games/".length);

      var ruffle = window.RufflePlayer.newest();
      var player = ruffle.createPlayer();
      player.style.width = "974px";
      player.style.height = "680px";
      document.getElementById("flash_game").appendChild(player);

      fetch("/games-swf/manifest.json")
        .then(function (r) { return r.json(); })
        .then(function (manifest) {
          var linksBox = document.getElementById("game-links");
          var OFFICIAL_ORDER = [
            "photoshoot", "catacombs", "drivers-dread", "skulltastic-survival",
            "food-fright", "fear-a-mid", "scary-sun", "freaky-footwork",
            "ghoul-juice", "casketball-queen", "cram-fest", "pom-pom-panic",
            "dawn-of-dance-game", "froggie-dash", "monster-freakout",
            "monster-high-who-s-that-ghoul", "sweet-1600", "scavenger-hunt"
          ];
          OFFICIAL_ORDER.forEach(function (k) {
            if (!manifest[k]) return;
            var a = document.createElement("a");
            a.href = k === "catacombs" ? "/catacombs/" : (k === "dawn-of-dance-game" ? "/dawn-of-dance-game" : "/games/" + k);
            a.textContent = manifest[k].title.replace(/^Monster High:\s*/i, "");
            if (k === slug) a.className = "active";
            linksBox.appendChild(a);
          });

          var g = manifest[slug] || manifest.photoshoot;
          if (!g) return;
          document.title = g.title + " | Monster High";
          player.load({
            url: g.entry,
            base: g.base,
            parameters: {
              uid: "1337",
              ouid: "1337",
              userId: "1337",
              username: "Ghoul",
              logged: "true",
              isLoggedIn: "true",
              language: activeLang === "fr" ? "fr" : "en-US",
              locale: "en-US"
            },
            backgroundColor: "#000000",
            allowScriptAccess: true
          });
        });
    });
  </script>
</body>
</html>
`;

await fs.writeFile(path.join(SITE_DIR, 'index.html'), HTML, 'utf8');
await fs.writeFile(path.join(SITE_DIR, 'play-game.html'), PLAY_GAME_HTML, 'utf8');
console.log('site/index.html et site/play-game.html générés (style pur 2013 #000000) !');
