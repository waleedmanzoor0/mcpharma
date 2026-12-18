import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  capture: vi.fn(),
  addImage: vi.fn(),
  save: vi.fn(),
  addPage: vi.fn(),
}));

vi.mock("html2canvas-pro", () => ({ default: mocks.capture }));
vi.mock("jspdf", () => ({
  jsPDF: class {
    internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
    addImage = mocks.addImage;
    addPage = mocks.addPage;
    save = mocks.save;
  },
}));

import { downloadElementAsPdf } from "./pdf";

afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); document.body.innerHTML = ""; });

describe("PDF clarity", () => {
  it("exports high-resolution lossless pages and removes capture-time fading", async () => {
    const parent = document.createElement("div");
    parent.style.opacity = "0.3";
    const article = document.createElement("article");
    article.style.animation = "doc-in 0.35s ease-out";
    article.innerHTML = '<input value="Amoxicillin 500mg"><table><thead><tr><th>Product</th></tr></thead><tbody><tr><td>Batch 123</td></tr></tbody></table>';
    parent.append(article);
    document.body.append(parent);
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    const encode = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,lossless");
    mocks.capture.mockImplementation(async (el, options) => {
      options.onclone(document, el);
      return { width: 896 * options.scale, height: 1200 };
    });

    await downloadElementAsPdf(article, "Invoice-test.pdf");

    expect(mocks.capture.mock.calls[0]?.[1].scale).toBe(3);
    expect(article.style.width).toBe("896px");
    expect(article.style.animation).toBe("none");
    expect(parent.style.opacity).toBe("1");
    expect(article.querySelector("input")).toBeNull();
    expect(article.textContent).toContain("Amoxicillin 500mg");
    expect(encode).toHaveBeenCalledWith("image/png");
    expect(mocks.addImage).toHaveBeenCalledWith("data:image/png;base64,lossless", "PNG", 8, 8, 194, expect.any(Number));
    expect(mocks.save).toHaveBeenCalledWith("Invoice-test.pdf");
  });
});