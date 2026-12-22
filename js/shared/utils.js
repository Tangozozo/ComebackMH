export function escHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function syncProfileFromServer() {
  if (typeof fetch !== "function") return;
  fetch("/api/profile")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (p) {
      if (!p) return;
      try {
        if (p.studentId && Object.keys(p.studentId).length && !localStorage.getItem("mh_student_id")) {
          localStorage.setItem("mh_student_id", JSON.stringify(p.studentId));
        }
        var kv = p.fearbook && p.fearbook.kv;
        if (kv) {
          Object.keys(kv).forEach(function (k) {
            if (!localStorage.getItem(k) && kv[k]) localStorage.setItem(k, kv[k]);
          });
        }
      } catch (e) {}
    })
    .catch(function () {});
}

export function pushProfilePatch(patch) {
  if (typeof fetch !== "function") return;
  fetch("/api/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch)
  }).catch(function () {});
}

export function makeLayer(host, top, left, width, height) {
  var el = document.createElement("div");
  el.id = "mh-interactive-layer";
  el.style.cssText =
    "position:absolute;top:" + top + "px;left:" + left + "px;width:" + width + "px;height:" + height + "px;z-index:20;overflow:hidden;user-select:none;";
  host.appendChild(el);
  return el;
}

export function makeHotspot(parent, leftPct, topPct, wPct, hPct, title, onClick) {
  var b = document.createElement("button");
  b.type = "button";
  b.title = title;
  b.setAttribute("aria-label", title);
  b.style.cssText =
    "position:absolute;left:" + leftPct + "%;top:" + topPct + "%;width:" + wPct + "%;height:" + hPct +
    "%;background:transparent;border:none;cursor:pointer;padding:0;outline:none;";
  b.addEventListener("mouseenter", function () {
    b.style.background = "rgba(236, 0, 140, 0.14)";
  });
  b.addEventListener("mouseleave", function () {
    b.style.background = "transparent";
  });
  b.addEventListener("focus", function () {
    b.style.outline = "2px solid #00a8e1";
  });
  b.addEventListener("blur", function () {
    b.style.outline = "none";
  });
  b.addEventListener("click", onClick);
  parent.appendChild(b);
  return b;
}

export function bindEscapeClose(el, onClose) {
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  function onKey(e) {
    if (e.key === "Escape") {
      window.removeEventListener("keydown", onKey);
      if (typeof onClose === "function") onClose();
      else if (el.parentNode) el.parentNode.removeChild(el);
    }
  }
  window.addEventListener("keydown", onKey);
  return function cleanup() { window.removeEventListener("keydown", onKey); };
}
