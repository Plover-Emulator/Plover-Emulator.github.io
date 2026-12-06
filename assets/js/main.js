(function () {
  "use strict";
  var cfg = window.PLOVER || { links: {}, release: {}, changelog: [] };
  var root = document.documentElement;
  root.classList.add("js");

  /* ---------- Configurable links ----------
     <a data-link="github">  -> href from cfg.links.github, or disabled placeholder if null */
  document.querySelectorAll("[data-link]").forEach(function (el) {
    var url = cfg.links[el.getAttribute("data-link")];
    if (url) {
      el.setAttribute("href", url);
      if (/^https?:/.test(url)) { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer"); }
      el.removeAttribute("aria-disabled");
    } else {
      if (el.hasAttribute("data-optional")) { var li = el.closest("li"); if (li) li.hidden = true; }
      el.removeAttribute("href");
      el.setAttribute("aria-disabled", "true");
      el.setAttribute("tabindex", "-1");
      el.removeAttribute("target");
      var soon = el.querySelector(".go");
      if (soon && !soon.dataset.keep) soon.textContent = "Link not set up yet";
    }
  });

  /* ---------- Release / download state ---------- */
  var rel = cfg.release || {};
  document.querySelectorAll("[data-release]").forEach(function (el) {
    var v = rel[el.getAttribute("data-release")];
    el.textContent = v ? v : "Not announced yet";
  });
  document.querySelectorAll("[data-download]").forEach(function (el) {
    if (rel.apkUrl) {
      el.setAttribute("href", rel.apkUrl);
      el.removeAttribute("aria-disabled");
      el.removeAttribute("tabindex");
      el.classList.remove("is-pending");
    }
  });
  document.querySelectorAll("[data-release-status]").forEach(function (el) {
    if (rel.apkUrl) {
      el.setAttribute("data-status", "available");
      el.textContent = rel.version ? "Available · v" + rel.version : "Available";
    }
  });

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("open", open);
    };
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setOpen(false); toggle.focus(); }
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    window.matchMedia("(min-width: 980px)").addEventListener("change", function () { setOpen(false); });
  }

  /* ---------- Docs table of contents: always open on desktop ---------- */
  var toc = document.querySelector("details.toc");
  if (toc) {
    var mq = window.matchMedia("(min-width: 980px)");
    var sync = function () { toc.open = mq.matches; };
    sync();
    mq.addEventListener("change", sync);
    toc.addEventListener("click", function (e) { if (e.target.closest("a") && !mq.matches) toc.open = false; });
  }

  /* ---------- Reveal on scroll ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }


  /* ---------- Motion extras ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // staggered reveal delays (per parent, capped)
  document.querySelectorAll(".reveal").forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains("reveal"); });
    var i = sibs.indexOf(el);
    if (i > 0) el.style.transitionDelay = Math.min(i, 5) * 90 + "ms";
  });

  // header shadow after scrolling
  var header = document.querySelector(".site-header");
  // hero stage: scroll parallax (--p) and pointer tilt (--rx/--ry)
  var stage = document.querySelector(".stage");
  var st = { px: 0, py: 0 }, ticking = false;
  function frame() {
    ticking = false;
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
    if (!stage || reduce) return;
    var r = stage.getBoundingClientRect(), vh = window.innerHeight || 800;
    var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
    stage.style.setProperty("--p", p.toFixed(3));
    stage.style.setProperty("--ry", (st.px * 10 + p * -8).toFixed(2) + "deg");
    stage.style.setProperty("--rx", (st.py * -8).toFixed(2) + "deg");
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  if (stage && !reduce && window.matchMedia("(hover: hover)").matches) {
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      st.px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      st.py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      queue();
    });
    stage.addEventListener("pointerleave", function () { st.px = 0; st.py = 0; queue(); });
  }
  queue();


  /* ---------- Launch countdown ---------- */
  var launchAt = cfg.release && cfg.release.launchAt ? new Date(cfg.release.launchAt) : null;
  var cds = document.querySelectorAll("[data-countdown]");
  if (launchAt && !isNaN(launchAt) && cds.length) {
    var fmt = function (tz) {
      var o = { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" };
      if (tz) o.timeZone = tz;
      try { return new Intl.DateTimeFormat("en-US", o).format(launchAt); } catch (e) { return launchAt.toString(); }
    };
    var central = fmt("America/Chicago"), local = fmt();
    var tzName = ""; try { tzName = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    var live = true;
    var render = function () {
      var ms = launchAt.getTime() - Date.now();
      cds.forEach(function (box) {
        box.hidden = false;
        box.querySelector("[data-cd-title]").textContent = ms > 0 ? "Launching " + central : "Launch time";
        var loc = box.querySelector("[data-cd-local]");
        loc.textContent = ms > 0 && local !== central && tzName !== "America/Chicago" ? "That is " + local + " for you" : "";
        var grid = box.querySelector("[data-cd-grid]"), done = box.querySelector("[data-cd-done]");
        box.querySelectorAll("[data-cal]").forEach(function (b) { b.hidden = ms <= 0; });
        if (ms <= 0) {
          grid.hidden = true; done.hidden = false;
          done.textContent = cfg.release.apkUrl ? "Plover is here. Download it above." : "It's launch time. The download link is being added.";
          return;
        }
        var t = Math.floor(ms / 1000);
        var vals = { d: Math.floor(t / 86400), h: Math.floor(t % 86400 / 3600), m: Math.floor(t % 3600 / 60), s: t % 60 };
        Object.keys(vals).forEach(function (k) {
          var el = box.querySelector('[data-cd="' + k + '"]'), txt = k === "d" ? String(vals[k]) : pad(vals[k]);
          if (el.textContent !== txt) { el.textContent = txt; if (k === "s" && !reduce) { el.classList.remove("tk"); void el.offsetWidth; el.classList.add("tk"); } }
        });
      });
      document.querySelectorAll("[data-release-note]").forEach(function (n) { n.textContent = ms > 0 ? "Not released yet. Launching " + central + "." : n.textContent; });
      document.querySelectorAll("[data-release-title]").forEach(function (n) { if (ms > 0) n.textContent = "Coming soon."; });
      document.querySelectorAll("[data-release-lede]").forEach(function (n) { if (ms > 0) n.textContent = "Plover launches " + central + ". The download button below turns on once the release link is live."; });
      if (ms <= 0) live = false;
    };
    render();
    var timer = setInterval(function () { render(); if (!live) clearInterval(timer); }, 1000);
  }


  /* ---------- Theme toggle ---------- */
  var themeBtn = document.querySelector(".theme-toggle");
  if (themeBtn) {
    var rootEl = document.documentElement;
    var isDark = function () { return rootEl.getAttribute("data-theme") === "dark"; };
    var paint = function () {
      var d = isDark();
      themeBtn.setAttribute("aria-pressed", String(d));
      themeBtn.setAttribute("aria-label", d ? "Switch to light mode" : "Switch to dark mode");
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", d ? "#0C1325" : "#F7F4E9");
    };
    paint();
    themeBtn.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      rootEl.setAttribute("data-theme", next);
      try { localStorage.setItem("plover-theme", next); } catch (e) {}
      paint();
    });
  }


  /* ---------- Add to calendar ---------- */
  if (launchAt && !isNaN(launchAt)) {
    var stamp = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var endAt = new Date(launchAt.getTime() + 30 * 60000);
    var pageUrl = location.href.split("#")[0].replace(/(check|docs|changelog|announcements|requests|privacy)\/(index\.html)?$/, "").replace(/index\.html$/, "");
    var desc = "Plover, an Android player for RPG Maker XP games, launches today. " + pageUrl;
    var icsText = function (t) { return String(t).replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\;").replace(/\n/g, "\\n"); };
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Plover//Launch//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      "UID:plover-launch-" + stamp(launchAt) + "@plover", "DTSTAMP:" + stamp(new Date()), "DTSTART:" + stamp(launchAt), "DTEND:" + stamp(endAt),
      "SUMMARY:Plover launch", "DESCRIPTION:" + icsText(desc), "URL:" + pageUrl,
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Plover launches in 15 minutes", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n") + "\r\n";
    var gUrl = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Plover launch") +
      "&dates=" + stamp(launchAt) + "/" + stamp(endAt) + "&details=" + encodeURIComponent(desc);
    document.querySelectorAll('[data-cal="google"]').forEach(function (a) { a.setAttribute("href", gUrl); });
    document.querySelectorAll('[data-cal="ics"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
        var url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = "plover-launch.ics"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      });
    });
  }

  /* ---------- Share ---------- */
  document.querySelectorAll("[data-share]").forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      var data = { title: "Plover", text: "Plover: an Android player for RPG Maker XP games.", url: location.origin + location.pathname.replace(/(check|docs|changelog|announcements|requests|privacy)\/(index\.html)?$/, "").replace(/index\.html$/, "") };
      var flash = function (t) { btn.textContent = t; setTimeout(function () { btn.textContent = label; }, 2000); };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(data.url).then(function () { flash("Link copied"); }, function () { flash("Copy failed"); });
      else flash("Copy the address bar link");
    });
  });

  /* ---------- Device check (Android version) ---------- */
  var dev = document.querySelector("[data-device]");
  if (dev) {
    var need = parseInt(((cfg.release && cfg.release.minAndroid) || "").replace(/^\D*/, ""), 10);
    var say = function (t) { dev.textContent = t; };
    var verdict = function (major) {
      say("Your browser reports Android " + major + (major >= need ? ". That meets the requirement." : ". Plover needs Android " + need + " or newer."));
    };
    // Browsers without client hints (Firefox, Samsung Internet and others) put the real version in the user agent.
    var fromUA = function () {
      var ua = navigator.userAgent || "", m = /Android[ \/](\d+)/.exec(ua);
      if (m) { verdict(parseInt(m[1], 10)); return; }
      if (/Mobile|Tablet/i.test(ua) && !/Windows|Macintosh|X11|CrOS|iPhone|iPad|iPod/i.test(ua)) {
        say("Your browser does not share its Android version.");
        var note = document.createElement("small"); note.style.cssText = "display:block;margin-top:6px;font-weight:500;opacity:.8;word-break:break-word";
        note.textContent = "Browser says: " + ua.slice(0, 140); dev.appendChild(note);
      } else say("You're not on an Android device. Open this page on your phone to check.");
    };
    var uad = navigator.userAgentData;
    if (!need) say("Not available until requirements are announced");
    else if (uad && uad.getHighEntropyValues) {
      uad.getHighEntropyValues(["platformVersion"]).then(function (v) {
        if (uad.platform !== "Android") { say("You're not on an Android device. Open this page on your phone to check."); return; }
        var major = parseInt(v.platformVersion, 10);
        if (major) verdict(major); else say("Your browser did not report the Android version.");
      }, function () { say("Your browser did not report the Android version."); });
    } else fromUA();
  }

  /* ---------- Announcements renderer ---------- */
  var annMount = document.getElementById("announcement-entries");
  if (annMount) {
    var posts = Array.isArray(cfg.announcements) ? cfg.announcements : [];
    if (posts.length) {
      var annEmpty = document.getElementById("announcements-empty"); if (annEmpty) annEmpty.hidden = true;
      posts.forEach(function (a) {
        var art = document.createElement("article"); art.className = "ann";
        if (a.date) { var t = document.createElement("time"); t.textContent = a.date; t.setAttribute("datetime", a.date); art.appendChild(t); }
        var h = document.createElement("h2"); h.textContent = a.title || ""; art.appendChild(h);
        String(a.body || "").split(/\n\s*\n/).forEach(function (para) {
          if (!para.trim()) return; var p = document.createElement("p"); p.textContent = para.trim(); art.appendChild(p);
        });
        annMount.appendChild(art);
      });
    }
  }

  /* ---------- Feature request form ---------- */
  var form = document.getElementById("request-form");
  if (form) {
    var status = document.getElementById("req-status");
    var setStatus = function (msg, kind) { status.textContent = msg; status.className = "form-status" + (kind ? " " + kind : ""); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.elements.website.value) return; // honeypot
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var d = {
        title: form.elements.title.value.trim(), details: form.elements.details.value.trim(),
        why: form.elements.why.value.trim(), setup: form.elements.setup.value.trim(), email: form.elements.email.value.trim()
      };
      var endpoint = cfg.forms && cfg.forms.endpoint;
      var mailto = (cfg.links.contact || "").replace(/^mailto:/, "");
      var lines = ["Feature request: " + d.title, "", d.details];
      if (d.why) lines.push("", "Why it would help:", d.why);
      if (d.setup) lines.push("", "Game / device: " + d.setup);
      if (d.email) lines.push("", "Reply to: " + d.email);
      var openMail = function () {
        if (!mailto) { setStatus("No contact email is set up yet, so the request could not be sent.", "err"); return; }
        setStatus("Opening your email app. Press send there to finish.", "ok");
        window.location.href = "mailto:" + mailto + "?subject=" + encodeURIComponent("Plover feature request: " + d.title) + "&body=" + encodeURIComponent(lines.join("\n"));
      };
      if (!endpoint) { openMail(); return; }
      var btn = form.querySelector("button[type=submit]"); btn.disabled = true; setStatus("Sending...", "");
      fetch(endpoint, { method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw new Error("bad status"); setStatus("Thanks. Your request was sent.", "ok"); form.reset(); })
        .catch(function () { setStatus("That did not go through. Opening your email app instead.", "err"); openMail(); })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ---------- Changelog renderer ---------- */
  var mount = document.getElementById("changelog-entries");
  if (mount) {
    var list = Array.isArray(cfg.changelog) ? cfg.changelog : [];
    var empty = document.getElementById("changelog-empty");
    if (list.length) {
      if (empty) empty.hidden = true;
      var groups = [["added", "New"], ["improved", "Improved"], ["fixed", "Fixed"], ["known", "Known issues"]];
      list.forEach(function (r) {
        var art = document.createElement("article");
        art.className = "release";
        var head = document.createElement("header");
        var h = document.createElement("h3"); h.textContent = "v" + r.version; head.appendChild(h);
        if (r.date) { var t = document.createElement("time"); t.textContent = r.date; t.setAttribute("datetime", r.date); head.appendChild(t); }
        art.appendChild(head);
        groups.forEach(function (g) {
          var items = r[g[0]];
          if (!items || !items.length) return;
          var h4 = document.createElement("h4"); h4.textContent = g[1]; art.appendChild(h4);
          var ul = document.createElement("ul");
          items.forEach(function (txt) { var li = document.createElement("li"); li.textContent = txt; ul.appendChild(li); });
          art.appendChild(ul);
        });
        mount.appendChild(art);
      });
    }
  }
})();
