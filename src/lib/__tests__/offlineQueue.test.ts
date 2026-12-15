import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  enqueueSave,
  listQueuedSaves,
  removeQueuedSave,
  resetOfflineDbForTest,
} from "../offlineQueue";

describe("offlineQueue", () => {
  beforeEach(() => {
    resetOfflineDbForTest();
  });

  it("enqueues, lists in chronological order, and removes saves", async () => {
    await enqueueSave({
      localId: "q2",
      type: "text",
      text: "second",
      tags: [],
      createdAt: 200,
    });
    await enqueueSave({
      localId: "q1",
      type: "link",
      text: "",
      url: "https://example.com",
      tags: [],
      createdAt: 100,
    });

    const list = await listQueuedSaves();
    expect(list.map((x) => x.localId)).toEqual(["q1", "q2"]);

    await removeQueuedSave("q1");
    const after = await listQueuedSaves();
    expect(after.map((x) => x.localId)).toEqual(["q2"]);
  });
});
