import test from "node:test";
import assert from "node:assert/strict";
import { searchFlights } from "./matcher.js";

test("filters by origin and destination case-insensitively", () => {
  const results = searchFlights({ origin: "jfk", destination: "cdg" });
  assert.ok(results.length >= 2);
  assert.ok(results.every((f) => f.origin === "JFK" && f.destination === "CDG"));
});

test("filters by credit card program", () => {
  // Alaska Mileage Plan only accepts Bilt transfers in data.js
  const biltOnly = searchFlights({ origin: "SFO", destination: "HND", cards: ["bilt"] });
  assert.equal(biltOnly.length, 1);
  assert.equal(biltOnly[0].bookingPaths[0].program.id, "alaska");
  assert.equal(biltOnly[0].bookingPaths[0].pointsRequired, 60000);

  const chaseOnly = searchFlights({ origin: "SFO", destination: "HND", cards: ["chase"] });
  assert.equal(chaseOnly.length, 1);
  assert.ok(chaseOnly[0].bookingPaths.every((p) => p.card.id === "chase"));
  assert.equal(chaseOnly[0].bookingPaths[0].program.id, "avios_ba");
});

test("sorts booking paths by lowest points required", () => {
  const [flight] = searchFlights({ query: "UA 960" });
  const points = flight.bookingPaths.map((p) => p.pointsRequired);
  for (let i = 1; i < points.length; i++) {
    assert.ok(points[i] >= points[i - 1]);
  }
});

test("calculates cents per point accurately", () => {
  const [flight] = searchFlights({ query: "UA 960", cards: ["chase"] });
  const aeroplanPath = flight.bookingPaths.find((p) => p.program.id === "aeroplan");
  // ($4100 - $55) / 60000 * 100 = 6.74
  assert.equal(aeroplanPath.centsPerPoint, 6.74);
});
