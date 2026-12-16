/* Motion Animations — client behaviour (no dependencies) */

(function () {
  "use strict";

  /* ---------- toast ---------- */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); resolve(); }
      catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  /* ---------- prompt actions ---------- */
  var promptPre = document.getElementById("prompt");
  function getPrompt() { return promptPre ? promptPre.textContent : ""; }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-copy-prompt]");
    if (el) {
      var p = getPrompt();
      if (!p) return;
      copyText(p).then(function () { toast("Prompt copied — paste it into your AI builder, free ✓"); });
      return;
    }

    var dl = e.target.closest("[data-download-prompt]");
    if (dl) {
      var text = getPrompt();
      if (!text) return;
      var name = (dl.getAttribute("data-download-prompt") || "prompt") + ".md";
      var blob = new Blob([text], { type: "text/markdown" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      toast("Downloaded " + name);
      return;
    }

    var model = e.target.closest("[data-model-url]");
    if (model) {
      var url = model.getAttribute("data-model-url");
      var mname = model.getAttribute("data-model-name") || "your AI";
      var p2 = getPrompt();
      var go = function () {
        window.open(url, "_blank", "noopener");
        toast("Prompt copied — paste it into " + mname);
      };
      if (p2) { copyText(p2).then(go).catch(go); } else { go(); }
      return;
    }

    var exp = e.target.closest("[data-expand-prompt]");
    if (exp) {
      var box = document.querySelector(".prompt-box");
      if (!box) return;
      var open = box.classList.toggle("expanded");
      exp.textContent = open ? "Collapse" : "Expand";
      return;
    }

    /* ---------- template preview full-screen ---------- */
    var tFull = e.target.closest("[data-tpl-full]");
    if (tFull) {
      var pv = tFull.closest(".tpl-preview");
      if (pv) {
        pv.classList.add("is-full");
        document.body.classList.add("tpl-locked");
      }
      return;
    }
    var tClose = e.target.closest("[data-tpl-close]");
    if (tClose) {
      var pv2 = tClose.closest(".tpl-preview");
      if (pv2) pv2.classList.remove("is-full");
      document.body.classList.remove("tpl-locked");
      return;
    }

    var bg = e.target.closest("[data-copy-css]");
    if (bg) {
      var key = bg.getAttribute("data-copy-css");
      var css = window.__BG_CSS && window.__BG_CSS[key];
      if (css) {
        copyText(css).then(function () { toast("Background CSS copied — drop it into any project ✓"); });
      }
      return;
    }

    var cont = e.target.closest("[data-continue-free]");
    if (cont) {
      try { localStorage.setItem("ma_free_access", "1"); } catch (err) {}
      toast("Free access active — no account, no card, ever.");
      setTimeout(function () { window.location.href = "/"; }, 700);
      return;
    }

    var burger = e.target.closest(".burger");
    if (burger) {
      var nav = document.querySelector(".nav-links");
      if (nav) nav.classList.toggle("open");
    }
  });

  /* ---------- template preview: ESC exits full-screen ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var pv = document.querySelector(".tpl-preview.is-full");
    if (pv) {
      pv.classList.remove("is-full");
      document.body.classList.remove("tpl-locked");
    }
  });

  /* ---------- gallery filter + search ---------- */
  var grid = document.getElementById("grid");
  if (grid) {
    var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-cat]"));
    var searchInput = document.getElementById("search");
    var countEl = document.getElementById("count");
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    var activeCat = "All";

    function apply() {
      var q = (searchInput && searchInput.value || "").trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (c) {
        var cat = c.getAttribute("data-cat") || "";
        var name = (c.getAttribute("data-name") || "").toLowerCase();
        var okCat = activeCat === "All" || cat === activeCat;
        var okQ = !q || name.indexOf(q) !== -1 || cat.toLowerCase().indexOf(q) !== -1;
        var show = okCat && okQ;
        c.classList.toggle("hidden", !show);
        if (show) shown++;
      });
      if (countEl) countEl.innerHTML = "<b>" + shown + "</b> free design" + (shown === 1 ? "" : "s");
      var empty = document.getElementById("empty");
      if (empty) empty.classList.toggle("hidden", shown !== 0);
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("on"); });
        chip.classList.add("on");
        activeCat = chip.getAttribute("data-cat");
        apply();
      });
    });
    if (searchInput) searchInput.addEventListener("input", apply);
    apply();
  }

  /* ---------- animated backgrounds (previews + copyable CSS) ---------- */
  var BG_CSS = {
    aurora: ".bg-aurora{background:linear-gradient(120deg,#04121f,#0b2f4a 40%,#134e4a 70%,#04121f);position:relative;overflow:hidden}\n.bg-aurora::before,.bg-aurora::after{content:\"\";position:absolute;inset:-50%;background:conic-gradient(from 0deg,transparent,rgba(52,211,153,.5),transparent 40%,rgba(124,92,255,.5),transparent 75%);filter:blur(60px);animation:au-rot 14s linear infinite}\n.bg-aurora::after{animation-duration:22s;animation-direction:reverse;opacity:.6}\n@keyframes au-rot{to{transform:rotate(360deg)}}",
    starfield: ".bg-starfield{background:radial-gradient(ellipse at 50% 120%,#101a3a,#05050c 70%);position:relative;overflow:hidden}\n.bg-starfield::before,.bg-starfield::after{content:\"\";position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 60% 70%,#cfe8ff,transparent),radial-gradient(1.5px 1.5px at 80% 20%,#fff,transparent),radial-gradient(1px 1px at 40% 80%,#9fd7ff,transparent),radial-gradient(1.5px 1.5px at 10% 70%,#fff,transparent),radial-gradient(1px 1px at 90% 55%,#fff,transparent);background-size:340px 340px;animation:st-drift 60s linear infinite;opacity:.9}\n.bg-starfield::after{background-size:170px 170px;animation-duration:30s;opacity:.55}\n@keyframes st-drift{to{transform:translate3d(-340px,-340px,0)}}",
    liquid: ".bg-liquid{background:linear-gradient(#0a0a12,#0a0a12);position:relative;overflow:hidden}\n.bg-liquid::before{content:\"\";position:absolute;inset:-40%;background:radial-gradient(circle at 30% 40%,rgba(124,92,255,.85),transparent 45%),radial-gradient(circle at 70% 60%,rgba(34,211,238,.8),transparent 45%),radial-gradient(circle at 50% 80%,rgba(255,92,138,.7),transparent 40%);filter:blur(46px);animation:li-morph 12s ease-in-out infinite alternate}\n@keyframes li-morph{0%{transform:translate(-4%,-4%) scale(1)}50%{transform:translate(5%,3%) scale(1.15)}100%{transform:translate(-2%,6%) scale(1.05)}}",
    rain: ".bg-rain{background:linear-gradient(180deg,#0b1220,#0a0a12);position:relative;overflow:hidden}\n.bg-rain::before{content:\"\";position:absolute;inset:-20%;background-image:repeating-linear-gradient(75deg,transparent 0 12px,rgba(160,200,255,.35) 12px 13px);animation:rn-fall .7s linear infinite;opacity:.5}\n.bg-rain::after{content:\"\";position:absolute;inset:0;background:linear-gradient(180deg,transparent,rgba(10,10,18,.85))}\n@keyframes rn-fall{to{transform:translate3d(-40px,60px,0)}}",
    matrix: ".bg-matrix{background:#020604;position:relative;overflow:hidden}\n.bg-matrix::before{content:\"0 1 1 0 1 0 0 1 1 0 0 1 0 1 1 0 1 1 0 0 1 0 1 1 0 0 1 1 0 1 0 1 0 0 1 1 0 1 0 1 1 0 0 1 0 1 1 0 1 0 0 1 1 0 1 0\";position:absolute;inset:-100% 0 auto;font-family:monospace;font-size:22px;line-height:1.5;color:rgba(52,211,153,.55);word-break:break-all;animation:mx-rain 16s linear infinite;text-shadow:0 0 12px rgba(52,211,153,.6)}\n@keyframes mx-rain{to{transform:translateY(50%)}}",
    fireflies: ".bg-fireflies{background:radial-gradient(ellipse at 50% 100%,#1c1408,#0a0a12 75%);position:relative;overflow:hidden}\n.bg-fireflies::before,.bg-fireflies::after{content:\"\";position:absolute;width:6px;height:6px;border-radius:50%;background:#ffd97a;box-shadow:40px 60px 0 -1px #ffd97a,120px 20px 0 -2px #ffe9a8,200px 90px 0 -1px #ffd97a,260px 40px 0 -2px #ffefb8,320px 110px 0 -1px #ffd97a,90px 140px 0 -2px #ffe9a8,180px 170px 0 -1px #ffd97a,280px 160px 0 -2px #ffefb8,360px 30px 0 -1px #ffe9a8,420px 120px 0 -2px #ffd97a;filter:drop-shadow(0 0 8px rgba(255,217,122,.9));animation:ff-blink 3.4s ease-in-out infinite}\n.bg-fireflies::after{top:40%;left:10%;animation-delay:1.6s;opacity:.7}\n@keyframes ff-blink{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-14px)}}",
    waves: ".bg-waves{background:linear-gradient(180deg,#041424,#0a0a12);position:relative;overflow:hidden}\n.bg-waves::before,.bg-waves::after{content:\"\";position:absolute;left:-50%;right:-50%;height:150%;top:35%;background:radial-gradient(ellipse 50% 30% at 50% 0,rgba(34,211,238,.5),transparent 70%);animation:wv-swell 5s ease-in-out infinite alternate}\n.bg-waves::after{top:50%;animation-duration:7s;opacity:.6}\n@keyframes wv-swell{to{transform:translateY(-26px) scaleX(1.06)}}",
    warp: ".bg-warp{background:#08080f;position:relative;overflow:hidden;perspective:600px}\n.bg-warp::before{content:\"\";position:absolute;inset:-60%;background-image:linear-gradient(rgba(124,92,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(124,92,255,.4) 1px,transparent 1px);background-size:44px 44px;transform:rotateX(55deg);animation:gd-run 3.2s linear infinite;-webkit-mask-image:linear-gradient(180deg,transparent,#000 45%,#000 75%,transparent);mask-image:linear-gradient(180deg,transparent,#000 45%,#000 75%,transparent)}\n@keyframes gd-run{to{background-position:0 44px,44px 0}}",
    confetti: ".bg-confetti{background:linear-gradient(160deg,#160b1e,#0a0a12);position:relative;overflow:hidden}\n.bg-confetti::before{content:\"\";position:absolute;width:8px;height:8px;top:-20px;left:8%;background:#ff5c8a;box-shadow:60px 30px 0 #22d3ee,130px -10px 0 #ffd97a,200px 50px 0 #7c5cff,270px 10px 0 #34d399,340px 60px 0 #ff5c8a,110px 90px 0 #7c5cff,300px 110px 0 #22d3ee,400px 20px 0 #ffd97a,460px 80px 0 #34d399,180px 130px 0 #ff5c8a;animation:cf-fall 4.5s linear infinite;border-radius:2px}\n@keyframes cf-fall{to{transform:translateY(260px) rotate(360deg)}}",
    grain: ".bg-grain{background:radial-gradient(ellipse at 30% 20%,#241b3a,#0a0a12 70%);position:relative;overflow:hidden}\n.bg-grain::before{content:\"\";position:absolute;inset:-100px;opacity:.35;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\");animation:gr-shift .6s steps(3) infinite}\n@keyframes gr-shift{33%{transform:translate(30px,-20px)}66%{transform:translate(-25px,25px)}}",
    bubbles: ".bg-bubbles{background:linear-gradient(180deg,#0a1626,#0a0a12);position:relative;overflow:hidden}\n.bg-bubbles::before,.bg-bubbles::after{content:\"\";position:absolute;width:50px;height:50px;border-radius:50%;bottom:-60px;left:15%;background:radial-gradient(circle at 30% 30%,rgba(124,92,255,.65),rgba(124,92,255,.08));box-shadow:90px 40px 0 -8px rgba(34,211,238,.5),190px -30px 0 -14px rgba(255,92,138,.5),280px 50px 0 -6px rgba(124,92,255,.45),370px -10px 0 -18px rgba(34,211,238,.5);animation:bz-rise 7s linear infinite}\n.bg-bubbles::after{left:55%;animation-duration:9.5s;animation-delay:2s;opacity:.7}\n@keyframes bz-rise{to{transform:translateY(-320px) translateX(24px)}}",
    sunset: ".bg-sunset{background:linear-gradient(180deg,#2b1055 0%,#7597de 55%,#ff8c42 85%,#ffcf6b 100%);position:relative;overflow:hidden}\n.bg-sunset::before{content:\"\";position:absolute;width:120px;height:120px;border-radius:50%;left:50%;top:52%;transform:translateX(-50%);background:radial-gradient(circle,#fff3b0,#ff8c42 70%);box-shadow:0 0 90px 30px rgba(255,140,66,.75);animation:sn-set 9s ease-in-out infinite alternate}\n.bg-sunset::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:38%;background:repeating-linear-gradient(180deg,rgba(10,10,18,.35) 0 3px,transparent 3px 9px)}\n@keyframes sn-set{to{transform:translateX(-50%) translateY(34px)}}"
  };
  window.__BG_CSS = BG_CSS;
  var styleTag = document.createElement("style");
  styleTag.textContent = Object.keys(BG_CSS).map(function (k) { return BG_CSS[k]; }).join("\n");
  document.head.appendChild(styleTag);

  /* ---------- MCP endpoint + Claude connector link ---------- */
  var ep = document.getElementById("mcp-endpoint");
  if (ep) {
    var epUrl = window.location.origin + "/api/mcp";
    ep.textContent = epUrl;
    var copyEp = document.querySelector("[data-copy-endpoint]");
    if (copyEp) {
      copyEp.addEventListener("click", function () {
        copyText(epUrl).then(function () { toast("Endpoint copied"); });
      });
    }
    var addClaude = document.getElementById("add-to-claude");
    if (addClaude) {
      addClaude.href = "https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=" +
        encodeURIComponent("Motion Animations") + "&connectorUrl=" + encodeURIComponent(epUrl);
    }
  }

  /* ---------- ?cat= deep link (from design breadcrumbs) ---------- */
  try {
    var wanted = new URLSearchParams(window.location.search).get("cat");
    if (wanted && grid) {
      var target = document.querySelector('.chip[data-cat="' + wanted.replace(/"/g, "") + '"]');
      if (target) target.click();
    }
  } catch (err) {}

  /* ---------- contact form ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (form.querySelector("[name=name]") || {}).value || "";
      var email = (form.querySelector("[name=email]") || {}).value || "";
      var msg = (form.querySelector("[name=message]") || {}).value || "";
      var subject = encodeURIComponent("Motion Animations — message from " + name);
      var body = encodeURIComponent(msg + "\n\n— " + name + " (" + email + ")");
      window.location.href = "mailto:hello@motionanimations.app?subject=" + subject + "&body=" + body;
      toast("Opening your mail app…");
    });
  }
})();
