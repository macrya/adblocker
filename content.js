// Ultimate AdBlocker - Content Script for Cosmetic Filtering

(function() {
  'use strict';

  // Common ad selectors to hide
  const adSelectors = [
    // Generic ad containers
    '.ad', '.ads', '.advert', '.advertisement', '.advertising',
    '[class*="advertisement"]', '[id*="advertisement"]',
    '[class*="ad-container"]', '[id*="ad-container"]',
    '[class*="ad_container"]', '[id*="ad_container"]',
    '.ad-banner', '.ad-slot', '.ad-wrapper', '.ad-content',
    '.banner-ad', '.banner_ad', '.sponsored-content',
    '[class*="sponsored"]', '[id*="sponsored"]',

    // Specific ad networks
    '#google_ads_iframe', '.google-ad', '.google_ad',
    '[id*="google_ads"]', '[class*="google_ads"]',
    '.adsbygoogle', 'ins.adsbygoogle',

    // Video ads
    '.video-ads', '.preroll-ads', '.video-advertisement',
    '[class*="video-ad"]', '[id*="video-ad"]',

    // Sidebar/Footer ads
    '.sidebar-ad', '.footer-ad', '.header-ad',
    '[class*="sidebar-ad"]', '[class*="footer-ad"]',

    // Pop-ups and overlays
    '.popup-ad', '.modal-ad', '.overlay-ad',
    '[class*="popup"]', '[class*="modal-ad"]',
    '.cookie-notice', '.cookie-banner', '.cookie-consent',
    '[class*="cookie-notice"]', '[id*="cookie-notice"]',
    '[class*="cookie-banner"]', '[id*="cookie-banner"]',
    '[class*="cookie-consent"]', '[id*="cookie-consent"]',

    // Social widgets
    '.social-share', '.share-buttons', '.social-buttons',
    '[class*="social-share"]', '[class*="share-button"]',

    // Newsletter popups
    '.newsletter-popup', '.newsletter-modal', '.email-signup',
    '[class*="newsletter-popup"]', '[class*="newsletter-modal"]',

    // Tracking pixels
    'img[width="1"][height="1"]',
    'img[style*="width: 1px"]',
    'img[style*="height: 1px"]',

    // Taboola/Outbrain
    '[class*="taboola"]', '[id*="taboola"]',
    '[class*="outbrain"]', '[id*="outbrain"]',
    '.related-articles-ad', '.recommended-content-ad',

    // Additional common patterns
    '[data-ad]', '[data-advertisement]',
    '[data-ad-slot]', '[data-ad-unit]',
    'iframe[src*="doubleclick"]',
    'iframe[src*="googlesyndication"]',
    'iframe[src*="/ads/"]',
    'iframe[id*="google_ads"]'
  ];

  let elementsHidden = 0;

  // Hide elements matching ad selectors
  function hideAdElements() {
    const combinedSelector = adSelectors.join(', ');

    try {
      const elements = document.querySelectorAll(combinedSelector);
      elements.forEach(element => {
        if (element.style.display !== 'none') {
          element.style.setProperty('display', 'none', 'important');
          element.style.setProperty('visibility', 'hidden', 'important');
          element.style.setProperty('opacity', '0', 'important');
          element.style.setProperty('height', '0', 'important');
          element.style.setProperty('width', '0', 'important');
          element.setAttribute('data-adblocked', 'true');
          elementsHidden++;
        }
      });

      if (elementsHidden > 0) {
        // Notify background script
        chrome.runtime.sendMessage({
          action: 'elementHidden'
        });
      }
    } catch (e) {
      console.error('AdBlocker: Error hiding elements', e);
    }
  }

  // Remove elements that are likely ads based on size and position
  function removeAdFrames() {
    try {
      const iframes = document.querySelectorAll('iframe');
      iframes.forEach(iframe => {
        const src = iframe.src || '';
        const id = iframe.id || '';
        const className = iframe.className || '';

        // Check if iframe is likely an ad
        if (
          src.includes('doubleclick') ||
          src.includes('googlesyndication') ||
          src.includes('advertising') ||
          src.includes('/ads/') ||
          id.includes('ad') ||
          className.includes('ad')
        ) {
          iframe.style.setProperty('display', 'none', 'important');
          iframe.setAttribute('data-adblocked', 'true');
          elementsHidden++;
        }
      });
    } catch (e) {
      console.error('AdBlocker: Error removing ad frames', e);
    }
  }

  // Block inline scripts that create ads
  function blockAdScripts() {
    try {
      const scripts = document.querySelectorAll('script');
      scripts.forEach(script => {
        const content = script.textContent || '';
        if (
          content.includes('googletag') ||
          content.includes('adsbygoogle') ||
          content.includes('google_ad_client') ||
          content.includes('showAd')
        ) {
          script.type = 'text/blocked-by-adblocker';
          script.remove();
        }
      });
    } catch (e) {
      console.error('AdBlocker: Error blocking ad scripts', e);
    }
  }

  // Clean up empty containers left by removed ads
  function cleanEmptyContainers() {
    try {
      const containers = document.querySelectorAll('div, aside, section');
      containers.forEach(container => {
        if (container.children.length === 0 && container.textContent.trim() === '') {
          const className = container.className || '';
          const id = container.id || '';

          if (
            className.includes('ad') ||
            id.includes('ad') ||
            className.includes('banner') ||
            id.includes('banner')
          ) {
            container.style.setProperty('display', 'none', 'important');
          }
        }
      });
    } catch (e) {
      console.error('AdBlocker: Error cleaning empty containers', e);
    }
  }

  // Observe DOM changes and hide new ad elements
  const observer = new MutationObserver((mutations) => {
    let shouldCheck = false;

    mutations.forEach(mutation => {
      if (mutation.addedNodes.length > 0) {
        shouldCheck = true;
      }
    });

    if (shouldCheck) {
      hideAdElements();
      removeAdFrames();
    }
  });

  // Initialize ad blocking
  function init() {
    // Initial blocking
    hideAdElements();
    removeAdFrames();
    blockAdScripts();

    // Delayed blocking for dynamically loaded content
    setTimeout(() => {
      hideAdElements();
      removeAdFrames();
      cleanEmptyContainers();
    }, 1000);

    setTimeout(() => {
      hideAdElements();
      removeAdFrames();
      cleanEmptyContainers();
    }, 3000);

    // Start observing for new elements
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    console.log('Ultimate AdBlocker: Content script loaded');
  }

  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Block beforeunload popups (often used for ads)
  window.addEventListener('beforeunload', (e) => {
    delete e.returnValue;
  }, true);

  // Block notification permission requests (often used for ad notifications)
  if (Notification && Notification.requestPermission) {
    const originalRequestPermission = Notification.requestPermission;
    Notification.requestPermission = function() {
      return Promise.resolve('denied');
    };
  }

})();
