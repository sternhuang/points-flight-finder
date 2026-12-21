import { AIRPORTS, CARD_PROGRAMS, SAMPLE_FLIGHTS } from "./data.js";
import { searchFlights } from "./matcher.js";

const form = document.getElementById("search-form");
const swapBtn = document.getElementById("swap-btn");
const resetBtn = document.getElementById("reset-btn");
const airportListEl = document.getElementById("airport-list");
const cardPillsEl = document.getElementById("card-pills");
const stopsEl = document.getElementById("stops");
const airlineEl = document.getElementById("airline");
const maxPointsEl = document.getElementById("max-points");
const sortByEl = document.getElementById("sort-by");
const resultsTitleEl = document.getElementById("results-title");
const resultsSubtitleEl = document.getElementById("results-subtitle");
const resultsEl = document.getElementById("results");

const selectedCards = new Set(Object.keys(CARD_PROGRAMS));
const expandedIds = new Set();

function esc(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function initControls() {
  airportListEl.innerHTML = AIRPORTS.map(
    (a) => `<option value="${a.code} — ${esc(a.city)}">${esc(a.name)}</option>`
  ).join("");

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

function renderResults() {
  if (selectedCards.size === 0) {
    resultsTitleEl.textContent = "0 flights";
    resultsSubtitleEl.textContent = "Select at least one credit card points program above.";
    resultsEl.innerHTML = `<div class="empty-state">No points programs selected.</div>`;
    return;
  }

  const passengers = Number(form.passengers.value) || 1;
  const flights = searchFlights({
    origin: form.origin.value,
    destination: form.destination.value,
    date: form.date.value,
    cabin: form.cabin.value,
    passengers,
    stops: stopsEl.value,
    airline: airlineEl.value,
    maxPoints: Number(maxPointsEl.value),
    cards: [...selectedCards],
    sortBy: sortByEl.value,
  });

  resultsTitleEl.textContent = `${flights.length} departing flight${flights.length === 1 ? "" : "s"}`;
  resultsSubtitleEl.textContent = `Showing lowest transfer cost for ${passengers} passenger${passengers > 1 ? "s" : ""}. Click a flight for step-by-step booking options.`;

  if (flights.length === 0) {
    resultsEl.innerHTML = `<div class="empty-state">No matching flights found. Try clearing your date or filter pills.</div>`;
    return;
  }

  resultsEl.innerHTML = flights.map(renderFlightRow).join("");

  resultsEl.querySelectorAll(".flight-summary").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.flightId;
      const row = btn.closest(".flight-row");
      const expanded = row.classList.toggle("expanded");
      btn.setAttribute("aria-expanded", String(expanded));
      if (expanded) expandedIds.add(id);
      else expandedIds.delete(id);
    });
  });
}

function renderFlightRow(flight) {
  const best = flight.bookingPaths[0];
  const isExpanded = expandedIds.has(flight.id);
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
  selectedCards.clear();
  Object.keys(CARD_PROGRAMS).forEach((id) => selectedCards.add(id));
  cardPillsEl.querySelectorAll(".card-chip").forEach((b) => b.classList.add("active"));
  renderResults();
});

initControls();
renderResults();
