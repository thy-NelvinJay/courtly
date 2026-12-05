import { createCore, DEMO_PLAYER_ID, isProjectPaused } from "./index.ts";
import { createFakeAppwrite } from "./testing/fake-appwrite.ts";

const CSV = `name,address,lat,lng,hoops,indoor,timeZone
"USLS Coliseum","Gallardo Street, Villamonte, Bacolod","10.67866","122.96133",2,true,Asia/Manila
"Alijis Covered Court","Alijis, Bacolod","10.63671","122.95036",1,false,Asia/Manila
`;

const viewer = { id: "player-1", name: "Ana" };

const CALLBACK = "https://courtly.test/auth/callback";

/** The `userId` and `secret` in the latest sign-in link the fake emailed to `email`. */
function emailedLink(appwrite: ReturnType<typeof createFakeAppwrite>, email: string) {
  const link = new URL(appwrite.inbox(email).at(-1)!);
  return { userId: link.searchParams.get("userId")!, secret: link.searchParams.get("secret")! };
}

function setup() {
  const appwrite = createFakeAppwrite();
  return { appwrite, core: createCore(appwrite.deps) };
}

describe("Nearby list", () => {
  it("lists Courts by name, without distances, when the Player's location is unknown", async () => {
    const { core } = setup();
    await core.seed(CSV);

    const { courts, usesDeviceLocation } = await core.courtsOverview(viewer);

    expect(usesDeviceLocation).toBe(true);
    expect(courts).toEqual([
      {
        id: "alijis-covered-court",
        name: "Alijis Covered Court",
        address: "Alijis, Bacolod",
        lat: 10.63671,
        lng: 122.95036,
        hoops: 1,
        indoor: false,
        timeZone: "Asia/Manila",
        distance: null,
      },
      {
        id: "usls-coliseum",
        name: "USLS Coliseum",
        address: "Gallardo Street, Villamonte, Bacolod",
        lat: 10.67866,
        lng: 122.96133,
        hoops: 2,
        indoor: true,
        timeZone: "Asia/Manila",
        distance: null,
      },
    ]);
  });

  it("sorts Courts by distance from the Player's location", async () => {
    const { core } = setup();
    await core.seed(CSV);
    // 0.01° of latitude north of USLS Coliseum: 6371 km × π/180 × 0.01 ≈ 1112 m
    const location = { lat: 10.68866, lng: 122.96133 };

    const { courts } = await core.courtsOverview(viewer, location);

    expect(courts.map((c) => c.name)).toEqual(["USLS Coliseum", "Alijis Covered Court"]);
    expect(courts[0].distance).toBeCloseTo(1112, 0);
    expect(courts[1].distance).toBeGreaterThan(1112);
  });

  it("treats a location that is not on Earth as unknown", async () => {
    const { core } = setup();
    await core.seed(CSV);

    for (const location of [{ lat: Number.NaN, lng: 122.9 }, { lat: 10.6, lng: 200 }]) {
      const { courts } = await core.courtsOverview(viewer, location);
      expect(courts.map((c) => [c.name, c.distance])).toEqual([
        ["Alijis Covered Court", null],
        ["USLS Coliseum", null],
      ]);
    }
  });

  it("puts the Demo Player at Estefania Covered Court, whatever location the device sends", async () => {
    const { core } = setup();
    await core.seed(CSV + `"Estefania Covered Court","Estefania, Bacolod","10.69239","122.96614",2,true,Asia/Manila\n`);
    const demo = { id: DEMO_PLAYER_ID, name: "Demo Player" };
    const nextToAlijis = { lat: 10.63671, lng: 122.95036 };

    const { courts, usesDeviceLocation } = await core.courtsOverview(demo, nextToAlijis);

    expect(usesDeviceLocation).toBe(false);
    expect(courts.map((c) => c.name)).toEqual(["Estefania Covered Court", "USLS Coliseum", "Alijis Covered Court"]);
    expect(courts[0].distance).toBe(0);
  });
});

describe("Seeding", () => {
  it("is idempotent", async () => {
    const { core } = setup();
    await core.seed(CSV);
    await core.seed(CSV);

    expect((await core.courtsOverview(viewer)).courts).toHaveLength(2);
  });

  it("rejects an invalid Court row and names its line", async () => {
    const { core } = setup();
    const bad = CSV + `"Nowhere Court","Somewhere","north","122.9",2,true,Asia/Manila\n`;

    await expect(core.seed(bad)).rejects.toThrow("line 4");
    const { courts, usesDeviceLocation } = await core.courtsOverview(viewer);

    expect(usesDeviceLocation).toBe(true);
    expect(courts).toEqual([]);
  });
});

describe("Try demo", () => {
  it("signs the visitor in as the Demo Player", async () => {
    const { core } = setup();
    await core.seed(CSV);

    const session = await core.startDemo();

    expect(await core.viewer(session.secret)).toEqual({ id: "demo-player", name: "Demo Player" });
  });

  it("signs out the earlier demo visitor when a new one starts", async () => {
    const { core } = setup();
    await core.seed(CSV);

    const first = await core.startDemo();
    const second = await core.startDemo();

    expect(await core.viewer(first.secret)).toBeNull();
    expect(await core.viewer(second.secret)).toEqual({ id: "demo-player", name: "Demo Player" });
  });

  it("treats an unknown session as signed out", async () => {
    const { core } = setup();

    expect(await core.viewer("not-a-session")).toBeNull();
  });
});

describe("Sign out", () => {
  it("ends the session, for the Demo Player too", async () => {
    const { core } = setup();
    await core.seed(CSV);
    const { secret } = await core.startDemo();

    await core.signOut(secret);

    expect(await core.viewer(secret)).toBeNull();
    await expect(core.signOut(secret)).resolves.toBeUndefined();
  });
});

describe("Paused project", () => {
  it("is recognised whatever the visitor was doing", async () => {
    const { appwrite, core } = setup();
    await core.seed(CSV);
    const { secret } = await core.startDemo();
    appwrite.pause();

    for (const attempt of [core.courtsOverview(viewer), core.startDemo(), core.viewer(secret)]) {
      const error = await attempt.catch((e: unknown) => e);
      expect(isProjectPaused(error)).toBe(true);
    }
    expect(isProjectPaused(new Error("network down"))).toBe(false);
  });
});

describe("Real sign-in", () => {
  it("creates the Player on first sign-in, named after their Google name", async () => {
    const { core } = setup();

    const player = await core.ensurePlayer({ $id: "u1", name: "Ana Cruz", email: "ana@example.com" });

    expect(player).toEqual({ id: "u1", displayName: "Ana Cruz" });
  });

  it("names a Player without a Google name after their email's local part", async () => {
    const { core } = setup();

    const player = await core.ensurePlayer({ $id: "u2", name: "", email: "ben.reyes@example.com" });

    expect(player).toEqual({ id: "u2", displayName: "ben.reyes" });
  });

  it("keeps a returning Player's profile as it is", async () => {
    const { core } = setup();
    await core.ensurePlayer({ $id: "u1", name: "Ana Cruz", email: "ana@example.com" });

    const player = await core.ensurePlayer({ $id: "u1", name: "Ana C. (new Google name)", email: "ana@example.com" });

    expect(player).toEqual({ id: "u1", displayName: "Ana Cruz" });
  });

  it("creates one Player when two first sign-ins land at once", async () => {
    const { core } = setup();
    const ana = { $id: "u1", name: "Ana Cruz", email: "ana@example.com" };

    const players = await Promise.all([core.ensurePlayer(ana), core.ensurePlayer(ana)]);

    expect(players).toEqual([
      { id: "u1", displayName: "Ana Cruz" },
      { id: "u1", displayName: "Ana Cruz" },
    ]);
  });

  it("signs a Player in from the magic link emailed to them", async () => {
    const { appwrite, core } = setup();

    expect(await core.sendMagicLink("ben.reyes@example.com", CALLBACK)).toEqual({ ok: true });
    const { userId, secret } = emailedLink(appwrite, "ben.reyes@example.com");
    const session = await core.finishSignIn(userId, secret);

    expect(await core.viewer(session!.secret)).toEqual({ id: userId, name: "ben.reyes" });
    // The first sign-in created the Player, so a later name doesn't replace theirs.
    expect(await core.ensurePlayer({ $id: userId, name: "Ben R", email: "ben.reyes@example.com" })).toEqual({
      id: userId,
      displayName: "ben.reyes",
    });
  });

  it("refuses a magic link that was already used or made up", async () => {
    const { appwrite, core } = setup();
    await core.sendMagicLink("ben.reyes@example.com", CALLBACK);
    const { userId, secret } = emailedLink(appwrite, "ben.reyes@example.com");
    await core.finishSignIn(userId, secret);

    expect(await core.finishSignIn(userId, secret)).toBeNull();
    expect(await core.finishSignIn(userId, "made-up")).toBeNull();
  });

  it("sends no magic link to something that isn't an email address", async () => {
    const { appwrite, core } = setup();

    for (const email of ["ben.reyes", "ben @example.com", "", `${"b".repeat(250)}@example.com`]) {
      expect(await core.sendMagicLink(email, CALLBACK)).toEqual({ error: "invalid-input" });
      expect(appwrite.inbox(email)).toEqual([]);
    }
  });
});
