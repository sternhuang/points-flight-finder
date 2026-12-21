import { CARD_PROGRAMS, SAMPLE_FLIGHTS } from "./data.js";
import { getPlaceSuggestions, searchTrips } from "./matcher.js";

const form = document.getElementById("search-form");
const tripTypeEl = document.getElementById("trip-type");
const dateGroupEl = document.getElementById("date-group");
const swapBtn = document.getElementById("swap-btn");
const resetBtn = document.getElementById("reset-btn");
const cardPillsEl = document.getElementById("card-pills");
const stopsEl = document.getElementById("stops");
const airlineEl = document.getElementById("airline");
const maxPointsEl = document.getElementById("max-points");
const sortByEl = document.getElementById("sort-by");
const tripSummaryEl = document.getElementById("trip-summary");
const resultsTitleEl = document.getElementById("results-title");
const resultsSubtitleEl = document.getElementById("results-subtitle");
const resultsEl = document.getElementById("results");
const returnSectionEl = document.getElementById("return-section");
const returnTitleEl = document.getElementById("return-title");
const returnSubtitleEl = document.getElementById("return-subtitle");
const returnResultsEl = document.getElementById("return-results");

const selectedCards = new Set(Object.keys(CARD_PROGRAMS));
const expandedIds = new Set();
let selectedOutbound = null;
let selectedReturn = null;

const PIN_SVG = `<svg class="suggestion-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z"/></svg>`;
const PLANE_SVG = `<svg class="suggestion-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`;

function esc(str) {
  return String(str).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])
  );
}

function setupPlaceAutocomplete(inputId, menuId) {
  const input = document.getElementById(inputId);
  const menu = document.getElementById(menuId);
  let activeIndex = -1;

  function renderMenu() {
    const groups = getPlaceSuggestions(input.value);
    activeIndex = -1;

    if (groups.length === 0) {
      menu.innerHTML = `<div class="suggestion-item" style="cursor:default;color:var(--muted)">No matching cities or airports</div>`;
      menu.classList.add("open");
      input.setAttribute("aria-expanded", "true");
      return;
    }

    menu.innerHTML = groups
      .map(
        (group) => `
        <button type="button" class="suggestion-item" role="option" data-value="${esc(group.city)}">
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
              <div class="suggestion-sub">${esc(a.distance)}</div>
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
    renderResults();
  }

  input.addEventListener("focus", renderMenu);
  input.addEventListener("input", () => {
    renderMenu();
    renderResults();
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

function initControls() {
  setupPlaceAutocomplete("origin", "origin-menu");
  setupPlaceAutocomplete("destination", "destination-menu");

  const airlines = [...new Set(SAMPLE_FLIGHTS.map((f) => f.airline))].sort();
  for (const name of airlines) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    airlineEl.appendChild(opt);
  }

  for (const card of Object.values(CARD_PROGRAMS)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card-chip active";
    btn.dataset.cardId = card.id;
    btn.innerHTML = `<span class="chip-dot" style="background:${card.color}"></span>${esc(card.shortName)}`;
    btn.addEventListener("click", () => {
      if (selectedCards.has(card.id)) {
        selectedCards.delete(card.id);
        btn.classList.remove("active");
      } else {
        selectedCards.add(card.id);
        btn.classList.add("active");
      }
      renderResults();
    });
    cardPillsEl.appendChild(btn);
  }
}

function syncTripTypeUI() {
  const isOneWay = tripTypeEl.value === "oneway";
  dateGroupEl.classList.toggle("oneway", isOneWay);
  if (isOneWay) {
    selectedReturn = null;
  }
}

function renderTripSummary() {
  if (tripTypeEl.value !== "roundtrip" || (!selectedOutbound && !selectedReturn)) {
    tripSummaryEl.hidden = true;
    return;
  }

  const outPts = selectedOutbound ? selectedOutbound.bookingPaths[0].pointsRequired : 0;
  const retPts = selectedReturn ? selectedReturn.bookingPaths[0].pointsRequired : 0;
  const outTax = selectedOutbound ? selectedOutbound.bookingPaths[0].taxesUsd : 0;
  const retTax = selectedReturn ? selectedReturn.bookingPaths[0].taxesUsd : 0;
  const totalCash = (selectedOutbound?.totalCashPriceUsd || 0) + (selectedReturn?.totalCashPriceUsd || 0);
  const totalPts = outPts + retPts;
  const totalTax = outTax + retTax;

  const outLabel = selectedOutbound
    ? `${selectedOutbound.origin}→${selectedOutbound.destination} (${selectedOutbound.date})`
    : "Select departing flight";
  const retLabel = selectedReturn
    ? `${selectedReturn.origin}→${selectedReturn.destination} (${selectedReturn.date})`
    : "Select returning flight";

  tripSummaryEl.hidden = false;
  tripSummaryEl.innerHTML = `
    <div>
      <div class="col-main">Selected round trip</div>
      <div class="col-sub">Outbound: ${esc(outLabel)} · Return: ${esc(retLabel)}</div>
    </div>
    <div class="price-col">
      <div class="points-price">${totalPts.toLocaleString()} pts total</div>
      <div class="cash-compare">+$${totalTax.toLocaleString()} taxes · $${totalCash.toLocaleString()} cash</div>
    </div>`;
}

function renderResults() {
  syncTripTypeUI();

  if (selectedCards.size === 0) {
    resultsTitleEl.textContent = "0 departing flights";
    resultsSubtitleEl.textContent = "Select at least one credit card points program above.";
    resultsEl.innerHTML = `<div class="empty-state">No points programs selected.</div>`;
    returnSectionEl.hidden = true;
    tripSummaryEl.hidden = true;
    return;
  }

  const passengers = Number(form.passengers.value) || 1;
  const isRoundTrip = tripTypeEl.value === "roundtrip";
  const { outbound, returnFlights } = searchTrips({
    tripType: tripTypeEl.value,
    origin: form.origin.value,
    destination: form.destination.value,
    date: form.date.value,
    returnDate: form.returnDate.value,
    cabin: form.cabin.value,
    passengers,
    stops: stopsEl.value,
    airline: airlineEl.value,
    maxPoints: Number(maxPointsEl.value),
    cards: [...selectedCards],
    sortBy: sortByEl.value,
  });

  if (selectedOutbound && !outbound.some((f) => f.id === selectedOutbound.id)) selectedOutbound = null;
  if (selectedReturn && !returnFlights.some((f) => f.id === selectedReturn.id)) selectedReturn = null;

  resultsTitleEl.textContent = `${outbound.length} departing flight${outbound.length === 1 ? "" : "s"}`;
  resultsSubtitleEl.textContent = `Lowest point transfers for ${passengers} passenger${passengers > 1 ? "s" : ""}. Click a row to view transfer steps.`;
  renderFlightList(resultsEl, outbound, "outbound", isRoundTrip);

  if (isRoundTrip) {
    returnSectionEl.hidden = false;
    returnTitleEl.textContent = `${returnFlights.length} returning flight${returnFlights.length === 1 ? "" : "s"}`;
    returnSubtitleEl.textContent = "Matching return legs for your route and return date.";
    renderFlightList(returnResultsEl, returnFlights, "return", true);
  } else {
    returnSectionEl.hidden = true;
  }

  renderTripSummary();
}

function renderFlightList(container, flights, leg, showSelect) {
  if (flights.length === 0) {
    container.innerHTML = `<div class="empty-state">No matching flights found. Try clearing your date or filter pills.</div>`;
    return;
  }

  container.innerHTML = flights.map((f) => renderFlightRow(f, leg, showSelect)).join("");

  container.querySelectorAll(".flight-summary").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.flightId;
      const row = btn.closest(".flight-row");
      const expanded = row.classList.toggle("expanded");
      btn.setAttribute("aria-expanded", String(expanded));
      if (expanded) expandedIds.add(id);
      else expandedIds.delete(id);
    });
  });

  container.querySelectorAll(".select-leg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const flight = flights.find((f) => f.id === btn.dataset.flightId);
      if (!flight) return;
      if (leg === "outbound") selectedOutbound = selectedOutbound?.id === flight.id ? null : flight;
      else selectedReturn = selectedReturn?.id === flight.id ? null : flight;
      renderResults();
    });
  });
}

function renderFlightRow(flight, leg, showSelect) {
  const best = flight.bookingPaths[0];
  const isExpanded = expandedIds.has(flight.id);
  const isSelected =
    (leg === "outbound" && selectedOutbound?.id === flight.id) ||
    (leg === "return" && selectedReturn?.id === flight.id);
  const stopsLabel = flight.stops === 0 ? "Nonstop" : `${flight.stops} stop`;
  const stopsSub = flight.layover ? esc(flight.layover) : `${flight.origin}–${flight.destination}`;

  const pathsHtml = flight.bookingPaths
    .map(
      (p) => `
      <div class="path-card">
        <div class="path-top">
          <div>
            <span class="card-pill" style="background:${p.card.color}">${esc(p.card.shortName)}</span>
            <strong>${esc(p.program.name)}</strong>
            <span class="col-sub">(${esc(p.transferRatio)}, ${esc(p.transferTime)})</span>
          </div>
          <div>
            <strong>${p.pointsRequired.toLocaleString()} pts</strong>
            <span class="col-sub">+ $${p.taxesUsd.toLocaleString()}</span>
            <span class="cpp-badge">${p.centsPerPoint}¢/pt</span>
          </div>
        </div>
        <ol class="path-steps">${p.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <a class="book-link" href="${p.program.bookingUrl}" target="_blank" rel="noopener noreferrer">
          Book on ${esc(p.program.name)} ↗
        </a>
      </div>`
    )
    .join("");

  const selectBtnHtml = showSelect
    ? `<button type="button" class="select-leg-btn${isSelected ? " selected" : ""}" data-flight-id="${esc(flight.id)}">${
        isSelected ? "✓ Selected for round trip" : `Select ${leg === "outbound" ? "departing" : "returning"} flight`
      }</button>`
    : "";

  return `
    <div class="flight-row${isExpanded ? " expanded" : ""}">
      <button type="button" class="flight-summary" data-flight-id="${esc(flight.id)}" aria-expanded="${isExpanded}">
        <div class="airline-badge">${esc(flight.airlineCode)}</div>
        <div>
          <div class="col-main">${esc(flight.departureTime)} – ${esc(flight.arrivalTime)}</div>
          <div class="col-sub">${esc(flight.airline)} ${esc(flight.flightNumber)} · ${esc(flight.cabin)} · ${esc(flight.date)}</div>
        </div>
        <div class="hide-mobile">
          <div class="col-main">${esc(flight.duration)}</div>
          <div class="col-sub">${esc(flight.origin)}–${esc(flight.destination)}</div>
        </div>
        <div class="hide-mobile">
          <div class="col-main">${stopsLabel}</div>
          <div class="col-sub">${stopsSub}</div>
        </div>
        <div class="price-col">
          <div class="points-price">${best.pointsRequired.toLocaleString()} pts</div>
          <div class="cash-compare">+$${best.taxesUsd.toLocaleString()} · ${best.centsPerPoint}¢/pt · $${flight.totalCashPriceUsd.toLocaleString()} cash</div>
        </div>
        <div class="chevron" aria-hidden="true">▾</div>
      </button>
      <div class="flight-details">
        <div class="details-heading">Book with credit card points (${flight.bookingPaths.length} option${flight.bookingPaths.length === 1 ? "" : "s"})</div>
        <div class="paths-list">${pathsHtml}</div>
        ${selectBtnHtml}
      </div>
    </div>`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  renderResults();
});

[form, stopsEl, airlineEl, maxPointsEl, sortByEl].forEach((el) =>
  el.addEventListener("change", renderResults)
);

swapBtn.addEventListener("click", () => {
  const prevOrigin = form.origin.value;
  form.origin.value = form.destination.value;
  form.destination.value = prevOrigin;
  renderResults();
});

resetBtn.addEventListener("click", () => {
  form.reset();
  stopsEl.value = "any";
  airlineEl.value = "all";
  maxPointsEl.value = "0";
  sortByEl.value = "points";
  selectedOutbound = null;
  selectedReturn = null;
  selectedCards.clear();
  Object.keys(CARD_PROGRAMS).forEach((id) => selectedCards.add(id));
  cardPillsEl.querySelectorAll(".card-chip").forEach((b) => b.classList.add("active"));
  renderResults();
});

initControls();
renderResults();
