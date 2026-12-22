// Mistly status page: reads the results Upptime commits to this repository and draws them.
// One bar per day. Nothing here depends on the Mistly servers.
(() => {
  "use strict";
  const REPO = "Mistly-MC/Mistly-Status";
  const params = new URLSearchParams(location.search);
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  // ?data=demo reads local sample data, on a development server only
  const demo = local && params.get("data");
  const RAW = demo ? `/${demo}` : `https://raw.githubusercontent.com/${REPO}/main`;
  const API = demo ? null : `https://api.github.com/repos/${REPO}`;
  const DAY = 86_400_000;

  const GROUPS = [
    { name: "Mistly", desc: "Website, documentation, shop and bug reports", slugs: ["website", "docs", "shop", "bug-tracker"] },
    { name: "In game", desc: "What the launcher and Mistly Client talk to", slugs: ["launcher-updates", "mistly-network", "mist-id", "mistly-smp"] },
  ];
  const ABOUT = {
    website: ["Home page and downloads", "https://mistly.cc/"],
    docs: ["Guides", "https://docs.mistly.cc/"],
    shop: ["Cosmetics", "https://shop.mistly.cc/"],
    "bug-tracker": ["Bug reports", "https://mistly.cc/bugs"],
    "launcher-updates": ["New versions of the launcher"],
    "mistly-network": ["Friends, presence, cosmetics"],
    "mist-id": ["Sign-in and accounts", "https://id.mistly.cc/"],
    "mistly-smp": ["play.mistly.cc"],
  };
  const LABEL = { up: "Operational", slow: "Degraded", down: "Down", none: "No data" };
  const DAY_LABEL = { up: "Operational", slow: "Partial outage", down: "Outage", none: "No data" };

  const $ = id => document.getElementById(id);
  const html = document.documentElement;
  const el = (tag, cls, ...children) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...children.filter(c => c != null));
    return e;
  };
  const link = (href, text) => {
    const a = el("a", "", text);
    a.href = href;
    return a;
  };
  const state = s => (s === "up" ? "up" : s === "degraded" ? "slow" : s === "down" ? "down" : "none");
  const worst = list => ["down", "slow", "none", "up"].find(s => list.includes(s)) ?? "none";
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const shortDay = d => new Date(d + "T00:00Z").toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" });
  const duration = min => {
    const m = Math.max(1, Math.round(min));
    if (m < 60) return `${m} min`;
    if (m < 2880) return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
    return `${Math.round(m / 1440)} days`;
  };
  const pill = (cls, text) => el("span", `sp-pill ${cls}`, el("i"), text);

  let days = 30;
  try { if (localStorage.getItem("st-days") === "90") days = 90; } catch {}
  html.classList.toggle("st-long", days === 90);
  let data = null;

  // ---------- Data ----------
  const get = async (url, type = "json") => {
    const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return r[type]();
  };

  async function loadServices() {
    const summary = await get(`${RAW}/history/summary.json`);
    return Promise.all(summary.map(async s => {
      // The history file is the freshest state, and tells when the monitoring started
      const yml = await get(`${RAW}/history/${s.slug}.yml`, "text").catch(() => "");
      const field = k => yml.match(new RegExp(`^(?:- )?${k}: (\\S+)`, "m"))?.[1];
      return {
        name: s.name,
        slug: s.slug,
        state: state(field("status") ?? s.status),
        since: field("startTime")?.slice(0, 10) ?? iso(Date.now()),
        uptime: parseFloat(s.uptimeMonth),
        ms: s.timeDay || s.timeWeek || s.time,
        downtime: s.dailyMinutesDown ?? {},
      };
    }));
  }

  // GitHub allows 60 anonymous calls an hour: keep the answers for 5 minutes
  async function cached(key, url) {
    if (!API) return get(`${RAW}/${key}.json`);
    try {
      const c = JSON.parse(sessionStorage.getItem(key));
      if (c && Date.now() - c.at < 300_000) return c.value;
    } catch {}
    const value = await get(url);
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), value })); } catch {}
    return value;
  }

  const loadIncidents = async () => {
    const issues = await cached("incidents", `${API}/issues?labels=status&state=all&per_page=100`);
    return issues.filter(i => !i.pull_request).map(i => ({
      // Upptime titles: "🛑 Website is down", "⚠️ Website has degraded performance"
      service: i.title.replace(/^[^\p{L}\p{N}]+/u, "").replace(/ (is down|has degraded performance)$/, ""),
      cause: /HTTP code: ([45]\d\d)/.exec(i.body ?? "")?.[1].replace(/^/, "HTTP ") ?? "",
      down: !/degraded/i.test(i.title),
      url: i.html_url,
      start: Date.parse(i.created_at),
      end: i.closed_at ? Date.parse(i.closed_at) : null,
    })).sort((a, b) => b.start - a.start);
  };
  const recent = i => !i.end || Date.now() - i.start < 90 * DAY;
  const loadLastCheck = async () => {
    const r = await cached("runs", `${API}/actions/workflows/uptime.yml/runs?status=success&per_page=1`);
    return r.workflow_runs[0] ? Date.parse(r.workflow_runs[0].updated_at) : null;
  };

  // ---------- Drawing ----------
  // Under 72 minutes (5 % of a day) an outage is partial, like on mistly.cc
  function day(s, date) {
    const today = date === iso(Date.now());
    const min = s.downtime[date] ?? 0;
    if (date < s.since && !min) return ["none", 0];
    if (today && s.state === "down") return ["down", min];
    if (min > 72) return ["down", min];
    if (min > 0 || (today && s.state === "slow")) return ["slow", min];
    return ["up", 0];
  }

  function row(s) {
    const [about, url] = ABOUT[s.slug] ?? [""];
    const bars = el("div", `sp-bars${days === 90 ? " long" : ""}`);
    let bad = 0;
    for (let n = days - 1; n >= 0; n--) {
      const date = iso(Date.now() - n * DAY);
      const [e, min] = day(s, date);
      if (e === "down" || e === "slow") bad++;
      const i = el("i", e);
      i.dataset.tip = `${shortDay(date)} · ${DAY_LABEL[e]}${min ? ` · ${duration(min)} down` : ""}`;
      bars.append(i);
    }
    bars.setAttribute("role", "img");
    bars.setAttribute("aria-label", `Last ${days} days: ${bad ? `${bad} with an outage` : "no outage recorded"}`);
    const dot = el("span", `sp-dot ${s.state}`);
    dot.title = LABEL[s.state];
    const r = el("div", `sp-row${location.hash === `#${s.slug}` ? " on" : ""}`,
      el("div", "sp-name", dot, el("div", "", el("strong", "", url ? link(url, s.name) : s.name), el("span", "", about))),
      bars,
      el("div", "sp-nums", el("strong", "", Number.isFinite(s.uptime) ? `${s.uptime.toFixed(2)} %` : "—"), el("span", "", s.ms ? `${Math.round(s.ms)} ms` : "—")));
    r.id = s.slug;
    return r;
  }

  function group(g, services) {
    const e = worst(services.map(s => s.state));
    return el("section", "sp-group",
      el("header", "sp-group-head",
        el("div", "", el("h3", "", g.name, el("span", "n", String(services.length))), el("p", "", g.desc)),
        pill(e, LABEL[e])),
      ...services.map(row),
      el("div", "sp-axis", el("span"), el("div", "", el("span", "", shortDay(iso(Date.now() - (days - 1) * DAY))), el("span", "", "Today")), el("span")));
  }

  function drawServices() {
    const { services } = data;
    const known = GROUPS.flatMap(g => g.slugs);
    const groups = [...GROUPS, { name: "Other", desc: "Other services", slugs: services.map(s => s.slug).filter(s => !known.includes(s)) }];
    $("sp-groups").replaceChildren(...groups
      .map(g => [g, g.slugs.map(slug => services.find(s => s.slug === slug)).filter(Boolean)])
      .filter(([, l]) => l.length)
      .map(([g, l]) => group(g, l)));
    $("sp-count").textContent = `(${services.length})`;
  }

  function drawHero() {
    const { services, incidents } = data;
    const count = e => services.filter(s => s.state === e).length;
    const down = count("down"), slow = count("slow"), up = count("up");
    const e = down ? "down" : slow ? "slow" : up === services.length ? "up" : "wait";
    const title = {
      up: "All services are online",
      slow: "Some services are slow",
      down: down === services.length ? "Mistly is down" : down === 1 ? `${services.find(s => s.state === "down").name} is down` : `${down} services are down`,
      wait: "Waiting for the first checks",
    }[e];
    $("sp-hero").dataset.state = e;
    $("sp-orb").className = `sp-orb ${e}`;
    $("sp-icon").setAttribute("href", { up: "#i-check", wait: "#i-refresh" }[e] ?? "#i-alert");
    $("sp-title").textContent = title;
    document.title = `${title} · Mistly Status`;
    const avg = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
    const uptime = avg(services.map(s => s.uptime).filter(Number.isFinite));
    const ms = avg(services.map(s => s.ms).filter(Boolean));
    $("sp-uptime").textContent = uptime == null ? "—" : `${uptime.toFixed(2)} %`;
    $("sp-online").textContent = `${up + slow}/${services.length}`;
    $("sp-latency").textContent = ms == null ? "—" : `${Math.round(ms)} ms`;
    $("sp-incidents").textContent = incidents ? String(incidents.filter(recent).length) : "—";
  }

  // ---------- Incident history (incidents/) ----------
  const HISTORY = $("in-list");

  function incident(i) {
    const day = { day: "numeric", month: "short" }, hour = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    const text = (t, f) => new Date(t).toLocaleString("en", f);
    const sameDay = i.end && new Date(i.start).toDateString() === new Date(i.end).toDateString();
    const span = `${text(i.start, hour)} – ${i.end ? text(i.end, sameDay ? hour : { ...day, ...hour }) : "now"}`;
    return el("li", `${i.down ? "down" : "slow"}${i.end ? "" : " live"}`,
      el("div", "in-date", el("strong", "", text(i.start, day)), el("span", "", span)),
      el("div", "in-what", el("strong", "", i.service), el("span", "", i.down ? "Outage" : "Slow responses", i.cause ? ` · ${i.cause}` : "")),
      i.end ? el("span", "in-time", duration((i.end - i.start) / 60_000)) : pill("down", "Ongoing"),
      Object.assign(link(i.url, "Details"), { className: "in-more", ariaLabel: `Details of the ${i.service} incident on GitHub` }));
  }

  function drawHistory() {
    const { incidents } = data;
    const live = incidents.filter(i => !i.end);
    const e = live.some(i => i.down) ? "down" : live.length ? "slow" : "up";
    $("sp-hero").dataset.state = e;
    $("sp-orb").className = `sp-orb ${e}`;
    $("sp-icon").setAttribute("href", e === "up" ? "#i-check" : "#i-alert");
    $("sp-title").textContent = live.length ? `${live.length} ongoing incident${live.length > 1 ? "s" : ""}` : "No ongoing incident";
    document.title = "Incident history · Mistly Status";
    const lengths = incidents.filter(i => i.end).map(i => (i.end - i.start) / 60_000);
    $("in-recent").textContent = String(incidents.filter(recent).length);
    $("in-total").textContent = incidents.length === 100 ? "100+" : String(incidents.length);
    $("in-average").textContent = lengths.length ? duration(lengths.reduce((a, b) => a + b, 0) / lengths.length) : "—";
    $("in-longest").textContent = lengths.length ? duration(Math.max(...lengths)) : "—";

    const select = $("in-service"), chosen = select.value;
    const names = [...new Set(incidents.map(i => i.service))].sort();
    select.replaceChildren(new Option("All services", ""), ...names.map(n => new Option(n, n)));
    select.value = names.includes(chosen) ? chosen : "";
    select.disabled = !names.length;
    const shown = incidents.filter(i => !select.value || i.service === select.value);
    $("in-count").textContent = `(${shown.length})`;

    if (!shown.length) {
      const calm = el("div", "sp-calm");
      calm.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>';
      calm.append(el("span", "", "No incident recorded so far."));
      HISTORY.replaceChildren(el("div", "in-empty", calm));
      return;
    }
    const months = new Map();
    for (const i of shown) {
      const m = new Date(i.start).toLocaleString("en", { month: "long", year: "numeric" });
      months.set(m, [...(months.get(m) ?? []), i]);
    }
    HISTORY.replaceChildren(...[...months].map(([m, l]) => el("section", "in-month",
      el("h3", "", m, el("span", "n", String(l.length))), el("ol", "", ...l.map(incident)))));
  }

  async function refreshHistory() {
    const [incidents, checked] = await Promise.allSettled([loadIncidents(), loadLastCheck()]);
    if (incidents.status === "rejected") {
      $("sp-error").replaceChildren("The incidents cannot be loaded right now. ", link(`https://github.com/${REPO}/issues?q=label%3Astatus`, "See them on GitHub"));
      if (!data) {
        $("sp-title").textContent = "History unavailable";
        $("sp-age").textContent = "GitHub did not answer";
      }
      return;
    }
    $("sp-error").textContent = "";
    data = { incidents: incidents.value, checked: checked.value ?? data?.checked ?? null };
    drawHistory(); drawAge();
  }

  function drawAge() {
    if (!data) return;
    const { checked } = data;
    const min = checked && Math.floor((Date.now() - checked) / 60_000);
    $("sp-age").textContent = !checked ? "Checked from GitHub every few minutes"
      : min < 1 ? "Checked less than a minute ago" : `Checked ${duration(min)} ago`;
  }

  async function refresh() {
    const [services, incidents, checked] = await Promise.allSettled([loadServices(), loadIncidents(), loadLastCheck()]);
    if (services.status === "rejected") {
      $("sp-error").textContent = "The latest results cannot be loaded from GitHub right now. Trying again in a minute.";
      if (!data) {
        $("sp-title").textContent = "Status unavailable";
        $("sp-age").textContent = "GitHub did not answer";
      }
      return;
    }
    $("sp-error").textContent = "";
    const first = !data;
    data = {
      services: services.value,
      incidents: incidents.value ?? data?.incidents ?? null,
      checked: checked.value ?? data?.checked ?? null,
    };
    drawHero(); drawServices(); drawAge();
    // The row did not exist when the browser looked for it
    if (first) document.querySelector(".sp-row.on")?.scrollIntoView({ behavior: "instant", block: "center" });
  }

  // ---------- Interactions ----------
  document.querySelectorAll(".sp-seg [data-days]").forEach(b => {
    const press = () => document.querySelectorAll(".sp-seg [data-days]").forEach(o => o.setAttribute("aria-pressed", String(+o.dataset.days === days)));
    press();
    b.addEventListener("click", () => {
      days = +b.dataset.days;
      html.classList.toggle("st-long", days === 90);
      try { localStorage.setItem("st-days", String(days)); } catch {}
      press();
      if (data) drawServices();
    });
  });

  $("theme").addEventListener("click", () => {
    const light = html.dataset.theme ? html.dataset.theme === "light" : matchMedia("(prefers-color-scheme:light)").matches;
    html.dataset.theme = light ? "dark" : "light";
    try { localStorage.setItem("theme", html.dataset.theme); } catch {}
  });

  const tip = $("sp-tip");
  document.addEventListener("pointerover", e => {
    const i = e.target.closest?.(".sp-bars i");
    if (!i) { tip.hidden = true; return; }
    const r = i.getBoundingClientRect();
    tip.textContent = i.dataset.tip;
    tip.hidden = false;
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2)) + "px";
    tip.style.top = r.top + "px";
  });
  const scrolled = () => { tip.hidden = true; document.querySelector(".nav").classList.toggle("scrolled", scrollY > 10); };
  addEventListener("scroll", scrolled, { passive: true });
  scrolled();

  const update = HISTORY ? refreshHistory : refresh;
  if (HISTORY) $("in-service").addEventListener("change", () => { if (data) drawHistory(); });
  else addEventListener("hashchange", () => { if (data) drawServices(); });

  update();
  setInterval(() => { if (!document.hidden) update(); }, 60_000);
  setInterval(drawAge, 20_000);
})();
