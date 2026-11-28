import React, { useEffect, useState } from "react";
import { api, rupees } from "../api";

// Same categories as the AI inspection, so the listing flows straight into it
const CATEGORIES = [
  ["smartphones", "Smartphone / Mobile"],
  ["laptops", "Laptop / Computer"],
  ["tablets", "Tablet / iPad"],
  ["cameras", "Camera"],
  ["audio", "Audio / Headphones"],
  ["gaming", "Gaming Console"],
];
const EMPTY = { title: "", category: "smartphones", price: "", location: "", description: "" };
const STATUS = {
  active: ["Live", "alert-success"],
  review: ["Admin review", "alert-warning"],
  sold: ["Sold", "alert-info"],
};

export default function Sell({ onStartInspection }) {
  const [form, setForm] = useState(EMPTY);
  const [mine, setMine] = useState([]);
  const [msg, setMsg] = useState(null);

  const load = () => api("/listings/mine").then(setMine).catch((e) => setMsg({ type: "danger", text: e.message }));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const l = await api("/listings", { method: "POST", body: { ...form, price: Number(form.price) } });
      setForm(EMPTY);
      onStartInspection(l);              // step 2 happens in the AI inspection: photos + interview
    } catch (err) {
      setMsg({ type: "danger", text: err.message });
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`Remove "${l.title}" from the marketplace?`)) return;
    try {
      await api(`/listings/${l.id}`, { method: "PUT", body: { status: "removed" } });
      load();
    } catch (err) { setMsg({ type: "danger", text: err.message }); }
  };

  return (
    <div className="mk-stack">
      <div className="page-header">
        <h1 className="page-title">Sell an item</h1>
        <p className="page-subtitle">
          Two steps: enter the details, then the AI inspection takes your photos and grades the item.
          You only upload photos once.
        </p>
      </div>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <form className="card mk-stack" onSubmit={create}>
        <h3 className="card-title">1. Item details</h3>
        <div className="mk-two">
          <div className="form-group"><label className="form-label">Title</label>
            <input className="form-input" value={form.title} onChange={set("title")} placeholder="iPhone 12, 128 GB" required /></div>
          <div className="form-group"><label className="form-label">Category</label>
            <select className="form-select" value={form.category} onChange={set("category")}>
              {CATEGORIES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select></div>
          <div className="form-group"><label className="form-label">Price (₹)</label>
            <input className="form-input" type="number" min="1" value={form.price} onChange={set("price")} required /></div>
          <div className="form-group"><label className="form-label">Location</label>
            <input className="form-input" value={form.location} onChange={set("location")} placeholder="Udupi" /></div>
        </div>
        <div className="form-group"><label className="form-label">Description</label>
          <textarea className="form-textarea" rows={3} value={form.description} onChange={set("description")} /></div>
        <button className="btn btn-primary">Next: photos &amp; AI inspection →</button>
      </form>

      <div className="card mk-stack">
        <h3 className="card-title">My listings</h3>
        {mine.length === 0 ? <p className="mk-muted">Nothing listed yet.</p> : (
          <table className="data-table">
            <thead><tr><th>Item</th><th>Price</th><th>Grade</th><th>Photos</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {mine.map((l) => {
                const [label, cls] = STATUS[l.status] || [l.status, ""];
                return (
                  <tr key={l.id}>
                    <td>{l.title}</td>
                    <td>{rupees(l.price)}</td>
                    <td>{l.grade ? `${l.grade} · ${l.grade_score}/100` : <span className="mk-muted">Not graded</span>}</td>
                    <td>{l.images.length}</td>
                    <td><span className={`alert ${cls}`} style={{ padding: "2px 10px", display: "inline-block" }}>{label}</span></td>
                    <td className="mk-row">
                      {l.status !== "sold" && (
                        <button className="btn btn-primary" onClick={() => onStartInspection(l)}>
                          {l.grade ? "Re-inspect" : "Start inspection"}
                        </button>
                      )}
                      {l.status !== "sold" && <button className="btn btn-danger" onClick={() => remove(l)}>Remove</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
