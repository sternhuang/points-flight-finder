import { AIRLINE_PROGRAMS, AIRPORTS, CARD_PROGRAMS } from "./data.js";
import { initRangeDatePicker } from "./datepicker.js";
import {
  buildGoogleFlightsUrl,
  buildProgramLinks,
  calculateQuoteMetrics,
  getPlaceSuggestions,
} from "./matcher.js";

const form = document.getElementById("search-form");
const tripTypeEl = document.getElementById("trip-type");
const dateGroupEl = document.getElementById("date-group");
const swapBtn = document.getElementById("swap-btn");
const cardPillsEl = document.getElementById("card-pills");
const nonstopToggleEl = document.getElementById("nonstop-toggle");
const allianceEl = document.getElementById("alliance");
const cashPriceEl = document.getElementById("cash-price");
const gflightsLinkEl = document.getElementById("gflights-link");
const extBadgeEl = document.getElementById("ext-badge");
const launchAllLabelEl = document.getElementById("launch-all-label");
const clearQuotesBtn = document.getElementById("clear-quotes-btn");
const resultsTitleEl = document.getElementById("results-title");
const resultsSubtitleEl = document.getElementById("results-subtitle");
const resultsEl = document.getElementById("results");
const sidebarProgramsEl = document.getElementById("sidebar-programs");
const sidebarCountEl = document.getElementById("sidebar-count");
const enableAllBtn = document.getElementById("enable-all-btn");
const noLoginOnlyBtn = document.getElementById("nologin-only-btn");

const DISABLED_STORAGE_KEY = "pff_disabled_programs";
const selectedCards = new Set(Object.keys(CARD_PROGRAMS));
const disabledPrograms = new Set(loadDisabledPrograms());
const quotes = new Map(); // programId -> { miles, taxesUsd, status, tabId }
let extensionConnected = false;
let nonstopOnly = false;
let allAirports = AIRPORTS;
let datePicker = null;

function loadDisabledPrograms() {
  try {
    const raw = localStorage.getItem(DISABLED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDisabledPrograms() {
  try {
    localStorage.setItem(DISABLED_STORAGE_KEY, JSON.stringify([...disabledPrograms]));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

async function loadFullAirports() {
  try {
    const res = await fetch("./airports.json");
    if (!res.ok) return;
    const rows = await res.json();
    allAirports = rows.map(([code, city, region, name]) => ({ code, city, region, name }));
  } catch {
    // Keep built-in fallback list from data.js
  }
}

const PIN_SVG = `<svg class="suggestion-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z"/></svg>`;
const PLANE_SVG = `<svg class="suggestion-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`;

function esc(str) {
  return String(str).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])
  );
}

function defaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const ret = new Date(start);
  ret.setDate(ret.getDate() + 7);
  form.date.value = start.toISOString().slice(0, 10);
  form.returnDate.value = ret.toISOString().slice(0, 10);
}

function setupPlaceAutocomplete(inputId, menuId) {
  const input = document.getElementById(inputId);
  const menu = document.getElementById(menuId);
  let activeIndex = -1;

  function renderMenu() {
    const groups = getPlaceSuggestions(input.value, allAirports);
    activeIndex = -1;

    if (groups.length === 0) {
      const code = input.value.trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(code)) {
        menu.innerHTML = `
          <button type="button" class="suggestion-item" role="option" data-value="${code}">
            ${PLANE_SVG}
            <div>
              <div class="suggestion-title">Use airport code <span class="iata-tag">${code}</span></div>
              <div class="suggestion-sub">Custom 3-letter IATA code</div>
            </div>
          </button>`;
        menu.querySelector("button").addEventListener("mousedown", (e) => {
          e.preventDefault();
          selectValue(code);
        });
      } else {
        menu.innerHTML = `<div class="suggestion-item" style="cursor:default;color:var(--muted)">No match — type any 3-letter IATA code (e.g. EGE)</div>`;
      }
      menu.classList.add("open");
      input.setAttribute("aria-expanded", "true");
      return;
    }

    menu.innerHTML = groups
      .map(
        (group) => `
        <button type="button" class="suggestion-item" role="option" data-value="${esc(group.city)} (${group.airports[0].code})">
          ${PIN_SVG}
          <div>
            <div class="suggestion-title">${esc(group.city)}</div>
            <div class="suggestion-sub">${esc(group.region)}</div>
          </div>
        </button>
        ${group.airports
            .map(
              (a) => `
          <button type="button" class="suggestion-item airport-item" role="option" data-value="${esc(a.city)} (${a.code})">
            ${PLANE_SVG}
            <div>
              <div class="suggestion-title">${esc(a.name)} <span class="iata-tag">${a.code}</span></div>
              <div class="suggestion-sub">${esc(a.region)}</div>
            </div>
          </button>`
            )
            .join("")}`
      )
      .join("");

    menu.querySelectorAll("button.suggestion-item").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectValue(btn.dataset.value);
      });
    });

    menu.classList.add("open");
    input.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    menu.classList.remove("open");
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
  }

  function selectValue(val) {
    input.value = val;
    closeMenu();
    renderPrograms();
  }

  input.addEventListener("focus", renderMenu);
  input.addEventListener("input", () => {
    renderMenu();
    renderPrograms();
  });
  input.addEventListener("blur", closeMenu);

  input.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("button.suggestion-item")];
    if (!menu.classList.contains("open") || items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % items.length;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + items.length) % items.length;
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectValue(items[activeIndex].dataset.value);
      return;
    } else if (e.key === "Escape") {
      closeMenu();
      return;
    } else {
      return;
    }

    items.forEach((el, i) => el.classList.toggle("active", i === activeIndex));
    items[activeIndex]?.scrollIntoView({ block: "nearest" });
  });
}

function getSearchParams() {
  return {
    tripType: tripTypeEl.value,
    origin: form.origin.value,
    destination: form.destination.value,
    date: form.date.value,
    returnDate: form.returnDate.value,
    passengers: Number(form.passengers.value) || 1,
    cabin: form.cabin.value,
    nonstop: nonstopOnly,
    alliance: allianceEl.value,
    cards: [...selectedCards],
    disabledPrograms: [...disabledPrograms],
  };
}

function renderSidebar() {
  const noLogin = AIRLINE_PROGRAMS.filter((p) => !p.loginRequired);
  const loginReq = AIRLINE_PROGRAMS.filter((p) => p.loginRequired);
  const enabledCount = AIRLINE_PROGRAMS.length - disabledPrograms.size;
  sidebarCountEl.textContent = `${enabledCount} of ${AIRLINE_PROGRAMS.length} enabled (saved locally)`;

  const renderGroup = (title, dotClass, list) => `
    <div class="sidebar-group">
      <div class="sidebar-group-title"><span class="status-dot ${dotClass}"></span>${title} (${list.length})</div>
      ${list
        .map((p) => {
          const enabled = !disabledPrograms.has(p.id);
          return `
          <label class="sidebar-item${enabled ? "" : " skipped"}">
            <input type="checkbox" data-sidebar-program="${esc(p.id)}" ${enabled ? "checked" : ""} />
            <span>${esc(p.name)}</span>
            <span class="sidebar-code">${esc(p.code)}</span>
          </label>`;
        })
        .join("")}
    </div>`;

  sidebarProgramsEl.innerHTML =
    renderGroup("No login required", "open", noLogin) +
    renderGroup("Login required", "login", loginReq);

  sidebarProgramsEl.querySelectorAll("input[data-sidebar-program]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const id = cb.dataset.sidebarProgram;
      if (cb.checked) disabledPrograms.delete(id);
      else disabledPrograms.add(id);
      saveDisabledPrograms();
      renderSidebar();
      renderPrograms();
    });
  });
}

function syncExtensionBadge() {
  extBadgeEl.classList.toggle("connected", extensionConnected);
  extBadgeEl.textContent = extensionConnected ? "● Extension connected" : "Extension not detected";
  launchAllLabelEl.textContent = extensionConnected ? "Auto-search all partners" : "Open all in tabs";
}

function renderPrograms() {
  dateGroupEl.classList.toggle("oneway", tripTypeEl.value === "oneway");
  datePicker?.sync();
  const params = getSearchParams();
  gflightsLinkEl.href = buildGoogleFlightsUrl(params, allAirports);

  if (selectedCards.size === 0) {
    resultsTitleEl.textContent = "0 transfer partners";
    resultsSubtitleEl.textContent = "Select at least one credit card points program above.";
    resultsEl.innerHTML = `<div class="empty-state">No points programs selected.</div>`;
    return;
  }

  const programs = buildProgramLinks(params, AIRLINE_PROGRAMS, allAirports);
  const cashPrice = Number(cashPriceEl.value) || 0;

  if (programs.length === 0) {
    resultsTitleEl.textContent = "0 transfer partners";
    resultsSubtitleEl.textContent = "Enable at least one mileage program in the sidebar or adjust your filters.";
    resultsEl.innerHTML = `<div class="empty-state">All matching mileage programs are toggled off in the sidebar.</div>`;
    return;
  }

  // Sort programs with entered/scraped quotes (lowest points) to the top
  programs.sort((a, b) => {
    const qa = quotes.get(a.id)?.miles || Infinity;
    const qb = quotes.get(b.id)?.miles || Infinity;
    if (qa !== qb) return qa - qb;
    return Number(b.prefilled) - Number(a.prefilled);
  });

  const routeLabel =
    programs[0]?.origin && programs[0]?.destination
      ? `${programs[0].origin} ${params.tripType === "roundtrip" ? "⇄" : "→"} ${programs[0].destination}`
      : "your route";

  resultsTitleEl.textContent = `${programs.length} transfer partner${programs.length === 1 ? "" : "s"} for ${routeLabel}`;
  resultsSubtitleEl.textContent = extensionConnected
    ? "Click 'Auto-search all partners' to query in background tabs using your existing browser logins."
    : "Open each pre-filled airline search in a tab (or click 'Open all in tabs'), then log miles & taxes to compare ¢/pt.";

  resultsEl.innerHTML = programs.map((p) => renderProgramRow(p, cashPrice)).join("");

  resultsEl.querySelectorAll(".miles-input, .tax-input").forEach((input) => {
    input.addEventListener("input", () => {
      const id = input.dataset.programId;
      const row = input.closest(".program-row");
      const miles = Number(row.querySelector(".miles-input").value) || 0;
      const taxesUsd = Number(row.querySelector(".tax-input").value) || 0;
      const ratio = Number(row.dataset.bestRatio) || 1;
      const prev = quotes.get(id) || {};
      quotes.set(id, { ...prev, miles, taxesUsd, status: miles ? "Entered" : "" });
      updateRowMetrics(row, miles, taxesUsd, Number(cashPriceEl.value) || 0, ratio);
    });
  });

  resultsEl.querySelectorAll(".focus-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.postMessage({ type: "PFF_FOCUS_TAB", tabId: Number(btn.dataset.tabId) }, "*");
    });
  });

  resultsEl.querySelectorAll(".resume-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.programId;
      const prog = programs.find((p) => p.id === id);
      if (!prog) return;
      const prev = quotes.get(id) || {};
      quotes.set(id, { ...prev, needsLogin: false, status: "Resuming search..." });
      renderPrograms();
      window.postMessage(
        {
          type: "PFF_RESUME_SEARCH",
          tabId: prev.tabId || null,
          target: buildTargetPayload(prog, params),
        },
        "*"
      );
    });
  });
}

function buildTargetPayload(prog, params) {
  return {
    programId: prog.id,
    name: prog.name,
    url: prog.url,
    prefilled: Boolean(prog.prefilled),
    search: {
      origin: prog.origin,
      destination: prog.destination,
      originLabel: form.origin.value.trim(),
      destinationLabel: form.destination.value.trim(),
      date: params.date,
      returnDate: params.returnDate,
      tripType: params.tripType,
      passengers: params.passengers,
      cabin: params.cabin,
      nonstop: params.nonstop,
    },
  };
}

function updateRowMetrics(row, miles, taxesUsd, cashPrice, ratio = 1) {
  const metricsEl = row.querySelector(".quote-metrics");
  const m = calculateQuoteMetrics({ miles, taxesUsd, cashPriceUsd: cashPrice, ratio });
  if (!m.pointsRequired) {
    metricsEl.textContent = "";
    return;
  }
  const cppText = m.centsPerPoint !== null ? ` · ${m.centsPerPoint}¢/pt` : "";
  metricsEl.textContent = `${m.pointsRequired.toLocaleString()} pts + $${m.taxesUsd.toLocaleString()}${cppText}`;
}

function renderProgramRow(prog, cashPrice) {
  const q = quotes.get(prog.id) || {};
  const bestRatio = Math.max(...prog.matchingCards.map((c) => c.ratio));
  const m = calculateQuoteMetrics({ miles: q.miles, taxesUsd: q.taxesUsd, cashPriceUsd: cashPrice, ratio: bestRatio });
  const metricsText = m.pointsRequired
    ? `${m.pointsRequired.toLocaleString()} pts + $${m.taxesUsd.toLocaleString()}${m.centsPerPoint !== null ? ` · ${m.centsPerPoint}¢/pt` : ""}`
    : "";

  const cardPills = prog.matchingCards
    .map((c) => `<span class="card-pill" style="background:${c.color}">${esc(c.shortName)} ${esc(c.ratioLabel)}</span>`)
    .join("");

  const badges = [
    prog.prefilled ? `<span class="tag prefilled">Pre-filled URL</span>` : `<span class="tag">Manual form</span>`,
    prog.loginRequired ? `<span class="tag login">Login required</span>` : "",
    q.needsLogin ? `<span class="tag needs-login-tag">⚠ Login needed</span>` : "",
  ].join("");

  const actionBtns = q.needsLogin
    ? `
      ${
        q.tabId
          ? `<button type="button" class="open-btn login-action-btn focus-tab-btn" data-tab-id="${q.tabId}">Log in ↗</button>`
          : `<a class="open-btn login-action-btn" href="${prog.url}" target="_blank" rel="noopener noreferrer">Log in ↗</a>`
      }
      <button type="button" class="continue-btn resume-btn" data-program-id="${esc(prog.id)}">Continue ↻</button>
    `
    : `
      <a class="open-btn" href="${prog.url}" target="_blank" rel="noopener noreferrer">Search ↗</a>
      ${q.tabId ? `<button type="button" class="text-btn focus-tab-btn" data-tab-id="${q.tabId}">View tab</button>` : ""}
      ${q.tabId && !q.miles && extensionConnected ? `<button type="button" class="text-btn resume-btn" data-program-id="${esc(prog.id)}">Continue ↻</button>` : ""}
    `;

  return `
    <div class="program-row${q.needsLogin ? " needs-login-row" : ""}" data-program-id="${esc(prog.id)}" data-best-ratio="${bestRatio}">
      <div class="airline-badge">${esc(prog.code)}</div>
      <div>
        <div class="col-main">${esc(prog.name)} ${badges}</div>
        <div class="col-sub">${cardPills} <span>${esc(prog.alliance)} · ${esc(prog.matchingCards[0].time)}</span></div>
      </div>
      <div class="quote-box">
        <div class="quote-inputs">
          <input type="number" class="miles-input" data-program-id="${esc(prog.id)}" placeholder="Miles" min="0" step="500" value="${q.miles || ""}" aria-label="${esc(prog.name)} miles" />
          <input type="number" class="tax-input" data-program-id="${esc(prog.id)}" placeholder="Tax $" min="0" step="5" value="${q.taxesUsd || ""}" aria-label="${esc(prog.name)} taxes" />
        </div>
        <div class="quote-metrics">${esc(metricsText)}</div>
        ${q.status ? `<div class="quote-status${q.needsLogin ? " login-alert" : ""}">${esc(q.status)}</div>` : ""}
      </div>
      <div class="row-actions">${actionBtns}</div>
    </div>`;
}

function launchAllPartners() {
  const params = getSearchParams();
  const programs = buildProgramLinks(params, AIRLINE_PROGRAMS, allAirports);
  if (programs.length === 0) return;

  if (extensionConnected) {
    for (const p of programs) {
      quotes.set(p.id, { miles: 0, taxesUsd: 0, needsLogin: false, status: "Searching in background tab..." });
    }
    renderPrograms();
    window.postMessage(
      {
        type: "PFF_RUN_SEARCH",
        targets: programs.map((p) => buildTargetPayload(p, params)),
      },
      "*"
    );
    return;
  }

  // Fallback without extension: open pre-filled URLs in tabs (browser may require allowing pop-ups once)
  for (const p of programs) {
    window.open(p.url, "_blank", "noopener,noreferrer");
  }
}

// Listen for messages from the local Chrome extension bridge
window.addEventListener("message", (event) => {
  if (event.source !== window || !event.data?.type) return;

  if (event.data.type === "PFF_EXT_READY") {
    extensionConnected = true;
    syncExtensionBadge();
    renderPrograms();
  }

  if (event.data.type === "PFF_QUOTE_RESULT") {
    const { programId, miles, taxesUsd, status, tabId, needsLogin } = event.data;
    const prev = quotes.get(programId) || {};
    quotes.set(programId, {
      miles: miles !== undefined ? miles : prev.miles || 0,
      taxesUsd: taxesUsd !== undefined ? taxesUsd : prev.taxesUsd || 0,
      needsLogin: needsLogin !== undefined ? Boolean(needsLogin) : Boolean(prev.needsLogin),
      status: status || "",
      tabId: tabId || prev.tabId,
    });
    renderPrograms();
  }
});

function initControls() {
  defaultDates();
  setupPlaceAutocomplete("origin", "origin-menu");
  setupPlaceAutocomplete("destination", "destination-menu");
  datePicker = initRangeDatePicker({
    dateInput: form.date,
    returnInput: form.returnDate,
    tripTypeEl,
    depTrigger: document.getElementById("dep-trigger"),
    retTrigger: document.getElementById("return-date-cell"),
    depDisplay: document.getElementById("dep-display"),
    retDisplay: document.getElementById("ret-display"),
    popover: document.getElementById("calendar-popover"),
    onChange: renderPrograms,
  });
  datePicker.sync();

  for (const card of Object.values(CARD_PROGRAMS)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card-chip active";
    btn.innerHTML = `<span class="chip-dot" style="background:${card.color}"></span>${esc(card.shortName)}`;
    btn.addEventListener("click", () => {
      if (selectedCards.has(card.id)) {
        selectedCards.delete(card.id);
        btn.classList.remove("active");
      } else {
        selectedCards.add(card.id);
        btn.classList.add("active");
      }
      renderPrograms();
    });
    cardPillsEl.appendChild(btn);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  launchAllPartners();
});

[form, allianceEl, cashPriceEl].forEach((el) => el.addEventListener("change", renderPrograms));
cashPriceEl.addEventListener("input", renderPrograms);

swapBtn.addEventListener("click", () => {
  const prev = form.origin.value;
  form.origin.value = form.destination.value;
  form.destination.value = prev;
  renderPrograms();
});

clearQuotesBtn.addEventListener("click", () => {
  quotes.clear();
  renderPrograms();
});

nonstopToggleEl.addEventListener("click", () => {
  nonstopOnly = !nonstopOnly;
  nonstopToggleEl.classList.toggle("active", nonstopOnly);
  nonstopToggleEl.setAttribute("aria-pressed", String(nonstopOnly));
  renderPrograms();
});

enableAllBtn.addEventListener("click", () => {
  disabledPrograms.clear();
  saveDisabledPrograms();
  renderSidebar();
  renderPrograms();
});

noLoginOnlyBtn.addEventListener("click", () => {
  disabledPrograms.clear();
  for (const p of AIRLINE_PROGRAMS) {
    if (p.loginRequired) disabledPrograms.add(p.id);
  }
  saveDisabledPrograms();
  renderSidebar();
  renderPrograms();
});

initControls();
loadFullAirports();
renderSidebar();
syncExtensionBadge();
renderPrograms();
// Ping extension in case bridge loaded before app.js
window.postMessage({ type: "PFF_PING_EXT" }, "*");
