// No AI Overview - Content Script (hardened)
// Runs on Google Search pages to block/minimize AI Overview

const VALID_MODES = ['block', 'minimize', 'off'];
let settings = { mode: 'block' }; // default

// Load settings from storage — validate before use
chrome.storage.sync.get(['mode'], (result) => {
  const mode = VALID_MODES.includes(result.mode) ? result.mode : 'block';
  settings.mode = mode;
  applyMode();
});

// Listen for settings changes from popup — validate sender and value
chrome.runtime.onMessage.addListener((msg, sender) => {
  // Only accept messages from this extension itself
  if (sender.id !== chrome.runtime.id) return;
  if (msg.type === 'UPDATE_MODE' && VALID_MODES.includes(msg.mode)) {
    settings.mode = msg.mode;
    applyMode();
  }
});

// Selectors that target AI Overview containers
// Google changes these periodically; we cast a wide net
const AI_SELECTORS = [
  'div[data-attrid="wa:/description"]',
  '.YzccHc',       // AI Overview wrapper
  '.M8OgIe',       // AI Overview card
  '.vE2aWb',       // generative summary
  'ai-overview',   // custom element
  '[jsname="yEVEwb"]',
  '.kno-fb-ctx',
  '.rHBqb',
  // Catch-all for the prominent SGE block
  'div[data-initq]',
  '.ygGdYd',
  '.ezO2md',
];

function findAIElements() {
  const found = [];
  for (const sel of AI_SELECTORS) {
    try {
      document.querySelectorAll(sel).forEach(el => {
        // Extra heuristic: only target if element is substantial (not tiny widgets)
        if (el.offsetHeight > 40) found.push(el);
      });
    } catch (_) {}
  }
  // De-duplicate
  return [...new Set(found)];
}

function applyMode() {
  const elements = findAIElements();
  elements.forEach(el => {
    el.removeAttribute('data-aio-hidden');
    el.removeAttribute('data-aio-collapsed');
    el.style.cssText = ''; // reset before reapplying
    const banner = el.querySelector('.aio-banner');
    if (banner) banner.remove();
  });

  if (settings.mode === 'block') {
    elements.forEach(el => {
      el.setAttribute('data-aio-hidden', 'true');
    });
  } else if (settings.mode === 'minimize') {
    elements.forEach(el => {
      el.setAttribute('data-aio-collapsed', 'true');
      injectToggleBanner(el);
    });
  }
  // mode === 'off' → do nothing (natural display)
}

function injectToggleBanner(el) {
  if (el.querySelector('.aio-banner')) return;

  // Build banner with DOM APIs only — never innerHTML with dynamic content
  const banner = document.createElement('div');
  banner.className = 'aio-banner';

  const label = document.createElement('span');
  label.className = 'aio-banner-text';
  label.textContent = '🧠 AI Overview hidden — think for yourself'; // textContent is XSS-safe

  const btn = document.createElement('button');
  btn.className = 'aio-banner-btn';
  btn.textContent = 'Show anyway';
  btn.addEventListener('click', () => {
    el.removeAttribute('data-aio-collapsed');
    banner.remove();
  });

  banner.appendChild(label);
  banner.appendChild(btn);
  el.parentNode.insertBefore(banner, el);
}

// Debounced MutationObserver — prevents thrashing on high-mutation pages
let debounceTimer = null;
const observer = new MutationObserver(() => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(applyMode, 150);
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
});

// Initial run
applyMode();
