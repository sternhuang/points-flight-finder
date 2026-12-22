import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { formatShortDate, getMonthGrid, tripNights } from "./datepicker.js";
import {
  buildGoogleFlightsUrl,
  buildProgramLinks,
  calculateQuoteMetrics,
  getPlaceSuggestions,
  resolvePrimaryAirportCode,
} from "./matcher.js";

test("resolves IATA codes from raw codes, formatted labels, and city names", () => {
  assert.equal(resolvePrimaryAirportCode("jfk"), "JFK");
  assert.equal(resolvePrimaryAirportCode("New York (JFK)"), "JFK");
  assert.equal(resolvePrimaryAirportCode("Paris"), "CDG");
  assert.equal(resolvePrimaryAirportCode("  "), "");
});

test("groups autocomplete suggestions by city", () => {
  const nyGroups = getPlaceSuggestions("new york");
  assert.equal(nyGroups.length, 1);
  assert.equal(nyGroups[0].city, "New York");
  assert.ok(nyGroups[0].airports.some((a) => a.code === "JFK"));
  assert.ok(nyGroups[0].airports.some((a) => a.code === "EWR"));
});

test("builds pre-filled award URLs filtered by credit card program", () => {
  const biltPrograms = buildProgramLinks({
    origin: "New York (JFK)",
    destination: "Paris (CDG)",
    date: "2027-01-15",
    returnDate: "2027-01-22",
    tripType: "roundtrip",
    passengers: 2,
    cabin: "Business",
    cards: ["bilt"],
  });

  const alaska = biltPrograms.find((p) => p.id === "alaska");
  assert.ok(alaska);
  assert.match(alaska.url, /O=JFK/);
  assert.match(alaska.url, /D=CDG/);
  assert.match(alaska.url, /OD=2027-01-15/);
  assert.match(alaska.url, /DD=2027-01-22/);
  assert.match(alaska.url, /A=2/);
  assert.match(alaska.url, /RT=true/);

  const chasePrograms = buildProgramLinks({
    origin: "JFK",
    destination: "CDG",
    date: "2027-01-15",
    tripType: "oneway",
    cards: ["chase"],
  });
  assert.equal(chasePrograms.find((p) => p.id === "alaska"), undefined);
  const united = chasePrograms.find((p) => p.id === "united");
  assert.ok(united);
  assert.match(united.url, /f=JFK&t=CDG&d=2027-01-15&tt=2/);
});

test("builds Google Flights cash reference URL", () => {
  const url = buildGoogleFlightsUrl({
    origin: "New York (JFK)",
    destination: "Tokyo (HND)",
    date: "2027-02-01",
    returnDate: "2027-02-10",
    tripType: "roundtrip",
    cabin: "Business",
  });
  assert.match(url, /google\.com\/travel\/flights\?q=/);
  assert.match(decodeURIComponent(url), /Flights to HND from JFK on 2027-02-01 returning 2027-02-10 business class/);
});

test("calculates points and cents-per-point accurately", () => {
  const m = calculateQuoteMetrics({ miles: 50000, taxesUsd: 215, cashPriceUsd: 3450, ratio: 1 });
  assert.equal(m.pointsRequired, 50000);
  assert.equal(m.centsPerPoint, 6.47);

  const noCash = calculateQuoteMetrics({ miles: 25000, taxesUsd: 50, cashPriceUsd: 0 });
  assert.equal(noCash.centsPerPoint, null);
});

test("full airports.json dataset loads and ranks exact IATA match first", () => {
  const rows = JSON.parse(fs.readFileSync(new URL("./airports.json", import.meta.url), "utf8"));
  assert.ok(rows.length > 4000);
  const fullAirports = rows.map(([code, city, region, name]) => ({ code, city, region, name }));
  const groups = getPlaceSuggestions("ege", fullAirports);
  assert.equal(groups[0].airports[0].code, "EGE");
});

test("nonstop toggle appends nonstop params to airline and Google Flights URLs", () => {
  const programs = buildProgramLinks({
    origin: "JFK",
    destination: "EGE",
    date: "2027-01-15",
    tripType: "oneway",
    nonstop: true,
    cards: ["chase", "bilt"],
  });
  assert.match(programs.find((p) => p.id === "united").url, /ns=1/);
  assert.match(programs.find((p) => p.id === "alaska").url, /NS=true/);
  assert.match(programs.find((p) => p.id === "aeroplan").url, /isNonStop=true/);

  const gf = buildGoogleFlightsUrl({
    origin: "JFK",
    destination: "EGE",
    date: "2027-01-15",
    tripType: "oneway",
    nonstop: true,
  });
  assert.match(decodeURIComponent(gf), /nonstop$/);
});

test("datepicker helpers format dates, build month grid, and compute trip span", () => {
  assert.equal(formatShortDate("2027-01-12"), "Tue, Jan 12");
  assert.equal(tripNights("2027-01-12", "2027-01-18"), 6);
  assert.equal(tripNights("2027-01-18", "2027-01-12"), 0);
  const jan2027 = getMonthGrid(2027, 0);
  assert.equal(jan2027.title, "January 2027");
  assert.equal(jan2027.cells.filter(Boolean).length, 31);
});

test("uses verified Virgin Atlantic slice URL, Singapore homepage URL, and accurate login flags", () => {
  const all = buildProgramLinks({
    origin: "JFK",
    destination: "LHR",
    date: "2027-01-15",
    returnDate: "2027-01-22",
    tripType: "roundtrip",
    passengers: 2,
    cards: ["chase", "capitalone", "bilt"],
  });

  const virgin = all.find((p) => p.id === "virgin");
  assert.match(virgin.url, /\/en-US\/flights\/search\/slice\?/);
  assert.match(virgin.url, /passengers=a2t0c0i0/);
  assert.equal(virgin.loginRequired, true);

  const sq = all.find((p) => p.id === "krisflyer");
  assert.equal(sq.url, "https://www.singaporeair.com/en_UK/us/home/");

  const alaska = all.find((p) => p.id === "alaska");
  assert.equal(alaska.loginRequired, false);
  assert.equal(all.find((p) => p.id === "united").loginRequired, true);
  assert.equal(all.find((p) => p.id === "aeroplan").loginRequired, true);
});

test("supports Tier 1 partners, JetBlue/Southwest pre-filled URLs, and non-1:1 transfer ratios", () => {
  const capOne = buildProgramLinks({
    origin: "JFK",
    destination: "NRT",
    date: "2027-02-10",
    tripType: "oneway",
    cards: ["capitalone"],
  });

  const cathay = capOne.find((p) => p.id === "cathay");
  assert.ok(cathay);
  const jal = capOne.find((p) => p.id === "jal");
  assert.equal(jal.matchingCards[0].ratioLabel, "2:1.5");
  assert.equal(calculateQuoteMetrics({ miles: 60000, ratio: 0.75 }).pointsRequired, 80000);

  const jetblue = capOne.find((p) => p.id === "jetblue");
  assert.equal(jetblue.matchingCards[0].ratioLabel, "5:3");
  assert.match(jetblue.url, /usePoints=true/);
  assert.equal(calculateQuoteMetrics({ miles: 12000, ratio: 0.6 }).pointsRequired, 20000);

  const chase = buildProgramLinks({
    origin: "JFK",
    destination: "DEN",
    date: "2027-02-10",
    tripType: "oneway",
    cards: ["chase"],
  });
  const sw = chase.find((p) => p.id === "southwest");
  assert.ok(sw);
  assert.equal(sw.url, "https://www.southwest.com/air/booking/");
  assert.equal(sw.prefilled, false);
});

test("skips mileage programs toggled off in disabledPrograms", () => {
  const filtered = buildProgramLinks({
    origin: "JFK",
    destination: "LHR",
    date: "2027-02-10",
    cards: ["chase", "capitalone", "bilt"],
    disabledPrograms: ["flyingblue", "lifemiles", "krisflyer"],
  });
  assert.equal(filtered.find((p) => p.id === "flyingblue"), undefined);
  assert.equal(filtered.find((p) => p.id === "lifemiles"), undefined);
  assert.equal(filtered.find((p) => p.id === "krisflyer"), undefined);
  assert.ok(filtered.find((p) => p.id === "united"));
});
