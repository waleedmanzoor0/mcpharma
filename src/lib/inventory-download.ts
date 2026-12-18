import { expiryLabel, inventoryCsv, type StockProduct } from "./inventory";

export function downloadStockCsv(products: StockProduct[]) {
  const url = URL.createObjectURL(new Blob([inventoryCsv(products)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url; link.download = "MC-Pharma-Stock-List.csv";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function prepareStockPdf(products: StockProduct[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const heading = () => {
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(15);
    pdf.text("MC Pharmaceutical Wholesale Ltd.", 14, 20);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
    pdf.text("Product availability", 14, 29);
    pdf.setFontSize(9); pdf.text(`Stock as at ${new Date().toLocaleDateString("en-GB")}`, 14, 36);
    pdf.setFont("helvetica", "bold");
    pdf.text("Product", 14, 47); pdf.text("Batch No.", 116, 47); pdf.text("Expiry date", 147, 47); pdf.text("In stock", 196, 47, { align: "right" });
    pdf.line(14, 50, 196, 50);
    pdf.setFont("helvetica", "normal");
  };
  heading(); let y = 57;
  for (const p of products) {
    const nameLines = pdf.splitTextToSize(p.name, 96) as string[];
    const batchLines = pdf.splitTextToSize(p.batchNo || "-", 27) as string[];
    const height = Math.max(nameLines.length, batchLines.length) * 4.5 + 6;
    if (y + height > 277) { pdf.addPage(); heading(); y = 57; }
    pdf.text(nameLines, 14, y); pdf.text(batchLines, 116, y);
    pdf.text(p.expDate ? expiryLabel(p.expDate) : "-", 147, y);
    pdf.text(String(p.quantity), 196, y, { align: "right" });
    y += height;
  }
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) { pdf.setPage(page); pdf.setFontSize(8); pdf.text(`${page} / ${pages}`, 196, 287, { align: "right" }); }
  return pdf;
}