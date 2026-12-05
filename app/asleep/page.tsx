// Shown when Appwrite reports `project_paused`; makes no Appwrite calls.
export default function Asleep() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">Demo is asleep</h1>
      <p className="text-muted-foreground">
        Courtly runs on a free backend plan that pauses when idle. The builder wakes it up regularly;
        please check back soon.
      </p>
      <a href="https://github.com/thy-NelvinJay/courtly" className="underline">
        See the code on GitHub
      </a>
    </main>
  );
}
