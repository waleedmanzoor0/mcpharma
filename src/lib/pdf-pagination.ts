export type VerticalBlock = { top: number; bottom: number };
export type PdfSlice = { start: number; end: number; repeatHeader: boolean };

// Coordinates are canvas pixels; page boundaries must not bisect ordinary rows.
export function paginateInvoice(
  height: number,
  pageHeight: number,
  blocks: VerticalBlock[],
  table: { headerTop: number; bodyTop: number; bottom: number },
): PdfSlice[] {
  const pages: PdfSlice[] = [];
  let start = 0;
  while (start < height) {
    const repeatHeader = start >= table.bodyTop && start < table.bottom;
    const headerHeight = repeatHeader ? table.bodyTop - table.headerTop : 0;
    const limit = Math.min(height, start + Math.max(1, pageHeight - headerHeight));
    const crossing = blocks.find((block) => block.top < limit && block.bottom > limit && block.top > start);
    const end = crossing ? crossing.top : limit;
    pages.push({ start, end, repeatHeader });
    start = end;
  }
  return pages;
}