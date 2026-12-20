/* Tiny script: the phone menu, the before and after slider, the job filter and the quote forms. No libraries, no tracking. */
(function () {
  // Phone menu
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Before and after: the range input moves the edge between the two photos
  document.querySelectorAll("[data-compare]").forEach(function (box) {
    var range = box.querySelector("input");
    function cut() { box.style.setProperty("--cut", range.value + "%"); }
    range.addEventListener("input", cut);
    cut(); // the browser may restore the old position
  });

  // Projects: show one kind of job
  var filters = document.querySelector("[data-filters]");
  if (filters) {
    filters.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var shown = 0;
      filters.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      document.querySelectorAll("[data-job]").forEach(function (j) {
        j.hidden = !!b.dataset.type && j.dataset.job !== b.dataset.type;
        if (!j.hidden) shown++;
      });
      document.querySelector("[data-filter-status]").textContent = shown + (shown === 1 ? " job shown" : " jobs shown");
    });
  }

  // Quote form in steps. Without JavaScript all the questions simply show at once.
  document.querySelectorAll("form[data-steps]").forEach(function (form) {
    var steps = form.querySelectorAll("[data-step]");
    var back = form.querySelector("[data-back]"), next = form.querySelector("[data-next]"), send = form.querySelector("[data-send]");
    var count = form.querySelector("[data-step-count]");
    var at = 0;
    function show(i, focus) {
      at = i;
      steps.forEach(function (s, n) { s.hidden = n !== i; });
      back.hidden = i === 0;
      next.hidden = i === steps.length - 1;
      send.hidden = !next.hidden;
      count.hidden = false;
      count.textContent = "Step " + (i + 1) + " of " + steps.length;
      if (focus) steps[i].querySelector("input,select,textarea").focus();
    }
    function forward() {
      var ok = Array.prototype.every.call(steps[at].elements, function (f) { return f.reportValidity(); });
      if (ok) show(at + 1, true);
    }
    next.addEventListener("click", forward);
    back.addEventListener("click", function () { show(at - 1, true); });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && at < steps.length - 1) { e.preventDefault(); forward(); }
    });
    form.addEventListener("reset", function () { show(0); });
    show(0);
  });

  // Pre-select the job type when a visitor arrives from a service ("contact.html?job=...")
  var wanted = new URLSearchParams(location.search).get("job");

  document.querySelectorAll("form[data-quote]").forEach(function (form) {
    var status = form.querySelector("[data-status]");
    var select = form.querySelector("select[name=job]");
    if (wanted && select) {
      Array.prototype.forEach.call(select.options, function (o) { if (o.text === wanted) select.value = o.value; });
    }
    function say(msg, cls) { if (status) { status.textContent = msg; status.className = "form-note " + (cls || ""); } }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      if (data.get("_gotcha")) { say("Thanks. Your request was sent.", "ok"); return; } // a robot filled the hidden field

      if (form.dataset.preview) {
        say("This is not a live site, so nothing was sent. On a live site this request goes straight to the owner.", "ok");
        return;
      }

      var provider = form.dataset.provider;
      var endpoint = form.dataset.endpoint;
      var to = form.dataset.to;

      if (provider === "mailto" || (!endpoint && provider !== "netlify")) {
        var lines = [];
        data.forEach(function (v, k) { if (v && k !== "_gotcha" && k !== "subject") lines.push(k + ": " + v); });
        location.href = "mailto:" + to + "?subject=" + encodeURIComponent(data.get("subject") || "Quote request") +
          "&body=" + encodeURIComponent(lines.join("\n"));
        say("Your email app should open with the request filled in. If it does not, please call us.", "ok");
        return;
      }

      var opts;
      var url = endpoint;
      if (provider === "netlify") {
        url = "/";
        data.append("form-name", "quote");
        opts = { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(data).toString() };
      } else {
        opts = { method: "POST", headers: { Accept: "application/json" }, body: data };
      }
      say("Sending...", "");
      fetch(url, opts).then(function (r) {
        if (!r.ok) throw new Error("bad response");
        form.reset();
        say("Thanks. Your request was sent.", "ok");
      }).catch(function () {
        say("Sorry, that did not send. Please call or email us instead.", "err");
      });
    });
  });
})();
