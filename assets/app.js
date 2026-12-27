/* Page behavior: score the check, build the two files, send the lead. Output is written with textContent only. */
(function () {
  "use strict";
  var R = window.Readiness;
  var LEAD = "https://clients.eyetoad.com/lead/send.php";
  var shown = Date.now();
  var lastResult = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) { n.textContent = text; }
    if (cls) { n.className = cls; }
    return n;
  }
  function link(pair) {
    var a = el("a", pair[0]);
    a.href = pair[1]; a.rel = "noopener"; a.target = "_blank";
    return a;
  }
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function goTo(node) {
    node.focus({ preventScroll: true });
    node.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  /* ---------- the check ---------- */
  var quiz = $("quiz");
  function answers() {
    var out = {};
    R.CHECKS.forEach(function (c) {
      var hit = quiz.querySelector("input[name='q_" + c.id + "']:checked");
      if (hit) { out[c.id] = hit.value; }
    });
    return out;
  }
  function updateCount() {
    var n = Object.keys(answers()).length;
    $("count").textContent = n + " of " + R.CHECKS.length + " answered";
    $("meter").value = n;
  }

  function render(res, answered) {
    var box = $("result-body");
    box.textContent = "";
    var top = el("div", null, "scorebox band-" + res.band.key);
    var num = el("p", null, "scorenum");
    num.appendChild(el("strong", String(res.score)));
    num.appendChild(el("span", " out of 100"));
    top.appendChild(num);
    top.appendChild(el("p", res.band.name, "bandname"));
    top.appendChild(el("p", res.band.text));
    box.appendChild(top);

    if (res.cap === "indexed") { box.appendChild(el("p", "Your score is held at 30 because a site that is not in Google's index cannot show there.", "note")); }
    if (res.cap === "crawlers") { box.appendChild(el("p", "Your score is held at 49 because blocking search crawlers cancels much of the other work.", "note")); }
    var skipped = R.CHECKS.length - answered;
    if (skipped > 0) { box.appendChild(el("p", skipped + (skipped === 1 ? " question was" : " questions were") + " left blank and counted as \"not sure\".", "note")); }

    var fixes = res.fixes;
    if (!fixes.length) {
      box.appendChild(el("p", "You answered yes to everything. This is a self-check, so a live look is the next step."));
    } else {
      box.appendChild(el("h3", fixes.length === 1 ? "Fix this first" : "Fix these first"));
      var ol = el("ol", null, "fixes");
      fixes.slice(0, 3).forEach(function (f) {
        var c = f.check, li = el("li");
        li.appendChild(el("h4", (f.answer === "unsure" ? "Check, then fix: " : "") + c.fix));
        li.appendChild(el("p", c.why));
        li.appendChild(el("p", "How to check: " + c.tip, "small"));
        li.appendChild(el("p", "Usual time (our rough estimate): " + c.time + ".", "small"));
        var src = el("p", c.basis + " Sources: ", "small");
        c.sources.forEach(function (k, i) {
          if (i) { src.appendChild(document.createTextNode(", ")); }
          src.appendChild(link(R.SOURCES[k]));
        });
        src.appendChild(document.createTextNode(" (checked December 2026)."));
        li.appendChild(src);
        if (c.tool) { var t = el("p", "Free tool: ", "small"); t.appendChild(link(c.tool)); li.appendChild(t); }
        ol.appendChild(li);
      });
      box.appendChild(ol);
      if (fixes.length > 3) {
        var more = el("details");
        more.appendChild(el("summary", "See the other " + (fixes.length - 3) + " to fix or check"));
        var ul = el("ul");
        fixes.slice(3).forEach(function (f) {
          ul.appendChild(el("li", f.check.fix + " (" + R.ANSWER_WORDS[f.answer].toLowerCase() + ", " + f.check.time + ")"));
        });
        more.appendChild(ul);
        box.appendChild(more);
      }
    }
    var next = el("p", null, "next");
    var a = el("a", "Next: have a person check it live", "btn");
    a.href = "#send";
    next.appendChild(a);
    box.appendChild(next);
  }

  if (quiz) {
    quiz.addEventListener("change", updateCount);
    quiz.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = answers(), n = Object.keys(a).length;
      if (!n) {
        $("quiz-msg").textContent = "Answer at least one question first. \"Not sure\" counts as an answer.";
        return;
      }
      $("quiz-msg").textContent = "";
      lastResult = { res: R.score(a), answers: a, answered: n };
      render(lastResult.res, n);
      $("result").hidden = false;
      $("send").hidden = false;
      $("live").textContent = "Your score is " + lastResult.res.score + " out of 100: " + lastResult.res.band.name + ".";
      goTo($("result"));
    });
    quiz.addEventListener("reset", function () {
      setTimeout(function () {
        updateCount();
        lastResult = null;
        $("result").hidden = true;
        $("send").hidden = true;
        $("live").textContent = "";
      }, 0);
    });
    updateCount();
  }

  /* ---------- builders ---------- */
  var gen = $("gen");
  if (gen) {
    var sel = $("g-type");
    R.TYPES.forEach(function (p) {
      var o = el("option", p[1]); o.value = p[0]; sel.appendChild(o);
    });
    gen.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = {};
      ["name", "type", "city", "state", "phone", "services", "website", "street", "zip"].forEach(function (k) { f[k] = $("g-" + k).value; });
      f.typeLabel = R.typeLabel(f.type);
      if (!R.clean(f.name) || !R.clean(f.city)) {
        $("gen-msg").textContent = "Add at least your business name and city.";
        $(R.clean(f.name) ? "g-city" : "g-name").focus();
        return;
      }
      var badSite = R.clean(f.website) && !R.webUrl(f.website);
      $("gen-msg").textContent = badSite ? "Files are ready. The website address did not look right, so it was left out." : "Files are ready below.";
      $("out-llms").textContent = R.llmsTxt(f);
      $("out-ld").textContent = R.jsonLd(f);
      $("ld-note").textContent = R.clean(f.street) ? "" : "Google lists address as required for this data type. Add your street address above if customers can visit you.";
      $("gen-out").hidden = false;
      goTo($("gen-out"));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
      btn.addEventListener("click", function () {
        var pre = $(btn.getAttribute("data-copy"));
        function done(ok) {
          $("copy-msg").textContent = ok ? "Copied." : "Copy did not work here. The text is selected: press Ctrl+C or use your phone's Copy.";
          if (!ok) {
            var range = document.createRange(); range.selectNodeContents(pre);
            var s = window.getSelection(); s.removeAllRanges(); s.addRange(range);
          }
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pre.textContent).then(function () { done(true); }, function () { done(false); });
        } else { done(false); }
      });
    });
  }

  /* ---------- lead ---------- */
  var lead = $("lead");
  function leadData(form) {
    var fd = new FormData(form);
    var host = location.hostname.replace(/^www\./, "");
    fd.set("site", host);
    fd.set("page", location.pathname.slice(0, 300));
    fd.set("_t", String(shown));
    var test = /[?&]leadtest=1\b/.test(location.search) ? "[TEST] " : "";
    fd.set("_subject", test + "AI search readiness check - " + host);
    fd.set("lead_device", window.innerWidth < 760 ? "phone" : "desktop");
    if (lastResult) {
      fd.set("score", lastResult.res.score + " of 100 (" + lastResult.res.band.name + ")");
      fd.set("answers", R.summary(lastResult.answers));
      fd.set("top_fixes", lastResult.res.fixes.slice(0, 3).map(function (f) { return f.check.fix; }).join("; ") || "none");
    }
    return fd;
  }
  function post(fd) {
    return window.fetch(LEAD, { method: "POST", body: fd, headers: { "Accept": "application/json" }, credentials: "omit", referrerPolicy: "strict-origin-when-cross-origin" })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j && j.ok) { return j; }
          throw new Error("lead-server " + r.status);
        });
      });
  }
  function leadFailed(fd) {
    var msg = $("lead-msg");
    msg.className = "msg bad";
    msg.textContent = "Your request did not send. Please call ";
    var tel = el("a", "1-800-481-8638"); tel.href = "tel:+18004818638";
    msg.appendChild(tel);
    msg.appendChild(document.createTextNode(" or "));
    var body = [];
    ["name", "website", "email", "score", "answers"].forEach(function (k) {
      if (fd.get(k)) { body.push(k + ": " + fd.get(k)); }
    });
    var mail = el("a", "email it to info@eyetoad.com");
    mail.href = "mailto:info@eyetoad.com?subject=" + encodeURIComponent(String(fd.get("_subject"))) + "&body=" + encodeURIComponent(body.join("\n"));
    msg.appendChild(mail);
    msg.appendChild(document.createTextNode("."));
  }
  function leadSent() {
    var msg = $("lead-msg");
    msg.className = "msg good";
    msg.textContent = "Sent. A person at Eye To Ad Media will do the live check and reply to you by email.";
    lead.reset();
    $("lead-fields").hidden = true;
    msg.focus();
  }
  if (lead) {
    lead.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!lead.reportValidity()) { return; }
      var btn = $("lead-btn");
      var fd = leadData(lead);
      if (String(fd.get("_honey") || "").trim()) { leadSent(); return; }
      btn.disabled = true;
      $("lead-msg").className = "msg";
      $("lead-msg").textContent = "Sending...";
      post(fd).catch(function () {
        return new Promise(function (res) { setTimeout(res, 1200); }).then(function () { return post(fd); });
      }).then(leadSent, function () { leadFailed(fd); }).then(function () { btn.disabled = false; });
    });
  }
})();
