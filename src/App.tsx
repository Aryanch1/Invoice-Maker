import { useEffect, useMemo, useState } from "react";
import {
  addItem,
  removeItem,
  updateItem,
  computeTotals,
  lineTotal,
  formatMoney,
  createEmptyInvoice,
  createEmptyItem,
  type InvoiceData,
} from "./lib/invoice";

const STORAGE_KEY = "invoice-maker:invoices";
const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD", "JPY"];

function loadSaved(): InvoiceData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InvoiceData[]) : [];
  } catch {
    return [];
  }
}

function Field(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

export default function App() {
  const [invoice, setInvoice] = useState<InvoiceData>(() =>
    createEmptyInvoice(),
  );
  const [saved, setSaved] = useState<InvoiceData[]>(() => loadSaved());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Storage full or unavailable: the app keeps working in memory.
    }
  }, [saved]);

  const totals = useMemo(() => computeTotals(invoice), [invoice]);
  const money = (n: number) => formatMoney(n, invoice.currency);
  const set = (patch: Partial<InvoiceData>) =>
    setInvoice((inv) => ({ ...inv, ...patch }));

  const handleSave = () => {
    setSaved((list) => {
      const rest = list.filter((inv) => inv.id !== invoice.id);
      return [invoice, ...rest];
    });
  };

  const handleNew = () => setInvoice(createEmptyInvoice());

  const handleOpen = (id: string) => {
    const found = saved.find((inv) => inv.id === id);
    if (found) setInvoice(found);
  };

  const handleDelete = (id: string) =>
    setSaved((list) => list.filter((inv) => inv.id !== id));

  return (
    <div className="app">
      <header className="topbar screen-only">
        <h1>Invoice Maker</h1>
        <div className="topbar-actions">
          <button type="button" className="btn" onClick={handleNew}>
            New invoice
          </button>
          <button type="button" className="btn" onClick={handleSave}>
            Save invoice
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => window.print()}
          >
            Print
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="editor screen-only" aria-label="Invoice editor">
          <div className="card">
            <h2>Your business</h2>
            <Field
              label="Business name"
              value={invoice.businessName}
              onChange={(v) => set({ businessName: v })}
              placeholder="Acme Studio"
            />
            <Field
              label="Address"
              value={invoice.businessAddress}
              onChange={(v) => set({ businessAddress: v })}
              placeholder="123 Main St, Springfield"
            />
            <Field
              label="Email"
              type="email"
              value={invoice.businessEmail}
              onChange={(v) => set({ businessEmail: v })}
              placeholder="hello@acme.example"
            />
          </div>

          <div className="card">
            <h2>Client</h2>
            <Field
              label="Client name"
              value={invoice.clientName}
              onChange={(v) => set({ clientName: v })}
              placeholder="Globex Corporation"
            />
            <Field
              label="Address"
              value={invoice.clientAddress}
              onChange={(v) => set({ clientAddress: v })}
              placeholder="456 Oak Ave, Shelbyville"
            />
            <Field
              label="Email"
              type="email"
              value={invoice.clientEmail}
              onChange={(v) => set({ clientEmail: v })}
              placeholder="ap@globex.example"
            />
          </div>

          <div className="card">
            <h2>Invoice details</h2>
            <div className="field-row">
              <Field
                label="Invoice number"
                value={invoice.invoiceNumber}
                onChange={(v) => set({ invoiceNumber: v })}
              />
              <label className="field">
                <span>Currency</span>
                <select
                  value={invoice.currency}
                  onChange={(e) => set({ currency: e.target.value })}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="field-row">
              <Field
                label="Issue date"
                type="date"
                value={invoice.issueDate}
                onChange={(v) => set({ issueDate: v })}
              />
              <Field
                label="Due date"
                type="date"
                value={invoice.dueDate}
                onChange={(v) => set({ dueDate: v })}
              />
            </div>
          </div>

          <div className="card">
            <h2>Line items</h2>
            <div className="items-editor">
              {invoice.items.map((item) => (
                <div className="item-row" key={item.id}>
                  <input
                    className="item-desc"
                    type="text"
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) =>
                      setInvoice((inv) =>
                        updateItem(inv, item.id, {
                          description: e.target.value,
                        }),
                      )
                    }
                  />
                  <input
                    className="item-num"
                    type="number"
                    min="0"
                    step="any"
                    aria-label="Quantity"
                    value={item.quantity}
                    onChange={(e) =>
                      setInvoice((inv) =>
                        updateItem(inv, item.id, {
                          quantity: Number(e.target.value),
                        }),
                      )
                    }
                  />
                  <input
                    className="item-num"
                    type="number"
                    min="0"
                    step="any"
                    aria-label="Rate"
                    value={item.rate}
                    onChange={(e) =>
                      setInvoice((inv) =>
                        updateItem(inv, item.id, {
                          rate: Number(e.target.value),
                        }),
                      )
                    }
                  />
                  <span className="item-line-total">
                    {money(lineTotal(item))}
                  </span>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() =>
                      setInvoice((inv) => removeItem(inv, item.id))
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn"
              onClick={() =>
                setInvoice((inv) => addItem(inv, createEmptyItem()))
              }
            >
              Add item
            </button>
          </div>

          <div className="card">
            <h2>Adjustments and notes</h2>
            <div className="field-row">
              <label className="field">
                <span>Tax (%)</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={invoice.taxPercent}
                  onChange={(e) =>
                    set({ taxPercent: Number(e.target.value) })
                  }
                />
              </label>
              <label className="field">
                <span>Discount (flat amount)</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={invoice.discount}
                  onChange={(e) => set({ discount: Number(e.target.value) })}
                />
              </label>
            </div>
            <label className="field">
              <span>Notes</span>
              <textarea
                rows={3}
                value={invoice.notes}
                placeholder="Payment terms, thank you note, bank details…"
                onChange={(e) => set({ notes: e.target.value })}
              />
            </label>
          </div>

          <div className="card">
            <h2>Saved invoices</h2>
            {saved.length === 0 ? (
              <p className="muted">
                Nothing saved yet. Fill in an invoice and press Save invoice.
              </p>
            ) : (
              <ul className="saved-list">
                {saved.map((inv) => (
                  <li key={inv.id} className="saved-row">
                    <button
                      type="button"
                      className="saved-open"
                      onClick={() => handleOpen(inv.id)}
                    >
                      <strong>{inv.invoiceNumber || "Untitled"}</strong>
                      <span>
                        {inv.clientName || "No client"} ·{" "}
                        {formatMoney(computeTotals(inv).total, inv.currency)}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      onClick={() => handleDelete(inv.id)}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="preview-wrap" aria-label="Invoice preview">
          <div className="invoice-doc">
            <div className="doc-head">
              <div>
                <div className="doc-business">
                  {invoice.businessName || "Your Business"}
                </div>
                {invoice.businessAddress && (
                  <div className="doc-sub">{invoice.businessAddress}</div>
                )}
                {invoice.businessEmail && (
                  <div className="doc-sub">{invoice.businessEmail}</div>
                )}
              </div>
              <div className="doc-title">
                <div className="doc-invoice-word">INVOICE</div>
                <div className="doc-sub">#{invoice.invoiceNumber}</div>
              </div>
            </div>

            <div className="doc-meta">
              <div>
                <div className="doc-label">Billed to</div>
                <div className="doc-client">
                  {invoice.clientName || "Client name"}
                </div>
                {invoice.clientAddress && (
                  <div className="doc-sub">{invoice.clientAddress}</div>
                )}
                {invoice.clientEmail && (
                  <div className="doc-sub">{invoice.clientEmail}</div>
                )}
              </div>
              <div className="doc-dates">
                <div>
                  <span className="doc-label">Issued</span>{" "}
                  {invoice.issueDate || "—"}
                </div>
                <div>
                  <span className="doc-label">Due</span>{" "}
                  {invoice.dueDate || "—"}
                </div>
              </div>
            </div>

            <table className="doc-table">
              <thead>
                <tr>
                  <th className="col-desc">Description</th>
                  <th className="col-num">Qty</th>
                  <th className="col-num">Rate</th>
                  <th className="col-num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="doc-empty">
                      No line items yet.
                    </td>
                  </tr>
                ) : (
                  invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="col-desc">
                        {item.description || "Item"}
                      </td>
                      <td className="col-num">{item.quantity}</td>
                      <td className="col-num">{money(item.rate)}</td>
                      <td className="col-num">{money(lineTotal(item))}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="doc-totals">
              <div className="totals-row">
                <span>Subtotal</span>
                <span>{money(totals.subtotal)}</span>
              </div>
              <div className="totals-row">
                <span>Tax ({invoice.taxPercent || 0}%)</span>
                <span>{money(totals.taxAmount)}</span>
              </div>
              <div className="totals-row">
                <span>Discount</span>
                <span>−{money(totals.discount)}</span>
              </div>
              <div className="totals-row totals-grand">
                <span>Total due</span>
                <span>{money(totals.total)}</span>
              </div>
            </div>

            {invoice.notes && (
              <div className="doc-notes">
                <div className="doc-label">Notes</div>
                <p>{invoice.notes}</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
