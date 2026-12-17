"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  "top",
  "about",
  "experience",
  "projects",
  "writing",
  "contact",
];
const STORAGE_KEY = "analytics-consent";

type Consent = "granted" | "denied";
type ClarityApi = ((...args: unknown[]) => void) & { q?: unknown[] };
type ClarityWindow = Window & { clarity?: ClarityApi };

const clarity = (...args: unknown[]) =>
  (window as ClarityWindow).clarity?.(...args);

const sendConsent = (value: Consent) =>
  clarity("consentv2", { ad_Storage: "denied", analytics_Storage: value });

export function Clarity() {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    const id = process.env.NEXT_PUBLIC_CLARITY_ID;
    if (!id) return;

    // Queue calls until the Clarity script has loaded.
    const w = window as ClarityWindow;
    if (!w.clarity) {
      const queue: ClarityApi = (...args) => {
        (queue.q = queue.q || []).push(args);
      };
      w.clarity = queue;
    }

    if (!document.getElementById("ms-clarity")) {
      const script = document.createElement("script");
      script.id = "ms-clarity";
      script.async = true;
      script.src = `https://www.clarity.ms/tag/${id}`;
      document.head.appendChild(script);
    }

    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {}
    if (saved === "granted" || saved === "denied") sendConsent(saved);
    else setAsk(true);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          clarity("event", `view_${entry.target.id}`);
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    SECTIONS.forEach((section) => {
      const node = document.getElementById(section);
      if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, []);

  if (!ask) return null;

  const choose = (value: Consent) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {}
    sendConsent(value);
    setAsk(false);
  };

  return (
    <section
      aria-label="Cookie consent"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4 text-sm"
    >
      <p>This site uses cookies for analytics.</p>
      <div className="flex gap-4">
        <button type="button" className="underline" onClick={() => choose("denied")}>
          Decline
        </button>
        <button type="button" className="underline" onClick={() => choose("granted")}>
          Accept
        </button>
      </div>
    </section>
  );
}
