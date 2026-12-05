export const metadata = { title: "Privacy · Courtly" };

export default function Privacy() {
  return (
    <main className="mx-auto w-full max-w-prose space-y-4 p-6">
      <h1 className="text-3xl font-semibold">Privacy</h1>
      <p>
        Courtly is a portfolio project. You can sign in with Google or an email link, or try it as a
        shared Demo Player without signing in.
      </p>
      <h2 className="text-xl font-semibold">What Courtly stores</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Your profile: display name, photo, position, self-rated skill and home Court.</li>
        <li>Your Check-ins: which Court and when. Your GPS coordinates are checked, never stored.</li>
        <li>
          Not your location: it sorts Courts by distance from a cookie on your device and is never
          stored by Courtly.
        </li>
        <li>The Pickup Games you host or join, and the Achievements you earn.</li>
      </ul>
      <p>
        Your sign-in account (your email address, and session details such as IP address and
        device) is kept by Appwrite, the sign-in provider, only to sign you in. Your email is not
        stored in your profile and is never shown to other Players.
      </p>
      <p>
        Signed-in Players can see your profile, Check-ins and Activity; you can hide your Check-ins
        from others in your profile.
      </p>
      <p>Data is stored with Appwrite Cloud (Singapore) and the app is hosted on Vercel.</p>
    </main>
  );
}
