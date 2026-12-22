// Injected into an airline search tab to auto-fill (where needed) and extract lowest award miles + taxes.
// shortcut: airline DOMs change over time; update program-specific parsers when selectors break.

(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const target = window.__PFF_TARGET || {};
  const search = target.search || {};
  const host = location.hostname;

  function parseAlaska() {
    const cells = [...document.querySelectorAll(".fare-cell.price-cell")];
    const matches = [];
    for (const cell of cells) {
      const txt = cell.innerText || "";
      const m = txt.match(/(\d+(?:\.\d+)?)\s*k\s*points?\s*\+\s*\$\s*(\d+(?:,\d{3})*)/i);
      if (m) {
        matches.push({
          miles: Math.round(Number(m[1]) * 1000),
          taxesUsd: Number(m[2].replace(/,/g, "")),
        });
      }
    }
    if (matches.length === 0) return null;
    matches.sort((a, b) => a.miles - b.miles || a.taxesUsd - b.taxesUsd);
    return {
      miles: matches[0].miles,
      taxesUsd: matches[0].taxesUsd,
      note: "Alaska live award (lowest visible cabin)",
    };
  }

  function formatBaDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    const [y, m, d] = iso.split("-");
    return `${m}/${d}/${y.slice(-2)}`;
  }

  function handleBritishAirways() {
    // Step 2: Price Quote page already loaded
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

    // Search form: pre-fill fields so user only needs to verify & click Get flights
    const depEl = document.querySelector("#departurePoint");
    const destEl = document.querySelector("#destinationPoint");
    if (depEl && destEl && !depEl.dataset.pffFilled) {
      depEl.dataset.pffFilled = "1";
      const setVal = (el, val) => {
        if (!el || !val) return;
        el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      };

      setVal(depEl, search.originLabel || search.origin);
      setVal(destEl, search.destinationLabel || search.destination);
      setVal(document.querySelector("#departDatePlaceholder"), formatBaDate(search.date));
      const oneWayEl = document.querySelector("#oneWay");
      if (oneWayEl && search.tripType === "oneway" && !oneWayEl.checked) {
        oneWayEl.click();
      } else {
        setVal(document.querySelector("#returnDatePlaceholder"), formatBaDate(search.returnDate));
      }
      const cabinMap = { Economy: "M", Business: "C" };
      setVal(document.querySelector("#cabin"), cabinMap[search.cabin] || "M");
      setVal(document.querySelector("#ad"), String(search.passengers || 1));

      return { miles: 0, note: "BA form pre-filled — click View tab & press Get flights" };
    }

    return null;
  }

  function parseGeneric() {
    const url = location.href;
    const text = document.body?.innerText || "";
    if (!text) return null;

    if (/clogin\/pages\/login|identity\.virginatlantic\.com|sso\.lifemiles\.com/i.test(url)) {
      return { miles: 0, note: "Login required — click View tab to sign in" };
    }
    if (/must be signed-in to see flight results with miles/i.test(text)) {
      return { miles: 0, note: "United MileagePlus login required — click View tab" };
    }
    if (host.includes("airfrance") && /\/search\/flights\//.test(url) && !/\b(?:miles|flying blue)\b/i.test(text)) {
      return { miles: 0, note: "Air France fell back to cash — sign into Flying Blue in tab" };
    }
    if (/verify you are human|access denied|captcha/i.test(text) && text.length < 3000) {
      return { miles: 0, note: "Verification or block detected — click View tab" };
    }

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

  for (let attempt = 0; attempt < 14; attempt++) {
    let parsed = null;
    if (host.includes("alaskaair.com")) parsed = parseAlaska();
    else if (host.includes("britishairways.com")) parsed = handleBritishAirways();

    if (!parsed) parsed = parseGeneric();
    if (parsed) return parsed;
    await sleep(1000);
  }

  return { miles: 0, note: "No award quote detected automatically — click View tab" };
})();
