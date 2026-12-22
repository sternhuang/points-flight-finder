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
  { code: "EWR", city: "New York", region: "New York, USA", name: "Newark Liberty International Airport" },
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
  { code: "EGE", city: "Vail / Eagle", region: "Colorado, USA", name: "Eagle County Regional Airport" },
  { code: "ASE", city: "Aspen", region: "Colorado, USA", name: "Aspen/Pitkin County Airport" },
  { code: "HDN", city: "Steamboat Springs", region: "Colorado, USA", name: "Yampa Valley Regional Airport" },
  { code: "JAC", city: "Jackson Hole", region: "Wyoming, USA", name: "Jackson Hole Airport" },
  { code: "BZN", city: "Bozeman", region: "Montana, USA", name: "Bozeman Yellowstone International Airport" },
  { code: "SLC", city: "Salt Lake City", region: "Utah, USA", name: "Salt Lake City International Airport" },
  { code: "PHX", city: "Phoenix", region: "Arizona, USA", name: "Phoenix Sky Harbor International Airport" },
  { code: "LAS", city: "Las Vegas", region: "Nevada, USA", name: "Harry Reid International Airport" },
  { code: "SAN", city: "San Diego", region: "California, USA", name: "San Diego International Airport" },
  { code: "PDX", city: "Portland", region: "Oregon, USA", name: "Portland International Airport" },
  { code: "AUS", city: "Austin", region: "Texas, USA", name: "Austin-Bergstrom International Airport" },
  { code: "MSP", city: "Minneapolis", region: "Minnesota, USA", name: "Minneapolis-Saint Paul International Airport" },
  { code: "DTW", city: "Detroit", region: "Michigan, USA", name: "Detroit Metropolitan Airport" },
  { code: "CLT", city: "Charlotte", region: "North Carolina, USA", name: "Charlotte Douglas International Airport" },
  { code: "PHL", city: "Philadelphia", region: "Pennsylvania, USA", name: "Philadelphia International Airport" },
  { code: "MCO", city: "Orlando", region: "Florida, USA", name: "Orlando International Airport" },
  { code: "FLL", city: "Fort Lauderdale", region: "Florida, USA", name: "Fort Lauderdale-Hollywood Intl" },
  { code: "TPA", city: "Tampa", region: "Florida, USA", name: "Tampa International Airport" },
  { code: "BNA", city: "Nashville", region: "Tennessee, USA", name: "Nashville International Airport" },
  { code: "MSY", city: "New Orleans", region: "Louisiana, USA", name: "Louis Armstrong New Orleans Intl" },
  { code: "HNL", city: "Honolulu", region: "Hawaii, USA", name: "Daniel K. Inouye International Airport" },
  { code: "OGG", city: "Maui", region: "Hawaii, USA", name: "Kahului Airport" },
  { code: "SJU", city: "San Juan", region: "Puerto Rico", name: "Luis Muñoz Marín International Airport" },
  { code: "SEA", city: "Seattle", region: "Washington, USA", name: "Seattle-Tacoma International Airport" },
  { code: "SFO", city: "San Francisco", region: "California, USA", name: "San Francisco International Airport" },
  { code: "LAX", city: "Los Angeles", region: "California, USA", name: "Los Angeles International Airport" },
  { code: "YYZ", city: "Toronto", region: "Ontario, Canada", name: "Toronto Pearson International Airport" },
  { code: "YVR", city: "Vancouver", region: "British Columbia, Canada", name: "Vancouver International Airport" },
  { code: "YUL", city: "Montreal", region: "Quebec, Canada", name: "Montréal-Trudeau International Airport" },
  { code: "YYC", city: "Calgary", region: "Alberta, Canada", name: "Calgary International Airport" },
  { code: "LHR", city: "London", region: "United Kingdom", name: "London Heathrow Airport" },
  { code: "DUB", city: "Dublin", region: "Ireland", name: "Dublin Airport" },
  { code: "CDG", city: "Paris", region: "France", name: "Paris Charles de Gaulle Airport" },
  { code: "AMS", city: "Amsterdam", region: "Netherlands", name: "Amsterdam Airport Schiphol" },
  { code: "FRA", city: "Frankfurt", region: "Germany", name: "Frankfurt Airport" },
  { code: "MUC", city: "Munich", region: "Germany", name: "Munich Airport" },
  { code: "MAD", city: "Madrid", region: "Spain", name: "Adolfo Suárez Madrid-Barajas" },
  { code: "BCN", city: "Barcelona", region: "Spain", name: "Josep Tarradellas Barcelona-El Prat" },
  { code: "LIS", city: "Lisbon", region: "Portugal", name: "Humberto Delgado Airport" },
  { code: "FCO", city: "Rome", region: "Italy", name: "Leonardo da Vinci-Fiumicino Airport" },
  { code: "MXP", city: "Milan", region: "Italy", name: "Milan Malpensa Airport" },
  { code: "ZRH", city: "Zurich", region: "Switzerland", name: "Zurich Airport" },
  { code: "ATH", city: "Athens", region: "Greece", name: "Athens International Airport" },
  { code: "IST", city: "Istanbul", region: "Turkey", name: "Istanbul Airport" },
  { code: "DXB", city: "Dubai", region: "UAE", name: "Dubai International Airport" },
  { code: "DOH", city: "Doha", region: "Qatar", name: "Hamad International Airport" },
  { code: "NRT", city: "Tokyo", region: "Japan", name: "Narita International Airport" },
  { code: "HND", city: "Tokyo", region: "Japan", name: "Tokyo Haneda Airport" },
  { code: "KIX", city: "Osaka", region: "Japan", name: "Kansai International Airport" },
  { code: "ICN", city: "Seoul", region: "South Korea", name: "Incheon International Airport" },
  { code: "TPE", city: "Taipei", region: "Taiwan", name: "Taiwan Taoyuan International Airport" },
  { code: "SIN", city: "Singapore", region: "Singapore", name: "Singapore Changi Airport" },
  { code: "HKG", city: "Hong Kong", region: "Hong Kong", name: "Hong Kong International Airport" },
  { code: "BKK", city: "Bangkok", region: "Thailand", name: "Suvarnabhumi Airport" },
  { code: "SYD", city: "Sydney", region: "Australia", name: "Sydney Kingsford Smith Airport" },
  { code: "AKL", city: "Auckland", region: "New Zealand", name: "Auckland Airport" },
  { code: "CUN", city: "Cancun", region: "Mexico", name: "Cancun International Airport" },
  { code: "MEX", city: "Mexico City", region: "Mexico", name: "Benito Juárez International Airport" },
  { code: "SJD", city: "Los Cabos", region: "Mexico", name: "Los Cabos International Airport" },
  { code: "PVR", city: "Puerto Vallarta", region: "Mexico", name: "Licenciado Gustavo Díaz Ordaz Intl" },
];

// ratio = airline miles received per 1 credit card point
export const AIRLINE_PROGRAMS = [
  {
    id: "united",
    code: "UA",
    name: "United MileagePlus",
    alliance: "Star Alliance",
    prefilled: true,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    // shortcut: airline query params can change; update builder if United changes /fsr/choose-flights.
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, cabin, nonstop }) => {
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
      if (nonstop) p.set("ns", "1");
      return `https://www.united.com/en/us/fsr/choose-flights?${p}`;
    },
  },
  {
    id: "aeroplan",
    code: "AC",
    name: "Air Canada Aeroplan",
    alliance: "Star Alliance",
    prefilled: true,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, nonstop }) => {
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
      if (nonstop) p.set("isNonStop", "true");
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
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, nonstop }) => {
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
      if (nonstop) p.set("NS", "true");
      return `https://www.alaskaair.com/search/results?${p}`;
    },
  },
  {
    id: "virgin",
    code: "VS",
    name: "Virgin Atlantic Flying Club",
    alliance: "SkyTeam",
    prefilled: true,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, cabin, nonstop }) => {
      const p = new URLSearchParams();
      p.append("awardSearch", "true");
      p.append("origin", origin);
      p.append("destination", destination);
      p.append("departing", date);
      if (tripType === "roundtrip" && returnDate) {
        p.append("origin", destination);
        p.append("destination", origin);
        p.append("departing", returnDate);
      }
      p.append("passengers", `a${passengers}t0c0i0`);
      if (cabin === "Business") p.append("cabin", "UPPER");
      if (nonstop) p.append("nonstop", "true");
      return `https://www.virginatlantic.com/en-US/flights/search/slice?${p}`;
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
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, cabin, nonstop }) => {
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
      if (nonstop) p.set("directFlights", "true");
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
    buildUrl: () => "https://www.singaporeair.com/en_UK/us/home/",
  },
  {
    id: "cathay",
    code: "CX",
    name: "Cathay Pacific Asia Miles",
    alliance: "oneworld",
    prefilled: false,
    loginRequired: true,
    transfers: {
      capitalone: { ratio: 1, time: "1-2 days" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: () => "https://www.cathaypacific.com/cx/en_US/book-a-trip/redeem-flights/redeem-flight-tickets.html",
  },
  {
    id: "qatar",
    code: "QR",
    name: "Qatar Airways Privilege Club",
    alliance: "oneworld",
    prefilled: false,
    loginRequired: true,
    transfers: {
      capitalone: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: () => "https://www.qatarairways.com/en-us/Privilege-Club/redeem-avios.html",
  },
  {
    id: "iberia",
    code: "IB",
    name: "Iberia Plus (Avios)",
    alliance: "oneworld",
    prefilled: false,
    loginRequired: true,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: () => "https://www.iberia.com/us/avios/",
  },
  {
    id: "turkish",
    code: "TK",
    name: "Turkish Miles&Smiles",
    alliance: "Star Alliance",
    prefilled: false,
    loginRequired: true,
    transfers: {
      capitalone: { ratio: 1, time: "1-2 days" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: () => "https://www.turkishairlines.com/en-us/miles-and-smiles/awards/",
  },
  {
    id: "jal",
    code: "JL",
    name: "Japan Airlines Mileage Bank",
    alliance: "oneworld",
    prefilled: false,
    loginRequired: true,
    transfers: {
      bilt: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 0.75, ratioLabel: "2:1.5", time: "1-2 days" },
    },
    buildUrl: () => "https://www.jal.co.jp/jp/en/jalmile/use/jal/inter/",
  },
  {
    id: "jetblue",
    code: "B6",
    name: "JetBlue TrueBlue",
    alliance: "None",
    prefilled: true,
    loginRequired: false,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
      capitalone: { ratio: 0.6, ratioLabel: "5:3", time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers, nonstop }) => {
      const p = new URLSearchParams({
        from: origin,
        to: destination,
        depart: date,
        isMultiCity: "false",
        noOfRoute: tripType === "roundtrip" ? "2" : "1",
        lang: "en",
        adults: String(passengers),
        children: "0",
        infants: "0",
        sharedMarket: "false",
        roundTripFaresFlag: tripType === "roundtrip" ? "true" : "false",
        usePoints: "true",
      });
      if (tripType === "roundtrip" && returnDate) p.set("return", returnDate);
      if (nonstop) p.set("directOnly", "true");
      return `https://www.jetblue.com/booking/flights?${p}`;
    },
  },
  {
    id: "southwest",
    code: "WN",
    name: "Southwest Rapid Rewards",
    alliance: "None",
    prefilled: true,
    loginRequired: false,
    transfers: {
      chase: { ratio: 1, time: "Instant" },
      bilt: { ratio: 1, time: "Instant" },
    },
    buildUrl: ({ origin, destination, date, returnDate, tripType, passengers }) => {
      const p = new URLSearchParams({
        originationAirportCode: origin,
        destinationAirportCode: destination,
        departureDate: date,
        adultPassengersCount: String(passengers),
        tripType: tripType === "roundtrip" ? "roundtrip" : "oneway",
        fareType: "POINTS",
      });
      if (tripType === "roundtrip" && returnDate) p.set("returnDate", returnDate);
      return `https://www.southwest.com/air/booking/select-depart.html?${p}`;
    },
  },
];
