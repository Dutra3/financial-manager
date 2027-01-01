import { describe, it, expect } from "vitest";
import { coverCrop } from "./image";

describe("coverCrop", () => {
    it("crops the sides of a landscape image", () => {
        expect(coverCrop(400, 200)).toEqual({ sx: 100, sy: 0, side: 200 });
    });

    it("crops the top and bottom of a portrait image", () => {
        expect(coverCrop(200, 500)).toEqual({ sx: 0, sy: 150, side: 200 });
    });

    it("keeps a square image as is", () => {
        expect(coverCrop(300, 300)).toEqual({ sx: 0, sy: 0, side: 300 });
    });
});
