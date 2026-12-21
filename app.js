import { CARD_PROGRAMS } from "./data.js";
import { searchFlights } from "./matcher.js";

const form = document.getElementById("search-form");
const resetBtn = document.getElementById("reset-btn");
const checkboxesEl = document.getElementById("card-checkboxes");
const resultsEl = document.getElementById("results");
const resultsCountEl = document.getElementById("results-count");

function initCardFilters() {
  for (const card of Object.values(CARD_PROGRAMS)) {
    const label = document.createElement("label");
    label.className = "checkbox-label";
    label.innerHTML = `<input type="checkbox" name="cards" value="${card.id}" checked /> ${card.name}`;
    checkboxesEl.appendChild(label);
  }
}

function getSelectedCards() {
  return Array.from(form.querySelectorAll('input[name="cards"]:checked')).map((el) => el.value);
}

function renderResults() {
  const cards = getSelectedCards();
  if (cards.length === 0) {
    resultsCountEl.textContent = "0 flights";
    resultsEl.innerHTML = `<div class="empty-state">Select at least one credit card points program.</div>`;
    return;
  }

  const flights = searchFlights({
    origin: form.origin.value,
    destination: form.destination.value,
    query: form.query.value,
    cabin: form.cabin.value,
    cards,
  });

  resultsCountEl.textContent = `${flights.length} flight${flights.length === 1 ? "" : "s"} found`;

  if (flights.length === 0) {
    resultsEl.innerHTML = `<div class="empty-state">No matching flights in sample data. Try clearing filters (e.g. JFK -> CDG, EWR -> FRA, SFO -> NRT).</div>`;
    return;
  }

  resultsEl.innerHTML = flights.map(renderFlightCard).join("");
}

function renderFlightCard(flight) {
  const pathsHtml = flight.bookingPaths
    .map(
      (p) => `
      <div class="path-row">
        <div class="path-summary">
          <div>
            <span class="card-pill" style="background:${p.card.color}">${p.card.shortName}</span>
            <strong>${p.program.name}</strong>
            <span class="flight-meta">(${p.transferRatio}, ${p.transferTime})</span>
          </div>
          <div>
            <span class="points-cost">${p.pointsRequired.toLocaleString()} pts</span>
            <span class="flight-meta">+ $${p.taxesUsd}</span>
            <span class="cpp">${p.centsPerPoint}¢/pt</span>
          </div>
        </div>
        <details>
          <summary>How to book</summary>
          <ol>${p.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
          <a href="${p.program.bookingUrl}" target="_blank" rel="noopener noreferrer">Open ${p.program.name}</a>
        </details>
      </div>`
    )
    .join("");

  return `
    <article class="flight-card">
      <div class="flight-top">
        <div>
          <div class="route">${flight.origin} → ${flight.destination} · ${flight.cabin}</div>
          <div class="flight-meta">
            ${flight.airline} ${flight.flightNumber} · ${flight.departureTime}–${flight.arrivalTime} (${flight.duration}, ${flight.nonstop ? "Nonstop" : "Connecting"})
          </div>
        </div>
        <div class="cash-price">
          Cash fare
          <strong>$${flight.cashPriceUsd.toLocaleString()}</strong>
        </div>
      </div>
      <div class="paths-list">${pathsHtml}</div>
    </article>`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  renderResults();
});

form.addEventListener("change", renderResults);

resetBtn.addEventListener("click", () => {
  form.reset();
  form.querySelectorAll('input[name="cards"]').forEach((cb) => (cb.checked = true));
  renderResults();
});

initCardFilters();
renderResults();
