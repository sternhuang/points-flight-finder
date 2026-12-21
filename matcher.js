import { AIRLINE_PROGRAMS, CARD_PROGRAMS, SAMPLE_FLIGHTS } from "./data.js";

/**
 * Extracts a 3-letter IATA code from inputs like "JFK" or "JFK — New York".
 */
export function parseAirportCode(value = "") {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) return "";
  const match = trimmed.match(/^([A-Z]{3})\b/);
  return match ? match[1] : trimmed;
}

/**
 * Search flights and compute bookable credit-card point paths for each match.
 */
export function searchFlights(
  {
    origin = "",
    destination = "",
    date = "",
    cabin = "all",
    passengers = 1,
    stops = "any",
    airline = "all",
    maxPoints = 0,
    cards = [],
    sortBy = "points",
  } = {},
  flights = SAMPLE_FLIGHTS
) {
  const normOrigin = parseAirportCode(origin);
  const normDest = parseAirportCode(destination);
  const normDate = date.trim();
  const pax = Math.max(1, Number(passengers) || 1);
  const maxPts = Number(maxPoints) || 0;
  const allowedCards = cards.length > 0 ? new Set(cards) : new Set(Object.keys(CARD_PROGRAMS));

  const results = flights
    .filter((f) => {
      if (normOrigin && f.origin !== normOrigin) return false;
      if (normDest && f.destination !== normDest) return false;
      if (normDate && f.date !== normDate) return false;
      if (cabin !== "all" && f.cabin.toLowerCase() !== cabin.toLowerCase()) return false;
      if (airline !== "all" && f.airline !== airline) return false;
      if (stops === "nonstop" && f.stops !== 0) return false;
      if (stops === "1stop" && f.stops > 1) return false;
      return true;
    })
    .map((flight) => {
      let bookingPaths = buildBookingPaths(flight, allowedCards, pax);
      if (maxPts > 0) {
        bookingPaths = bookingPaths.filter((p) => p.pointsRequired <= maxPts);
      }
      return {
        ...flight,
        passengers: pax,
        totalCashPriceUsd: flight.cashPriceUsd * pax,
        bookingPaths,
      };
    })
    .filter((flight) => flight.bookingPaths.length > 0);

  return sortFlights(results, sortBy);
}

export function buildBookingPaths(flight, allowedCards, passengers = 1) {
  const paths = [];

  for (const option of flight.awardOptions) {
    const program = AIRLINE_PROGRAMS[option.programId];
    if (!program) continue;

    for (const [cardId, transfer] of Object.entries(program.transfers)) {
      if (!allowedCards.has(cardId)) continue;
      const card = CARD_PROGRAMS[cardId];
      if (!card) continue;

      const milesRequired = option.miles * passengers;
      const pointsRequired = Math.ceil(milesRequired / transfer.ratio);
      const taxesUsd = option.taxesUsd * passengers;
      const netValueUsd = Math.max(0, flight.cashPriceUsd * passengers - taxesUsd);
      const centsPerPoint = pointsRequired > 0 ? (netValueUsd / pointsRequired) * 100 : 0;

      paths.push({
        card,
        program,
        milesRequired,
        pointsRequired,
        transferRatio: `1:${transfer.ratio}`,
        transferTime: transfer.time,
        taxesUsd,
        centsPerPoint: Number(centsPerPoint.toFixed(2)),
        steps: [
          `Confirm ${passengers} award seat${passengers > 1 ? "s" : ""} for ${flight.flightNumber} (${flight.origin} → ${flight.destination} on ${flight.date}, ${flight.cabin}) on ${program.name}.`,
          `Transfer ${pointsRequired.toLocaleString()} ${card.name} to ${program.name} (1:${transfer.ratio}, ${transfer.time}).`,
          `Book on ${program.name} for ${milesRequired.toLocaleString()} miles + $${taxesUsd.toLocaleString()} taxes/fees.`,
        ],
      });
    }
  }

  return paths.sort((a, b) => a.pointsRequired - b.pointsRequired || a.taxesUsd - b.taxesUsd);
}

function sortFlights(flights, sortBy) {
  const sorters = {
    points: (a, b) => a.bookingPaths[0].pointsRequired - b.bookingPaths[0].pointsRequired,
    value: (a, b) =>
      Math.max(...b.bookingPaths.map((p) => p.centsPerPoint)) -
      Math.max(...a.bookingPaths.map((p) => p.centsPerPoint)),
    taxes: (a, b) =>
      Math.min(...a.bookingPaths.map((p) => p.taxesUsd)) -
      Math.min(...b.bookingPaths.map((p) => p.taxesUsd)),
    duration: (a, b) => a.durationMinutes - b.durationMinutes,
  };
  return flights.sort(sorters[sortBy] || sorters.points);
}
