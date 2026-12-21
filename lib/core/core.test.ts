import { readFileSync } from "node:fs";
import { type ActivityPage, createCore, DEMO_PLAYER_ID, isProjectPaused } from "./index.ts";
import { createFakeAppwrite } from "./testing/fake-appwrite.ts";
import { WORLD } from "../../scripts/world.ts";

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
        nextGame: null,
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
        nextGame: null,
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

describe("Check-ins", () => {
  it("shows a Player who Checks in as here now, with Check out at their Court", async () => {
    const { core } = await checkInSetup();

    expect(await core.checkIn(viewer, "usls-coliseum", atUsls, NOW)).toMatchObject({ ok: true });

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

    expect(await core.checkIn(viewer, "usls-coliseum", north(0.0017), NOW)).toMatchObject({ ok: true }); // ≈ 189 m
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

    expect(await core.checkIn(viewer, "usls-coliseum", { ...atUsls, accuracy: 200 }, NOW)).toMatchObject({ ok: true });
  });

  it("lets the Demo Player Check in anywhere, without a location", async () => {
    const { core } = await checkInSetup();
    const farAndImprecise = { lat: 14.5995, lng: 120.9842, accuracy: 5000 }; // Manila

    expect(await core.checkIn(demo, "usls-coliseum", undefined, NOW)).toMatchObject({ ok: true });
    expect(await core.checkIn(demo, "alijis-covered-court", farAndImprecise, NOW)).toMatchObject({ ok: true });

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
    expect(await core.checkIn(viewer, "usls-coliseum", atUsls, later)).toMatchObject({ ok: true });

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
    const { core } = await checkInSetup();
    await core.setHideCheckIns(ben, true);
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
    const { core } = await checkInSetup();
    const cy = { id: "player-3", name: "Cy" };
    await core.ensurePlayer({ $id: cy.id, name: "Cy Lim", email: "cy@example.com" });
    await core.setHideCheckIns(ben, true);
    await core.setHideCheckIns(cy, true);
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
      games: [],
      newGameDates: { min: "2026-12-06", max: "2026-12-20" }, // Manila dates, today to 14 days ahead
      usesDeviceLocation: true,
    });
    expect((await core.courtPage(demo, "alijis-covered-court", NOW))?.usesDeviceLocation).toBe(false);
    expect(await core.courtPage(viewer, "no-such-court", NOW)).toBeNull();
  });
});

describe("Pickup Games", () => {
  // NOW is 18:00 on 6 Dec in Manila (UTC+8, no daylight saving).
  const tomorrowEvening = { courtId: "usls-coliseum", date: "2026-12-07", time: "18:00", maxPlayers: 10 };

  it("lists a new Pickup Game at the Court's local time, with the Host on the roster", async () => {
    const { core } = await checkInSetup();

    expect(await core.createGame(viewer, { ...tomorrowEvening, skillLevel: "intermediate" }, NOW)).toMatchObject({ ok: true });

    expect((await core.courtPage(ben, "usls-coliseum", NOW))?.games).toEqual([
      {
        id: expect.any(String),
        startsAt: "2026-12-07T10:00:00.000Z",
        maxPlayers: 10,
        spotsTaken: 1,
        skillLevel: "intermediate",
        state: "upcoming",
        cancelled: false,
        joined: false,
        hosting: false,
        roster: [{ id: viewer.id, displayName: "Ana Cruz", photoUrl: null, isHost: true }],
      },
    ]);
  });
  it("accepts a start up to 14 days ahead with 2 to 20 players, and rejects anything else", async () => {
    const { core } = await checkInSetup();
    const invalid = { error: "invalid-input" };

    for (const bad of [
      { date: "2026-12-06", time: "18:00" }, // now, not in the future
      { date: "2026-12-06", time: "17:59" }, // past
      { date: "2026-12-20", time: "18:01" }, // a minute past 14 days ahead
      { maxPlayers: 1 },
      { maxPlayers: 21 },
      { maxPlayers: 2.5 },
      { skillLevel: "pro" },
      { date: "2026-02-30" },
      { date: "7 Dec", time: "6pm" },
      { time: "18:00:00Z" },
      { courtId: "no-such-court" },
    ])
      expect(await core.createGame(viewer, { ...tomorrowEvening, ...bad }, NOW), JSON.stringify(bad)).toEqual(invalid);
    expect((await core.courtPage(viewer, "usls-coliseum", NOW))?.games).toEqual([]);

    for (const good of [
      { date: "2026-12-06", time: "18:01", maxPlayers: 2 },
      { date: "2026-12-20", time: "18:00", maxPlayers: 20 }, // exactly 14 days ahead
    ])
      expect(await core.createGame(viewer, { ...tomorrowEvening, ...good }, NOW)).toMatchObject({ ok: true });
    const games = (await core.courtPage(viewer, "usls-coliseum", NOW))!.games;
    expect(games.map((g) => [g.startsAt, g.maxPlayers, g.skillLevel])).toEqual([
      ["2026-12-06T10:01:00.000Z", 2, null],
      ["2026-12-20T10:00:00.000Z", 20, null],
    ]);
  });
  it("converts the Court's local time to UTC across a daylight saving change", async () => {
    const { core } = await checkInSetup();
    await core.seed(CSV + `"Rucker Park","155th St, New York","40.82963","-73.93648",6,false,America/New_York
`);
    const beforeChange = new Date("2027-03-10T12:00:00.000Z"); // US clocks go forward on 14 Mar 2027
    const at = (date: string, time = "18:00") => ({ courtId: "rucker-park", date, time, maxPlayers: 10 });

    await core.createGame(viewer, at("2027-03-13"), beforeChange);
    await core.createGame(viewer, at("2027-03-14", "02:30"), beforeChange); // skipped: clocks jump 02:00 to 03:00
    await core.createGame(viewer, at("2027-03-15"), beforeChange);

    expect((await core.courtPage(viewer, "rucker-park", beforeChange))?.games.map((g) => g.startsAt)).toEqual([
      "2027-03-13T23:00:00.000Z", // 18:00 EST, UTC-5
      "2027-03-14T07:30:00.000Z", // moved forward to 03:30 EDT
      "2027-03-15T22:00:00.000Z", // 18:00 EDT, UTC-4
    ]);
  });
  it("creates neither the Pickup Game nor the Host's Join when the Join can't be written", async () => {
    const { appwrite, core } = await checkInSetup();
    appwrite.failWritesTo("joins");

    await expect(core.createGame(viewer, tomorrowEvening, NOW)).rejects.toThrow();

    expect((await core.courtPage(viewer, "usls-coliseum", NOW))?.games).toEqual([]);
  });

  it("shows a Pickup Game as upcoming, then on now for 2 hours from its start, then drops it", async () => {
    const { core } = await checkInSetup();
    await core.createGame(viewer, { ...tomorrowEvening, date: "2026-12-06", time: "19:00" }, NOW); // 1h from NOW
    const start = NOW.getTime() + 3600_000;
    const statesAt = async (ms: number) =>
      (await core.courtPage(viewer, "usls-coliseum", new Date(ms)))?.games.map((g) => g.state);

    expect(await statesAt(start - 1)).toEqual(["upcoming"]);
    expect(await statesAt(start)).toEqual(["on-now"]);
    expect(await statesAt(start + 2 * 3600_000 - 1)).toEqual(["on-now"]);
    expect(await statesAt(start + 2 * 3600_000)).toEqual([]);
  });
  it("shows each Court row's next Pickup Game with players and max", async () => {
    const { core } = await checkInSetup();
    await core.createGame(viewer, { ...tomorrowEvening, date: "2026-12-08", maxPlayers: 12 }, NOW);
    await core.createGame(ben, { ...tomorrowEvening, skillLevel: "beginner" }, NOW);

    const { courts } = await core.courtsOverview(viewer, undefined, NOW);

    expect(Object.fromEntries(courts.map((c) => [c.name, c.nextGame]))).toEqual({
      "Alijis Covered Court": null,
      "USLS Coliseum": {
        id: expect.any(String),
        startsAt: "2026-12-07T10:00:00.000Z",
        maxPlayers: 10,
        spotsTaken: 1,
        skillLevel: "beginner",
        state: "upcoming",
        cancelled: false,
        joined: false,
        hosting: false,
      },
    });
  });
});

describe("Joining Pickup Games", () => {
  type Core = Awaited<ReturnType<typeof checkInSetup>>["core"];
  const cy = { id: "player-3", name: "Cy" };
  /** Ana, Ben and Cy as Players. */
  async function setup() {
    const { core } = await checkInSetup();
    await core.ensurePlayer({ $id: cy.id, name: "Cy Lim", email: "cy@example.com" });
    return core;
  }
  /** Ana hosts a Pickup Game at USLS Coliseum tomorrow evening; returns its ID. */
  async function hostGame(core: Core, maxPlayers = 10) {
    await core.createGame(viewer, { courtId: "usls-coliseum", date: "2026-12-07", time: "18:00", maxPlayers }, NOW);
    return (await core.courtPage(viewer, "usls-coliseum", NOW))!.games[0].id;
  }
  const game = async (core: Core, as: typeof viewer, now = NOW) =>
    (await core.courtPage(as, "usls-coliseum", now))!.games[0];
  const names = (g: { roster: { displayName: string }[] }) => g.roster.map((p) => p.displayName);

  it("takes a spot and puts the Player on the roster", async () => {
    const core = await setup();
    const gameId = await hostGame(core);

    expect(await core.joinGame(ben, gameId, NOW)).toMatchObject({ ok: true });

    expect(await game(core, ben)).toMatchObject({ spotsTaken: 2, joined: true, hosting: false });
    expect(names(await game(core, ben))).toEqual(["Ana Cruz", "Ben Reyes"]);
    expect(await game(core, viewer)).toMatchObject({ joined: true, hosting: true });
  });
  it("refuses a Join when the Pickup Game is full or the Player already joined", async () => {
    const core = await setup();
    const gameId = await hostGame(core, 2);
    await core.joinGame(ben, gameId, NOW);

    expect(await core.joinGame(cy, gameId, NOW)).toEqual({ error: "game-full" });
    expect(await core.joinGame(ben, gameId, NOW)).toEqual({ error: "already-joined" });
    expect(await core.joinGame(viewer, gameId, NOW)).toEqual({ error: "already-joined" }); // the Host's own Join

    expect(await game(core, viewer)).toMatchObject({ spotsTaken: 2 });
    expect(names(await game(core, viewer))).toEqual(["Ana Cruz", "Ben Reyes"]);
  });
  it("never overbooks when Players Join at the same moment", async () => {
    const core = await setup();
    const others = ["player-4", "player-5"].map((id) => ({ id, name: id }));
    for (const p of others) await core.ensurePlayer({ $id: p.id, name: p.id, email: `${p.id}@example.com` });
    const gameId = await hostGame(core, 3); // the Host plus 2 spots

    const results = await Promise.all([ben, cy, ...others].map((p) => core.joinGame(p, gameId, NOW)));

    expect(results.filter((r) => "ok" in r)).toHaveLength(2);
    expect(results.filter((r) => "error" in r && r.error === "game-full")).toHaveLength(2);
    expect(await game(core, viewer)).toMatchObject({ spotsTaken: 3 });
    expect((await game(core, viewer)).roster).toHaveLength(3);
  });
  it("frees the spot when a Player leaves, but never lets the Host leave", async () => {
    const core = await setup();
    const gameId = await hostGame(core);
    await core.joinGame(ben, gameId, NOW);

    expect(await core.leaveGame(ben, gameId, NOW)).toEqual({ ok: true });
    expect(await core.leaveGame(ben, gameId, NOW)).toEqual({ ok: true }); // already out
    expect(await core.leaveGame(viewer, gameId, NOW)).toEqual({ error: "host-cannot-leave" });

    expect(await game(core, ben)).toMatchObject({ spotsTaken: 1, joined: false });
    expect(names(await game(core, ben))).toEqual(["Ana Cruz"]);
  });

  it("frees one spot when a double tap sends two leaves at once", async () => {
    const core = await setup();
    const gameId = await hostGame(core);
    await core.joinGame(ben, gameId, NOW);

    const results = await Promise.all([core.leaveGame(ben, gameId, NOW), core.leaveGame(ben, gameId, NOW)]);

    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(await game(core, ben)).toMatchObject({ spotsTaken: 1, joined: false });
  });
  it("lets only the Host cancel, keeping the roster and refusing changes afterwards", async () => {
    const core = await setup();
    const gameId = await hostGame(core);
    await core.joinGame(ben, gameId, NOW);

    expect(await core.cancelGame(ben, gameId, NOW)).toEqual({ error: "not-host" });
    expect(await core.cancelGame(viewer, gameId, NOW)).toEqual({ ok: true });

    expect(await game(core, ben)).toMatchObject({ cancelled: true, spotsTaken: 2, joined: true });
    expect(names(await game(core, ben))).toEqual(["Ana Cruz", "Ben Reyes"]);
    expect(await core.joinGame(cy, gameId, NOW)).toEqual({ error: "game-cancelled" });
    expect(await core.leaveGame(ben, gameId, NOW)).toEqual({ error: "game-cancelled" });
    expect(await core.cancelGame(viewer, gameId, NOW)).toEqual({ error: "game-cancelled" });
  });
  it("shows a cancelled Pickup Game on the Court page only to its Host and the Players who joined it", async () => {
    const core = await setup();
    const gameId = await hostGame(core);
    await core.joinGame(ben, gameId, NOW);
    await core.cancelGame(viewer, gameId, NOW);

    const games = async (as: typeof viewer) => (await core.courtPage(as, "usls-coliseum", NOW))!.games.map((g) => g.id);
    expect(await games(viewer)).toEqual([gameId]);
    expect(await games(ben)).toEqual([gameId]);
    expect(await games(cy)).toEqual([]);
  });
  it("locks Join, leave and cancel once the Pickup Game starts", async () => {
    const core = await setup();
    const gameId = await hostGame(core);
    await core.joinGame(ben, gameId, NOW);
    const start = new Date("2026-12-07T10:00:00.000Z");
    const justBefore = new Date(start.getTime() - 1);

    expect(await core.joinGame(cy, gameId, start)).toEqual({ error: "game-started" });
    expect(await core.leaveGame(ben, gameId, start)).toEqual({ error: "game-started" });
    expect(await core.cancelGame(viewer, gameId, start)).toEqual({ error: "game-started" });
    expect(await core.joinGame(cy, gameId, justBefore)).toMatchObject({ ok: true });
    expect(await game(core, viewer, start)).toMatchObject({ spotsTaken: 3, cancelled: false, state: "on-now" });
  });

  it("refuses a Pickup Game that doesn't exist", async () => {
    const core = await setup();

    expect(await core.joinGame(ben, "no-such-game", NOW)).toEqual({ error: "invalid-input" });
    expect(await core.leaveGame(ben, "no-such-game", NOW)).toEqual({ error: "invalid-input" });
    expect(await core.cancelGame(ben, "no-such-game", NOW)).toEqual({ error: "invalid-input" });
  });
  it("offers a Court row's Join on the next Pickup Game that hasn't started or been cancelled", async () => {
    const core = await setup();
    const at = (date: string, time: string) => ({ courtId: "usls-coliseum", date, time, maxPlayers: 10 });
    await core.createGame(viewer, at("2026-12-06", "18:30"), NOW); // starts in 30 minutes
    await core.createGame(viewer, at("2026-12-07", "18:00"), NOW); // to be cancelled
    await core.createGame(viewer, at("2026-12-08", "18:00"), NOW);
    const [, cancelled, later] = (await core.courtPage(viewer, "usls-coliseum", NOW))!.games.map((g) => g.id);
    await core.cancelGame(viewer, cancelled, NOW);
    await core.joinGame(ben, later, NOW);
    const afterSoonStarts = new Date(NOW.getTime() + 45 * 60_000);
    const nextGame = async (as: typeof viewer) =>
      (await core.courtsOverview(as, undefined, afterSoonStarts)).courts.find((c) => c.id === "usls-coliseum")!.nextGame;

    expect(await nextGame(ben)).toMatchObject({ id: later, joined: true, hosting: false, spotsTaken: 2 });
    expect(await nextGame(viewer)).toMatchObject({ id: later, joined: true, hosting: true });
  });
});

describe("Activity feed", () => {
  type Core = Awaited<ReturnType<typeof checkInSetup>>["core"];
  /** Ana hosts a Pickup Game at USLS Coliseum on 7 December at `time`; returns its ID. */
  async function hostGame(core: Core, time = "18:00") {
    await core.createGame(viewer, { courtId: "usls-coliseum", date: "2026-12-07", time, maxPlayers: 10 }, NOW);
    const { games } = (await core.courtPage(viewer, "usls-coliseum", NOW))!;
    return games.find((g) => g.startsAt === new Date(`2026-12-07T${time}:00+08:00`).toISOString())!.id;
  }
  const checkInAtAlijis = (core: Core, as: typeof viewer) =>
    core.checkIn(as, "alijis-covered-court", { lat: 10.63671, lng: 122.95036, accuracy: 15 }, NOW);
  /** Each Activity as "<Player> <kind> <Court>", or "<Player> earned <Achievement>". */
  const lines = (page: ActivityPage) =>
    page.activities.map((a) =>
      a.kind === "achievement"
        ? `${a.player.displayName} earned ${a.achievement.name}`
        : `${a.player.displayName} ${a.kind} ${a.court.name}`,
    );

  it("shows Check-ins, Pickup Games created, Joins and Achievements earned, newest first", async () => {
    const { core } = await checkInSetup();
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    const gameId = await hostGame(core);
    await core.joinGame(ben, gameId, NOW);
    await checkInAtAlijis(core, ben);

    const page = await core.feedPage(ben);

    expect(lines(page)).toEqual([
      "Ben Reyes earned First Bucket",
      "Ben Reyes check-in Alijis Covered Court",
      "Ben Reyes earned Next Up",
      "Ben Reyes joined USLS Coliseum",
      "Ana Cruz earned Shot Caller",
      "Ana Cruz earned Next Up",
      "Ana Cruz created USLS Coliseum", // the Host's own Join is not a second Activity
      "Ana Cruz earned First Bucket",
      "Ana Cruz check-in USLS Coliseum",
    ]);
    expect(page.activities[3]).toMatchObject({ game: { id: gameId, startsAt: "2026-12-07T10:00:00.000Z", cancelled: false } });
    expect(page.activities[1]).toMatchObject({ game: null, court: { id: "alijis-covered-court", timeZone: "Asia/Manila" } });
    expect(page.nextCursor).toBeNull();
  });
  it("pages 20 Activities at a time, nothing repeated or skipped", async () => {
    const { core } = await checkInSetup();
    const checkIn = (i: number) => (i % 2 ? checkInAtAlijis(core, viewer) : core.checkIn(viewer, "usls-coliseum", atUsls, NOW));
    for (let i = 0; i < 11; i++) await checkIn(i);
    for (let i = 0; i < 5; i++) await hostGame(core, `1${i}:00`);
    // 11 Check-ins, 5 Pickup Games and 4 Achievements (First Bucket, Regular, Next Up, Shot Caller)
    expect(await core.feedPage(ben)).toMatchObject({ activities: Array(20).fill(expect.anything()), nextCursor: null }); // no empty second page
    await checkIn(11); // the 21st, newest, earning nothing new

    const first = await core.feedPage(ben);
    const second = await core.feedPage(ben, first.nextCursor!);

    expect(first.activities).toHaveLength(20);
    expect(first.activities[0]).toMatchObject({ kind: "check-in", court: { name: "Alijis Covered Court" } });
    expect(second).toMatchObject({ nextCursor: null, activities: [{ kind: "check-in", court: { name: "USLS Coliseum" } }] });
    expect(new Set([...first.activities, ...second.activities].map((a) => a.id)).size).toBe(21);
  });
  it("shows a hidden Check-in only to the Player who made it, in the feed and on their profile", async () => {
    const { core } = await checkInSetup();
    await core.setHideCheckIns(ben, true);
    await checkInAtAlijis(core, ben);
    await core.joinGame(ben, await hostGame(core), NOW);

    expect(lines(await core.feedPage(viewer))).toEqual([
      "Ben Reyes earned Next Up",
      "Ben Reyes joined USLS Coliseum",
      "Ana Cruz earned Shot Caller",
      "Ana Cruz earned Next Up",
      "Ana Cruz created USLS Coliseum",
      "Ben Reyes earned First Bucket",
    ]);
    expect(lines(await core.playerActivity(viewer, ben.id))).toEqual([
      "Ben Reyes earned Next Up",
      "Ben Reyes joined USLS Coliseum",
      "Ben Reyes earned First Bucket",
    ]);
    expect(lines(await core.feedPage(ben))).toEqual([
      "Ben Reyes earned Next Up",
      "Ben Reyes joined USLS Coliseum",
      "Ana Cruz earned Shot Caller",
      "Ana Cruz earned Next Up",
      "Ana Cruz created USLS Coliseum",
      "Ben Reyes earned First Bucket",
      "Ben Reyes check-in Alijis Covered Court",
    ]);
    expect(lines(await core.playerActivity(ben, ben.id))).toEqual([
      "Ben Reyes earned Next Up",
      "Ben Reyes joined USLS Coliseum",
      "Ben Reyes earned First Bucket",
      "Ben Reyes check-in Alijis Covered Court",
    ]);
  });
  it("shows only that Player's Activity on their profile", async () => {
    const { core } = await checkInSetup();
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    await core.joinGame(ben, await hostGame(core), NOW);

    expect(lines(await core.playerActivity(ben, viewer.id))).toEqual([
      "Ana Cruz earned Shot Caller",
      "Ana Cruz earned Next Up",
      "Ana Cruz created USLS Coliseum",
      "Ana Cruz earned First Bucket",
      "Ana Cruz check-in USLS Coliseum",
    ]);
  });
  it("hides a Player's earlier Check-ins from others once they turn hiding on, and shows them again once they turn it off", async () => {
    const { core } = await checkInSetup();
    await core.checkIn(ben, "alijis-covered-court", { lat: 10.63671, lng: 122.95036, accuracy: 15 }, new Date(NOW.getTime() - 30 * 60_000));
    await core.checkIn(ben, "usls-coliseum", atUsls, NOW); // here now
    /** Ben's Check-ins as `as` sees them: in the feed, on Ben's profile and at USLS Coliseum. */
    const seenBy = async (as: typeof viewer) => {
      const { court } = (await core.courtPage(as, "usls-coliseum", NOW))!;
      return {
        feed: lines(await core.feedPage(as)),
        profile: lines(await core.playerActivity(as, ben.id)),
        court: { named: court.named.map((p) => p.displayName), hereNow: court.hereNow, hiddenCount: court.hiddenCount },
      };
    };
    const shown = {
      feed: ["Ben Reyes check-in USLS Coliseum", "Ben Reyes earned First Bucket", "Ben Reyes check-in Alijis Covered Court"],
      profile: ["Ben Reyes check-in USLS Coliseum", "Ben Reyes earned First Bucket", "Ben Reyes check-in Alijis Covered Court"],
      court: { named: ["Ben Reyes"], hereNow: 1, hiddenCount: 0 },
    };

    await core.setHideCheckIns(ben, true);

    expect((await core.profile(ben, ben.id))?.hideCheckIns).toBe(true);
    expect(await seenBy(viewer)).toEqual({
      feed: ["Ben Reyes earned First Bucket"], // Achievement Activity stays
      profile: ["Ben Reyes earned First Bucket"],
      court: { named: [], hereNow: 1, hiddenCount: 1 },
    });
    expect(await seenBy(ben)).toEqual(shown);

    await core.setHideCheckIns(ben, false);

    expect((await core.profile(ben, ben.id))?.hideCheckIns).toBe(false);
    expect(await seenBy(viewer)).toEqual(shown);
    expect(await seenBy(ben)).toEqual(shown);
  });
  it("hides and shows every one of a Player's Check-ins, past the 100 a bulk update takes", async () => {
    const { appwrite, core } = await checkInSetup();
    const ended = new Date(NOW.getTime() - 3600_000).toISOString();
    await appwrite.deps.tablesDB.createRows({
      databaseId: "courtly",
      tableId: "checkIns",
      rows: Array.from({ length: 101 }, (_, i) => ({ $id: `c${i}`, playerId: ben.id, courtId: "usls-coliseum", endsAt: ended, hidden: false })),
    });

    await core.setHideCheckIns(ben, true);
    expect(await core.playerActivity(viewer, ben.id)).toEqual({ activities: [], nextCursor: null });

    await core.setHideCheckIns(ben, false);
    expect(await core.playerActivity(viewer, ben.id)).toMatchObject({ activities: Array(20).fill({ kind: "check-in" }), nextCursor: expect.any(String) });
  });
  it("badges a cancelled Pickup Game's Activity, and drops a Join when the Player leaves", async () => {
    const { core } = await checkInSetup();
    const cancelled = await hostGame(core, "18:00");
    const left = await hostGame(core, "20:00");
    await core.joinGame(ben, cancelled, NOW);
    await core.joinGame(ben, left, NOW);
    await core.cancelGame(viewer, cancelled, NOW);
    await core.leaveGame(ben, left, NOW);

    const { activities } = await core.feedPage(ben);

    expect(activities.flatMap((a) => (a.kind === "achievement" ? [] : [[a.kind, a.game?.id, a.game?.cancelled]]))).toEqual([
      ["joined", cancelled, true],
      ["created", left, false],
      ["created", cancelled, true],
    ]);
  });
});

/** The keys of the Achievements an action earned; throws if it was refused. */
const earned = (result: { ok: true; earned?: { key: string }[] } | { error: string }) => {
  if (!("ok" in result)) throw new Error(`Refused: ${result.error}`);
  return (result.earned ?? []).map((a) => a.key);
};

describe("Achievements", () => {
  type Core = Awaited<ReturnType<typeof checkInSetup>>["core"];
  const READINGS: Record<string, typeof atUsls> = {
    "usls-coliseum": atUsls,
    "alijis-covered-court": { lat: 10.63671, lng: 122.95036, accuracy: 15 },
    "estefania-covered-court": { lat: 10.69239, lng: 122.96614, accuracy: 15 },
  };
  const hoursLater = (hours: number) => new Date(NOW.getTime() + hours * 3600_000);
  /** Ana and Ben as Players, at three Courts. */
  async function setup() {
    const { appwrite, core } = await checkInSetup();
    await core.seed(CSV + `"Estefania Covered Court","Estefania, Bacolod","10.69239","122.96614",2,true,Asia/Manila\n`);
    return { appwrite, core };
  }
  /** The keys of the Achievements an action earned; fails the test if the action was refused. */
  const checkInAt = async (core: Core, courtId: string, at = NOW, as = viewer) =>
    earned(await core.checkIn(as, courtId, READINGS[courtId], at));

  it("awards First Bucket for a Player's first Check-in", async () => {
    const { core } = await setup();

    const result = await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);

    expect(result).toEqual({
      ok: true,
      earned: [{ key: "first-bucket", name: "First Bucket", description: "Checked in for the first time" }],
    });
  });
  it("awards Regular on the 10th Check-in, counting repeats at the same Court", async () => {
    const { core } = await setup();
    const results = [];

    // 3 hours apart, so each earlier Check-in has expired.
    for (let i = 0; i < 10; i++) results.push(await checkInAt(core, "usls-coliseum", hoursLater(3 * i)));

    expect(results).toEqual([["first-bucket"], [], [], [], [], [], [], [], [], ["regular"]]);
  });
  it("awards Court Hopper at the 3rd different Court", async () => {
    const { core } = await setup();

    expect(await checkInAt(core, "usls-coliseum")).toEqual(["first-bucket"]);
    expect(await checkInAt(core, "usls-coliseum", hoursLater(3))).toEqual([]);
    expect(await checkInAt(core, "alijis-covered-court", hoursLater(4))).toEqual([]);
    expect(await checkInAt(core, "estefania-covered-court", hoursLater(5))).toEqual(["court-hopper"]);
  });

  /** Ana hosts `count` Pickup Games at USLS Coliseum tomorrow, an hour apart from 08:00; returns their IDs soonest first. */
  async function hostGames(core: Core, count: number) {
    const earnedByHosting = [];
    for (let i = 0; i < count; i++) {
      const time = `${String(8 + i).padStart(2, "0")}:00`;
      earnedByHosting.push(earned(await core.createGame(viewer, { courtId: "usls-coliseum", date: "2026-12-07", time, maxPlayers: 10 }, NOW)));
    }
    const ids = (await core.courtPage(viewer, "usls-coliseum", NOW))!.games.map((g) => g.id);
    return { ids, earnedByHosting };
  }

  it("awards Next Up and Shot Caller for hosting a first Pickup Game, the Host's Join counting", async () => {
    const { core } = await setup();

    const { earnedByHosting } = await hostGames(core, 2);

    expect(earnedByHosting).toEqual([["next-up", "shot-caller"], []]);
  });
  it("awards Next Up for a first Join", async () => {
    const { core } = await setup();
    const { ids } = await hostGames(core, 2);

    expect(earned(await core.joinGame(ben, ids[0], NOW))).toEqual(["next-up"]);
    expect(earned(await core.joinGame(ben, ids[1], NOW))).toEqual([]);
  });
  it("awards Run It Back on the 10th Join, counting cancelled Pickup Games but not ones left", async () => {
    const { core } = await setup();
    const { ids } = await hostGames(core, 11);
    for (const id of ids.slice(0, 8)) await core.joinGame(ben, id, NOW);
    await core.joinGame(ben, ids[8], NOW);
    await core.leaveGame(ben, ids[8], NOW);
    await core.cancelGame(viewer, ids[0], NOW);

    expect(earned(await core.joinGame(ben, ids[9], NOW))).toEqual([]); // 9 Joins
    expect(earned(await core.joinGame(ben, ids[10], NOW))).toEqual(["run-it-back"]);
  });
  it("awards an Achievement once, even to simultaneous actions, and keeps it after leaving", async () => {
    const { core } = await setup();
    const { ids } = await hostGames(core, 3);

    const results = await Promise.all([core.joinGame(ben, ids[0], NOW), core.joinGame(ben, ids[1], NOW)]);
    await core.leaveGame(ben, ids[0], NOW);
    await core.leaveGame(ben, ids[1], NOW);

    expect(results.flatMap(earned)).toEqual(["next-up"]);
    expect(earned(await core.joinGame(ben, ids[2], NOW))).toEqual([]);
  });
  it("awards everything a Player's history has reached, whatever action triggers it", async () => {
    const { appwrite, core } = await setup();
    const { ids } = await hostGames(core, 1);
    // 10 ended Check-ins from before Achievements existed, written through the fake: core can only make history that it evaluates.
    for (let i = 0; i < 10; i++)
      await appwrite.deps.tablesDB.createRow({
        databaseId: "courtly",
        tableId: "checkIns",
        rowId: `old-${i}`,
        data: { playerId: ben.id, courtId: "usls-coliseum", endsAt: hoursLater(-3 * i - 1).toISOString(), hidden: false },
      });

    expect(earned(await core.joinGame(ben, ids[0], NOW))).toEqual(["first-bucket", "regular", "next-up"]);
  });
  it("lets the action succeed when awarding fails, and awards on the next action", async () => {
    const { appwrite, core } = await setup();
    const { ids } = await hostGames(core, 1);
    appwrite.failWritesTo("achievements");

    expect(await core.checkIn(ben, "usls-coliseum", atUsls, NOW)).toEqual({ ok: true, earned: [] });
    expect((await core.courtPage(viewer, "usls-coliseum", NOW))?.court.hereNow).toBe(1);
    expect(earned(await core.joinGame(ben, ids[0], NOW))).toEqual(["first-bucket", "next-up"]);
  });
  it("shows each Achievement earned in the feed and the Player's Activity, even one from a hidden Check-in", async () => {
    const { core } = await setup();
    await core.setHideCheckIns(ben, true);
    await checkInAt(core, "usls-coliseum", NOW, ben);
    const achievementsIn = (page: ActivityPage) =>
      page.activities.map((a) => (a.kind === "achievement" ? `${a.player.displayName} earned ${a.achievement.name}` : a.kind));

    expect(achievementsIn(await core.feedPage(viewer))).toEqual(["Ben Reyes earned First Bucket"]);
    expect(achievementsIn(await core.playerActivity(viewer, ben.id))).toEqual(["Ben Reyes earned First Bucket"]);
    expect((await core.feedPage(viewer)).activities[0]).toEqual({
      id: expect.any(String),
      kind: "achievement",
      at: expect.any(String),
      player: { id: ben.id, displayName: "Ben Reyes", photoUrl: null },
      achievement: { key: "first-bucket", name: "First Bucket", description: "Checked in for the first time" },
    });
  });
  it("lists the full catalogue on a profile, earned ones dated, unearned ones with progress, never revoked", async () => {
    const { core } = await setup();
    for (let i = 0; i < 7; i++) await checkInAt(core, i % 2 ? "alijis-covered-court" : "usls-coliseum", hoursLater(i));
    await core.createGame(ben, { courtId: "usls-coliseum", date: "2026-12-07", time: "18:00", maxPlayers: 10 }, NOW);
    const gameId = (await core.courtPage(viewer, "usls-coliseum", NOW))!.games[0].id;
    await core.joinGame(viewer, gameId, NOW);
    await core.leaveGame(viewer, gameId, NOW);

    const { achievements: catalogue, activity } = (await core.profile(viewer, viewer.id))!;

    expect(catalogue.map(({ name, earnedAt, progress }) => [name, earnedAt && "earned", progress])).toEqual([
      ["First Bucket", "earned", "1/1 Check-ins"],
      ["Regular", null, "7/10 Check-ins"],
      ["Court Hopper", null, "2/3 Courts"],
      ["Next Up", "earned", "0/1 Joins"], // kept after leaving
      ["Run It Back", null, "0/10 Joins"],
      ["Shot Caller", null, "0/1 Pickup Games hosted"],
    ]);
    const firstBucket = activity.activities.find((a) => a.kind === "achievement" && a.achievement.key === "first-bucket");
    expect(catalogue[0]).toEqual({
      key: "first-bucket",
      name: "First Bucket",
      description: "Checked in for the first time",
      earnedAt: firstBucket?.at,
      progress: "1/1 Check-ins",
      count: 1,
      target: 1,
    });
    expect(catalogue[1]).toMatchObject({ count: 7, target: 10 });
  });
});

describe("Profiles", () => {
  it("shows a Player's profile, with no position, skill or home Court until they set them", async () => {
    const { core } = await checkInSetup();

    expect(await core.profile(viewer, ben.id)).toMatchObject({
      id: ben.id,
      displayName: "Ben Reyes",
      position: null,
      skill: null,
      homeCourt: null,
    });
  });

  it("has no profile for an unknown Player", async () => {
    const { core } = await checkInSetup();

    expect(await core.profile(viewer, "nobody")).toBeNull();
  });

  it("saves the Player's edits, trimming the display name", async () => {
    const { core } = await checkInSetup();

    const result = await core.updateProfile(viewer, {
      displayName: "  Ana the Guard  ",
      position: "guard",
      skill: "advanced",
      homeCourtId: "usls-coliseum",
    });

    expect(result).toEqual({ ok: true });
    expect(await core.profile(ben, viewer.id)).toMatchObject({
      id: viewer.id,
      displayName: "Ana the Guard",
      position: "guard",
      skill: "advanced",
      homeCourt: { id: "usls-coliseum", name: "USLS Coliseum" },
    });
  });

  it("refuses a blank or overlong display name, an unknown position or skill, and an unknown home Court", async () => {
    const { core } = await checkInSetup();
    const valid = { displayName: "Ana", position: "guard", skill: "beginner", homeCourtId: "usls-coliseum" };

    for (const edit of [
      { displayName: "   " },
      { displayName: "a".repeat(65) },
      { position: "point-guard" },
      { skill: "pro" },
      { homeCourtId: "nowhere-court" },
    ]) {
      expect(await core.updateProfile(viewer, { ...valid, ...edit })).toEqual({ error: "invalid-input" });
    }
    expect(await core.profile(viewer, viewer.id)).toMatchObject({ displayName: "Ana Cruz", position: null, skill: null, homeCourt: null });
  });

  it("accepts a 64-character display name", async () => {
    const { core } = await checkInSetup();

    expect(await core.updateProfile(viewer, { displayName: "a".repeat(64) })).toEqual({ ok: true });
    expect((await core.profile(viewer, viewer.id))?.displayName).toBe("a".repeat(64));
  });

  it("clears position, skill and home Court left empty", async () => {
    const { core } = await checkInSetup();
    await core.updateProfile(viewer, { displayName: "Ana", position: "center", skill: "intermediate", homeCourtId: "usls-coliseum" });

    await core.updateProfile(viewer, { displayName: "Ana" });

    expect(await core.profile(viewer, viewer.id)).toMatchObject({ position: null, skill: null, homeCourt: null });
  });

  it("offers every seeded Court, by name, as a home Court", async () => {
    const { core } = await checkInSetup();

    expect(await core.homeCourtChoices()).toEqual([
      { id: "alijis-covered-court", name: "Alijis Covered Court" },
      { id: "usls-coliseum", name: "USLS Coliseum" },
    ]);
  });
});

/** A JPEG of `size` bytes: the JPEG signature, then zeros. */
function jpeg(size = 1000, type = "image/jpeg") {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return new File([bytes], "photo.jpg", { type });
}

describe("Profile photos", () => {
  it("shows the photo a Player uploads on their profile", async () => {
    const { appwrite, core } = await checkInSetup();
    const photo = jpeg();

    expect(await core.replacePhoto(viewer, photo)).toEqual({ ok: true });

    const { photoUrl } = (await core.profile(ben, viewer.id))!;
    expect(await appwrite.view(photoUrl!)?.bytes()).toEqual(await photo.bytes());
  });

  it("deletes the previous photo when the Player uploads a new one", async () => {
    const { appwrite, core } = await checkInSetup();
    await core.replacePhoto(viewer, jpeg(1000));
    const old = (await core.profile(viewer, viewer.id))!.photoUrl!;

    await core.replacePhoto(viewer, jpeg(2000));

    const { photoUrl } = (await core.profile(viewer, viewer.id))!;
    expect(appwrite.view(old)).toBeUndefined();
    expect(appwrite.view(photoUrl!)?.size).toBe(2000);
  });

  it("refuses anything but a JPEG of at most 1,000,000 bytes, keeping the current photo", async () => {
    const { appwrite, core } = await checkInSetup();
    await core.replacePhoto(viewer, jpeg());
    const current = (await core.profile(viewer, viewer.id))!.photoUrl!;

    for (const file of [
      jpeg(1000, "image/png"),
      new File(["<svg onload=alert(1)>"], "photo.jpg", { type: "image/jpeg" }), // not JPEG bytes
      new File([], "photo.jpg", { type: "image/jpeg" }),
      jpeg(1_000_001),
    ]) {
      expect(await core.replacePhoto(viewer, file)).toEqual({ error: "invalid-input" });
    }
    expect((await core.profile(viewer, viewer.id))!.photoUrl).toBe(current);
    expect(appwrite.view(current)).toBeDefined();
  });

  it("shows the photo in the Player's Activity and on the Court they're at", async () => {
    const { core } = await checkInSetup();
    await core.replacePhoto(viewer, jpeg());
    const { photoUrl } = (await core.profile(viewer, viewer.id))!;

    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);

    expect((await core.feedPage(ben)).activities.map((a) => a.player.photoUrl)).toContain(photoUrl);
    expect((await core.courtPage(ben, "usls-coliseum", NOW))!.court.named).toEqual([{ id: viewer.id, displayName: "Ana Cruz", photoUrl }]);
  });

  it("gives Players without a photo none", async () => {
    const { core } = await checkInSetup();

    expect((await core.profile(viewer, ben.id))!.photoUrl).toBeNull();
  });

  it("accepts a 1,000,000-byte JPEG", async () => {
    const { core } = await checkInSetup();

    expect(await core.replacePhoto(viewer, jpeg(1_000_000))).toEqual({ ok: true });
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

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const later = (ms: number) => new Date(NOW.getTime() + ms);

/** The real seed Courts and seeded Players, as `npm run seed` writes them. */
async function worldSetup() {
  const { appwrite, core } = setup();
  await core.seed(readFileSync(new URL("../../scripts/seed-courts.csv", import.meta.url), "utf8"));
  return { appwrite, core };
}

/** Every listed Pickup Game at every Court, as `as` sees them at `now`. */
async function allGames(core: ReturnType<typeof setup>["core"], as: typeof viewer, now: Date) {
  const { courts } = await core.courtsOverview(as, undefined, now);
  return (await Promise.all(courts.map((c) => core.courtPage(as, c.id, now)))).flatMap((page) => page!.games);
}

describe("Demo world", () => {
  it("fills a stale world relative to now: Players here now, recent Activity, Pickup Games on now and upcoming", async () => {
    const { core } = await worldSetup();

    await core.refreshWorldIfStale(NOW);

    const { courts } = await core.courtsOverview(viewer, undefined, NOW);
    expect(courts.reduce((n, c) => n + c.hereNow, 0)).toBeGreaterThan(0);
    const times = (await core.feedPage(viewer)).activities.map((a) => Date.parse(a.at));
    expect(times.length).toBeGreaterThan(0);
    expect(Math.max(...times)).toBeLessThanOrEqual(NOW.getTime());
    expect(Math.min(...times)).toBeGreaterThan(NOW.getTime() - 4 * DAY);
    const games = await allGames(core, viewer, NOW);
    expect(games.map((g) => g.state)).toEqual(expect.arrayContaining(["on-now", "upcoming"]));
    expect(Math.max(...games.map((g) => Date.parse(g.startsAt)))).toBeLessThanOrEqual(NOW.getTime() + 14 * DAY);
  });
  it("keeps a world refreshed within the hour, and rewrites it relative to now after that", async () => {
    const { core } = await worldSetup();
    const newest = async () => (await core.feedPage(viewer)).activities[0].at;
    await core.refreshWorldIfStale(NOW);
    const first = await newest();

    await core.refreshWorldIfStale(later(59 * 60_000));
    expect(await newest()).toBe(first);

    await core.refreshWorldIfStale(later(61 * 60_000));
    expect(Date.parse(await newest()) - Date.parse(first)).toBe(61 * 60_000);
  });
  it("keeps real Players' own Check-ins, Pickup Games and Achievements, but not their Joins on seeded Pickup Games", async () => {
    const { core } = await worldSetup();
    await core.ensurePlayer({ $id: viewer.id, name: "Ana Cruz", email: "ana@example.com" });
    await core.refreshWorldIfStale(NOW);
    await core.checkIn(viewer, "usls-coliseum", atUsls, NOW);
    await core.createGame(viewer, { courtId: "usls-coliseum", date: "2026-12-10", time: "19:00", maxPlayers: 10 }, NOW);
    const seeded = (await allGames(core, viewer, NOW)).find((g) => g.state === "upcoming" && !g.hosting && !g.cancelled)!;
    expect(await core.joinGame(viewer, seeded.id, NOW)).toMatchObject({ ok: true });

    await core.refreshWorldIfStale(later(2 * HOUR));

    const games = await allGames(core, viewer, later(2 * HOUR));
    expect(games.filter((g) => g.hosting)).toHaveLength(1);
    const rejoined = games.find((g) => g.id === seeded.id)!;
    expect(rejoined.joined).toBe(false);
    expect(rejoined.spotsTaken).toBe(rejoined.roster.length);
    const ana = (await core.profile(viewer, viewer.id))!;
    expect(ana.activity.activities.filter((a) => a.kind !== "achievement").map((a) => a.kind).sort()).toEqual(["check-in", "created"]);
    expect(ana.achievements.filter((a) => a.earnedAt).map((a) => a.key)).toEqual(["first-bucket", "next-up", "shot-caller"]);
  });
  it("logs a failed refresh, still signs the demo visitor in, and retries at the next sign-in", async () => {
    const { appwrite, core } = await worldSetup();
    appwrite.failWritesTo("checkIns");

    const { secret } = await core.startDemo(NOW);

    expect(await core.viewer(secret)).toEqual({ id: DEMO_PLAYER_ID, name: "Demo Player" });
    expect(appwrite.logs()).toEqual(["Demo world refresh failed"]);
    await core.refreshWorldIfStale(later(60_000));
    expect((await core.courtsOverview(viewer, undefined, later(60_000))).courts.some((c) => c.hereNow > 0)).toBe(true);
  });
  it("gives seeded Players the Achievements their seeded history has reached, each just after the action that earned it", async () => {
    const { core } = await worldSetup();
    await core.refreshWorldIfStale(NOW);

    const wrong = [];
    for (const { id } of WORLD.players) {
      const { achievements } = (await core.profile(viewer, id))!;
      const activity = [];
      let cursor: string | undefined;
      do {
        const page = await core.playerActivity(viewer, id, cursor);
        activity.push(...page.activities);
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      const actionTimes = activity.filter((a) => a.kind !== "achievement").map((a) => Date.parse(a.at));
      for (const a of achievements) {
        const [count, target] = a.progress.split(" ")[0].split("/").map(Number);
        const earnedAt = a.earnedAt ? Date.parse(a.earnedAt) : null;
        if ((earnedAt !== null) !== (count === target) || (earnedAt !== null && !actionTimes.includes(earnedAt - 1)))
          wrong.push(`${id} ${a.key}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

/** The Demo Player's profile, with each Achievement as earned or its progress. */
async function demoState(core: ReturnType<typeof setup>["core"]) {
  const { achievements, activity, ...profile } = (await core.profile(demo, demo.id))!;
  return { ...profile, achievements: achievements.map((a) => `${a.key} ${a.earnedAt ? "earned" : a.progress}`), activity };
}

describe("Demo Player reset", () => {
  /** The Demo Player's starting state: 9 Check-ins at 2 Courts, 1 to 9 Joins, nothing hosted. */
  const START = {
    id: DEMO_PLAYER_ID,
    displayName: "Demo Player",
    photoUrl: null,
    position: null,
    skill: null,
    homeCourt: null,
    hideCheckIns: false,
    achievements: [
      "first-bucket earned",
      "regular 9/10 Check-ins",
      "court-hopper 2/3 Courts",
      "next-up earned",
      expect.stringMatching(/^run-it-back [1-9]\/10 Joins$/),
      "shot-caller 0/1 Pickup Games hosted",
    ],
    activity: expect.anything(),
  };

  it("starts the Demo Player with ended Check-ins, Joins on past Pickup Games, First Bucket and Next Up, nothing hosted", async () => {
    const { core } = await worldSetup();

    await core.startDemo(NOW);

    const state = await demoState(core);
    expect(state).toEqual(START);
    expect((await core.courtsOverview(demo, undefined, NOW)).courts.some((c) => c.checkedIn)).toBe(false);
    const joined = state.activity.activities.flatMap((a) => (a.kind === "joined" ? [Date.parse(a.game!.startsAt)] : []));
    expect(joined.length).toBeGreaterThan(0);
    expect(Math.max(...joined)).toBeLessThan(NOW.getTime());
  });
  it("puts the Demo Player back in that starting state after a messy session", async () => {
    const { appwrite, core } = await worldSetup();
    await core.ensurePlayer({ $id: ben.id, name: "Ben Reyes", email: "ben@example.com" });
    await core.startDemo(NOW);
    const spots = async () => Object.fromEntries((await allGames(core, ben, NOW)).map((g) => [g.id, g.spotsTaken]));
    const spotsAtStart = await spots();
    const nearby = (await core.courtsOverview(demo, undefined, NOW)).courts[0];
    const game = { courtId: nearby.id, date: "2026-12-10", time: "19:00", maxPlayers: 10 };

    // Edits the profile, adds a photo, hides Check-ins, Checks in nearby, hosts (Ben joins), joins a seeded game.
    await core.updateProfile(demo, { displayName: "Messy", position: "center", skill: "advanced", homeCourtId: "usls-coliseum" });
    await core.replacePhoto(demo, jpeg());
    const photoUrl = (await core.profile(demo, demo.id))!.photoUrl!;
    await core.setHideCheckIns(demo, true);
    expect(earned(await core.checkIn(demo, nearby.id, undefined, NOW))).toEqual(["regular", "court-hopper"]);
    expect(earned(await core.createGame(demo, game, NOW))).toEqual(["shot-caller"]);
    const games = await allGames(core, demo, NOW);
    await core.joinGame(ben, games.find((g) => g.hosting)!.id, NOW);
    await core.joinGame(demo, games.find((g) => g.state === "upcoming" && !g.hosting && !g.cancelled)!.id, NOW);

    await core.startDemo(later(10 * 60_000));

    expect(await demoState(core)).toEqual(START);
    expect(appwrite.view(photoUrl)).toBeUndefined();
    expect(await spots()).toEqual(spotsAtStart);
    // The demo works again: Checking in nearby (shown to others) earns Regular and Court Hopper, hosting earns Shot Caller.
    const then = later(20 * 60_000);
    expect(earned(await core.checkIn(demo, nearby.id, undefined, then))).toEqual(["regular", "court-hopper"]);
    expect((await core.courtPage(ben, nearby.id, then))!.court.named.map((p) => p.id)).toContain(demo.id);
    expect(earned(await core.createGame(demo, game, then))).toEqual(["shot-caller"]);
  });

  it("leaves spots alone, without a transaction, when the last demo visitor joined and left nothing", async () => {
    const { appwrite, core } = await worldSetup();
    await core.startDemo(NOW);
    let transactions = 0;
    const { createTransaction } = appwrite.deps.tablesDB;
    appwrite.deps.tablesDB.createTransaction = (...args) => (transactions++, createTransaction(...args));

    await core.startDemo(later(10 * 60_000));

    expect(transactions).toBe(0);
    expect(await demoState(core)).toEqual(START);
  });

  it("logs a failed reset and still signs the visitor in", async () => {
    const { appwrite, core } = await worldSetup();
    await core.startDemo(NOW);
    appwrite.failWritesTo("checkIns");

    const { secret } = await core.startDemo(later(10 * 60_000));

    expect(await core.viewer(secret)).toEqual({ id: DEMO_PLAYER_ID, name: "Demo Player" });
    expect(appwrite.logs()).toEqual(["Demo Player reset failed"]);
  });
});

describe("Try demo", () => {
  it("signs the visitor in as the Demo Player", async () => {
    const { core } = setup();
    await core.seed(CSV);

    const session = await core.startDemo(NOW);

    expect(await core.viewer(session.secret)).toEqual({ id: "demo-player", name: "Demo Player" });
  });

  it("signs out the earlier demo visitor when a new one starts", async () => {
    const { core } = setup();
    await core.seed(CSV);

    const first = await core.startDemo(NOW);
    const second = await core.startDemo(NOW);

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
    const { secret } = await core.startDemo(NOW);

    await core.signOut(secret);

    expect(await core.viewer(secret)).toBeNull();
    await expect(core.signOut(secret)).resolves.toBeUndefined();
  });
});

describe("Paused project", () => {
  it("is recognised whatever the visitor was doing", async () => {
    const { appwrite, core } = setup();
    await core.seed(CSV);
    const { secret } = await core.startDemo(NOW);
    appwrite.pause();

    for (const attempt of [core.courtsOverview(viewer, undefined, NOW), core.startDemo(NOW), core.viewer(secret)]) {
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

    expect(player).toEqual({ id: "u1", displayName: "Ana Cruz", photoUrl: null });
  });

  it("names a Player without a Google name after their email's local part", async () => {
    const { core } = setup();

    const player = await core.ensurePlayer({ $id: "u2", name: "", email: "ben.reyes@example.com" });

    expect(player).toEqual({ id: "u2", displayName: "ben.reyes", photoUrl: null });
  });

  it("keeps a returning Player's profile as it is", async () => {
    const { core } = setup();
    await core.ensurePlayer({ $id: "u1", name: "Ana Cruz", email: "ana@example.com" });

    const player = await core.ensurePlayer({ $id: "u1", name: "Ana C. (new Google name)", email: "ana@example.com" });

    expect(player).toEqual({ id: "u1", displayName: "Ana Cruz", photoUrl: null });
  });

  it("creates one Player when two first sign-ins land at once", async () => {
    const { core } = setup();
    const ana = { $id: "u1", name: "Ana Cruz", email: "ana@example.com" };

    const players = await Promise.all([core.ensurePlayer(ana), core.ensurePlayer(ana)]);

    expect(players).toEqual([
      { id: "u1", displayName: "Ana Cruz", photoUrl: null },
      { id: "u1", displayName: "Ana Cruz", photoUrl: null },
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
      photoUrl: null,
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
