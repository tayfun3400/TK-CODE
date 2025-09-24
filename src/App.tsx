import React, { useState, useEffect } from "react";

// WarehouseInventory.jsx
// Tek dosyalık React + Tailwind depo stok uygulaması
// Özellikler:
// - Ürün ekle/düzenle/sil
// - Stok artır/azalt
// - Arama & filtreleme
// - CSV dışa aktar / içe aktar
// - LocalStorage ile kalıcı saklama

export default function WarehouseInventory() {
  const STORAGE_KEY = "warehouse_inventory_v1";

  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ sku: "", name: "", qty: 0, location: "" });

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setItems(JSON.parse(raw));
      } catch (e) {
        console.error("LocalStorage parse error", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function resetForm() {
    setForm({ sku: "", name: "", qty: 0, location: "" });
    setEditing(null);
  }

  function handleAddOrUpdate(e) {
    e.preventDefault();
    const { sku, name, qty, location } = form;
    if (!name.trim()) return alert("Ürün adı gerekli.");

    if (editing != null) {
      setItems((prev) =>
        prev.map((it) => (it.id === editing ? { ...it, sku, name, qty: Number(qty), location } : it))
      );
    } else {
      const id = Date.now();
      setItems((prev) => [{ id, sku, name, qty: Number(qty), location }, ...prev]);
    }

    resetForm();
  }

  function handleEdit(item) {
    setEditing(item.id);
    setForm({ sku: item.sku, name: item.name, qty: item.qty, location: item.location });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDelete(id) {
    if (!confirm("Bu ürünü silmek istediğine emin misin?")) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  function changeQty(id, delta) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, qty: Math.max(0, Number(it.qty) + delta) } : it)));
  }

  function exportCSV() {
    const header = ["id", "sku", "name", "qty", "location"].join(",");
    const rows = items.map((it) => [it.id, `"${it.sku}"`, `"${it.name.replaceAll('"','""')}"`, it.qty, `"${it.location}"`].join(","));
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "depo_stok_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function stripQuotes(s) {
    if (!s) return "";
    const t = s.trim();
    if (t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1);
    return t;
  }

  function importCSV(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result;
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) return alert("CSV dosyası boş veya geçersiz.");
      const data = lines.slice(1).map((ln) => {
        const parts = ln.split(',');
        return {
          id: Number(parts[0]) || Date.now() + Math.floor(Math.random() * 1000),
          sku: stripQuotes(parts[1] || ""),
          name: stripQuotes(parts[2] || ""),
          qty: Number(parts[3] || 0),
          location: stripQuotes(parts[4] || ""),
        };
      });
      setItems((prev) => [...data, ...prev]);
    };
    reader.readAsText(file);
  }

  const filtered = items.filter(
    (it) =>
      it.name.toLowerCase().includes(query.toLowerCase()) ||
      (it.sku || "").toLowerCase().includes(query.toLowerCase()) ||
      (it.location || "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Depo Stok Yönetimi</h1>
        <form onSubmit={handleAddOrUpdate} className="bg-white p-4 rounded-lg shadow mb-6 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input className="p-2 border rounded" placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          <input className="p-2 border rounded md:col-span-2" placeholder="Ürün adı" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input type="number" className="p-2 border rounded" placeholder="Miktar" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />

          <input className="p-2 border rounded md:col-span-3" placeholder="Konum (ör. Raf A3)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <div className="flex gap-2 md:col-span-1">
            <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors" type="submit">{editing ? "Güncelle" : "Ekle"}</button>
            <button type="button" className="px-4 py-2 border rounded hover:bg-gray-50 transition-colors" onClick={resetForm}>Temizle</button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <input className="p-2 border rounded flex-1 min-w-0" placeholder="Ara: isim, sku, konum" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="px-3 py-2 border rounded hover:bg-gray-50 transition-colors" onClick={() => setQuery("")}>Sıfırla</button>
          <button className="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors" onClick={exportCSV}>CSV Dışa Aktar</button>
          <label className="px-3 py-2 bg-blue-600 text-white rounded cursor-pointer hover:bg-blue-700 transition-colors">
            CSV İçeri Al
            <input type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files[0] && importCSV(e.target.files[0])} />
          </label>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3 border font-semibold">SKU</th>
                  <th className="p-3 border font-semibold">Ürün</th>
                  <th className="p-3 border font-semibold">Miktar</th>
                  <th className="p-3 border font-semibold">Konum</th>
                  <th className="p-3 border font-semibold">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      {items.length === 0 ? "Henüz ürün eklenmemiş. Yukarıdaki formu kullanarak ilk ürününüzü ekleyin." : "Arama kriteriyle eşleşen ürün bulunamadı."}
                    </td>
                  </tr>
                )}
                {filtered.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 border font-mono text-sm">{it.sku || "-"}</td>
                    <td className="p-3 border font-medium">{it.name}</td>
                    <td className="p-3 border">
                      <span className={`px-2 py-1 rounded text-sm font-medium ${it.qty === 0 ? 'bg-red-100 text-red-800' : it.qty < 10 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                        {it.qty}
                      </span>
                    </td>
                    <td className="p-3 border text-sm">{it.location || "-"}</td>
                    <td className="p-3 border">
                      <div className="flex flex-wrap gap-1">
                        <button className="px-2 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 transition-colors" onClick={() => changeQty(it.id, 1)}>+1</button>
                        <button className="px-2 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors" onClick={() => changeQty(it.id, -1)}>-1</button>
                        <button className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors" onClick={() => handleEdit(it)}>Düz.</button>
                        <button className="px-2 py-1 bg-gray-600 text-white rounded text-xs hover:bg-gray-700 transition-colors" onClick={() => handleDelete(it.id)}>Sil</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 text-sm text-slate-600 bg-blue-50 p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Kullanım Notları:</h3>
          <ul className="space-y-1">
            <li>• Bu uygulama tarayıcının yerel depolama alanını (localStorage) kullanır</li>
            <li>• Verileriniz sadece bu tarayıcıda ve bu domain'de saklanır</li>
            <li>• Üretim ortamı için sunucu tabanlı veritabanı (PostgreSQL, MongoDB) önerilir</li>
            <li>• CSV dışa/içe aktarma ile veri yedekleme ve aktarım yapabilirsiniz</li>
          </ul>
        </div>
      </div>
    </div>
  );
}