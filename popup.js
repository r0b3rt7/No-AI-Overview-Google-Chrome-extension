// No AI Overview — Popup Script

const options = document.querySelectorAll('.option');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');

function setActive(mode) {
  options.forEach(opt => {
    opt.classList.toggle('active', opt.dataset.mode === mode);
  });

  if (mode === 'off') {
    statusDot.classList.add('off');
    statusText.textContent = 'Extension paused';
  } else if (mode === 'block') {
    statusDot.classList.remove('off');
    statusText.textContent = 'Blocking AI Overview';
  } else if (mode === 'minimize') {
    statusDot.classList.remove('off');
    statusText.textContent = 'Minimizing AI Overview';
  }
}

// Load saved setting
chrome.storage.sync.get(['mode'], (result) => {
  const mode = result.mode || 'block';
  setActive(mode);
});

// Handle clicks
options.forEach(opt => {
  opt.addEventListener('click', () => {
    const mode = opt.dataset.mode;
    // Validate mode before storing or sending
    if (!['block', 'minimize', 'off'].includes(mode)) return;
    chrome.storage.sync.set({ mode });
    setActive(mode);

    // Tell the active tab's content script to update
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'UPDATE_MODE', mode }).catch(() => {});
      }
    });
  });
});
