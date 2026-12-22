// Injected into an airline search tab to auto-fill (where needed) and extract lowest award miles + taxes.
// shortcut: airline DOMs change over time; update program-specific parsers when selectors break.

(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const target = window.__PFF_TARGET || {};
  const search = target.search || {};
  const host = location.hostname;
  const wantNonstop =
    Boolean(search.nonstop) ||
    /[?&](?:ns=1|NS=true|isNonStop=true|nonstop=true|directFlights=true|directOnly=true)\b/i.test(location.href);

  function parseNumberWithK(raw) {
    if (!raw) return 0;
    const cleaned = raw.trim().replace(/,/g, "");
    const m = cleaned.match(/^(\d+(?:\.\d+)?)\s*k$/i);
    if (m) return Math.round(Number(m[1]) * 1000);
    const n = Number(cleaned.replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  function isNonstopText(text) {
    return (
      /\b(?:non-?stop|direct)\b/i.test(text) &&
      !/\b(?:[1-9]\s*stops?|[1-9]\s*changes?|multiple flights)\b/i.test(text)
    );
  }

  function findFlightRowText(el, preferredSelector) {
    if (preferredSelector) {
      const container = el.closest(preferredSelector);
      if (container) return container.innerText || "";
    }
    let node = el.parentElement;
    for (let depth = 0; depth < 8 && node && node !== document.body; depth++) {
      const txt = node.innerText || "";
      if (/\b(?:non-?stop|direct|[1-9]\s*stops?|[1-9]\s*changes?|multiple flights)\b/i.test(txt) && txt.length < 1500) {
        return txt;
      }
      node = node.parentElement;
    }
    return "";
  }

  function parseUnited() {
    const cards = [...document.querySelectorAll('[class*="PriceCard-styles__priceContainer"]')];
    if (cards.length === 0) return null;

    const matches = [];
    for (const card of cards) {
      if (wantNonstop) {
        const rowText = findFlightRowText(card, 'div[role="row"][class*="ResultRow-styles__resultRow"]');
        if (!isNonstopText(rowText)) continue;
      }
      const milesText = card.querySelector('[class*="PriceCard-styles__milesContainer"]')?.innerText || "";
      const moneyText = card.querySelector('[class*="PriceCard-styles__moneyContainer"]')?.innerText || "";
      const milesMatch = milesText.match(/(\d+(?:\.\d+)?\s*k|\d{1,3}(?:,\d{3})+)/i);
      if (!milesMatch) continue;
      const miles = parseNumberWithK(milesMatch[1]);
      const taxMatch = moneyText.match(/\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/);
      if (miles >= 5000) {
        matches.push({
          miles,
          taxesUsd: taxMatch ? Math.round(Number(taxMatch[1].replace(/,/g, ""))) : 0,
        });
      }
    }
    if (matches.length === 0) {
      return wantNonstop
        ? { miles: 0, note: "No nonstop awards found on United (only connecting flights)" }
        : null;
    }
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: wantNonstop
        ? "United nonstop award (one-way/person)"
        : "United live award (one-way/person, verify cabin in tab)",
    };
  }

  function parseAeroplan() {
    const rows = [...document.querySelectorAll("div.upsell-row")];
    if (rows.length === 0) return null;

    const matches = [];
    for (const row of rows) {
      if (wantNonstop && !isNonstopText(row.innerText || "")) continue;
      const widgets = [...row.querySelectorAll("kilo-price-with-points")];
      for (const w of widgets) {
        const ptsText = w.querySelector(".points span.points-total")?.innerText || "";
        const cashText = w.querySelector(".remaining-cash kilo-price span")?.innerText || w.innerText || "";
        const miles = parseNumberWithK(ptsText);
        if (miles < 5000) continue;
        const taxMatch = cashText.match(/\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/);
        matches.push({
          miles,
          taxesUsd: taxMatch ? Math.round(Number(taxMatch[1].replace(/,/g, ""))) : 0,
        });
      }
    }
    if (matches.length === 0) {
      return wantNonstop
        ? { miles: 0, note: "No nonstop awards found on Aeroplan (only connecting flights)" }
        : null;
    }
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: wantNonstop
        ? "Aeroplan nonstop award (each way; tax in CA$)"
        : "Aeroplan live award (each way; tax shown in CA$)",
    };
  }

  function parseVirgin() {
    const cards = [...document.querySelectorAll('article[data-testid="flight-card"]')];
    if (cards.length === 0) return null;

    const matches = [];
    for (const card of cards) {
      if (wantNonstop && !isNonstopText(card.innerText || "")) continue;
      const displays = [...card.querySelectorAll('div[data-cy="price-display"]')];
      for (const el of displays) {
        const ptsText = el.querySelector("span.points-component")?.innerText || "";
        const miles = parseNumberWithK(ptsText);
        if (miles < 5000) continue;
        const taxMatch = (el.innerText || "").match(/\+\s*(?:US|UK|£|\$)?\$?\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
        matches.push({
          miles,
          taxesUsd: taxMatch ? Math.round(Number(taxMatch[1].replace(/,/g, ""))) : 0,
        });
      }
    }
    if (matches.length === 0) {
      return wantNonstop
        ? { miles: 0, note: "No nonstop awards found on Virgin (only connecting flights)" }
        : null;
    }
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: wantNonstop
        ? "Virgin Atlantic nonstop award (round-trip/person)"
        : "Virgin Atlantic live award (round-trip/person)",
    };
  }

  function parseJetBlue() {
    const rows = [...document.querySelectorAll("div.flight-result-item__main")];
    if (rows.length === 0) return null;

    const matches = [];
    for (const row of rows) {
      if (wantNonstop && !isNonstopText(row.innerText || "")) continue;
      const bundles = [...row.querySelectorAll("cb-bundle-price")];
      for (const b of bundles) {
        const ptsText = b.querySelector(".cb-bundle-price__price")?.innerText || "";
        const taxText = b.querySelector(".cb-bundle-price__tax")?.innerText || "";
        const miles = parseNumberWithK(ptsText);
        if (miles < 1000) continue;
        const taxMatch = taxText.match(/\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/);
        matches.push({
          miles,
          taxesUsd: taxMatch ? Math.round(Number(taxMatch[1].replace(/,/g, ""))) : 0,
        });
      }
    }
    if (matches.length === 0) {
      return wantNonstop
        ? { miles: 0, note: "No nonstop awards found on JetBlue (only connecting flights)" }
        : null;
    }
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: wantNonstop
        ? "JetBlue nonstop award (one-way/person)"
        : "JetBlue live award (one-way/person)",
    };
  }

  function parseAlaska() {
    const cells = [...document.querySelectorAll(".fare-cell.price-cell")];
    if (cells.length === 0) return null;

    const matches = [];
    for (const cell of cells) {
      if (wantNonstop) {
        const rowText = findFlightRowText(cell, "div.flight-card-content");
        if (!isNonstopText(rowText)) continue;
      }
      const txt = cell.innerText || "";
      const m = txt.match(/(\d+(?:\.\d+)?)\s*k\s*(?:points?|pts)(?:\s+pts)?\s*\+\s*\$\s*(\d+(?:,\d{3})*)/i);
      if (m) {
        matches.push({
          miles: Math.round(Number(m[1]) * 1000),
          taxesUsd: Number(m[2].replace(/,/g, "")),
        });
      }
    }
    if (matches.length === 0) {
      return wantNonstop
        ? { miles: 0, note: "No nonstop awards found on Alaska (only connecting flights)" }
        : null;
    }
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: wantNonstop
        ? "Alaska nonstop award (lowest visible cabin)"
        : "Alaska live award (lowest visible cabin)",
    };
  }

  function formatBaDate(iso, el) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    // Native <input type="date"> requires YYYY-MM-DD; text date inputs on BA US expect MM/DD/YYYY
    if (el?.type === "date") return iso;
    const [y, m, d] = iso.split("-");
    return `${m}/${d}/${y}`;
  }

  function handleBritishAirways() {
    const rows = [...document.querySelectorAll('[id^="priceoptionrow"]')];
    if (rows.length > 0) {
      const matches = [];
      for (const row of rows) {
        const m = (row.innerText || "").match(/(\d{1,3}(?:,?\d{3})+)\s*Avios\s*\+\s*\$\s*(\d{1,4}(?:,\d{3})*(?:\.\d{2})?)/i);
        if (m) {
          matches.push({
            miles: Number(m[1].replace(/,/g, "")),
            taxesUsd: Math.round(Number(m[2].replace(/,/g, ""))),
          });
        }
      }
      if (matches.length > 0) {
        matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
        return {
          miles: matches[0].miles,
          taxesUsd: matches[0].taxesUsd,
          note: "BA Avios Price Quote (lowest Avios tier)",
        };
      }
    }

    const depEl = document.querySelector("#departurePoint");
    const destEl = document.querySelector("#destinationPoint");
    if (depEl && destEl && !depEl.dataset.pffFilled) {
      depEl.dataset.pffFilled = "1";
      const setVal = (el, val) => {
        if (!el || !val) return;
        const proto = Object.getPrototypeOf(el);
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.dispatchEvent(new Event("blur", { bubbles: true }));
      };

      setVal(depEl, search.originLabel || search.origin);
      setVal(destEl, search.destinationLabel || search.destination);
      const depDateEl = document.querySelector("#departDatePlaceholder") || document.querySelector('input[name*="depart" i][type="date"]');
      const retDateEl = document.querySelector("#returnDatePlaceholder") || document.querySelector('input[name*="return" i][type="date"]');
      setVal(depDateEl, formatBaDate(search.date, depDateEl));
      const oneWayEl = document.querySelector("#oneWay");
      if (oneWayEl && search.tripType === "oneway" && !oneWayEl.checked) {
        oneWayEl.click();
      } else {
        setVal(retDateEl, formatBaDate(search.returnDate, retDateEl));
      }
      const cabinMap = { Economy: "M", Business: "C" };
      setVal(document.querySelector("#cabin"), cabinMap[search.cabin] || "M");
      setVal(document.querySelector("#ad"), String(search.passengers || 1));

      return { miles: 0, note: "BA form pre-filled — click View tab, Get flights, then Continue" };
    }

    return null;
  }

  function checkBlockedOrLogin() {
    const url = location.href;
    const text = document.body?.textContent || "";
    if (!text) return null;

    if (
      /clogin\/pages\/login|identity\.virginatlantic\.com|sso\.lifemiles\.com|\/login\b|\/signin\b|oauth|\/account\/login/i.test(
        url
      )
    ) {
      return { miles: 0, needsLogin: true, note: "Login required — sign in, then click Continue" };
    }
    if (/must be signed-in to see flight results with miles/i.test(text)) {
      return { miles: 0, needsLogin: true, note: "United MileagePlus login required — sign in, then click Continue" };
    }
    if (host.includes("singaporeair") && /miles balance is insufficient|redemption ineligible/i.test(text)) {
      return { miles: 0, note: "KrisFlyer blocks award searches with 0 miles balance" };
    }
    if (host.includes("airfrance") && /\/search\/flights\//.test(url) && !/\b(?:miles|flying blue)\b/i.test(text)) {
      return { miles: 0, needsLogin: true, note: "Air France fell back to cash — sign into Flying Blue, then click Continue" };
    }
    if (/verify you are human|access denied|captcha/i.test(text) && text.length < 3000) {
      return { miles: 0, note: "Verification or block detected — click View tab" };
    }
    // Detect visible password login screen blocking the page (e.g. BA/Qatar/Cathay/Turkish/JAL auth gates)
    const passwordInput = document.querySelector('input[type="password"]');
    const isVisiblePw = passwordInput && passwordInput.offsetParent !== null;
    if (isVisiblePw && /log ?in|sign ?in|member|password|membership number|avios|privilege club/i.test(text.slice(0, 4000))) {
      return { miles: 0, needsLogin: true, note: "Login required — sign in, then click Continue" };
    }
    return null;
  }

  function parseGeneric() {
    if (wantNonstop) return null;
    const text = document.body?.innerText || "";
    if (!text) return null;

    const matches = [];
    const patterns = [
      /\b(\d{1,3}(?:,\d{3})+)\s*(?:miles|pts|points|avios|kris ?flyer)/gi,
      /\b(\d{1,3}(?:\.\d+)?)\s*k\s*(?:miles|pts|points|avios)/gi,
    ];

    for (const re of patterns) {
      let m;
      while ((m = re.exec(text)) !== null) {
        const raw = m[1].replace(/,/g, "");
        const value = re.source.includes("\\s*k") ? Math.round(Number(raw) * 1000) : Number(raw);
        if (value >= 5000 && value <= 500000) {
          const windowText = text.slice(Math.max(0, m.index - 20), m.index + 90);
          const taxMatch = windowText.match(/\+\s*(?:US|CA)?\$\s*(\d{1,4}(?:\.\d{2})?)/i);
          matches.push({
            miles: value,
            taxesUsd: taxMatch ? Math.round(Number(taxMatch[1])) : 0,
          });
        }
      }
    }

    if (matches.length === 0) return null;
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: "Lowest visible award in tab (verify before transferring)",
    };
  }

  const hasDedicatedParser =
    host.includes("united.com") ||
    host.includes("aircanada.com") ||
    host.includes("virginatlantic.com") ||
    host.includes("alaskaair.com") ||
    host.includes("britishairways.com");

  for (let attempt = 0; attempt < 15; attempt++) {
    const blocked = checkBlockedOrLogin();
    if (blocked) return blocked;

    let parsed = null;
    if (host.includes("united.com")) parsed = parseUnited();
    else if (host.includes("aircanada.com")) parsed = parseAeroplan();
    else if (host.includes("virginatlantic.com")) parsed = parseVirgin();
    else if (host.includes("alaskaair.com")) parsed = parseAlaska();
    else if (host.includes("jetblue.com")) parsed = parseJetBlue();
    else if (host.includes("britishairways.com")) parsed = handleBritishAirways();
    else parsed = parseGeneric();

    if (parsed) return parsed;
    await sleep(1000);
  }

  return {
    miles: 0,
    note: wantNonstop
      ? "No nonstop awards detected — click View tab to verify"
      : "No award quote detected automatically — click View tab",
  };
})();
