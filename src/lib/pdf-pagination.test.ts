import { describe, expect, it } from "vitest";
import { paginateInvoice } from "./pdf-pagination";

describe("invoice PDF pagination", () => {
  it("keeps a product row together and reserves space for repeated headings", () => {
    const pages = paginateInvoice(240, 100, [
      { top: 60, bottom: 90 },
      { top: 90, bottom: 120 },
      { top: 120, bottom: 150 },
      { top: 150, bottom: 180 },
      { top: 180, bottom: 210 },
    ], { headerTop: 40, bodyTop: 60, bottom: 210 });
    expect(pages).toEqual([
      { start: 0, end: 90, repeatHeader: false },
      { start: 90, end: 150, repeatHeader: true },
      { start: 150, end: 230, repeatHeader: true },
      { start: 230, end: 240, repeatHeader: false },
    ]);
  });

  it("moves the totals together to the next page", () => {
    const pages = paginateInvoice(180, 100, [{ top: 80, bottom: 170 }],
      { headerTop: 20, bodyTop: 30, bottom: 70 });
    expect(pages.map((page) => [page.start, page.end])).toEqual([[0, 80], [80, 180]]);
    expect(pages[1]?.repeatHeader).toBe(false);
  });

  it("makes progress even for a block taller than one page", () => {
    const pages = paginateInvoice(250, 100, [{ top: 0, bottom: 250 }],
      { headerTop: 0, bodyTop: 0, bottom: 0 });
    expect(pages.map((page) => page.end)).toEqual([100, 200, 250]);
  });
});