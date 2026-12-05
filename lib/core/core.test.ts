import { createCore, isProjectPaused } from "./index.ts";
import { createFakeAppwrite } from "./testing/fake-appwrite.ts";

const CSV = `name,address,lat,lng,hoops,indoor,timeZone
"USLS Coliseum","Gallardo Street, Villamonte, Bacolod","10.67866","122.96133",2,true,Asia/Manila
"Alijis Covered Court","Alijis, Bacolod","10.63671","122.95036",1,false,Asia/Manila
`;

const viewer = { id: "demo-player", name: "Demo Player" };

function setup() {
  const appwrite = createFakeAppwrite();
  return { appwrite, core: createCore(appwrite.deps) };
}

describe("Court Directory", () => {
  it("lists seeded Courts by name with their attributes", async () => {
    const { core } = setup();
    await core.seed(CSV);

    expect(await core.listCourts(viewer)).toEqual([
      {
        id: "alijis-covered-court",
        name: "Alijis Covered Court",
        address: "Alijis, Bacolod",
        lat: 10.63671,
        lng: 122.95036,
        hoops: 1,
        indoor: false,
        timeZone: "Asia/Manila",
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
      },
    ]);
  });
});

describe("Seeding", () => {
  it("is idempotent", async () => {
    const { core } = setup();
    await core.seed(CSV);
    await core.seed(CSV);

    expect(await core.listCourts(viewer)).toHaveLength(2);
  });

  it("rejects an invalid Court row and names its line", async () => {
    const { core } = setup();
    const bad = CSV + `"Nowhere Court","Somewhere","north","122.9",2,true,Asia/Manila\n`;

    await expect(core.seed(bad)).rejects.toThrow("line 4");
    expect(await core.listCourts(viewer)).toEqual([]);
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

describe("Paused project", () => {
  it("is recognised whatever the visitor was doing", async () => {
    const { appwrite, core } = setup();
    await core.seed(CSV);
    const { secret } = await core.startDemo();
    appwrite.pause();

    for (const attempt of [core.listCourts(viewer), core.startDemo(), core.viewer(secret)]) {
      const error = await attempt.catch((e: unknown) => e);
      expect(isProjectPaused(error)).toBe(true);
    }
    expect(isProjectPaused(new Error("network down"))).toBe(false);
  });
});
