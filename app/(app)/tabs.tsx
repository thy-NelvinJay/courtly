"use client";

import { Activity, MapPin, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/courts", label: "Courts", Icon: MapPin },
  { href: "/feed", label: "Feed", Icon: Activity },
  { href: "/profile", label: "Profile", Icon: User },
];

export function Tabs() {
  return <TabBar pathname={usePathname()} />;
}

/** The bottom tabs; `pathname` picks the active one. 57px tall: the Court page's Check in bar sits on top. */
export function TabBar({ pathname }: { pathname: string }) {
  return (
    // z-20: above the Feed's sticky day headers (z-10) and the map's controls as they scroll beneath.
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-background pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-xs select-none [-webkit-touch-callout:none] transition-transform duration-100 ease-out active:scale-95",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
