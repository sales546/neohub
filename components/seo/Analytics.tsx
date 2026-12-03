'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
    __neoAnalyticsLoaded?: boolean;
  }
}

const INTERACTION_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

export default function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

  useEffect(() => {
    if ((!gaId && !clarityId) || window.__neoAnalyticsLoaded) return;

    const loadThirdPartyAnalytics = () => {
      if (window.__neoAnalyticsLoaded) return;
      window.__neoAnalyticsLoaded = true;

      for (const evt of INTERACTION_EVENTS) {
        window.removeEventListener(evt, loadThirdPartyAnalytics, true);
      }

      // Load third-party analytics on first interaction so initial load stays cookieless.
      if (gaId && !document.getElementById('neo-ga-script')) {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function gtag(...args: unknown[]) {
          window.dataLayer?.push(args);
        };
        window.gtag('consent', 'default', {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'granted',
        });
        window.gtag('js', new Date());
        window.gtag('config', gaId, {
          page_path: window.location.pathname,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });

        const gaScript = document.createElement('script');
        gaScript.id = 'neo-ga-script';
        gaScript.async = true;
        gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        document.head.appendChild(gaScript);
      }

      if (clarityId && !document.getElementById('neo-clarity-script')) {
        window.clarity =
          window.clarity ||
          function clarityQueue(...args: unknown[]) {
            (window.clarity!.q = window.clarity!.q || []).push(args);
          };

        const clarityScript = document.createElement('script');
        clarityScript.id = 'neo-clarity-script';
        clarityScript.async = true;
        clarityScript.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
        document.head.appendChild(clarityScript);
      }
    };

    for (const evt of INTERACTION_EVENTS) {
      window.addEventListener(evt, loadThirdPartyAnalytics, {
        capture: true,
        passive: true,
        once: true,
      });
    }

    return () => {
      for (const evt of INTERACTION_EVENTS) {
        window.removeEventListener(evt, loadThirdPartyAnalytics, true);
      }
    };
  }, [gaId, clarityId]);

  return null;
}
