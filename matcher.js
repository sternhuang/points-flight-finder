import { AIRLINE_PROGRAMS, AIRPORTS, CARD_PROGRAMS, SAMPLE_FLIGHTS } from "./data.js";

/**
 * Resolves an input like "JFK", "New York", or "John F. Kennedy (JFK)" into matching IATA codes.
 * Returns null if the input is empty (meaning no filter).
 */
export function resolveAirportCodes(value = "", airports = AIRPORTS) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  const codeMatch = upper.match(/\(([A-Z]{3})\)$/) || upper.match(/^([A-Z]{3})$/);
  if (codeMatch) return new Set([codeMatch[1]]);

  const lower = trimmed.toLowerCase();
  const matched = airports
    .filter(
      (a) =>
        a.city.toLowerCase().includes(lower) ||
        a.name.toLowerCase().includes(lower) ||
        a.code.toLowerCase().includes(lower)
    )
    .map((a) => a.code);

  return new Set(matched.length > 0 ? matched : [upper]);
}

/**
 * Groups matching airports by city for the Google Flights-style autocomplete dropdown.
 */
export function getPlaceSuggestions(query = "", airports = AIRPORTS) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? airports.filter(
        (a) =>
          a.city.toLowerCase().includes(q) ||
          a.code.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.region.toLowerCase().includes(q)
      )
    : airports;

  const byCity = new Map();
  for (const airport of filtered) {
    if (!byCity.has(airport.city)) {
      byCity.set(airport.city, {
        city: airport.city,
        region: airport.region,
        airports: [],
      });
    }
    byCity.get(airport.city).airports.push(airport);
  }

  return [...byCity.values()];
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
  const originCodes = resolveAirportCodes(origin);
  const destCodes = resolveAirportCodes(destination);
  const normDate = date.trim();
  const pax = Math.max(1, Number(passengers) || 1);
  const maxPts = Number(maxPoints) || 0;
  const allowedCards = cards.length > 0 ? new Set(cards) : new Set(Object.keys(CARD_PROGRAMS));

  const results = flights
    .filter((f) => {
      if (originCodes && !originCodes.has(f.origin)) return false;
      if (destCodes && !destCodes.has(f.destination)) return false;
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

/**
 * Searches outbound flights and (for round-trip) matching return flights.
 */
export function searchTrips(
  { tripType = "roundtrip", returnDate = "", ...params } = {},
  flights = SAMPLE_FLIGHTS
) {
  const outbound = searchFlights(params, flights);
  if (tripType !== "roundtrip") {
    return { outbound, returnFlights: [] };
  }

  const returnFlights = searchFlights(
    {
      ...params,
      origin: params.destination || "",
      destination: params.origin || "",
      date: returnDate,
    },
    flights
  );

  return { outbound, returnFlights };
}
