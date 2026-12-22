// Panel Bos — tambahan fork nomaden di atas ldjx7 (Apache-2.0).
// Bottom sheet seirama tema aplikasi (variabel CSS upstream, terang/gelap
// mengikuti tema). Lokal saja: template broadcast, identitas bot
// (nama/warna/avatar inisial), pengingat Commander/Review + approval manual.
// Tidak menyentuh protokol, cookie, atau sesi akun.
const TEMPLATES: Array<[string, string]> = [
  ["Riset pagi", "Riset pagi: laporkan temuan terpenting hari ini, sumbernya, dan satu ide yang layak dieksekusi. Sanggah kalau ada yang lemah."],
  ["Ceklis", "Ceklis: periksa pekerjaan terakhir item demi item, tandai ✅/❌ jujur, sebut yang belum terverifikasi."],
  ["Laporan", "Laporan: status tugas, hasil yang sudah terbukti, blocker, dan langkah berikutnya. Singkat, angka dan link kalau ada."],
  ["Sanggahan", "Sanggah dulu: nilai rencana ini, tunjukkan risiko dan alternatif yang lebih baik sebelum eksekusi."],
];
const COLORS = ["#f59e0b", "#06b6d4", "#8b5cf6", "#10b981", "#ec4899", "#3b82f6"];
const KEY = "bos_bot_identities";

type Identity = { name: string; color: string };
function load(): Identity[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Identity[]; } catch { return []; }
}
function save(v: Identity[]) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* abaikan */ } }
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

const CSS = `
#bos-fab{position:fixed;right:16px;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:9998;border:0;border-radius:999px;padding:9px 16px;background:#f59e0b;color:#1c1005;font:700 13.5px -apple-system,system-ui,sans-serif;box-shadow:0 6px 18px rgba(245,158,11,.45);cursor:pointer}
#bos-fab:active{transform:scale(.96)}
#bos-backdrop{position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,.38);opacity:0;pointer-events:none;transition:opacity .22s}
#bos-backdrop.open{opacity:1;pointer-events:auto}
#bos-sheet{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:480px;margin:0 auto;max-height:min(78vh,640px);overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--surface,#fff);color:var(--text-main,#111827);border:1px solid var(--border,#e6ebf2);border-radius:24px;padding:10px 18px 18px;box-shadow:0 18px 48px rgba(15,23,42,.28);font:14px/1.5 -apple-system,system-ui,sans-serif;transform:translateY(calc(100% + 24px));transition:transform .26s cubic-bezier(.32,.72,.24,1)}
#bos-sheet.open{transform:translateY(0)}
#bos-sheet .grab{width:40px;height:4px;border-radius:99px;background:var(--border-strong,#d0dae7);margin:2px auto 12px}
#bos-sheet .head{display:flex;align-items:center;gap:10px}
#bos-sheet .head h3{font-size:17px;font-weight:800;flex:1;margin:0}
#bos-sheet .x{border:0;width:32px;height:32px;border-radius:50%;background:var(--rail-bg,#f2f5fa);color:var(--text-sub,#64748b);font-size:15px;cursor:pointer}
#bos-sheet p{color:var(--text-sub,#64748b);margin:8px 0 0}
#bos-sheet p b{color:var(--text-main,#111827)}
#bos-sheet .warn{display:flex;gap:8px;background:var(--warn-bg,#fffbeb);border:1px solid var(--warn-border,#fde68a);color:var(--warn-text,#92400e);border-radius:14px;padding:10px 12px;margin-top:12px;font-size:13px}
#bos-sheet h4{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#94a3b8);margin:18px 0 8px}
#bos-sheet .chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#bos-sheet .chip{border:1px solid var(--border,#e6ebf2);background:var(--rail-bg,#f2f5fa);color:var(--text-main,#111827);border-radius:999px;padding:10px 12px;font:600 13.5px -apple-system,system-ui,sans-serif;cursor:pointer}
#bos-sheet .chip:active{background:var(--primary-soft,rgba(0,100,224,.11));border-color:var(--card-active-border,#c7dfff)}
#bos-sheet .chip.done{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}
#bos-sheet .bot{display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid var(--border,#e6ebf2)}
#bos-sheet .bot:last-child{border-bottom:0}
#bos-sheet .ava{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:14px;flex:none}
#bos-sheet .bot .nm{flex:1;font-weight:600}
#bos-sheet .del{border:0;background:none;color:var(--text-muted,#94a3b8);font-size:15px;padding:6px;cursor:pointer}
#bos-sheet .empty{color:var(--text-muted,#94a3b8);font-size:13px;padding:4px 0}
#bos-sheet .addrow{display:flex;gap:8px;margin-top:10px}
#bos-sheet .addrow input{flex:1;min-width:0;border:1px solid var(--border,#e6ebf2);background:var(--rail-bg,#f2f5fa);color:var(--text-main,#111827);border-radius:999px;padding:10px 16px;font:14px -apple-system,system-ui,sans-serif;outline:none}
#bos-sheet .addrow input:focus{border-color:var(--primary,#0064e0)}
#bos-sheet .addrow button{border:0;border-radius:999px;padding:10px 18px;background:var(--primary,#0064e0);color:#fff;font:700 13.5px -apple-system,system-ui,sans-serif;cursor:pointer}
#bos-sheet .foot{font-size:12.5px;color:var(--text-muted,#94a3b8);margin-top:14px}
`;

export function initBosPanel(): void {
  if (document.getElementById("bos-fab")) return;
  const style = document.createElement("style");
  style.textContent = CSS;
  const fab = document.createElement("button");
  fab.id = "bos-fab";
  fab.type = "button";
  fab.textContent = "👑 Bos";
  const backdrop = document.createElement("div");
  backdrop.id = "bos-backdrop";
  const sheet = document.createElement("div");
  sheet.id = "bos-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "Panel Bos");

  const close = () => { sheet.classList.remove("open"); backdrop.classList.remove("open"); };
  const render = () => {
    const ids = load();
    sheet.innerHTML = `
      <div class="grab"></div>
      <div class="head"><h3>👑 Panel Bos</h3><button class="x" data-close aria-label="Tutup">✕</button></div>
      <p>Bos owner. Tunjuk satu bot jadi <b>Commander</b> pengatur tugas; bot lain tetap kasih saran, sanggahan, dan ide lewat <b>Review</b>. Keputusan akhir di Bos.</p>
      <div class="warn"><span>⚠️</span><span>Approval pembayaran, password, hapus data, dan kirim ke orang lain tetap manual. Coba akun cadangan dulu.</span></div>
      <h4>Template broadcast · tap untuk salin</h4>
      <div class="chips">${TEMPLATES.map(([n], i) => `<button class="chip" data-tpl="${i}">${n}</button>`).join("")}</div>
      <h4>Identitas bot</h4>
      <div>${ids.map((x, i) => `<div class="bot"><span class="ava" style="background:${esc(x.color)}">${esc((x.name[0] || "?").toUpperCase())}</span><span class="nm">${esc(x.name)}</span><button class="del" data-del="${i}" aria-label="Hapus ${esc(x.name)}">✕</button></div>`).join("") || `<div class="empty">Belum ada. Tambah Plenger, Commander, dan bot lain biar gampang dibedakan.</div>`}</div>
      <div class="addrow"><input id="bos-name" placeholder="Nama bot" autocomplete="off"><button id="bos-add">Tambah</button></div>
      <p class="foot">Kuota dan approval cepat ada di Ringkasan + tab Broadcast bawaan. Template di atas tinggal tempel.</p>`;
    sheet.querySelector("[data-close]")?.addEventListener("click", close);
    sheet.querySelectorAll<HTMLButtonElement>("[data-tpl]").forEach((b) =>
      b.addEventListener("click", async () => {
        const [name, text] = TEMPLATES[Number(b.dataset.tpl)];
        try {
          await navigator.clipboard.writeText(text);
          b.textContent = "✅ Tersalin";
          b.classList.add("done");
          setTimeout(() => { b.textContent = name; b.classList.remove("done"); }, 1800);
        } catch { b.textContent = text; }
      }));
    sheet.querySelectorAll<HTMLButtonElement>("[data-del]").forEach((b) =>
      b.addEventListener("click", () => { const v = load(); v.splice(Number(b.dataset.del), 1); save(v); render(); }));
    const add = () => {
      const input = sheet.querySelector<HTMLInputElement>("#bos-name");
      const name = input?.value.trim(); if (!name) return;
      const v = load(); v.push({ name, color: COLORS[v.length % COLORS.length] }); save(v); render();
    };
    sheet.querySelector("#bos-add")?.addEventListener("click", add);
    sheet.querySelector<HTMLInputElement>("#bos-name")?.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
  };
  fab.addEventListener("click", () => { render(); sheet.classList.add("open"); backdrop.classList.add("open"); });
  backdrop.addEventListener("click", close);
  document.head.append(style);
  document.body.append(fab, backdrop, sheet);
}
