"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/health", label: "Today’s Ops Risks" },
  { href: "/calls", label: "Review Queue" },
  { href: "/crm-ledger", label: "CRM Delivery Ledger" },
  { href: "/locations", label: "Location Setup Matrix" },
  { href: "/regression-tests", label: "Retest Lab" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#f4efe6]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-[#443e38] bg-[#292521] text-[#fffcf7] lg:flex lg:flex-col">
        <div className="border-b border-white/10 px-5 py-5">
          <Link href="/" className="block">
            <p className="text-sm font-semibold tracking-wide text-[#fffcf7]">
              NaiL Ops Reliability Desk
            </p>
            <p className="mt-1.5 max-w-48 text-xs leading-5 text-[#bdb2a7]">
              Voice agent QA, CRM delivery, and incident review.
            </p>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href === "/calls" && pathname.startsWith("/calls/"));

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "block rounded-md px-3 py-2.5 text-sm font-medium",
                  isActive
                    ? "bg-[#ede4d6] text-[#292521]"
                    : "text-[#d8ccbd] hover:bg-white/8 hover:text-[#fffcf7]",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 px-5 py-4 text-xs leading-5 text-[#bdb2a7]">
          Signed Retell events + synthetic operations data
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 border-b border-[#d8ccbd] bg-[#fffcf7]/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/" className="text-sm font-semibold text-[#292521]">
            NaiL Ops Reliability Desk
          </Link>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Primary">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href === "/calls" && pathname.startsWith("/calls/"));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "shrink-0 rounded-md px-3 py-2 text-xs font-medium",
                    isActive
                      ? "bg-[#292521] text-[#fffcf7]"
                      : "border border-[#d8ccbd] bg-[#f4efe6] text-[#554d46]",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
