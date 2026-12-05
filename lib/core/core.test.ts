import { createCore, DEMO_PLAYER_ID, isProjectPaused } from "./index.ts";
import { createFakeAppwrite } from "./testing/fake-appwrite.ts";

const CSV = `name,address,lat,lng,hoops,indoor,timeZone
"USLS Coliseum","Gallardo Street, Villamonte, Bacolod","10.67866","122.96133",2,true,Asia/Manila
"Alijis Covered Court","Alijis, Bacolod","10.63671","122.95036",1,false,Asia/Manila
`;

const viewer = { id: "player-1", name: "Ana" };
const demo = { id: DEMO_PLAYER_ID, name: "Demo Player" };

const CALLBACK = "https://courtly.test/auth/callback";

const NOW = new Date("2026-12-06T10:00:00.000Z");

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

    const { courts, usesDeviceLocation } = await core.courtsOverview(viewer, undefined, NOW);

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
        hereNow: 0,
        named: [],
        hiddenCount: 0,
        checkedIn: false,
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
        hereNow: 0,
        named: [],
        hiddenCount: 0,
        checkedIn: false,
      },
    ]);
  });

  it("sorts Courts by distance from the Player's location", async () => {
    const { core } = setup();
    await core.seed(CSV);
    // 0.01° of latitude north of USLS Coliseum: 6371 km × π/180 × 0.01 ≈ 1112 m
    const location = { lat: 10.68866, lng: 122.96133 };

    const { courts } = await core.courtsOverview(viewer, location, NOW);

    expect(courts.map((c) => c.name)).toEqual(["USLS Coliseum", "Alijis Covered Court"]);
    expect(courts[0].distance).toBeCloseTo(1112, 0);
    expect(courts[1].distance).toBeGreaterThan(1112);
  });

  it("treats a location that is not on Earth as unknown", async () => {
    const { core } = setup();
    await core.seed(CSV);

    for (const location of [{ lat: Number.NaN, lng: 122.9 }, { lat: 10.6, lng: 200 }]) {
      const { courts } = await core.courtsOverview(viewer, location, NOW);
      expect(courts.map((c) => [c.name, c.distance])).toEqual([
        ["Alijis Covered Court", null],
        ["USLS Coliseum", null],
      ]);
    }
  });

  it("puts the Demo Player at Estefania Covered Court, whatever location the device sends", async () => {
    const { core } = setup();
    await core.seed(CSV + `"Estefania Covered Court","Estefania, Bacolod","10.69239","122.96614",2,true,Asia/Manila\n`);
    const nextToAlijis = { lat: 10.63671, lng: 122.95036 };

    const { courts, usesDeviceLocation } = await core.courtsOverview(demo, nextToAlijis, NOW);

    expect(usesDeviceLocation).toBe(false);
    expect(courts.map((c) => c.name)).toEqual(["Estefania Covered Court", "USLS Coliseum", "Alijis Covered Court"]);
    expect(courts[0].distance).toBe(0);
  });
});

const atUsls = { lat: 10.67866, lng: 122.96133, accuracy: 15 };
const ben = { id: "player-2", name: "Ben" };

/** Seeded Courts plus Ana (the viewer) and Ben as signed-up Players. */
async function checkInSetup() {
  const { appwrite, core } = setup();
  await core.seed(CSV);
  await core.ensurePlayer({ $id: viewer.id, name: "Ana Cruz", email: "ana@example.com" });
  await core.ensurePlayer({ $id: ben.id, name: "Ben Reyes", email: "ben@example.com" });
  return { appwrite, core };
}

/** "Here now" on each Court row as one Player sees it, by Court name. */
async function hereNow(core: Awaited<ReturnType<typeof checkInSetup>>["core"], as: typeof viewer, now: Date) {
  const { courts } = await core.courtsOverview(as, undefined, now);
  return Object.fromEntries(
    courts.map((c) => [c.name, { hereNow: c.hereNow, named: c.named.map((a) => a.displayName), checkedIn: c.checkedIn }]),
  );
}

/** Turns on a Player's hide-my-Check-ins flag. */
async function hideCheckIns(appwrite: ReturnType<typeof createFakeAppwrite>, playerId: string) {
  // shortcut: sets the flag through the fake, switch to core's hide toggle once ticket 24 lands.
  await appwrite.deps.tablesDB.updateRow({
    databaseId: "courtly",
    tableId: "players",
    rowId: playerId,
    data: { hideCheckIns: true },
  });
}

describe("Check-ins", () => {
  it("shows a Player who Checks in as here now, with Check out at their Court", async () => {
    const { core } = await checkInSetup();

    expect(await core.checkIn(viewer, "usls-coliseum", atUsls, NOW)).toEqual({ ok: true });

    expect(await hereNow(core, viewer, NOW)).toEqual({
      "Alijis Covered Court": { hereNow: 0, named: [], checkedIn: false },
      "USLS Coliseum": { hereNow: 1, named: ["Ana Cruz"], checkedIn: true },
    });
    expect((await hereNow(core, ben, NOW))["USLS Coliseum"]).toEqual({
      hereNow: 1,
      named: ["Ana Cruz"],
      checkedIn: false,
    });
  });

  it("accepts a Check-in within 200m and rejects one farther away", async () => {
    const { core } = await checkInSetup();
    // 0.001° of latitude ≈ 111 m (see the Nearby list test)
    const north = (degrees: number) => ({ ...atUsls, lat: atUsls.lat + degrees });

    expect(await core.checkIn(viewer, "usls-coliseum", north(0.0019), NOW)).toEqual({ error: "too-far" }); // ≈ 211 m
    expect((await hereNow(core, viewer, NOW))["USLS Coliseum"].hereNow).toBe(0);

    expect(await core.checkIn(viewer, "usls-coliseum", north(0.0017), NOW)).toEqual({ ok: true }); // ≈ 189 m
    expect((await hereNow(core, viewer, NOW))["USLS Coliseum"].hereNow).toBe(1);
  });

  it("rejects a Check-in when the reported accuracy is worse than 200m", async () => {
    const { core } = await checkInSetup();

    expect(await core.checkIn(viewer, "usls-coliseum", { ...atUsls, accuracy: 201 }, NOW)).toEqual({
      error: "location-imprecise",
    });
    for (const garbled of [undefined, { ...atUsls, accuracy: -1 }, { ...atUsls, lat: atUsls.lat + 360 }])
      expect(await core.checkIn(viewer, "usls-coliseum", garbled, NOW)).toEqual({ error: "location-imprecise" });
    expect((await hereNow(core, viewer, NOW))["USLS Coliseum"].hereNow).toBe(0);

    expect(await core.checkIn(viewer, "usls-coliseum", { ...atUsls, accuracy: 200 }, NOW)).toEqual({ ok: true });
  });

  it("lets the Demo Player Check in anywhere, without a location", async () => {
    const { core } = await checkInSetup();
    const farAndImprecise = { lat: 14.5995, lng: 120.9842, accuracy: 5000 }; // Manila

    expect(await core.checkIn(demo, "usls-coliseum", undefined, NOW)).toEqual({ ok: true });
    expect(await core.checkIn(demo, "alijis-covered-court", farAndImprecise, NOW)).toEqual({ ok: true });

    expect((await hereNow(core, viewer, NOW))["Alijis Covered Court"]).toEqual({
      hereNow: 1,
      named: ["Demo Player"],
      checkedIn: false,
    });
  });

  it("ends the Player's earlier Check-in when they Check in elsewhere", async () => {
    const { core } = await checkInSetup();
    const atAlijis = { lat: 10.63671, lng: 122.95036, accuracy: 15 };
    const later = new Date(NOW.getTime() + 30 * 60_000);
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    await core.checkIn(ben, "usls-coliseum", atUsls, NOW);

    await core.checkIn(viewer, "alijis-covered-court", atAlijis, later);

    expect(await hereNow(core, viewer, later)).toEqual({
      "Alijis Covered Court": { hereNow: 1, named: ["Ana Cruz"], checkedIn: true },
      "USLS Coliseum": { hereNow: 1, named: ["Ben Reyes"], checkedIn: false },
    });
  });

  it("doesn't extend a Check-in when the Player Checks in again at the same Court", async () => {
    const { core } = await checkInSetup();
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);

    const later = new Date(NOW.getTime() + 90 * 60_000);
    expect(await core.checkIn(viewer, "usls-coliseum", atUsls, later)).toEqual({ ok: true });

    const twoHoursAfterFirst = new Date(NOW.getTime() + 2 * 3600_000);
    expect((await hereNow(core, viewer, twoHoursAfterFirst))["USLS Coliseum"].hereNow).toBe(0);
  });

  it("ends a Check-in automatically after exactly 2 hours", async () => {
    const { core } = await checkInSetup();
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);

    const justBefore = new Date(NOW.getTime() + 2 * 3600_000 - 1);
    const twoHoursLater = new Date(NOW.getTime() + 2 * 3600_000);

    expect((await hereNow(core, viewer, justBefore))["USLS Coliseum"].checkedIn).toBe(true);
    expect((await hereNow(core, viewer, twoHoursLater))["USLS Coliseum"]).toEqual({
      hereNow: 0,
      named: [],
      checkedIn: false,
    });
  });

  it("ends the Player's Check-in on Check out, leaving others here", async () => {
    const { core } = await checkInSetup();
    const later = new Date(NOW.getTime() + 30 * 60_000);
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    await core.checkIn(ben, "usls-coliseum", atUsls, NOW);

    await core.checkOut(viewer, later);

    expect((await hereNow(core, viewer, later))["USLS Coliseum"]).toEqual({
      hereNow: 1,
      named: ["Ben Reyes"],
      checkedIn: false,
    });
    await expect(core.checkOut(viewer, later)).resolves.toBeUndefined(); // already out
  });

  it("counts a Player hiding their Check-ins as here now without showing them to others", async () => {
    const { appwrite, core } = await checkInSetup();
    await hideCheckIns(appwrite, ben.id);
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    await core.checkIn(ben, "usls-coliseum", atUsls, NOW);

    expect((await hereNow(core, viewer, NOW))["USLS Coliseum"].named).toEqual(["Ana Cruz"]);
    expect((await hereNow(core, viewer, NOW))["USLS Coliseum"].hereNow).toBe(2);
    expect((await hereNow(core, ben, NOW))["USLS Coliseum"].named).toEqual(["Ana Cruz", "Ben Reyes"]);
  });

  it("refuses a Check-in at a Court that doesn't exist", async () => {
    const { core } = await checkInSetup();

    for (const player of [viewer, demo])
      expect(await core.checkIn(player, "no-such-court", atUsls, NOW)).toEqual({ error: "invalid-input" });
  });
});

describe("Court page", () => {
  it("names who's here now, counting Players who hide their Check-ins without naming them", async () => {
    const { appwrite, core } = await checkInSetup();
    const cy = { id: "player-3", name: "Cy" };
    await core.ensurePlayer({ $id: cy.id, name: "Cy Lim", email: "cy@example.com" });
    await hideCheckIns(appwrite, ben.id);
    await hideCheckIns(appwrite, cy.id);
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    await core.checkIn(ben, "usls-coliseum", atUsls, NOW);
    await core.checkIn(cy, "usls-coliseum", atUsls, NOW);
    await core.checkIn(demo, "alijis-covered-court", undefined, NOW);

    const asAna = await core.courtPage(viewer, "usls-coliseum", NOW);
    const asBen = await core.courtPage(ben, "usls-coliseum", NOW);

    expect(asAna?.court).toMatchObject({ name: "USLS Coliseum", hereNow: 3, hiddenCount: 2, checkedIn: true });
    expect(asAna?.court.named.map((p) => p.displayName)).toEqual(["Ana Cruz"]);
    expect(asBen?.court).toMatchObject({ hereNow: 3, hiddenCount: 1, checkedIn: true });
    expect(asBen?.court.named.map((p) => p.displayName)).toEqual(["Ana Cruz", "Ben Reyes"]);
  });

  it("counts a Player once when a double tap leaves them two Check-ins", async () => {
    const { core } = await checkInSetup();

    await Promise.all([
      core.checkIn(viewer, "usls-coliseum", atUsls, NOW),
      core.checkIn(viewer, "usls-coliseum", atUsls, NOW),
    ]);

    expect((await core.courtPage(viewer, "usls-coliseum", NOW))?.court).toMatchObject({ hereNow: 1, hiddenCount: 0 });
  });

  it("shows an empty Court's attributes, and nothing for a Court that doesn't exist", async () => {
    const { core } = await checkInSetup();

    expect(await core.courtPage(viewer, "alijis-covered-court", NOW)).toEqual({
      court: {
        id: "alijis-covered-court",
        name: "Alijis Covered Court",
        address: "Alijis, Bacolod",
        lat: 10.63671,
        lng: 122.95036,
        hoops: 1,
        indoor: false,
        timeZone: "Asia/Manila",
        hereNow: 0,
        named: [],
        hiddenCount: 0,
        checkedIn: false,
      },
      usesDeviceLocation: true,
    });
    expect((await core.courtPage(demo, "alijis-covered-court", NOW))?.usesDeviceLocation).toBe(false);
    expect(await core.courtPage(viewer, "no-such-court", NOW)).toBeNull();
  });
});

describe("Seeding", () => {
  it("is idempotent", async () => {
    const { core } = setup();
    await core.seed(CSV);
    await core.seed(CSV);

    expect((await core.courtsOverview(viewer, undefined, NOW)).courts).toHaveLength(2);
  });

  it("rejects an invalid Court row and names its line", async () => {
    const { core } = setup();
    const bad = CSV + `"Nowhere Court","Somewhere","north","122.9",2,true,Asia/Manila\n`;

    await expect(core.seed(bad)).rejects.toThrow("line 4");
    const { courts, usesDeviceLocation } = await core.courtsOverview(viewer, undefined, NOW);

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

    for (const attempt of [core.courtsOverview(viewer, undefined, NOW), core.startDemo(), core.viewer(secret)]) {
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
