// Ultimate AdBlocker - Background Service Worker

let blockStats = {
  totalBlocked: 0,
  sessionBlocked: 0,
  siteBlocked: {}
};

let isEnabled = true;
let whitelistedDomains = [];

// Initialize extension
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Ultimate AdBlocker installed');

  // Load saved settings
  const data = await chrome.storage.local.get(['blockStats', 'isEnabled', 'whitelistedDomains']);
  if (data.blockStats) blockStats = data.blockStats;
  if (data.isEnabled !== undefined) isEnabled = data.isEnabled;
  if (data.whitelistedDomains) whitelistedDomains = data.whitelistedDomains;

  // Set default settings
  if (details.reason === 'install') {
    await chrome.storage.local.set({
      isEnabled: true,
      blockStats: blockStats,
      whitelistedDomains: [],
      settings: {
        blockAds: true,
        blockTrackers: true,
        blockSocial: true,
        blockAnnoyances: true,
        enableCosmeticFiltering: true
      }
    });
  }

  updateDynamicRules();
});

// Listen for blocked requests
chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((details) => {
  blockStats.totalBlocked++;
  blockStats.sessionBlocked++;

  const url = new URL(details.request.url);
  const domain = url.hostname;

  if (!blockStats.siteBlocked[domain]) {
    blockStats.siteBlocked[domain] = 0;
  }
  blockStats.siteBlocked[domain]++;

  chrome.storage.local.set({ blockStats });
});

// Update badge with blocked count
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  updateBadge(activeInfo.tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    updateBadge(tabId);
  }
});

async function updateBadge(tabId) {
  if (!isEnabled) {
    chrome.action.setBadgeText({ text: 'OFF', tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#999', tabId });
    return;
  }

  const tab = await chrome.tabs.get(tabId);
  if (!tab.url) return;

  try {
    const url = new URL(tab.url);
    const domain = url.hostname;
    const blockedCount = blockStats.siteBlocked[domain] || 0;

    chrome.action.setBadgeText({
      text: blockedCount > 0 ? blockedCount.toString() : '',
      tabId
    });
    chrome.action.setBadgeBackgroundColor({ color: '#d32f2f', tabId });
  } catch (e) {
    // Invalid URL
  }
}

// Handle messages from popup/content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getStats') {
    sendResponse({ stats: blockStats, isEnabled, whitelistedDomains });
  } else if (request.action === 'toggleEnabled') {
    isEnabled = !isEnabled;
    chrome.storage.local.set({ isEnabled });
    updateDynamicRules();
    sendResponse({ isEnabled });
  } else if (request.action === 'resetStats') {
    blockStats = { totalBlocked: 0, sessionBlocked: 0, siteBlocked: {} };
    chrome.storage.local.set({ blockStats });
    sendResponse({ success: true });
  } else if (request.action === 'toggleWhitelist') {
    const domain = request.domain;
    const index = whitelistedDomains.indexOf(domain);

    if (index > -1) {
      whitelistedDomains.splice(index, 1);
    } else {
      whitelistedDomains.push(domain);
    }

    chrome.storage.local.set({ whitelistedDomains });
    updateDynamicRules();
    sendResponse({ whitelisted: index === -1, whitelistedDomains });
  } else if (request.action === 'elementHidden') {
    blockStats.totalBlocked++;
    blockStats.sessionBlocked++;
    chrome.storage.local.set({ blockStats });
  }

  return true;
});

// Update dynamic rules based on settings
async function updateDynamicRules() {
  const data = await chrome.storage.local.get(['settings', 'isEnabled', 'whitelistedDomains']);
  const settings = data.settings || {};
  const enabled = data.isEnabled !== false;
  const whitelist = data.whitelistedDomains || [];

  // Enable/disable rulesets
  const enabledRulesets = [];
  const disabledRulesets = [];

  if (enabled && settings.blockAds !== false) {
    enabledRulesets.push('ruleset_1');
  } else {
    disabledRulesets.push('ruleset_1');
  }

  if (enabled && settings.blockTrackers !== false) {
    enabledRulesets.push('ruleset_2');
  } else {
    disabledRulesets.push('ruleset_2');
  }

  if (enabled && settings.blockSocial !== false) {
    enabledRulesets.push('ruleset_3');
  } else {
    disabledRulesets.push('ruleset_3');
  }

  if (enabled && settings.blockAnnoyances !== false) {
    enabledRulesets.push('ruleset_4');
  } else {
    disabledRulesets.push('ruleset_4');
  }

  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: enabledRulesets,
    disableRulesetIds: disabledRulesets
  });

  // Add whitelist rules
  if (whitelist.length > 0) {
    const whitelistRules = whitelist.map((domain, index) => ({
      id: 100000 + index,
      priority: 10000,
      action: { type: 'allow' },
      condition: {
        initiatorDomains: [domain],
        resourceTypes: ['main_frame', 'sub_frame', 'script', 'image', 'stylesheet', 'xmlhttprequest']
      }
    }));

    // Remove old whitelist rules
    const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
    const idsToRemove = existingRules
      .filter(rule => rule.id >= 100000)
      .map(rule => rule.id);

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: idsToRemove,
      addRules: whitelistRules
    });
  }
}

// Periodic stats save
setInterval(() => {
  chrome.storage.local.set({ blockStats });
}, 30000); // Save every 30 seconds

console.log('Ultimate AdBlocker background script loaded');
