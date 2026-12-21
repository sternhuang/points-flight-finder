import { AIRLINE_PROGRAMS, CARD_PROGRAMS, SAMPLE_FLIGHTS } from "./data.js";

/**
 * Search flights and compute bookable credit-card point paths for each match.
 */
export function searchFlights(
  { origin = "", destination = "", query = "", cabin = "all", cards = [] } = {},
  flights = SAMPLE_FLIGHTS
) {
  const normOrigin = origin.trim().toUpperCase();
  const normDest = destination.trim().toUpperCase();
  const normQuery = query.trim().toLowerCase();
  const allowedCards = cards.length > 0 ? new Set(cards) : new Set(Object.keys(CARD_PROGRAMS));

  return flights
    .filter((f) => {
      if (normOrigin && f.origin !== normOrigin) return false;
      if (normDest && f.destination !== normDest) return false;
      if (cabin !== "all" && f.cabin.toLowerCase() !== cabin.toLowerCase()) return false;
      if (normQuery) {
        const haystack = `${f.flightNumber} ${f.airline} ${f.origin} ${f.destination}`.toLowerCase();
        if (!haystack.includes(normQuery)) return false;
      }
      return true;
    })
    .map((flight) => {
      const bookingPaths = buildBookingPaths(flight, allowedCards);
      return { ...flight, bookingPaths };
    })
    .filter((flight) => flight.bookingPaths.length > 0)
    .sort((a, b) => a.bookingPaths[0].pointsRequired - b.bookingPaths[0].pointsRequired);
}

export function buildBookingPaths(flight, allowedCards) {
  const paths = [];

  for (const option of flight.awardOptions) {
    const program = AIRLINE_PROGRAMS[option.programId];
    if (!program) continue;

    for (const [cardId, transfer] of Object.entries(program.transfers)) {
      if (!allowedCards.has(cardId)) continue;
      const card = CARD_PROGRAMS[cardId];
      if (!card) continue;

      const pointsRequired = Math.ceil(option.miles / transfer.ratio);
      const netValueUsd = Math.max(0, flight.cashPriceUsd - option.taxesUsd);
      const centsPerPoint = pointsRequired > 0 ? (netValueUsd / pointsRequired) * 100 : 0;

      paths.push({
        card,
        program,
        milesRequired: option.miles,
        pointsRequired,
        transferRatio: `1:${transfer.ratio}`,
        transferTime: transfer.time,
        taxesUsd: option.taxesUsd,
        centsPerPoint: Number(centsPerPoint.toFixed(2)),
        steps: [
          `Confirm award space for ${flight.flightNumber} (${flight.origin} -> ${flight.destination}, ${flight.cabin}) on ${program.name}.`,
          `Transfer ${pointsRequired.toLocaleString()} ${card.name} to ${program.name} (${`1:${transfer.ratio}`}, ${transfer.time}).`,
          `Book on ${program.name} for ${option.miles.toLocaleString()} miles + $${option.taxesUsd} taxes/fees.`,
        ],
      });
    }
  }

  return paths.sort((a, b) => a.pointsRequired - b.pointsRequired || a.taxesUsd - b.taxesUsd);
}
