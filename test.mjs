import test from "node:test";
import assert from "node:assert/strict";
import { getPlaceSuggestions, resolveAirportCodes, searchFlights, searchTrips } from "./matcher.js";

test("resolves IATA codes, city names, and formatted labels", () => {
  assert.deepEqual([...resolveAirportCodes("jfk")], ["JFK"]);
  assert.deepEqual([...resolveAirportCodes("New York (JFK)")], ["JFK"]);
  assert.deepEqual([...resolveAirportCodes("New York")].sort(), ["EWR", "JFK"]);
  assert.equal(resolveAirportCodes("  "), null);
});

test("groups autocomplete suggestions by city", () => {
  const nyGroups = getPlaceSuggestions("new york");
  assert.equal(nyGroups.length, 1);
  assert.equal(nyGroups[0].city, "New York");
  assert.deepEqual(
    nyGroups[0].airports.map((a) => a.code),
    ["JFK", "EWR"]
  );
});

test("filters by city name (matching multiple airports) and date", () => {
  const results = searchFlights({
    origin: "New York",
    destination: "Paris",
    date: "2026-12-28",
  });
  assert.equal(results.length, 2);
  assert.ok(results.every((f) => f.origin === "JFK" && f.destination === "CDG"));

  const allNy = searchFlights({ origin: "New York" });
  assert.ok(allNy.some((f) => f.origin === "JFK"));
  assert.ok(allNy.some((f) => f.origin === "EWR"));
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

test("round-trip search returns both outbound and swapped return flights", () => {
  const rt = searchTrips({
    tripType: "roundtrip",
    origin: "New York",
    destination: "Paris",
    date: "2026-12-28",
    returnDate: "2027-01-04",
  });
  assert.equal(rt.outbound.length, 2);
  assert.equal(rt.returnFlights.length, 2);
  assert.ok(rt.returnFlights.every((f) => f.origin === "CDG" && f.destination === "JFK"));

  const ow = searchTrips({
    tripType: "oneway",
    origin: "New York",
    destination: "Paris",
    date: "2026-12-28",
  });
  assert.equal(ow.outbound.length, 2);
  assert.equal(ow.returnFlights.length, 0);
});
