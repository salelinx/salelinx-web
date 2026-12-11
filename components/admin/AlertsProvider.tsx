"use client";

// How many checks on /admin/alerts need attention, for the warning triangle on
// the Alerts nav entry (sidebar, the phone More sheet and the More button).
//
// Read in the browser from /admin/alerts/count rather than passed down by the
// admin layout, for the same reason as NeedsReplyProvider: the layout stays
// mounted across soft navigations, so a count it rendered would stay frozen.
// Re-checks on every navigation and whenever the window regains focus. No
// polling. The checks themselves are cached on the server (15 minutes for the
// store's version), so this is cheap.

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { WarningTriangle } from "@/components/admin/WarningTriangle";

const AlertsContext = createContext(0);

export function useAlertCount(): number {
  return useContext(AlertsContext);
}

export function AlertsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const refresh = () =>
      fetch("/admin/alerts/count", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((body: { count?: unknown } | null) => {
          // A failed read keeps the last known answer: it should neither raise
          // a false alarm nor clear a real one.
          if (typeof body?.count === "number") setCount(body.count);
        })
        .catch(() => {});
    void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [pathname]);

  return (
    <AlertsContext.Provider value={count}>{children}</AlertsContext.Provider>
  );
}

export function AlertsTriangle({
  count,
  className,
}: {
  count: number;
  className: string;
}) {
  return (
    <WarningTriangle
      className={className}
      title={count === 1 ? "1 alert" : `${count} alerts`}
    />
  );
}
