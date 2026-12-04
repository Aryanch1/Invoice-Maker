import { describe, it, expect } from "vitest";
import {
  addItem,
  removeItem,
  updateItem,
  computeTotals,
  lineTotal,
  formatMoney,
  round2,
  createEmptyInvoice,
  type InvoiceData,
  type LineItem,
} from "./invoice";

function item(partial: Partial<LineItem> & { id: string }): LineItem {
  return { description: "", quantity: 1, rate: 0, ...partial };
}

function invoiceWith(partial: Partial<InvoiceData>): InvoiceData {
  return { ...createEmptyInvoice(), items: [], ...partial };
}

describe("computeTotals", () => {
  it("returns all zeros for an empty invoice", () => {
    const totals = computeTotals(invoiceWith({ items: [] }));
    expect(totals).toEqual({
      subtotal: 0,
      taxAmount: 0,
      discount: 0,
      total: 0,
    });
  });

  it("sums a single line item", () => {
    const totals = computeTotals(
      invoiceWith({ items: [item({ id: "a", quantity: 2, rate: 50 })] }),
    );
    expect(totals.subtotal).toBe(100);
    expect(totals.total).toBe(100);
  });

  it("sums multiple line items", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [
          item({ id: "a", quantity: 2, rate: 50 }),
          item({ id: "b", quantity: 3, rate: 25.5 }),
          item({ id: "c", quantity: 1, rate: 10 }),
        ],
      }),
    );
    expect(totals.subtotal).toBe(186.5);
    expect(totals.total).toBe(186.5);
  });

  it("applies tax on the subtotal", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [item({ id: "a", quantity: 1, rate: 200 })],
        taxPercent: 10,
      }),
    );
    expect(totals.subtotal).toBe(200);
    expect(totals.taxAmount).toBe(20);
    expect(totals.total).toBe(220);
  });

  it("applies a flat discount", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [item({ id: "a", quantity: 1, rate: 200 })],
        discount: 25,
      }),
    );
    expect(totals.discount).toBe(25);
    expect(totals.total).toBe(175);
  });

  it("applies tax and discount together", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [
          item({ id: "a", quantity: 2, rate: 100 }),
          item({ id: "b", quantity: 1, rate: 50 }),
        ],
        taxPercent: 8,
        discount: 20,
      }),
    );
    expect(totals.subtotal).toBe(250);
    expect(totals.taxAmount).toBe(20);
    expect(totals.total).toBe(250);
  });

  it("handles fractional tax percentages", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [item({ id: "a", quantity: 1, rate: 100 })],
        taxPercent: 8.25,
      }),
    );
    expect(totals.taxAmount).toBe(8.25);
    expect(totals.total).toBe(108.25);
  });

  it("never lets the total go below zero when the discount is too large", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [item({ id: "a", quantity: 1, rate: 40 })],
        discount: 100,
      }),
    );
    expect(totals.total).toBe(0);
  });

  it("treats quantity zero lines as zero", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [
          item({ id: "a", quantity: 0, rate: 999 }),
          item({ id: "b", quantity: 1, rate: 10 }),
        ],
      }),
    );
    expect(totals.subtotal).toBe(10);
    expect(totals.total).toBe(10);
  });
});

describe("rounding", () => {
  it("rounds 0.1 + 0.2 style float drift away", () => {
    const totals = computeTotals(
      invoiceWith({
        items: [
          item({ id: "a", quantity: 1, rate: 0.1 }),
          item({ id: "b", quantity: 1, rate: 0.2 }),
        ],
      }),
    );
    expect(totals.subtotal).toBe(0.3);
    expect(totals.total).toBe(0.3);
  });

  it("rounds repeated prices like 3 × 33.33 to 99.99", () => {
    const totals = computeTotals(
      invoiceWith({ items: [item({ id: "a", quantity: 3, rate: 33.33 })] }),
    );
    expect(totals.subtotal).toBe(99.99);
  });

  it("round2 rounds half up at the third decimal", () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.675)).toBe(2.68);
    expect(round2(10)).toBe(10);
  });

  it("lineTotal rounds quantity × rate", () => {
    expect(lineTotal(item({ id: "a", quantity: 7, rate: 14.285 })) ).toBe(100);
  });
});

describe("addItem / removeItem / updateItem", () => {
  it("addItem appends a line without mutating the original invoice", () => {
    const original = invoiceWith({
      items: [item({ id: "a", quantity: 1, rate: 10 })],
    });
    const next = addItem(original, item({ id: "b", quantity: 1, rate: 5 }));
    expect(next.items).toHaveLength(2);
    expect(original.items).toHaveLength(1);
    expect(computeTotals(next).subtotal).toBe(15);
  });

  it("removeItem removes only the matching line", () => {
    const original = invoiceWith({
      items: [
        item({ id: "a", quantity: 1, rate: 10 }),
        item({ id: "b", quantity: 1, rate: 5 }),
      ],
    });
    const next = removeItem(original, "a");
    expect(next.items).toHaveLength(1);
    expect(next.items[0].id).toBe("b");
    expect(original.items).toHaveLength(2);
  });

  it("updateItem patches one line and leaves the others alone", () => {
    const original = invoiceWith({
      items: [
        item({ id: "a", quantity: 1, rate: 10 }),
        item({ id: "b", quantity: 1, rate: 5 }),
      ],
    });
    const next = updateItem(original, "b", { quantity: 4 });
    expect(next.items[1].quantity).toBe(4);
    expect(next.items[0].quantity).toBe(1);
    expect(computeTotals(next).subtotal).toBe(30);
  });
});

describe("formatMoney", () => {
  it("formats USD with a symbol, thousands separator, and 2 decimals", () => {
    expect(formatMoney(1234.5, "USD")).toBe("$1,234.50");
  });

  it("formats zero", () => {
    expect(formatMoney(0, "USD")).toBe("$0.00");
  });

  it("formats other currencies with their own symbol", () => {
    expect(formatMoney(1234.5, "EUR")).toBe("€1,234.50");
    expect(formatMoney(1234.5, "GBP")).toBe("£1,234.50");
  });

  it("rounds before formatting", () => {
    expect(formatMoney(9.999, "USD")).toBe("$10.00");
  });
});
