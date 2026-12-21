import { AIRLINE_PROGRAMS, AIRPORTS, CARD_PROGRAMS } from "./data.js";

/**
 * Extracts a single 3-letter IATA code from "JFK", "New York (JFK)", or a city name ("New York" -> "JFK").
 */
export function resolvePrimaryAirportCode(value = "", airports = AIRPORTS) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const upper = trimmed.toUpperCase();
  const codeMatch = upper.match(/\(([A-Z]{3})\)$/) || upper.match(/^([A-Z]{3})$/);
  if (codeMatch) return codeMatch[1];

  const lower = trimmed.toLowerCase();
  const hit = airports.find(
    (a) =>
      a.city.toLowerCase() === lower ||
      a.city.toLowerCase().includes(lower) ||
      a.name.toLowerCase().includes(lower) ||
      a.code.toLowerCase() === lower
  );
  return hit ? hit.code : upper.slice(0, 3);
}

/**
 * Groups matching airports by city for the Material autocomplete dropdown.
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
    : airports.slice(0, 12);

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
 * Builds a Google Flights URL for quick cash fare comparison.
 */
export function buildGoogleFlightsUrl({ origin, destination, date, returnDate, tripType, cabin }) {
  const o = resolvePrimaryAirportCode(origin);
  const d = resolvePrimaryAirportCode(destination);
  if (!o || !d) return "https://www.google.com/travel/flights";
  let q = `Flights to ${d} from ${o}`;
  if (date) q += ` on ${date}`;
  if (tripType === "roundtrip" && returnDate) q += ` returning ${returnDate}`;
  if (cabin === "Business") q += " business class";
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}`;
}

/**
 * Returns airline programs reachable from the user's selected cards, with pre-filled award search URLs.
 */
export function buildProgramLinks(
  {
    origin = "",
    destination = "",
    date = "",
    returnDate = "",
    tripType = "roundtrip",
    passengers = 1,
    cabin = "Economy",
    alliance = "all",
    cards = [],
  } = {},
  programs = AIRLINE_PROGRAMS
) {
  const o = resolvePrimaryAirportCode(origin);
  const d = resolvePrimaryAirportCode(destination);
  const allowedCards = cards.length > 0 ? new Set(cards) : new Set(Object.keys(CARD_PROGRAMS));
  const pax = Math.max(1, Number(passengers) || 1);
  const hasRoute = Boolean(o && d && date);

  return programs
    .filter((prog) => alliance === "all" || prog.alliance === alliance)
    .map((prog) => {
      const matchingCards = Object.entries(prog.transfers)
        .filter(([cardId]) => allowedCards.has(cardId) && CARD_PROGRAMS[cardId])
        .map(([cardId, transfer]) => ({
          ...CARD_PROGRAMS[cardId],
          ratio: transfer.ratio,
          ratioLabel: `1:${transfer.ratio}`,
          time: transfer.time,
        }));

      if (matchingCards.length === 0) return null;

      const url = hasRoute
        ? prog.buildUrl({
            origin: o,
            destination: d,
            date,
            returnDate,
            tripType,
            passengers: pax,
            cabin,
          })
        : prog.buildUrl({
            origin: o || "JFK",
            destination: d || "LHR",
            date: date || "2027-01-15",
            returnDate: returnDate || "",
            tripType,
            passengers: pax,
            cabin,
          });

      return {
        ...prog,
        origin: o,
        destination: d,
        matchingCards,
        url,
        readyToLaunch: hasRoute,
      };
    })
    .filter(Boolean);
}

/**
 * Computes required card points and cents-per-point value from a scraped or manually entered quote.
 */
export function calculateQuoteMetrics({ miles = 0, taxesUsd = 0, cashPriceUsd = 0, ratio = 1 } = {}) {
  const m = Math.max(0, Number(miles) || 0);
  const tax = Math.max(0, Number(taxesUsd) || 0);
  const cash = Math.max(0, Number(cashPriceUsd) || 0);
  const pointsRequired = m > 0 ? Math.ceil(m / (ratio || 1)) : 0;
  const cpp =
    pointsRequired > 0 && cash > 0
      ? Number(((Math.max(0, cash - tax) / pointsRequired) * 100).toFixed(2))
      : null;

  return { pointsRequired, taxesUsd: tax, centsPerPoint: cpp };
}
