// Opens airline award search tabs in the user's own browser session and reads lowest quotes.

chrome.runtime.onMessage.addListener((msg, sender) => {
  const sourceTabId = sender.tab?.id;

  if (msg?.type === "FOCUS_TAB" && msg.tabId) {
    chrome.tabs.update(msg.tabId, { active: true }).catch(() => {});
    return;
  }

  if (msg?.type === "RUN_SEARCH" && sourceTabId && Array.isArray(msg.targets)) {
    runBatchSearch(sourceTabId, msg.targets);
    return;
  }

  if (msg?.type === "RESUME_SEARCH" && sourceTabId && msg.target) {
    resumeProgramSearch(sourceTabId, msg.tabId, msg.target);
  }
});

async function runBatchSearch(sourceTabId, targets) {
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    if (i > 0) await delay(700);
    searchOneProgram(sourceTabId, target);
  }
}

async function searchOneProgram(sourceTabId, target) {
  try {
    const tab = await chrome.tabs.create({ url: target.url, active: false });
    sendQuote(sourceTabId, {
      programId: target.programId,
      tabId: tab.id,
      needsLogin: false,
      status: "Loading airline page...",
    });

    await waitForTabComplete(tab.id, 25000);
    await scrapeTab(sourceTabId, tab.id, target);
  } catch (err) {
    sendQuote(sourceTabId, {
      programId: target.programId,
      needsLogin: false,
      status: `Could not read tab (${err?.message || "blocked"})`,
    });
  }
}

async function resumeProgramSearch(sourceTabId, existingTabId, target) {
  try {
    let tab = null;
    if (existingTabId) {
      tab = await chrome.tabs.get(existingTabId).catch(() => null);
    }

    if (!tab) {
      await searchOneProgram(sourceTabId, target);
      return;
    }

    sendQuote(sourceTabId, {
      programId: target.programId,
      tabId: tab.id,
      needsLogin: false,
      status: "Resuming search...",
    });

    // For pre-filled URL airlines, reload the exact pre-filled search URL in the now-logged-in tab
    // unless it is already sitting on the target search results path.
    if (target.prefilled) {
      await chrome.tabs.update(tab.id, { url: target.url, active: false });
      await waitForTabComplete(tab.id, 25000);
    }

    await scrapeTab(sourceTabId, tab.id, target);
  } catch (err) {
    sendQuote(sourceTabId, {
      programId: target.programId,
      needsLogin: false,
      status: `Could not resume tab (${err?.message || "closed"})`,
    });
  }
}

async function scrapeTab(sourceTabId, tabId, target) {
  await chrome.scripting.executeScript({
    target: { tabId },
    func: (t) => {
      window.__PFF_TARGET = t;
    },
    args: [target],
  });

  const [{ result } = {}] = await chrome.scripting.executeScript({
    target: { tabId },
    files: ["scraper.js"],
  });

  if (result?.miles) {
    sendQuote(sourceTabId, {
      programId: target.programId,
      tabId,
      miles: result.miles,
      taxesUsd: result.taxesUsd ?? 0,
      needsLogin: false,
      status: result.note || "Found via tab (verify before transferring)",
    });
  } else {
    sendQuote(sourceTabId, {
      programId: target.programId,
      tabId,
      miles: 0,
      taxesUsd: 0,
      needsLogin: Boolean(result?.needsLogin),
      status: result?.note || "Opened tab — check results manually",
    });
  }
}

function sendQuote(sourceTabId, payload) {
  chrome.tabs.sendMessage(sourceTabId, { type: "QUOTE_RESULT", payload }).catch(() => {});
}

function waitForTabComplete(tabId, timeoutMs) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    }, timeoutMs);

    function listener(updatedId, info) {
      if (updatedId === tabId && info.status === "complete") {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }

    chrome.tabs.onUpdated.addListener(listener);
  });
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
