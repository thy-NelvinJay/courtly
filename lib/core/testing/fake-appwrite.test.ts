import { createFakeAppwrite } from "./fake-appwrite.ts";

const at = { databaseId: "courtly" };

describe("fake Appwrite", () => {
  it("enforces unique indexes and required columns from appwrite.config.json", async () => {
    const { tablesDB } = createFakeAppwrite().deps;
    const join = { gameId: "g1", playerId: "p1", isHost: false };
    await tablesDB.upsertRow({ ...at, tableId: "joins", rowId: "j1", data: join });

    await expect(
      tablesDB.upsertRow({ ...at, tableId: "joins", rowId: "j2", data: join }),
    ).rejects.toMatchObject({ code: 409, type: "row_already_exists" });
    await expect(
      tablesDB.upsertRow({ ...at, tableId: "joins", rowId: "j3", data: { gameId: "g1" } }),
    ).rejects.toMatchObject({ code: 400, type: "row_invalid_structure" });
  });

  it("rejects a query on a column the table doesn't have", async () => {
    const { tablesDB } = createFakeAppwrite().deps;

    await expect(
      tablesDB.listRows({ ...at, tableId: "courts", queries: ['{"method":"equal","attribute":"nope","values":[1]}'] }),
    ).rejects.toMatchObject({ code: 400, type: "general_query_invalid" });
  });

  it("returns 25 rows when no limit is sent, like Appwrite", async () => {
    const { tablesDB } = createFakeAppwrite().deps;
    for (let i = 0; i < 30; i++)
      await tablesDB.upsertRow({
        ...at,
        tableId: "achievements",
        rowId: `a${i}`,
        data: { playerId: `p${i}`, achievementKey: "first-bucket" },
      });

    const page = await tablesDB.listRows({ ...at, tableId: "achievements" });
    expect(page.rows).toHaveLength(25);
    expect(page.total).toBe(30);
  });
});
