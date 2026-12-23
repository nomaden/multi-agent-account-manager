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

// Nama PANEL_CSS, bukan CSS: konstanta CSS menutupi global CSS.escape (TS2339).
const PANEL_CSS = `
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


// --- Tema + jenis/ukuran font (tersimpan lokal) ---
type BosTheme = "terang" | "gelap" | "navy";
const THEME_KEY = "bos_theme";
const FONT_KEY = "bos_font_scale";
const FONT_FAMILY_KEY = "bos_font_family";
const THEMES: Array<[BosTheme, string]> = [["terang", "Terang Muse"], ["gelap", "Gelap"], ["navy", "Navy"]];
// Stack font sistem saja: tanpa unduhan webfont, hemat kuota dan jalan offline.
const FONT_FAMILIES: Array<[string, string, string]> = [
  ["bawaan", "Sistem", "-apple-system,system-ui,\"Segoe UI\",Roboto,sans-serif"],
  ["sans", "Sans", "Roboto,Arial,\"Helvetica Neue\",sans-serif"],
  ["serif", "Serif", "Georgia,\"Noto Serif\",\"Times New Roman\",serif"],
  ["mono", "Mono", "ui-monospace,\"Roboto Mono\",Consolas,monospace"],
  ["bulat", "Bulat", "ui-rounded,\"SF Pro Rounded\",system-ui,sans-serif"],
];
function getTheme(): BosTheme { const v = localStorage.getItem(THEME_KEY); return v === "gelap" || v === "navy" ? v : "terang"; }
function getFontScale(): number { const v = Number(localStorage.getItem(FONT_KEY)); return v >= 85 && v <= 130 ? v : 100; }
function getFontFamily(): string {
  const v = localStorage.getItem(FONT_FAMILY_KEY);
  return FONT_FAMILIES.some(([id]) => id === v) ? (v as string) : "bawaan";
}
export function getBosFontSummary(): string {
  const label = FONT_FAMILIES.find(([id]) => id === getFontFamily())?.[1] ?? "Sistem";
  return `${label} · ${getFontScale()}%`;
}
function applyLook(): void {
  document.documentElement.dataset.bosTheme = getTheme();
  document.documentElement.style.setProperty("--bos-font-scale", String(getFontScale() / 100));
  const stack = FONT_FAMILIES.find(([id]) => id === getFontFamily())?.[2] ?? FONT_FAMILIES[0][2];
  document.documentElement.style.setProperty("--bos-font-family", stack);
  const [, bubbleBg, bubbleBorder] = getOwnerBubble();
  document.documentElement.style.setProperty("--bos-owner-bubble", bubbleBg);
  document.documentElement.style.setProperty("--bos-owner-bubble-border", bubbleBorder);
}
function ownerUpdated(): void {
  applyLook();
  try { window.dispatchEvent(new CustomEvent("plengerz-owner-updated")); } catch { /* abaikan */ }
}
// --- Profil admin OWNER: nama, avatar upload, warna bubble lembut ---
export const OWNER_NAME_KEY = "plengerz.owner.name";
export const OWNER_AVATAR_KEY = "plengerz.owner.avatar";
export const OWNER_BUBBLE_KEY = "plengerz.owner.bubble";
export const OWNER_BUBBLES: Array<[string, string, string]> = [
  ["hijau", "#d9fdd3", "#b7e4c7"],
  ["putih", "#ffffff", "#e6e2da"],
  ["krem", "#fdf6e3", "#ecdcb0"],
  ["biru", "#e3f0fb", "#bcd9f2"],
  ["lavender", "#efeafd", "#d5c6f5"],
  ["peach", "#fdeee6", "#f5cdb4"],
];
export function getOwnerName(): string {
  const v = (localStorage.getItem(OWNER_NAME_KEY) || "").trim();
  return v || "OWNER";
}
export function getOwnerAvatar(): string { return localStorage.getItem(OWNER_AVATAR_KEY) || ""; }
export function getOwnerBubble(): [string, string, string] {
  const v = localStorage.getItem(OWNER_BUBBLE_KEY);
  return OWNER_BUBBLES.find(([id]) => id === v) ?? OWNER_BUBBLES[0];
}
const LOOK_CSS = `
:root{--bos-font-scale:1}
:root[data-bos-theme="terang"]{--rail-bg:#eef2fb;--list-bg:#ffffff;--stage-bg:#f6f8fd;--surface:#ffffff;--bg:#f6f8fd;--bg-soft:#eef2fb;--card-bg:#ffffff;--panel-bg:#f6f8fd;--border:#e3e9f4;--border-strong:#ccd7ea;--text-main:#101828;--text:#101828;--text-sub:#5b6b82;--text-muted:#93a3ba;--primary:#0064e0;--primary-soft:rgba(0,100,224,.10);--card-active:#eaf2ff;--card-active-border:#bcd6ff}
:root[data-bos-theme="gelap"]{--rail-bg:#171a21;--list-bg:#1e222b;--stage-bg:#14171d;--surface:#1e222b;--bg:#14171d;--bg-soft:#171a21;--card-bg:#232833;--panel-bg:#14171d;--border:#2e3542;--border-strong:#3d4657;--text-main:#f2f5fa;--text:#f2f5fa;--text-sub:#a9b4c6;--text-muted:#76839a;--primary:#4d9fff;--primary-soft:rgba(77,159,255,.16);--card-active:#26344a;--card-active-border:#3d5a86;--warn-bg:#3a2f14;--warn-border:#6b5518;--warn-text:#f5d67b}
:root[data-bos-theme="navy"]{--rail-bg:#0b1730;--list-bg:#10203f;--stage-bg:#0a1428;--surface:#10203f;--bg:#0a1428;--bg-soft:#0b1730;--card-bg:#14294f;--panel-bg:#0a1428;--border:#1f3866;--border-strong:#2c4a80;--text-main:#eef4ff;--text:#eef4ff;--text-sub:#a9bede;--text-muted:#7189ad;--primary:#f5b921;--primary-soft:rgba(245,185,33,.16);--card-active:#1a3464;--card-active-border:#f5b921;--warn-bg:#3a2f14;--warn-border:#6b5518;--warn-text:#f5d67b}
body{font-family:var(--bos-font-family,-apple-system,system-ui,"Segoe UI",sans-serif)}
button,input,textarea,select{font-family:var(--bos-font-family,-apple-system,system-ui,"Segoe UI",sans-serif)}
#bos-sheet{font-family:var(--bos-font-family,-apple-system,system-ui,"Segoe UI",sans-serif)}
.wx-chat-name,.wx-contact-name{font-size:calc(15px*var(--bos-font-scale))!important}
.wx-chat-preview,.wx-contact-sub,.wx-group-title{font-size:calc(12.5px*var(--bos-font-scale))!important}
.wx-mobile-title,.wx-header-title{font-size:calc(20px*var(--bos-font-scale))!important}
.group-msg-content,.chat-msg-content,.wx-msg-text{font-size:calc(14.5px*var(--bos-font-scale))!important;line-height:1.55}
button,input,textarea,select{font-size:calc(14px*var(--bos-font-scale))}
.wx-chat-avatar,.wx-contact-avatar{width:48px!important;height:48px!important;border-radius:50%!important;overflow:hidden;flex:none;background:linear-gradient(135deg,#0064e0,#7c5cff);color:#fff;font-weight:800}
.wx-avatar-img,.avatar-photo{width:100%;height:100%;object-fit:cover;border-radius:50%}
.avatar{border-radius:50%!important;overflow:hidden}
.wx-contact-section,.wx-chat-row,.wx-contact-row{border-radius:18px}
#bos-sheet{font-size:calc(14px*var(--bos-font-scale))}
#bos-sheet .themes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#bos-sheet .theme{border:2px solid var(--border);border-radius:16px;padding:10px 6px;font-weight:700;cursor:pointer;text-align:center}
#bos-sheet .theme.on{border-color:var(--primary);box-shadow:0 0 0 2px var(--primary-soft)}
#bos-sheet .theme.terang{background:#fff;color:#101828}
#bos-sheet .theme.gelap{background:#1e222b;color:#f2f5fa}
#bos-sheet .theme.navy{background:#10203f;color:#f5b921}
#bos-sheet .sliderow{display:flex;align-items:center;gap:12px}
#bos-sheet .sliderow .small{font-size:12px;color:var(--text-muted)}
#bos-sheet .sliderow .big{font-size:19px;color:var(--text-main);font-weight:800}
#bos-sheet input[type=range]{flex:1;accent-color:var(--primary);height:32px}
#bos-sheet .fontval{font-weight:800;min-width:46px;text-align:right}
#bos-sheet .fonts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#bos-sheet .font{border:2px solid var(--border);background:var(--rail-bg);color:var(--text-main);border-radius:16px;padding:10px 6px;cursor:pointer;text-align:center}
#bos-sheet .font.on{border-color:var(--primary);box-shadow:0 0 0 2px var(--primary-soft)}
#bos-sheet .font .ag{display:block;font-size:19px;line-height:1.2}
#bos-sheet .font .nm{display:block;font-size:12px;font-weight:700;color:var(--text-sub);margin-top:2px}
#bos-sheet .ownerrow{display:flex;align-items:center;gap:12px}
#bos-sheet .ownerava{position:relative;width:56px;height:56px;border-radius:50%;flex:none;display:grid;place-items:center;background:#dcf8c6;color:#075e54;font-weight:800;font-size:20px}
#bos-sheet .ownerava img{width:100%;height:100%;object-fit:cover;border-radius:50%}
#bos-sheet .ownerava .dot{position:absolute;right:1px;bottom:1px;width:14px;height:14px;border-radius:50%;background:#25d366;border:2px solid var(--surface,#fff)}
#bos-sheet .ownerfields{flex:1;min-width:0;display:grid;gap:8px}
#bos-sheet .ownerfields input[type=text]{border:1px solid var(--border,#e6ebf2);background:var(--rail-bg,#f2f5fa);color:var(--text-main,#111827);border-radius:999px;padding:9px 14px;font:700 14px -apple-system,system-ui,sans-serif;outline:none;width:100%;box-sizing:border-box}
#bos-sheet .uploadbtn{display:inline-flex;align-items:center;gap:6px;border:1px solid #b7e4c7;background:#dcf8c6;color:#075e54;border-radius:999px;padding:8px 14px;font:700 13px -apple-system,system-ui,sans-serif;cursor:pointer;width:fit-content}
#bos-sheet .swatches{display:flex;gap:8px;flex-wrap:wrap}
#bos-sheet .swatch{width:40px;height:40px;border-radius:50%;border:2px solid var(--border,#e6ebf2);cursor:pointer;padding:0}
#bos-sheet .swatch.on{border-color:#25d366;box-shadow:0 0 0 2px rgba(37,211,102,.35)}
`;

let openBosPanelImpl: (() => void) | null = null;
let bosDelegationBound = false;
let bosPanelOpenedAt = 0;
export function openBosPanel(): void {
  try {
    initBosPanel();
    // Kalau sheet lama ada di DOM tapi impl hilang (render ulang aplikasi),
    // bangun ulang supaya klik tidak pernah jadi no-op.
    if (!openBosPanelImpl) {
      document.getElementById("bos-sheet")?.remove();
      document.getElementById("bos-backdrop")?.remove();
      initBosPanel();
    }
    bosPanelOpenedAt = Date.now();
    openBosPanelImpl?.();
  } catch {
    // Jalur terakhir: buang sheet lama, bangun ulang dari nol, buka lagi.
    try {
      openBosPanelImpl = null;
      document.getElementById("bos-sheet")?.remove();
      document.getElementById("bos-backdrop")?.remove();
      initBosPanel();
      bosPanelOpenedAt = Date.now();
      // Cast: TS menahan narrowing null dari assignment di atas (TS2349 never),
      // padahal initBosPanel() baru saja mengisi impl-nya.
      (openBosPanelImpl as (() => void) | null)?.();
    } catch { /* abaikan */ }
  }
}
// Delegasi klik global. Didaftarkan saat modul diimpor (lihat bawah), BUKAN
// menunggu initBosPanel() di ujung main.ts: data 23 Des menunjukkan handler
// = 0 sebelum init, jadi sekali init gagal/terlewat, klik Font mati diam-diam
// tanpa error terlihat. Sekarang handler hidup sejak import.
function bindBosDelegation(): void {
  if (bosDelegationBound || typeof document === "undefined") return;
  bosDelegationBound = true;
  let downX = 0;
  let downY = 0;
  document.addEventListener("pointerdown", (ev) => { downX = ev.clientX; downY = ev.clientY; }, true);
  const onTap = (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    if (target?.closest?.("#bos-owner-font-btn,[data-bos-open-font]")) {
      // pointerup + click dari tap yang sama: buka sekali saja.
      if (Date.now() - bosPanelOpenedAt < 700) return;
      if (ev.type === "pointerup") {
        const pe = ev as PointerEvent;
        if (Math.hypot(pe.clientX - downX, pe.clientY - downY) > 12) return; // scroll, bukan tap
      }
      ev.preventDefault();
      openBosPanel();
      return;
    }
    if (ev.type !== "click") return;
      const addBtn = target?.closest?.("[data-bos-note-add]") as HTMLElement | null;
      if (addBtn) {
        const gid = addBtn.dataset.bosNoteAdd || "";
        const input = document.querySelector<HTMLInputElement>(`[data-bos-note-input="${CSS.escape(gid)}"]`);
        const text = (input?.value || "").trim();
        if (gid && text) {
          const key = `plengerz.notebook.${gid}`;
          let arr: string[] = [];
          try { arr = JSON.parse(localStorage.getItem(key) || "[]"); } catch { arr = []; }
          arr.push(text);
          try { localStorage.setItem(key, JSON.stringify(arr.slice(-100))); } catch { /* abaikan */ }
          window.dispatchEvent(new CustomEvent("plengerz-owner-updated"));
        }
        return;
      }
      const delBtn = target?.closest?.("[data-bos-note-del]") as HTMLElement | null;
      if (delBtn) {
        const gid = delBtn.dataset.bosGroup || "";
        const idx = Number(delBtn.dataset.bosNoteDel);
        const key = `plengerz.notebook.${gid}`;
        try {
          const arr = JSON.parse(localStorage.getItem(key) || "[]") as string[];
          arr.splice(idx, 1);
          localStorage.setItem(key, JSON.stringify(arr));
        } catch { /* abaikan */ }
        window.dispatchEvent(new CustomEvent("plengerz-owner-updated"));
      }
  };
  document.addEventListener("click", onTap, true);
  document.addEventListener("pointerup", onTap, true);
}
try { bindBosDelegation(); } catch { /* abaikan */ }
export function initBosPanel(): void {
  bindBosDelegation();
  try { applyLook(); } catch { /* localStorage gagal tidak boleh memblokir panel */ }
  if (document.getElementById("bos-sheet") && openBosPanelImpl) return;
  const style = document.createElement("style");
  style.textContent = PANEL_CSS + LOOK_CSS;
  const backdrop = document.createElement("div");
  backdrop.id = "bos-backdrop";
  const sheet = document.createElement("div");
  sheet.id = "bos-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "Panel OWNER");

  const close = () => {
    sheet.classList.remove("open"); backdrop.classList.remove("open");
    sheet.style.display = "none"; backdrop.style.display = "none";
  };
  const render = () => {
    const ids = load();
    sheet.innerHTML = `
      <div class="grab"></div>
      <div class="head"><h3><span style="color:#25d366">●</span> Panel OWNER</h3><button class="x" data-close aria-label="Tutup">✕</button></div>
      <h4>Profil admin</h4>
      <div class="ownerrow">
        <span class="ownerava">${getOwnerAvatar() ? `<img src="${esc(getOwnerAvatar())}" alt="">` : esc((getOwnerName()[0] || "O").toUpperCase())}<span class="dot"></span></span>
        <span class="ownerfields">
          <input type="text" id="bos-owner-name" value="${esc(getOwnerName())}" maxlength="24" aria-label="Nama OWNER" autocomplete="off">
          <label class="uploadbtn">🖼 Upload avatar<input type="file" id="bos-owner-avatar" accept="image/*" hidden></label>
        </span>
      </div>
      <h4>Warna bubble OWNER</h4>
      <div class="swatches">${OWNER_BUBBLES.map(([id, bg]) => `<button class="swatch ${getOwnerBubble()[0] === id ? "on" : ""}" data-owner-bubble="${id}" style="background:${bg}" aria-label="Bubble ${id}" title="${id}"></button>`).join("")}</div>
      <p>Bos owner. Tunjuk satu bot jadi <b>Commander</b> pengatur tugas; bot lain tetap kasih saran, sanggahan, dan ide lewat <b>Review</b>. Keputusan akhir di Bos.</p>
      <div class="warn"><span>⚠️</span><span>Approval pembayaran, password, hapus data, dan kirim ke orang lain tetap manual. Coba akun cadangan dulu.</span></div>
      <h4>Tema</h4>
      <div class="themes">${THEMES.map(([id, label]) => `<button class="theme ${id} ${getTheme() === id ? "on" : ""}" data-theme="${id}">${label}</button>`).join("")}</div>
      <h4>Ukuran font</h4>
      <div class="sliderow"><span class="small">A</span><input type="range" id="bos-font" min="85" max="130" step="5" value="${getFontScale()}" aria-label="Ukuran font"><span class="big">A</span><span class="fontval" id="bos-font-val">${getFontScale()}%</span></div>
      <h4>Jenis font</h4>
      <div class="fonts">${FONT_FAMILIES.map(([id, label, stack]) => `<button class="font ${getFontFamily() === id ? "on" : ""}" data-font-family="${id}" style="font-family:${esc(stack)}"><span class="ag">Ag</span><span class="nm">${label}</span></button>`).join("")}</div>
      <h4>Template broadcast · tap untuk salin</h4>
      <div class="chips">${TEMPLATES.map(([n], i) => `<button class="chip" data-tpl="${i}">${n}</button>`).join("")}</div>
      <h4>Identitas bot</h4>
      <div>${ids.map((x, i) => `<div class="bot"><span class="ava" style="background:${esc(x.color)}">${esc((x.name[0] || "?").toUpperCase())}</span><span class="nm">${esc(x.name)}</span><button class="del" data-del="${i}" aria-label="Hapus ${esc(x.name)}">✕</button></div>`).join("") || `<div class="empty">Belum ada. Tambah Plenger, Commander, dan bot lain biar gampang dibedakan.</div>`}</div>
      <div class="addrow"><input id="bos-name" placeholder="Nama bot" autocomplete="off"><button id="bos-add">Tambah</button></div>
      <p class="foot">Kuota dan approval cepat ada di Ringkasan + tab Broadcast bawaan. Template di atas tinggal tempel.</p>`;
    sheet.querySelector("[data-close]")?.addEventListener("click", close);
    sheet.querySelector<HTMLInputElement>("#bos-owner-name")?.addEventListener("change", (e) => {
      const v = (e.target as HTMLInputElement).value.trim() || "OWNER";
      try { localStorage.setItem(OWNER_NAME_KEY, v); } catch { /* abaikan */ }
      ownerUpdated(); render();
    });
    sheet.querySelector<HTMLInputElement>("#bos-owner-avatar")?.addEventListener("change", (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        try { localStorage.setItem(OWNER_AVATAR_KEY, canvas.toDataURL("image/jpeg", 0.85)); } catch { /* abaikan */ }
        ownerUpdated(); render();
      };
      img.src = url;
    });
    sheet.querySelectorAll<HTMLButtonElement>("[data-owner-bubble]").forEach((b) =>
      b.addEventListener("click", () => {
        try { localStorage.setItem(OWNER_BUBBLE_KEY, b.dataset.ownerBubble || "hijau"); } catch { /* abaikan */ }
        ownerUpdated(); render();
      }));
    sheet.querySelectorAll<HTMLButtonElement>("[data-theme]").forEach((b) =>
      b.addEventListener("click", () => { try { localStorage.setItem(THEME_KEY, b.dataset.theme || "terang"); } catch { /* abaikan */ } applyLook(); render(); }));
    sheet.querySelector<HTMLInputElement>("#bos-font")?.addEventListener("input", (e) => {
      const v = (e.target as HTMLInputElement).value;
      try { localStorage.setItem(FONT_KEY, v); } catch { /* abaikan */ }
      applyLook();
      const val = sheet.querySelector("#bos-font-val"); if (val) val.textContent = `${v}%`;
    });
    sheet.querySelectorAll<HTMLButtonElement>("[data-font-family]").forEach((b) =>
      b.addEventListener("click", () => { try { localStorage.setItem(FONT_FAMILY_KEY, b.dataset.fontFamily || "bawaan"); } catch { /* abaikan */ } applyLook(); render(); }));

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
  // Tap yang membuka panel tidak boleh langsung menutupnya lewat click
  // sintetis yang jatuh ke backdrop yang baru muncul di bawah jari.
  backdrop.addEventListener("click", () => { if (Date.now() - bosPanelOpenedAt > 600) close(); });
  document.head.append(style);
  document.body.append(backdrop, sheet);
  // Entry point permanen ada di tab Saya (sel native renderMobileMeTab),
  // bukan FAB melayang yang bisa hilang ketimpa render ulang aplikasi.
  openBosPanelImpl = () => {
    if (!backdrop.isConnected || !sheet.isConnected) document.body.append(backdrop, sheet);
    render();
    // Paksa tampil lewat inline style: menang atas stylesheet mana pun yang
    // mungkin menimpa #bos-sheet (transform/opacity/z-index/visibility).
    sheet.style.cssText += ";display:block;visibility:visible;opacity:1;transform:none;pointer-events:auto;z-index:2147483647";
    backdrop.style.cssText += ";display:block;visibility:visible;opacity:1;pointer-events:auto;z-index:2147483646";
    sheet.classList.add("open"); backdrop.classList.add("open");
  };
}
