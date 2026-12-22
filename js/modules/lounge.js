import { escHtml, makeLayer, pushProfilePatch } from "../shared/utils.js";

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

export { mountLounge as mount };
