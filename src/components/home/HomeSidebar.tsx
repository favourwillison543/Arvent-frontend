"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Aperture,
  ChartColumn,
  Compass,
  House,
  LogIn,
  Plus,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";

type NavItem = { href: string; label: string; icon: LucideIcon };

const items: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/discover", label: "Explore", icon: Compass },
  // Moments live on the home page, next to the events they belong to.
  { href: "/moments/mine", label: "Moments", icon: Aperture },
  { href: "/analytics", label: "Cross-event Analytics", icon: ChartColumn },
  { href: "/create", label: "Create event", icon: Plus },
];

const BRAND = [
  { src: "/brand/arvent-mark.svg", mark: true, dark: false },
  { src: "/brand/arvent-mark-white.svg", mark: true, dark: true },
  { src: "/brand/arvent-wordmark.svg", mark: false, dark: false },
  { src: "/brand/arvent-wordmark-white.svg", mark: false, dark: true },
];

/**
 * The app rail (desktop) and tab bar (phone). Five places to go, then the
 * account: archived events, payouts and the rest live in the account's
 * Settings, so the rail stays short.
 */
export default function HomeSidebar() {
  const [expanded, setExpanded] = useState(false);
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading } = useAuth();

  const initial = user?.name?.trim().slice(0, 1).toUpperCase() || "A";

  return (
    <>
      <aside
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        className={`organizer-sidebar sticky top-0 z-40 hidden h-dvh shrink-0 flex-col items-stretch overflow-hidden border-r border-border bg-dashboard/45 p-2 pt-5 backdrop-blur-xl transition-[width] duration-200 ease-out lg:flex dark:bg-white/[0.04] ${
          expanded ? "w-60" : "w-16"
        }`}
      >
        <Link
          href="/home"
          aria-label="Arvent home"
          className={`relative mb-10 flex h-8 shrink-0 items-center ${expanded ? "justify-start px-2" : "justify-center"}`}
        >
          {/* Baked-in SVG ink: CSS picks the cut readable on each appearance. */}
          {BRAND.map((b) => (
            <Image
              key={b.src}
              src={b.src}
              alt=""
              aria-hidden="true"
              width={b.mark ? 32 : 176}
              height={b.mark ? 32 : 28}
              unoptimized
              className={[
                b.dark ? "hidden dark:block" : "dark:hidden",
                "object-contain transition-all duration-150",
                b.mark
                  ? `h-8 w-8 shrink-0 ${expanded ? "opacity-0" : "opacity-100"}`
                  : `absolute h-7 w-44 max-w-none object-left ${
                      expanded
                        ? "left-2 opacity-100"
                        : "left-1/2 -translate-x-1/2 opacity-0"
                    }`,
              ].join(" ")}
            />
          ))}
        </Link>

        <nav
          className="flex flex-1 flex-col items-stretch gap-3"
          aria-label="App"
        >
          {items.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              pathname={pathname}
              expanded={expanded}
              desktopRail
            />
          ))}
        </nav>

        <div className="mt-auto border-t border-border pt-4">
          {isAuthenticated ? (
            <AccountLink
              name={user?.name}
              initial={initial}
              active={
                pathname.startsWith("/settings") ||
                pathname.startsWith("/archived")
              }
              expanded={expanded}
            />
          ) : isLoading ? (
            <div
              aria-hidden="true"
              className="mx-auto size-9 animate-pulse rounded-full bg-muted"
            />
          ) : (
            <div className="grid gap-2">
              <NavLink
                item={{ href: "/login", label: "Log in", icon: LogIn }}
                pathname={pathname}
                expanded={expanded}
                desktopRail
              />
              <NavLink
                item={{
                  href: "/register",
                  label: "Create account",
                  icon: Plus,
                }}
                pathname={pathname}
                expanded={expanded}
                desktopRail
              />
            </div>
          )}
        </div>
      </aside>

      <nav
        className="organizer-bottom-nav fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-border bg-dashboard/45 px-2 py-2 backdrop-blur-xl lg:hidden dark:bg-white/[0.04]"
        aria-label="App"
      >
        {items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            expanded
          />
        ))}
        {isAuthenticated ? (
          <Link
            href="/settings"
            aria-label="Account"
            aria-current={pathname.startsWith("/settings") ? "page" : undefined}
            className="grid size-11 shrink-0 place-items-center rounded-panel"
          >
            <span className="grid size-8 place-items-center rounded-full bg-foreground text-sm font-bold text-background">
              {initial}
            </span>
          </Link>
        ) : (
          <NavLink
            item={{ href: "/login", label: "Log in", icon: LogIn }}
            pathname={pathname}
            expanded
          />
        )}
      </nav>
    </>
  );
}

function AccountLink({
  name,
  initial,
  active,
  expanded,
}: {
  name?: string;
  initial: string;
  active: boolean;
  expanded: boolean;
}) {
  return (
    <Link
      href="/settings"
      aria-label={`Account: ${name || "Your account"}`}
      aria-current={active ? "page" : undefined}
      className={`flex h-12 min-w-0 items-center rounded-field transition hover:bg-muted ${
        active ? "bg-muted" : ""
      } ${expanded ? "justify-start gap-3 px-2" : "justify-center"}`}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-sm font-bold text-background">
        {initial}
      </span>
      <span
        className={`min-w-0 overflow-hidden whitespace-nowrap transition-opacity duration-150 ${
          expanded ? "opacity-100" : "w-0 opacity-0"
        }`}
      >
        <span className="block text-xs text-muted-foreground">Account</span>
        <span className="block truncate text-sm font-semibold">
          {name || "Your account"}
        </span>
      </span>
    </Link>
  );
}

function NavLink({
  item,
  pathname,
  expanded = false,
  desktopRail = false,
}: {
  item: NavItem;
  pathname: string;
  expanded?: boolean;
  desktopRail?: boolean;
}) {
  const on =
    item.href === "/moments/mine"
      ? pathname === "/moments/mine" || /^\/moments\/[^/]+\/edit$/.test(pathname)
      : item.href === "/home"
        ? pathname === "/home"
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-label={item.label}
      aria-current={on ? "page" : undefined}
      className={[
        desktopRail
          ? `flex h-12 w-full shrink-0 items-center rounded-field transition ${expanded ? "justify-start gap-3 px-2" : "justify-center"}`
          : "flex size-11 shrink-0 items-center justify-center rounded-panel transition",
        on
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      ].join(" ")}
    >
      <Icon aria-hidden className="size-6 shrink-0" strokeWidth={1.8} />
      {desktopRail && (
        <span
          className={`overflow-hidden whitespace-nowrap transition-opacity duration-150 ${
            expanded ? "opacity-100" : "w-0 opacity-0"
          }`}
        >
          {item.label}
        </span>
      )}
    </Link>
  );
}
