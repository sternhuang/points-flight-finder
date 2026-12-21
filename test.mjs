import test from "node:test";
import assert from "node:assert/strict";
import { parseAirportCode, searchFlights } from "./matcher.js";

test("parses IATA codes from raw codes or datalist labels", () => {
  assert.equal(parseAirportCode("jfk"), "JFK");
  assert.equal(parseAirportCode("JFK — New York"), "JFK");
  assert.equal(parseAirportCode("  "), "");
});

test("filters by origin, destination, and date", () => {
  const results = searchFlights({
    origin: "JFK — New York",
    destination: "CDG — Paris",
    date: "2026-12-28",
  });
  assert.equal(results.length, 2);
  assert.ok(results.every((f) => f.origin === "JFK" && f.destination === "CDG" && f.date === "2026-12-28"));
});

test("filters by stops, airline, and maxPoints", () => {
  const nonstopOnly = searchFlights({ origin: "JFK", destination: "CDG", stops: "nonstop" });
  assert.ok(nonstopOnly.every((f) => f.stops === 0));

  const under25k = searchFlights({ maxPoints: 25000 });
  assert.ok(under25k.length > 0);
  assert.ok(under25k.every((f) => f.bookingPaths.every((p) => p.pointsRequired <= 25000)));

  const klmOnly = searchFlights({ airline: "KLM" });
  assert.equal(klmOnly.length, 1);
  assert.equal(klmOnly[0].stops, 1);
});

test("multiplies points, taxes, and cash price by passenger count", () => {
  const [one] = searchFlights({ origin: "EWR", destination: "FRA", passengers: 1, cards: ["chase"] });
  const [two] = searchFlights({ origin: "EWR", destination: "FRA", passengers: 2, cards: ["chase"] });
  assert.equal(two.bookingPaths[0].pointsRequired, one.bookingPaths[0].pointsRequired * 2);
  assert.equal(two.bookingPaths[0].taxesUsd, one.bookingPaths[0].taxesUsd * 2);
  assert.equal(two.totalCashPriceUsd, one.totalCashPriceUsd * 2);
});

test("filters by credit card program and sorts by duration", () => {
  const biltOnly = searchFlights({ origin: "SFO", destination: "HND", cards: ["bilt"] });
  assert.equal(biltOnly[0].bookingPaths[0].program.id, "alaska");

  const byDuration = searchFlights({ sortBy: "duration" });
  for (let i = 1; i < byDuration.length; i++) {
    assert.ok(byDuration[i].durationMinutes >= byDuration[i - 1].durationMinutes);
  }
});
