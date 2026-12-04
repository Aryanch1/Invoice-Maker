/**
 * Invoice Maker — core library.
 *
 * Every piece of money math in the app lives in this module. It has no
 * React imports and no DOM access, so it can be unit tested in isolation
 * and reused from any UI. Components call these functions; they never
 * compute totals themselves.
 */

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface InvoiceData {
  id: string;
  businessName: string;
  businessAddress: string;
  businessEmail: string;
  clientName: string;
  clientAddress: string;
  clientEmail: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  items: LineItem[];
  /** Tax charged on the subtotal, as a percentage (e.g. 8.25 means 8.25%). */
  taxPercent: number;
  /** Flat discount amount, subtracted after tax. */
  discount: number;
  notes: string;
  /** ISO 4217 currency code, e.g. "USD", "EUR", "INR". */
  currency: string;
}

export interface Totals {
  subtotal: number;
  taxAmount: number;
  discount: number;
  total: number;
}

/** Round a number to exactly 2 decimal places, safe against float drift. */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

let idCounter = 0;

/** Generate a unique-enough id for items and invoices. */
export function makeId(): string {
  idCounter += 1;
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${idCounter}`;
}

export function createEmptyItem(): LineItem {
  return { id: makeId(), description: "", quantity: 1, rate: 0 };
}

export function createEmptyInvoice(): InvoiceData {
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const toISODate = (d: Date) => d.toISOString().slice(0, 10);
  return {
    id: makeId(),
    businessName: "",
    businessAddress: "",
    businessEmail: "",
    clientName: "",
    clientAddress: "",
    clientEmail: "",
    invoiceNumber: "INV-001",
    issueDate: toISODate(today),
    dueDate: toISODate(due),
    items: [createEmptyItem()],
    taxPercent: 0,
    discount: 0,
    notes: "",
    currency: "USD",
  };
}

/** Return a new invoice with a line item appended. The input is not mutated. */
export function addItem(
  invoice: InvoiceData,
  item: LineItem = createEmptyItem(),
): InvoiceData {
  return { ...invoice, items: [...invoice.items, item] };
}

/** Return a new invoice with the given line item removed. Input is not mutated. */
export function removeItem(invoice: InvoiceData, itemId: string): InvoiceData {
  return { ...invoice, items: invoice.items.filter((it) => it.id !== itemId) };
}

/** Return a new invoice with one line item patched. Input is not mutated. */
export function updateItem(
  invoice: InvoiceData,
  itemId: string,
  patch: Partial<Omit<LineItem, "id">>,
): InvoiceData {
  return {
    ...invoice,
    items: invoice.items.map((it) =>
      it.id === itemId ? { ...it, ...patch } : it,
    ),
  };
}

/** Extended price of one line: quantity × rate, rounded to 2 decimals. */
export function lineTotal(item: LineItem): number {
  const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
  const rate = Number.isFinite(item.rate) ? item.rate : 0;
  return round2(qty * rate);
}

/**
 * Compute the invoice totals.
 *
 * - subtotal: sum of every line total, each rounded to 2 decimals first.
 * - taxAmount: taxPercent applied to the subtotal, rounded to 2 decimals.
 * - total: subtotal + tax − discount, never below zero.
 */
export function computeTotals(invoice: InvoiceData): Totals {
  const subtotal = round2(
    invoice.items.reduce((sum, item) => sum + lineTotal(item), 0),
  );
  const taxPercent = Number.isFinite(invoice.taxPercent)
    ? invoice.taxPercent
    : 0;
  const taxAmount = round2((subtotal * taxPercent) / 100);
  const discount = round2(
    Number.isFinite(invoice.discount) ? Math.max(0, invoice.discount) : 0,
  );
  const total = Math.max(0, round2(subtotal + taxAmount - discount));
  return { subtotal, taxAmount, discount, total };
}

/**
 * Format an amount as money, e.g. formatMoney(1234.5, "USD") → "$1,234.50".
 * Falls back to a plain "CODE 1,234.50" rendering for unknown currency codes.
 */
export function formatMoney(amount: number, currency: string = "USD"): string {
  const value = round2(Number.isFinite(amount) ? amount : 0);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}
