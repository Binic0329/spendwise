"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "./logout-button";
import { SelectionIndicator } from "./selection-indicator";

const navigation = [
  { href: "/", label: "홈" },
  { href: "/transactions/new", label: "거래 입력" },
  { href: "/transactions", label: "월별 내역" },
  { href: "/transactions/trends", label: "수입·지출 추이" },
] as const;

export function AppNavigation({ appName, signedIn }: { appName: string; signedIn: boolean }) {
  const pathname = usePathname();
  const active = navigation.find(item => item.href === pathname)?.href ?? "/transactions";

  return (
    <header className="app-header">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        본문으로 건너뛰기
      </a>
      <div className="app-container flex flex-col items-start gap-2 py-3 sm:min-h-17 sm:flex-row sm:items-center sm:gap-8">
        <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center gap-2.5 rounded-lg text-lg font-bold tracking-tight text-primary">
          <span aria-hidden="true" className="flex size-7 items-end justify-center gap-0.5 rounded-lg bg-primary pb-1.5">
            <span className="h-2 w-0.75 rounded-xs bg-white/70" />
            <span className="h-3 w-0.75 rounded-xs bg-white/85" />
            <span className="h-4 w-0.75 rounded-xs bg-white" />
          </span>
          {appName}
        </Link>
        {signedIn && <nav aria-label="주 메뉴" className="motion-nav flex w-full flex-wrap items-center gap-1 sm:w-auto">
          <SelectionIndicator selected={active} />
          {navigation.map(({ href, label }) => (
            <Link key={href} href={href} prefetch={false} aria-current={active === href ? "page" : undefined} className="app-nav-link">
              {label}
            </Link>
          ))}
        </nav>}
        {signedIn && <div className="sm:ml-auto"><LogoutButton /></div>}
      </div>
    </header>
  );
}
