"use client";

import { useEffect } from "react";

const TRACK_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-click-track";

export default function AmazonClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (typeof e.button === "number" && e.button !== 0 && e.button !== 1) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.href || anchor.getAttribute("href") || "";
      if (!/^https?:\/\/(?:[^/]+\.)?(?:amazon\.[a-z.]+|amzn\.to)\//i.test(href)) return;
      try {
        let vid = "anon";
        try {
          vid = window.localStorage.getItem("cl_amz_vid") || "";
          if (!vid) {
            vid = "az-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
            window.localStorage.setItem("cl_amz_vid", vid);
          }
        } catch {
          // ignore storage errors
        }
        const parts = window.location.pathname.split("/").filter(Boolean);
        const payload = JSON.stringify({
          domain: window.location.hostname.replace(/^www\./i, "").toLowerCase(),
          page_url: window.location.href,
          target_url: href,
          article_slug: parts[parts.length - 1] || "home",
          article_title: document.title || null,
          visitor_id: vid,
          source: "global-amazon-link",
        });
        if (typeof navigator.sendBeacon === "function") {
          const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
          if (navigator.sendBeacon(TRACK_ENDPOINT, blob)) return;
        }
        fetch(TRACK_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: payload,
          keepalive: true,
          mode: "no-cors",
        }).catch(() => {});
      } catch {
        // never interrupt navigation
      }
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);

  return null;
}
