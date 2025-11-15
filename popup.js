// Ultimate AdBlocker - Popup Script

let currentDomain = '';
let isWhitelisted = false;

// Update UI with stats
async function updateUI() {
  const response = await chrome.runtime.sendMessage({ action: 'getStats' });
  const { stats, isEnabled, whitelistedDomains } = response;

  // Update stats
  document.getElementById('totalBlocked').textContent = stats.totalBlocked.toLocaleString();
  document.getElementById('sessionBlocked').textContent = stats.sessionBlocked.toLocaleString();

  // Get current tab domain
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs[0] && tabs[0].url) {
    try {
      const url = new URL(tabs[0].url);
      currentDomain = url.hostname;
      const siteBlocked = stats.siteBlocked[currentDomain] || 0;
      document.getElementById('siteBlocked').textContent = siteBlocked.toLocaleString();

      // Check if site is whitelisted
      isWhitelisted = whitelistedDomains.includes(currentDomain);
      updateWhitelistUI();
    } catch (e) {
      // Invalid URL
      document.getElementById('siteBlocked').textContent = '0';
    }
  }

  // Update toggle button
  const toggleBtn = document.getElementById('toggleBtn');
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');

  if (isEnabled) {
    toggleBtn.classList.remove('disabled');
    statusIndicator.classList.remove('disabled');
    statusText.textContent = 'AdBlocker is Enabled';
  } else {
    toggleBtn.classList.add('disabled');
    statusIndicator.classList.add('disabled');
    statusText.textContent = 'AdBlocker is Disabled';
  }
}

// Update whitelist UI
function updateWhitelistUI() {
  const whitelistBtn = document.getElementById('whitelistBtn');
  const whitelistStatus = document.getElementById('whitelistStatus');

  if (isWhitelisted) {
    whitelistBtn.textContent = 'Enable for this site';
    whitelistBtn.classList.add('whitelisted');
    whitelistStatus.textContent = 'Disabled';
  } else {
    whitelistBtn.textContent = 'Disable for this site';
    whitelistBtn.classList.remove('whitelisted');
    whitelistStatus.textContent = 'Protected';
  }
}

// Toggle AdBlocker on/off
document.getElementById('toggleBtn').addEventListener('click', async () => {
  const response = await chrome.runtime.sendMessage({ action: 'toggleEnabled' });
  await updateUI();

  // Reload current tab to apply changes
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]) {
    chrome.tabs.reload(tabs[0].id);
  }
});

// Toggle whitelist for current site
document.getElementById('whitelistBtn').addEventListener('click', async () => {
  if (!currentDomain) return;

  const response = await chrome.runtime.sendMessage({
    action: 'toggleWhitelist',
    domain: currentDomain
  });

  isWhitelisted = response.whitelisted;
  updateWhitelistUI();

  // Reload current tab to apply changes
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]) {
    chrome.tabs.reload(tabs[0].id);
  }
});

// Reset stats
document.getElementById('resetBtn').addEventListener('click', async () => {
  if (confirm('Are you sure you want to reset all statistics?')) {
    await chrome.runtime.sendMessage({ action: 'resetStats' });
    await updateUI();
  }
});

// Open options page
document.getElementById('optionsBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

document.getElementById('footerOptionsLink').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

// Initialize UI
updateUI();

// Update UI every 2 seconds
setInterval(updateUI, 2000);
