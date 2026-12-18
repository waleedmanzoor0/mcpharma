import { paginateInvoice, type VerticalBlock } from "./pdf-pagination";

export async function downloadElementAsPdf(el: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
  // Fonts must be ready before measuring and capturing the document.
  await document.fonts?.ready;
  const scale = 3;
  let blocks: VerticalBlock[] = [];
  let table = { headerTop: 0, bodyTop: 0, bottom: 0 };
  const canvas = await html2canvas(el, {
    scale,
    windowWidth: 1200,
    useCORS: true,
    backgroundColor: "#ffffff",
    onclone: (doc, clonedEl) => {
      // Export at a consistent paper width, regardless of the editor viewport.
      clonedEl.style.width = "896px";
      clonedEl.style.maxWidth = "none";
      // A capture during the editor's fade-in must never produce a faded PDF.
      let ancestor: HTMLElement | null = clonedEl;
      while (ancestor) {
        ancestor.style.animation = "none";
        ancestor.style.transition = "none";
        ancestor.style.opacity = "1";
        ancestor.style.transform = "none";
        ancestor = ancestor.parentElement;
      }
      clonedEl.querySelectorAll<HTMLElement>("*").forEach((node) => {
        node.style.animation = "none";
        node.style.transition = "none";
      });
      clonedEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select").forEach((f) => {
        const div = doc.createElement("div");
        let text = f.value;
        if (f instanceof HTMLSelectElement) {
          text = f.selectedOptions[0]?.textContent ?? "";
        }
        if (f instanceof HTMLInputElement && f.type === "date" && text) {
          const [y, m, d] = text.split("-");
          text = `${d}/${m}/${y}`;
        }
        div.textContent = text;
        div.className = f.className;
        div.style.whiteSpace = "pre-wrap";
        if (f.classList.contains("text-right")) div.style.textAlign = "right";
        div.style.minHeight = f.tagName === "TEXTAREA" ? `${f.offsetHeight}px` : "1.75rem";
        f.replaceWith(div);
      });
      const origin = clonedEl.getBoundingClientRect().top;
      const bounds = (node: Element): VerticalBlock => {
        const rect = node.getBoundingClientRect();
        return { top: Math.floor((rect.top - origin) * scale), bottom: Math.ceil((rect.bottom - origin) * scale) };
      };
      blocks = Array.from(clonedEl.querySelectorAll("header, section, thead, tbody tr, footer")).map(bounds);
      const heading = clonedEl.querySelector("thead");
      const body = clonedEl.querySelector("tbody");
      if (heading && body) {
        table = { headerTop: bounds(heading).top, bodyTop: bounds(heading).bottom, bottom: bounds(body).bottom };
      }
    },
  });
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const w = pw - margin * 2;
  const pixelsPerMm = canvas.width / w;
  const pages = paginateInvoice(canvas.height, Math.floor((ph - margin * 2) * pixelsPerMm), blocks, table);
  pages.forEach((page, index) => {
    if (index > 0) pdf.addPage();
    const headerHeight = page.repeatHeader ? table.bodyTop - table.headerTop : 0;
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = page.end - page.start + headerHeight;
    const context = slice.getContext("2d");
    if (!context) throw new Error("Could not prepare the invoice PDF.");
    if (headerHeight > 0) {
      context.drawImage(canvas, 0, table.headerTop, canvas.width, headerHeight, 0, 0, canvas.width, headerHeight);
    }
    context.drawImage(canvas, 0, page.start, canvas.width, page.end - page.start,
      0, headerHeight, canvas.width, page.end - page.start);
    // Lossless PNG preserves sharp text without JPEG's cloudy edge artifacts.
    pdf.addImage(slice.toDataURL("image/png"), "PNG", margin, margin, w, slice.height / pixelsPerMm);
  });
  pdf.save(filename);
}
