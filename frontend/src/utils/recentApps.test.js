import { describe, expect, it } from "vitest";
import { getRecentStorageKey } from "./recentApps";

describe("recent app storage", () => {
  it("keeps recent apps separate for each account and role", () => {
    const superadminKey = getRecentStorageKey({ id: "1", role: "super_user" });
    const adminKey = getRecentStorageKey({ id: "2", role: "admin" });
    const schoolKey = getRecentStorageKey({ npsn: "12345678", role: "school_user" });

    expect(new Set([superadminKey, adminKey, schoolKey]).size).toBe(3);
  });

  it("treats the superadmin role alias as the same role", () => {
    expect(getRecentStorageKey({ id: "1", role: "superadmin" }))
      .toBe(getRecentStorageKey({ id: "1", role: "super_user" }));
  });
});
