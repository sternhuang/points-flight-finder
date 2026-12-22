// Connects the Points Flights web page to the extension's background service worker.

function announceReady() {
  window.postMessage({ type: "PFF_EXT_READY" }, "*");
}

window.addEventListener("message", (event) => {
  if (event.source !== window || !event.data?.type) return;

  if (event.data.type === "PFF_PING_EXT") {
    announceReady();
    return;
  }

  if (event.data.type === "PFF_RUN_SEARCH") {
    chrome.runtime.sendMessage({
      type: "RUN_SEARCH",
      targets: event.data.targets || [],
    });
  }

  if (event.data.type === "PFF_RESUME_SEARCH" && event.data.target) {
    chrome.runtime.sendMessage({
      type: "RESUME_SEARCH",
      tabId: event.data.tabId || null,
      target: event.data.target,
    });
  }

  if (event.data.type === "PFF_FOCUS_TAB" && event.data.tabId) {
    chrome.runtime.sendMessage({
      type: "FOCUS_TAB",
      tabId: event.data.tabId,
    });
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "QUOTE_RESULT") {
    window.postMessage({ type: "PFF_QUOTE_RESULT", ...msg.payload }, "*");
  }
});

announceReady();
