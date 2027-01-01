import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { parseLocalDate } from "./date";

describe("parseLocalDate", () => {
    beforeAll(() => { vi.stubEnv("TZ", "America/Sao_Paulo"); });
    afterAll(() => { vi.unstubAllEnvs(); });

    it("keeps the calendar day in negative-offset timezones", () => {
        const d = parseLocalDate("2026-11-01");
        expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 10, 1]);
    });

    it("documents the bug it avoids: new Date() shifts to the previous day", () => {
        const d = new Date("2026-11-01");
        expect(d.getDate()).toBe(31);
    });

    it("ignores a time suffix and falls back for non-date strings", () => {
        expect(parseLocalDate("2026-03-05T10:00:00").getDate()).toBe(5);
        expect(Number.isNaN(parseLocalDate("nope").getTime())).toBe(true);
    });
});
