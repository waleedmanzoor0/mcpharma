import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeliveryReceipt } from "./delivery-receipt";

vi.mock("@/lib/pdf", () => ({ downloadElementAsPdf: vi.fn() }));
afterEach(cleanup);

describe("standalone delivery note", () => {
  it("fills the selected saved customer's name and address and replaces both when switching", () => {
    render(<DeliveryReceipt companyAddress="Company address" customers={[
      { id: "first", name: "First Pharmacy", address: "10 First Street\nLondon" },
      { id: "second", name: "Second Pharmacy", address: "20 Second Street\nNottingham" },
    ]} />);
    fireEvent.change(screen.getByLabelText("Delivery customer"), { target: { value: "first" } });
    expect(screen.getByLabelText("Delivery customer name")).toHaveValue("First Pharmacy");
    expect(screen.getByLabelText("Delivery address")).toHaveValue("10 First Street\nLondon");
    fireEvent.change(screen.getByLabelText("Delivery customer"), { target: { value: "second" } });
    expect(screen.getByLabelText("Delivery customer name")).toHaveValue("Second Pharmacy");
    expect(screen.getByLabelText("Delivery address")).toHaveValue("20 Second Street\nNottingham");
  });

  it("keeps delivery information together in the export document", () => {
    render(<DeliveryReceipt companyAddress="Company address" />);
    fireEvent.change(screen.getByLabelText("Delivery address"), { target: { value: "Test Pharmacy\n25 Sample Street" } });
    fireEvent.change(screen.getByLabelText("Delivery date"), { target: { value: "2026-11-13" } });
    fireEvent.change(screen.getByLabelText("Delivery time"), { target: { value: "14:30" } });
    fireEvent.change(screen.getByLabelText("Receiver’s name"), { target: { value: "Test Receiver" } });
    fireEvent.change(screen.getByLabelText("Number of boxes"), { target: { value: "6" } });
    const preview = screen.getByRole("article", { name: "Delivery Note preview" });
    expect(preview.textContent).toContain("Test Pharmacy\n25 Sample Street");
    expect(preview.textContent).toContain("13/11/2026");
    expect(preview.textContent).toContain("14:30");
    expect(preview.textContent).toContain("Test Receiver");
    expect(preview.textContent).toContain("6");
  });
});