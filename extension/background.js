// Opens airline award search tabs in the user's own browser session and reads lowest quotes.

chrome.runtime.onMessage.addListener((msg, sender) => {
  const sourceTabId = sender.tab?.id;

  if (msg?.type === "FOCUS_TAB" && msg.tabId) {
    chrome.tabs.update(msg.tabId, { active: true }).catch(() => {});
    return;
  }

  if (msg?.type === "RUN_SEARCH" && sourceTabId && Array.isArray(msg.targets)) {
    runBatchSearch(sourceTabId, msg.targets);
  }
});

async function runBatchSearch(sourceTabId, targets) {
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    // Stagger tab creation slightly to avoid overwhelming the browser or triggering instant burst blocks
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
      status: "Loading airline page...",
    });

    await waitForTabComplete(tab.id, 25000);

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (t) => {
        window.__PFF_TARGET = t;
      },
      args: [target],
    });

    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["scraper.js"],
    });

    if (result?.miles) {
      sendQuote(sourceTabId, {
        programId: target.programId,
        tabId: tab.id,
        miles: result.miles,
        taxesUsd: result.taxesUsd ?? 0,
        status: result.note || "Found via tab (verify before transferring)",
      });
    } else {
      sendQuote(sourceTabId, {
        programId: target.programId,
        tabId: tab.id,
        status: result?.note || "Opened tab — log in or check results manually",
      });
    }
  } catch (err) {
    sendQuote(sourceTabId, {
      programId: target.programId,
      status: `Could not read tab (${err?.message || "blocked"})`,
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
