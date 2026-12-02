"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export type NavItem = { id: string; label: string; children?: { id: string; label: string }[] };

/** Left-hand section list that highlights the section currently in view. */
export function GuideNav({ items }: { items: NavItem[] }) {
  const ids = items.flatMap((item) => [item.id, ...(item.children ?? []).map((c) => c.id)]);
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    const onScroll = () => {
      // The last heading above the top third of the viewport is the current one.
      const line = window.innerHeight / 3;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // ids is derived from static props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const link = (id: string, label: string, sub = false) => (
    <a
      href={`#${id}`}
      aria-current={active === id ? "true" : undefined}
      className={cn(
        "block border-l-2 py-1 transition-colors hover:text-[var(--hc-ink)]",
        sub ? "pl-6 text-[13px]" : "pl-3",
        active === id
          ? "border-[var(--hc-accent)] font-medium text-[var(--hc-ink)]"
          : "border-transparent text-[var(--hc-muted)]"
      )}
    >
      {label}
    </a>
  );

  return (
    <nav aria-label="Guide sections" className="text-sm">
      <p className="mb-3 pl-3 text-[11px] font-semibold tracking-[0.14em] text-[var(--hc-faint)] uppercase">
        On this page
      </p>
      <ul className="border-l border-[var(--hc-rule)]">
        {items.map((item) => (
          <li key={item.id} className="-ml-px">
            {link(item.id, item.label)}
            {item.children?.map((child) => (
              <div key={child.id}>{link(child.id, child.label, true)}</div>
            ))}
          </li>
        ))}
      </ul>
    </nav>
  );
}
