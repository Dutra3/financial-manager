import { describe, it, expect } from "vitest";
import { getInitials } from "./initials";

describe("getInitials", () => {
    it("uses the first and last word of the name", () => {
        expect(getInitials("Ana Maria Souza")).toBe("AS");
        expect(getInitials("  gabriel dutra ")).toBe("GD");
    });

    it("uses a single letter for a one-word name", () => {
        expect(getInitials("Ana")).toBe("A");
    });

    it("falls back to the e-mail when there is no name", () => {
        expect(getInitials("", "ana.souza@test.com")).toBe("AS");
        expect(getInitials(undefined, "preview@test.com")).toBe("P");
        expect(getInitials(null, "joao_pedro-lima@test.com")).toBe("JP");
    });

    it("returns a question mark only when there is nothing to use", () => {
        expect(getInitials("", "")).toBe("?");
        expect(getInitials()).toBe("?");
    });
});
