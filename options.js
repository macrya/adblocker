// Ultimate AdBlocker - Options Script

let settings = {};
let whitelistedDomains = [];

// Load settings
async function loadSettings() {
  const data = await chrome.storage.local.get(['settings', 'blockStats', 'whitelistedDomains']);

  settings = data.settings || {
    blockAds: true,
    blockTrackers: true,
    blockSocial: true,
    blockAnnoyances: true,
    enableCosmeticFiltering: true
  };

  whitelistedDomains = data.whitelistedDomains || [];

  // Update UI
  document.getElementById('blockAds').checked = settings.blockAds !== false;
  document.getElementById('blockTrackers').checked = settings.blockTrackers !== false;
  document.getElementById('blockSocial').checked = settings.blockSocial !== false;
  document.getElementById('blockAnnoyances').checked = settings.blockAnnoyances !== false;
  document.getElementById('enableCosmeticFiltering').checked = settings.enableCosmeticFiltering !== false;

  // Update stats
  if (data.blockStats) {
    document.getElementById('totalBlocked').textContent = data.blockStats.totalBlocked.toLocaleString();
    document.getElementById('sessionBlocked').textContent = data.blockStats.sessionBlocked.toLocaleString();
  }

  // Update whitelist
  updateWhitelistUI();
}

// Update whitelist UI
function updateWhitelistUI() {
  const container = document.getElementById('whitelistContainer');

  if (whitelistedDomains.length === 0) {
    container.innerHTML = '<div class="empty-state">No whitelisted sites</div>';
    return;
  }

  const listHTML = `
    <div class="whitelist-list">
      ${whitelistedDomains.map((domain, index) => `
        <div class="whitelist-item">
          <span>${domain}</span>
          <button class="remove-btn" data-index="${index}">Remove</button>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = listHTML;

  // Add event listeners to remove buttons
  container.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const index = parseInt(e.target.dataset.index);
      whitelistedDomains.splice(index, 1);
      await chrome.storage.local.set({ whitelistedDomains });
      updateWhitelistUI();
    });
  });
}

// Save settings
async function saveSettings() {
  settings = {
    blockAds: document.getElementById('blockAds').checked,
    blockTrackers: document.getElementById('blockTrackers').checked,
    blockSocial: document.getElementById('blockSocial').checked,
    blockAnnoyances: document.getElementById('blockAnnoyances').checked,
    enableCosmeticFiltering: document.getElementById('enableCosmeticFiltering').checked
  };

  await chrome.storage.local.set({ settings });

  // Notify background script to update rules
  chrome.runtime.sendMessage({ action: 'updateSettings' });

  // Show success message
  const saveBtn = document.getElementById('saveBtn');
  const originalText = saveBtn.textContent;
  saveBtn.textContent = 'Settings Saved!';
  saveBtn.style.background = '#4caf50';

  setTimeout(() => {
    saveBtn.textContent = originalText;
    saveBtn.style.background = '';
  }, 2000);
}

// Reset stats
async function resetStats() {
  if (confirm('Are you sure you want to reset all statistics?')) {
    await chrome.runtime.sendMessage({ action: 'resetStats' });
    document.getElementById('totalBlocked').textContent = '0';
    document.getElementById('sessionBlocked').textContent = '0';
  }
}

// Export settings
function exportSettings() {
  const exportData = {
    settings,
    whitelistedDomains,
    exportDate: new Date().toISOString()
  };

  const dataStr = JSON.stringify(exportData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'ultimate-adblocker-settings.json';
  link.click();

  URL.revokeObjectURL(url);
}

// Event listeners
document.getElementById('saveBtn').addEventListener('click', saveSettings);
document.getElementById('resetStatsBtn').addEventListener('click', resetStats);
document.getElementById('exportBtn').addEventListener('click', exportSettings);

// Auto-save on toggle changes
['blockAds', 'blockTrackers', 'blockSocial', 'blockAnnoyances', 'enableCosmeticFiltering'].forEach(id => {
  document.getElementById(id).addEventListener('change', saveSettings);
});

// Initialize
loadSettings();
