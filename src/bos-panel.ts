// Panel Bos — tambahan fork nomaden di atas ldjx7 (Apache-2.0).
// Lokal saja: template broadcast, identitas bot (nama/warna/avatar inisial),
// pengingat peran Commander/Review dan approval manual aksi sensitif.
// Tidak menyentuh protokol, cookie, atau sesi akun.
const TEMPLATES: Array<[string, string]> = [
  ["Riset pagi", "Riset pagi: laporkan temuan terpenting hari ini, sumbernya, dan satu ide yang layak dieksekusi. Sanggah kalau ada yang lemah."],
  ["Ceklis", "Ceklis: periksa pekerjaan terakhir item demi item, tandai ✅/❌ jujur, sebut yang belum terverifikasi."],
  ["Laporan", "Laporan: status tugas, hasil yang sudah terbukti, blocker, dan langkah berikutnya. Singkat, angka dan link kalau ada."],
  ["Sanggahan", "Sanggah dulu: nilai rencana ini, tunjukkan risiko dan alternatif yang lebih baik sebelum eksekusi."],
];
const COLORS = ["#f59e0b", "#06b6d4", "#a78bfa", "#34d399", "#f472b6", "#60a5fa"];
const KEY = "bos_bot_identities";

type Identity = { name: string; color: string };
function load(): Identity[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Identity[]; } catch { return []; }
}
function save(v: Identity[]) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* abaikan */ } }

export function initBosPanel(): void {
  if (document.getElementById("bos-panel-btn")) return;
  const btn = document.createElement("button");
  btn.id = "bos-panel-btn";
  btn.textContent = "👑 Bos";
  btn.title = "Panel Bos: template, identitas bot, Commander/Review";
  btn.style.cssText = "position:fixed;right:14px;bottom:86px;z-index:9999;border:0;border-radius:999px;padding:10px 14px;background:#f59e0b;color:#111;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.35)";
  const panel = document.createElement("div");
  panel.id = "bos-panel";
  panel.style.cssText = "position:fixed;right:14px;bottom:140px;z-index:9999;width:min(92vw,360px);max-height:70vh;overflow:auto;background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:16px;padding:14px;display:none;box-shadow:0 12px 32px rgba(0,0,0,.45);font:14px system-ui";
  const render = () => {
    const ids = load();
    panel.innerHTML = `
      <h3 style="margin:0 0 6px">👑 Panel Bos</h3>
      <p style="margin:0 0 10px;color:#d1d5db">Bos owner. Tunjuk satu bot jadi <b>Commander</b> pengatur tugas; bot lain tetap kasih saran, sanggahan, ide lewat <b>Review</b>. Keputusan akhir di Bos.</p>
      <p style="margin:0 0 10px;color:#fbbf24">⚠️ Approval pembayaran, password, hapus data, dan kirim ke orang lain tetap manual. Coba akun cadangan dulu.</p>
      <h4 style="margin:10px 0 6px">Template broadcast (tap = salin)</h4>
      ${TEMPLATES.map(([n], i) => `<button data-tpl="${i}" style="display:block;width:100%;text-align:left;margin:6px 0;padding:9px;border-radius:10px;border:1px solid #374151;background:#1f2937;color:#fff">${n}</button>`).join("")}
      <h4 style="margin:12px 0 6px">Identitas bot (nama + warna)</h4>
      <div id="bos-ids">${ids.map((x, i) => `<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span style="width:30px;height:30px;border-radius:50%;background:${x.color};display:grid;place-items:center;color:#111;font-weight:800">${(x.name[0] || "?").toUpperCase()}</span><span style="flex:1">${x.name}</span><button data-del="${i}">✕</button></div>`).join("") || "<p style='color:#9ca3af'>Belum ada. Tambah Plenger, Commander, dll.</p>"}</div>
      <div style="display:flex;gap:6px;margin-top:8px"><input id="bos-name" placeholder="Nama bot" style="flex:1;padding:8px;border-radius:8px"><button id="bos-add" style="padding:8px 12px;border-radius:8px;background:#f59e0b;border:0;font-weight:700">Tambah</button></div>
      <p style="color:#9ca3af;margin:10px 0 0">Kuota & approval cepat: pakai Dashboard Ringkasan + tab Broadcast bawaan; template di atas tinggal tempel.</p>`;
    panel.querySelectorAll<HTMLButtonElement>("[data-tpl]").forEach((b) =>
      b.addEventListener("click", async () => {
        const text = TEMPLATES[Number(b.dataset.tpl)][1];
        try { await navigator.clipboard.writeText(text); b.textContent = "✅ Tersalin — tempel di Broadcast/Grup"; }
        catch { b.textContent = text; }
      }));
    panel.querySelectorAll<HTMLButtonElement>("[data-del]").forEach((b) =>
      b.addEventListener("click", () => { const v = load(); v.splice(Number(b.dataset.del), 1); save(v); render(); }));
    panel.querySelector<HTMLButtonElement>("#bos-add")?.addEventListener("click", () => {
      const input = panel.querySelector<HTMLInputElement>("#bos-name");
      const name = input?.value.trim(); if (!name) return;
      const v = load(); v.push({ name, color: COLORS[v.length % COLORS.length] }); save(v); render();
    });
  };
  btn.addEventListener("click", () => { render(); panel.style.display = panel.style.display === "none" ? "block" : "none"; });
  document.body.append(btn, panel);
}
