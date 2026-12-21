// Credit card currencies, airport directory, and airline loyalty programs.
// shortcut: static partner table and airport subset; expand AIRPORTS or partner ratios as needed.

export const CARD_PROGRAMS = {
  chase: {
    id: "chase",
    name: "Chase Ultimate Rewards",
    shortName: "Chase",
    color: "#4d90fe",
  },
  capitalone: {
    id: "capitalone",
    name: "Capital One Miles",
    shortName: "Capital One",
    color: "#f28b82",
  },
  bilt: {
    id: "bilt",
    name: "Bilt Rewards",
    shortName: "Bilt",
    color: "#bdc1c6",
  },
};

export const AIRPORTS = [
  { code: "JFK", city: "New York", region: "New York, USA", name: "John F. Kennedy International Airport" },
  { code: "EWR", city: "New York", region: "New Jersey, USA", name: "Newark Liberty International Airport" },
  { code: "LGA", city: "New York", region: "New York, USA", name: "LaGuardia Airport" },
  { code: "BOS", city: "Boston", region: "Massachusetts, USA", name: "Boston Logan International Airport" },
  { code: "IAD", city: "Washington, D.C.", region: "Virginia, USA", name: "Dulles International Airport" },
  { code: "DCA", city: "Washington, D.C.", region: "Virginia, USA", name: "Reagan National Airport" },
  { code: "MIA", city: "Miami", region: "Florida, USA", name: "Miami International Airport" },
  { code: "ATL", city: "Atlanta", region: "Georgia, USA", name: "Hartsfield-Jackson Atlanta Intl" },
  { code: "ORD", city: "Chicago", region: "Illinois, USA", name: "O'Hare International Airport" },
  { code: "DFW", city: "Dallas", region: "Texas, USA", name: "Dallas/Fort Worth International Airport" },
  { code: "IAH", city: "Houston", region: "Texas, USA", name: "George Bush Intercontinental Airport" },
  { code: "DEN", city: "Denver", region: "Colorado, USA", name: "Denver International Airport" },
  { code: "SEA", city: "Seattle", region: "Washington, USA", name: "Seattle-Tacoma International Airport" },
  { code: "SFO", city: "San Francisco", region: "California, USA", name: "San Francisco International Airport" },
  { code: "LAX", city: "Los Angeles", region: "California, USA", name: "Los Angeles International Airport" },
  { code: "YYZ", city: "Toronto", region: "Ontario, Canada", name: "Toronto Pearson International Airport" },
  { code: "YVR", city: "Vancouver", region: "British Columbia, Canada", name: "Vancouver International Airport" },
  { code: "LHR", city: "London", region: "United Kingdom", name: "London Heathrow Airport" },
  { code: "CDG", city: "Paris", region: "France", name: "Paris Charles de Gaulle Airport" },
  { code: "AMS", city: "Amsterdam", region: "Netherlands", name: "Amsterdam Airport Schiphol" },
  { code: "FRA", city: "Frankfurt", region: "Germany", name: "Frankfurt Airport" },
  { code: "MAD", city: "Madrid", region: "Spain", name: "Adolfo Suárez Madrid-Barajas" },
  { code: "FCO", city: "Rome", region: "Italy", name: "Leonardo da Vinci-Fiumicino Airport" },
  { code: "ZRH", city: "Zurich", region: "Switzerland", name: "Zurich Airport" },
  { code: "IST", city: "Istanbul", region: "Turkey", name: "Istanbul Airport" },
  { code: "NRT", city: "Tokyo", region: "Japan", name: "Narita International Airport" },
  { code: "HND", city: "Tokyo", region: "Japan", name: "Tokyo Haneda Airport" },
  { code: "ICN", city: "Seoul", region: "South Korea", name: "Incheon International Airport" },
  { code: "SIN", city: "Singapore", region: "Singapore", name: "Singapore Changi Airport" },
  { code: "HKG", city: "Hong Kong", region: "Hong Kong", name: "Hong Kong International Airport" },
  { code: "SYD", city: "Sydney", region: "Australia", name: "Sydney Kingsford Smith Airport" },
  { code: "CUN", city: "Cancun", region: "Mexico", name: "Cancun International Airport" },
];

// ratio = airline miles received per 1 credit card point
export const AIRLINE_PROGRAMS = [
  {
    id: "united",
    code: "UA",
    name: "United MileagePlus",
    alliance: "Star Alliance",
    prefilled: true,
    loginRequired: false,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    // shortcut: airline query params can change; update builder if United changes /fsr/choose-flights.
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, cabin }) => {
      const p = new URLSearchParams({
        f: origin,
        t: destination,
        d: date,
        tt: tripType === "roundtrip" ? "1" : "2",
        at: "1",
        sc: cabin === "Business" ? "7" : "1",
        px: String(passengers),
        taxng: "1",
        newHP: "True",
        clm: "7",
        st: "bestmatches",
        tqp: "A",
      });
      if (tripType === "roundtrip" && returnDate) p.set("r", returnDate);
      return `https://www.united.com/en/us/fsr/choose-flights?${p}`;
    },
  },
  {
    id: "aeroplan",
    code: "AC",
    name: "Air Canada Aeroplan",
    alliance: "Star Alliance",
    prefilled: true,
    loginRequired: false,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers }) => {
      const p = new URLSearchParams({
        org0: origin,
        dest0: destination,
        departureDate0: date,
        ADT: String(passengers),
        YTH: "0",
        CHD: "0",
        INF: "0",
        INS: "0",
        marketCode: "INT",
        tripType: tripType === "roundtrip" ? "R" : "O",
      });
      if (tripType === "roundtrip" && returnDate) {
        p.set("org1", destination);
        p.set("dest1", origin);
        p.set("departureDate1", returnDate);
      }
      return `https://www.aircanada.com/aeroplan/redeem/availability/outbound?${p}`;
    },
  },
  {
    id: "alaska",
    code: "AS",
    name: "Alaska Airlines Mileage Plan",
    alliance: "oneworld",
    prefilled: true,
    loginRequired: false,
    transfers: {
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers }) => {
      const p = new URLSearchParams({
        A: String(passengers),
        C: "0",
        L: "0",
        O: origin,
        D: destination,
        OD: date,
        RT: tripType === "roundtrip" ? "true" : "false",
        ShoppingMethod: "onlineaward",
      });
      if (tripType === "roundtrip" && returnDate) p.set("DD", returnDate);
      return `https://www.alaskaair.com/search/results?${p}`;
    },
  },
  {
    id: "virgin",
    code: "VS",
    name: "Virgin Atlantic Flying Club",
    alliance: "SkyTeam",
    prefilled: true,
    loginRequired: false,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, cabin }) => {
      const p = new URLSearchParams({
        origin,
        destination,
        departureDate: date,
        adults: String(passengers),
        awardSearch: "true",
        cabin: cabin === "Business" ? "UPPER" : "ECONOMY",
      });
      if (tripType === "roundtrip" && returnDate) p.set("returnDate", returnDate);
      return `https://www.virginatlantic.com/flight-search/search-results?${p}`;
    },
  },
  {
    id: "flyingblue",
    code: "AF",
    name: "Air France-KLM Flying Blue",
    alliance: "SkyTeam",
    prefilled: true,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, cabin }) => {
      const d1 = date.replace(/-/g, "");
      let connections = `${origin}:A:${d1}>${destination}:A`;
      if (tripType === "roundtrip" && returnDate) {
        connections += `-${destination}:A:${returnDate.replace(/-/g, "")}>${origin}:A`;
      }
      const p = new URLSearchParams({
        activeConnection: "0",
        bookingFlow: "REWARD",
        cabinClass: cabin === "Business" ? "BUSINESS" : "ECONOMY",
        pax: `${passengers}:0:0:0:0:0:0:0`,
        connections,
      });
      return `https://www.airfrance.us/search/offers?${p}`;
    },
  },
  {
    id: "avios_ba",
    code: "BA",
    name: "British Airways Club (Avios)",
    alliance: "oneworld",
    prefilled: false,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: () => "https://www.britishairways.com/travel/redeem/execclub/_gf/en_us",
  },
  {
    id: "lifemiles",
    code: "AV",
    name: "Avianca LifeMiles",
    alliance: "Star Alliance",
    prefilled: false,
    loginRequired: true,
    transfers: {
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: () => "https://www.lifemiles.com/fly/find",
  },
  {
    id: "krisflyer",
    code: "SQ",
    name: "Singapore KrisFlyer",
    alliance: "Star Alliance",
    prefilled: false,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "1-2 days" },
      capitalone: { ratio: 1, time: "1-2 days" },
    },
    buildUrl: () => "https://www.singaporeair.com/en_UK/plan-and-book/your-booking/searchflight/",
  },
];
