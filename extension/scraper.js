// Injected into an airline search tab to extract the lowest visible award miles and taxes.
// shortcut: heuristic text parser across airline SPAs; add per-airline CSS selectors as sites evolve.

(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function parsePage() {
    const text = document.body?.innerText || "";
    if (!text) return null;

    if (/sign in|log in|verify you are human|access denied|captcha/i.test(text) && text.length < 3000) {
      return { miles: 0, note: "Login or verification required — click View tab" };
    }

    // Match common award formats: "50,000 miles", "45k miles", "60,000 pts", "60,000 Avios", "55.5k pts"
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
          // Look nearby for "+ $XX" tax amount
          const windowText = text.slice(Math.max(0, m.index - 20), m.index + 80);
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

  // Poll up to 14s for single-page airline apps to finish rendering award prices
  for (let attempt = 0; attempt < 14; attempt++) {
    const parsed = parsePage();
    if (parsed) return parsed;
    await sleep(1000);
  }

  return { miles: 0, note: "No award quote detected automatically — click View tab" };
})();
