import { Tabs } from "./tabs";

export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <main className="flex-1 p-4 pb-20">{children}</main>
      <Tabs />
    </div>
  );
}
