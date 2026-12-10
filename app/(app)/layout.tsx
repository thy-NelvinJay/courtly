import { Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TabBar, Tabs } from "./tabs";

export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-app-shell className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <main className="flex-1 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">{children}</main>
      {/* usePathname suspends on routes with dynamic params (Court pages): show no active tab meanwhile. */}
      <Suspense fallback={<TabBar pathname="" />}>
        <Tabs />
      </Suspense>
      {/* Top, clear of the bottom tab bar. */}
      <Toaster position="top-center" />
    </div>
  );
}
