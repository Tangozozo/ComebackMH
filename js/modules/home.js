import { makeLayer } from "../shared/utils.js";

/* =========================================================================
 * 0. HOME CDA — Carrousel central 4 slides piloté par /mattel_cda/xml/177/feed.xml
 *    (contourne le bug fl.transitions.Tween de cda_si.swf sous Ruffle 0.8.0)
 * ========================================================================= */
function mountHomeCda(host) {
  var layer = makeLayer(host, 216, 14, 770, 268);
  layer.style.background = "#000000";
  layer.style.border = "2px solid #2a2a2a";

  var slideLink = document.createElement("a");
  slideLink.style.cssText = "position:absolute;left:0;top:0;width:770px;height:268px;display:block;cursor:pointer;text-decoration:none;";
  var slideImg = document.createElement("img");
  slideImg.alt = "Monster High Featured";
  slideImg.style.cssText = "width:770px;height:268px;display:block;border:0;";
  slideLink.appendChild(slideImg);
  layer.appendChild(slideLink);

  var thumbCol = document.createElement("div");
  thumbCol.style.cssText = "position:absolute;right:8px;top:8px;width:96px;height:252px;z-index:25;";
  layer.appendChild(thumbCol);

  var slides = [];
  var cur = 0;
  var timer = null;
  var thumbs = [];

  function show(idx) {
    if (!slides.length) return;
    cur = (idx + slides.length) % slides.length;
    var s = slides[cur];
    slideImg.src = s.img;
    slideLink.href = s.exit;
    slideLink.title = s.title;
    for (var i = 0; i < thumbs.length; i++) {
      thumbs[i].style.borderColor = i === cur ? "#e40a77" : "#000000";
      thumbs[i].style.opacity = i === cur ? "1" : "0.78";
    }
  }

  function startCycle(sec) {
    if (timer) clearInterval(timer);
    timer = setInterval(function () { show(cur + 1); }, Math.max(3, sec || 6) * 1000);
  }

  fetch("/mattel_cda/xml/177/feed.xml")
    .then(function (r) { return r.text(); })
    .then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, "application/xml");
      var nodes = doc.querySelectorAll("group > content");
      var cycle = 6;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var urlEl = n.querySelector("contentURL");
        var thEl = n.querySelector("thumbURL");
        var exEl = n.querySelector("exitURL");
        var tiEl = n.querySelector("titleText > text");
        var cyEl = n.querySelector("cycleSeconds");
        if (cyEl && Number(cyEl.textContent)) cycle = Number(cyEl.textContent);
        var imgUrl = urlEl ? urlEl.textContent.trim().replace(/^https?:\/\/[^/]+/, "") : "";
        var thUrl = thEl ? thEl.textContent.trim().replace(/^https?:\/\/[^/]+/, "") : "";
        var exUrl = exEl ? exEl.textContent.trim().replace(/^https?:\/\/[^/]+/, "") : "/games";
        var title = tiEl ? tiEl.textContent.replace(/<[^>]+>/g, "").trim() : "Monster High";
        if (imgUrl) slides.push({ img: imgUrl, thumb: thUrl || imgUrl, exit: exUrl, title: title });
      }
      if (!slides.length) return;

      for (var j = 0; j < slides.length; j++) {
        (function (idx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.title = slides[idx].title;
          btn.style.cssText =
            "position:absolute;left:0;top:" + (idx * 62) + "px;width:96px;height:54px;padding:0;margin:0;border:2px solid #000000;background:#000000;cursor:pointer;overflow:hidden;outline:none;";
          var ti = document.createElement("img");
          ti.src = slides[idx].thumb;
          ti.alt = slides[idx].title;
          ti.style.cssText = "width:92px;height:50px;display:block;border:0;";
          btn.appendChild(ti);
          btn.addEventListener("mouseenter", function () { btn.style.borderColor = "#e40a77"; btn.style.opacity = "1"; });
          btn.addEventListener("mouseleave", function () { if (cur !== idx) { btn.style.borderColor = "#000000"; btn.style.opacity = "0.78"; } });
          btn.addEventListener("click", function (e) { e.stopPropagation(); show(idx); startCycle(cycle); });
          thumbCol.appendChild(btn);
          thumbs.push(btn);
        })(j);
      }

      layer.addEventListener("mouseenter", function () { if (timer) { clearInterval(timer); timer = null; } });
      layer.addEventListener("mouseleave", function () { startCycle(cycle); });
      show(0);
      startCycle(cycle);
    })
    .catch(function () {});
}

export { mountHomeCda as mount };
