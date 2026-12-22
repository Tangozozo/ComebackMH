(function () {
  var ALLOWED_MODULES = {
    home: "/js/modules/home.js",
    fearbook: "/js/modules/fearbook.js",
    registration: "/js/modules/registration.js",
    academics: "/js/modules/academics.js",
    athletics: "/js/modules/athletics.js",
    lounge: "/js/modules/lounge.js",
    arts: "/js/modules/arts.js",
    videos: "/js/modules/videos.js"
  };

  import("/js/shared/utils.js")
    .then(function (u) { u.syncProfileFromServer(); })
    .catch(function () {});

  window.MHInteractive = {
    mount: function (pageId) {
      var modUrl = ALLOWED_MODULES[pageId];
      if (!modUrl) return;
      var host = document.getElementById("flash_content");
      if (!host) return;
      host.style.position = "relative";
      import(modUrl)
        .then(function (mod) {
          if (mod && typeof mod.mount === "function") mod.mount(host);
        })
        .catch(function (err) {
          var box = document.createElement("div");
          box.style.cssText =
            "position:absolute;left:180px;top:280px;width:614px;padding:18px;z-index:30;background:#111;border:3px solid #ec008c;color:#fff;font-family:'Trebuchet MS',Arial,sans-serif;font-size:13px;text-align:center;";
          box.textContent = "Impossible de charger le module Monster High (" + pageId + "). Vérifiez que le serveur local est actif.";
          host.appendChild(box);
          if (window.console && console.error) console.error("[MHInteractive]", pageId, err);
        });
    }
  };
})();
