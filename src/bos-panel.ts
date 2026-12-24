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
export type BosTheme = "terang" | "gelap" | "navy" | "meja" | "navy-kuning" | "mint" | "sunset" | "ungu" | "merah" | "cokelat";
const THEME_KEY = "bos_theme";
const FONT_KEY = "bos_font_scale";
const FONT_FAMILY_KEY = "bos_font_family";
export const BOS_THEMES: Array<[BosTheme, string, string]> = [
  ["terang", "Terang", "Hijau tua · Oranye · Krem"],
  ["gelap", "Gelap", "Hitam hijau · Mint"],
  ["navy", "Nila", "Indigo · Teal"],
  ["meja", "Meja", "Navy · Krem · Kuning"],
  ["navy-kuning", "Navy Kuning", "Navy · Kuning PlongoZ"],
  ["mint", "Mint", "Mint · Hijau segar"],
  ["sunset", "Sunset", "Oranye · Koral · Krem"],
  ["ungu", "Ungu", "Ungu · Lavender"],
  ["merah", "Merah Bata", "Merah bata · Krem"],
  ["cokelat", "Cokelat Kopi", "Cokelat · Karamel"],
];
const THEMES = BOS_THEMES;
// Stack font sistem saja: tanpa unduhan webfont, hemat kuota dan jalan offline.
const FONT_FAMILIES: Array<[string, string, string]> = [
  ["bawaan", "Sistem", "-apple-system,system-ui,\"Segoe UI\",Roboto,sans-serif"],
  ["sans", "Sans", "Roboto,Arial,\"Helvetica Neue\",sans-serif"],
  ["serif", "Serif", "Georgia,\"Noto Serif\",\"Times New Roman\",serif"],
  ["mono", "Mono", "ui-monospace,\"Roboto Mono\",Consolas,monospace"],
  ["bulat", "Bulat", "ui-rounded,\"SF Pro Rounded\",system-ui,sans-serif"],
];
export function getBosTheme(): BosTheme {
  try { const v = localStorage.getItem(THEME_KEY); return BOS_THEMES.some(([id]) => id === v) ? (v as BosTheme) : "terang"; }
  catch { return "terang"; }
}
function getTheme(): BosTheme { return getBosTheme(); }
export function setBosTheme(id: string): void {
  if (!BOS_THEMES.some(([t]) => t === id)) return;
  try { localStorage.setItem(THEME_KEY, id); } catch { /* abaikan */ }
  applyLook();
  try { window.dispatchEvent(new CustomEvent("plengerz-owner-updated")); } catch { /* abaikan */ }
}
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
export function getOwnerAvatar(): string { try { return localStorage.getItem(OWNER_AVATAR_KEY) || "data:image/jpeg;base64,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"; } catch { return "data:image/jpeg;base64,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"; } }
export function getOwnerBubble(): [string, string, string] {
  const v = localStorage.getItem(OWNER_BUBBLE_KEY);
  return OWNER_BUBBLES.find(([id]) => id === v) ?? OWNER_BUBBLES[0];
}
const LOOK_CSS = `
:root{--bos-font-scale:1;--mw-teal:#2a9d8f;--mw-amber:#e9a23b;--mw-rose:#d1495b;--mw-r:18px}
:root[data-bos-theme="terang"]{--frame:#0b4a3a;--frame-2:#0e5c47;--accent:#f59e0b;--rail-bg:#0b4a3a;--list-bg:#eef3ec;--stage-bg:#0b4a3a;--surface:#ffffff;--bg:#eef3ec;--bg-soft:#e2eadf;--card-bg:#ffffff;--panel-bg:#eef3ec;--border:#dbe4d8;--border-strong:#b9cbb4;--text-main:#14201a;--text:#14201a;--text-sub:#4c5d52;--text-muted:#7d8d82;--primary:#0e7a5f;--primary-soft:rgba(14,122,95,.12);--card-active:#dff0e4;--card-active-border:#8fc7a8;--warn-bg:#fdf3df;--warn-border:#ecd29a;--warn-text:#8a5a12}
:root[data-bos-theme="gelap"]{--frame:#071f18;--frame-2:#0d2f24;--accent:#f59e0b;--rail-bg:#071f18;--list-bg:#0e1a15;--stage-bg:#071f18;--surface:#16241d;--bg:#0e1a15;--bg-soft:#122019;--card-bg:#182820;--panel-bg:#0e1a15;--border:#24382e;--border-strong:#335144;--text-main:#eef6f0;--text:#eef6f0;--text-sub:#a9c0b1;--text-muted:#72887a;--primary:#2fbf8f;--primary-soft:rgba(47,191,143,.16);--card-active:#17352a;--card-active-border:#2fbf8f;--warn-bg:#3a2f14;--warn-border:#6b5518;--warn-text:#f5d67b}
:root[data-bos-theme="navy"]{--frame:#101b31;--frame-2:#182642;--accent:#e9a23b;--rail-bg:#101b31;--list-bg:#14213d;--stage-bg:#101b31;--surface:#182642;--bg:#14213d;--bg-soft:#101b31;--card-bg:#1c2c4c;--panel-bg:#14213d;--border:#2c3d63;--border-strong:#3a4a6b;--text-main:#f2f0e9;--text:#f2f0e9;--text-sub:#b3bdd2;--text-muted:#7e8cab;--primary:#2a9d8f;--primary-soft:rgba(42,157,143,.2);--card-active:#22365e;--card-active-border:#2a9d8f;--warn-bg:#3a2f14;--warn-border:#8a6420;--warn-text:#f2c879}
:root[data-bos-theme="meja"]{--frame:#14213d;--frame-2:#1d3157;--accent:#facc15;--rail-bg:#14213d;--list-bg:#f7f2e7;--stage-bg:#14213d;--surface:#fffdf8;--bg:#f7f2e7;--bg-soft:#f1eadd;--card-bg:#fffdf8;--panel-bg:#f7f2e7;--border:#e7dcc8;--border-strong:#d8c9a8;--text-main:#1d2433;--text:#1d2433;--text-sub:#5f6a7d;--text-muted:#98a0ae;--primary:#b45309;--primary-soft:rgba(250,204,21,.22);--card-active:#fdf3d7;--card-active-border:#facc15;--warn-bg:#fdf3df;--warn-border:#ecd29a;--warn-text:#8a5a12}
:root[data-bos-theme="navy-kuning"]{--frame:#0a1730;--frame-2:#12244a;--accent:#facc15;--rail-bg:#0a1730;--list-bg:#0e1e3d;--stage-bg:#0a1730;--surface:#13264a;--bg:#0e1e3d;--bg-soft:#0a1730;--card-bg:#162c55;--panel-bg:#0e1e3d;--border:#27406e;--border-strong:#35548c;--text-main:#fff8db;--text:#fff8db;--text-sub:#c9d4ee;--text-muted:#8ea3cc;--primary:#facc15;--primary-soft:rgba(250,204,21,.18);--card-active:#1d3866;--card-active-border:#facc15;--warn-bg:#3a2f14;--warn-border:#8a6420;--warn-text:#fde68a}
:root[data-bos-theme="mint"]{--frame:#065f46;--frame-2:#059669;--accent:#a7f3d0;--rail-bg:#065f46;--list-bg:#ecfdf5;--stage-bg:#065f46;--surface:#ffffff;--bg:#ecfdf5;--bg-soft:#d1fae5;--card-bg:#ffffff;--panel-bg:#ecfdf5;--border:#a7f3d0;--border-strong:#6ee7b7;--text-main:#064e3b;--text:#064e3b;--text-sub:#047857;--text-muted:#6aa88f;--primary:#059669;--primary-soft:rgba(5,150,105,.14);--card-active:#d1fae5;--card-active-border:#34d399;--warn-bg:#fef9c3;--warn-border:#fde68a;--warn-text:#854d0e}
:root[data-bos-theme="sunset"]{--frame:#7c2d12;--frame-2:#9a3412;--accent:#fb923c;--rail-bg:#7c2d12;--list-bg:#fff7ed;--stage-bg:#7c2d12;--surface:#ffffff;--bg:#fff7ed;--bg-soft:#ffedd5;--card-bg:#ffffff;--panel-bg:#fff7ed;--border:#fed7aa;--border-strong:#fdba74;--text-main:#431407;--text:#431407;--text-sub:#9a3412;--text-muted:#c27a52;--primary:#ea580c;--primary-soft:rgba(234,88,12,.13);--card-active:#ffedd5;--card-active-border:#fb923c;--warn-bg:#fef9c3;--warn-border:#fde68a;--warn-text:#854d0e}
:root[data-bos-theme="ungu"]{--frame:#3b0764;--frame-2:#581c87;--accent:#c084fc;--rail-bg:#3b0764;--list-bg:#faf5ff;--stage-bg:#3b0764;--surface:#ffffff;--bg:#faf5ff;--bg-soft:#f3e8ff;--card-bg:#ffffff;--panel-bg:#faf5ff;--border:#e9d5ff;--border-strong:#d8b4fe;--text-main:#3b0764;--text:#3b0764;--text-sub:#7e22ce;--text-muted:#a878c9;--primary:#9333ea;--primary-soft:rgba(147,51,234,.13);--card-active:#f3e8ff;--card-active-border:#c084fc;--warn-bg:#fdf3df;--warn-border:#ecd29a;--warn-text:#8a5a12}
:root[data-bos-theme="merah"]{--frame:#7f1d1d;--frame-2:#991b1b;--accent:#fca5a5;--rail-bg:#7f1d1d;--list-bg:#fef2f2;--stage-bg:#7f1d1d;--surface:#ffffff;--bg:#fef2f2;--bg-soft:#fee2e2;--card-bg:#ffffff;--panel-bg:#fef2f2;--border:#fecaca;--border-strong:#fca5a5;--text-main:#450a0a;--text:#450a0a;--text-sub:#991b1b;--text-muted:#c27070;--primary:#dc2626;--primary-soft:rgba(220,38,38,.12);--card-active:#fee2e2;--card-active-border:#f87171;--warn-bg:#fef9c3;--warn-border:#fde68a;--warn-text:#854d0e}
:root[data-bos-theme="cokelat"]{--frame:#3e2723;--frame-2:#5d4037;--accent:#d7a86e;--rail-bg:#3e2723;--list-bg:#f7f0e8;--stage-bg:#3e2723;--surface:#fffaf3;--bg:#f7f0e8;--bg-soft:#efe3d3;--card-bg:#fffaf3;--panel-bg:#f7f0e8;--border:#e3d2bc;--border-strong:#cdb08d;--text-main:#2d1a12;--text:#2d1a12;--text-sub:#6d4c41;--text-muted:#a1887f;--primary:#8d5a2b;--primary-soft:rgba(141,90,43,.14);--card-active:#f3e5d3;--card-active-border:#d7a86e;--warn-bg:#fdf3df;--warn-border:#ecd29a;--warn-text:#8a5a12}

body{font-family:var(--bos-font-family,-apple-system,system-ui,"Segoe UI",sans-serif);background:var(--stage-bg);color:var(--text-main)}
button,input,textarea,select{font-family:var(--bos-font-family,-apple-system,system-ui,"Segoe UI",sans-serif)}
#bos-sheet{font-family:var(--bos-font-family,-apple-system,system-ui,"Segoe UI",sans-serif);font-size:calc(12.5px*var(--bos-font-scale))}
.wx-chat-name,.wx-contact-name,.account-alias,.im-chat-name{font-size:calc(12.5px*var(--bos-font-scale))!important}
.wx-chat-preview,.wx-contact-sub,.im-chat-preview,.account-sub{font-size:calc(11px*var(--bos-font-scale))!important}
.wx-mobile-title,.wx-header-title,.mobile-im-title{font-size:calc(16px*var(--bos-font-scale))!important;letter-spacing:.01em}
.group-msg-content,.chat-msg-content,.wx-msg-text,.group-msg-text{font-size:calc(12.5px*var(--bos-font-scale))!important;line-height:1.45}
button,input,textarea,select{font-size:calc(12.5px*var(--bos-font-scale))}
.wx-chat-avatar,.wx-contact-avatar{width:36px!important;height:36px!important;border-radius:50%!important;overflow:hidden;flex:none}
.wx-avatar-img,.avatar-photo{width:100%;height:100%;object-fit:cover;border-radius:50%}
.avatar{border-radius:50%!important;overflow:hidden}
#bos-sheet .themes{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}
#bos-sheet .theme{border:2px solid var(--border);border-radius:14px;padding:8px 8px;font-weight:800;cursor:pointer;text-align:left;font-size:12px}
#bos-sheet .theme small{display:block;font-weight:600;opacity:.75;font-size:10.5px;margin-top:1px}
#bos-sheet .theme.on{border-color:var(--accent,#f59e0b);box-shadow:0 0 0 2px var(--primary-soft)}
#bos-sheet .theme.terang{background:#0b4a3a;color:#fff7ed}
#bos-sheet .theme.gelap{background:#0e1a15;color:#a7f3d0}
#bos-sheet .theme.navy{background:#14213d;color:#e9a23b}
#bos-sheet .theme.meja{background:#f7f2e7;color:#14213d}
#bos-sheet .theme.navy-kuning{background:#0a1730;color:#facc15}
#bos-sheet .theme.mint{background:#d1fae5;color:#065f46}
#bos-sheet .theme.sunset{background:#ffedd5;color:#9a3412}
#bos-sheet .theme.ungu{background:#f3e8ff;color:#581c87}
#bos-sheet .theme.merah{background:#fee2e2;color:#7f1d1d}
#bos-sheet .theme.cokelat{background:#efe3d3;color:#3e2723}
#bos-sheet .sliderow{display:flex;align-items:center;gap:12px}
#bos-sheet .sliderow .small{font-size:11px;color:var(--text-muted)}
#bos-sheet .sliderow .big{font-size:17px;color:var(--text-main);font-weight:800}
#bos-sheet input[type=range]{flex:1;accent-color:var(--primary);height:32px}
#bos-sheet .fontval{font-weight:800;min-width:46px;text-align:right}
#bos-sheet .fonts{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
#bos-sheet .font{border:2px solid var(--border);background:var(--bg-soft);color:var(--text-main);border-radius:14px;padding:8px 6px;cursor:pointer;text-align:center}
#bos-sheet .font.on{border-color:var(--accent,#f59e0b);box-shadow:0 0 0 2px var(--primary-soft)}
#bos-sheet .font .ag{display:block;font-size:17px;line-height:1.2}
#bos-sheet .font .nm{display:block;font-size:11px;font-weight:700;color:var(--text-sub);margin-top:2px}
#bos-sheet .ownerrow{display:flex;align-items:center;gap:10px}
#bos-sheet .ownerava{position:relative;width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;background:#dcf8c6;color:#075e54;font-weight:800;font-size:16px}
#bos-sheet .ownerava img{width:100%;height:100%;object-fit:cover;border-radius:50%}
#bos-sheet .ownerava .dot{position:absolute;right:0;bottom:0;width:11px;height:11px;border-radius:50%;background:#25d366;border:2px solid var(--surface,#fff)}
#bos-sheet .ownerfields{flex:1;min-width:0;display:grid;gap:7px}
#bos-sheet .ownerfields input[type=text]{border:1px solid var(--border);background:var(--bg-soft);color:var(--text-main);border-radius:999px;padding:8px 13px;font-size:13px;outline:none;width:100%;box-sizing:border-box}
#bos-sheet .uploadbtn{display:inline-flex;align-items:center;gap:6px;border:1px solid #b7e4c7;background:#dcf8c6;color:#075e54;border-radius:999px;padding:7px 12px;font-weight:700;font-size:12px;cursor:pointer;width:fit-content}
#bos-sheet .swatches{display:flex;gap:7px;flex-wrap:wrap}
#bos-sheet .swatch{width:34px;height:34px;border-radius:50%;border:2px solid var(--border);cursor:pointer;padding:0}
#bos-sheet .swatch.on{border-color:#25d366;box-shadow:0 0 0 2px rgba(37,211,102,.35)}
`;

let openBosPanelImpl: (() => void) | null = null;
let bosDelegationBound = false;
let bosPanelOpenedAt = 0;
function showBosPanelError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  console.error("[bos-panel] gagal membuka panel:", err);
  const toast = document.createElement("div");
  toast.textContent = `Panel OWNER gagal dibuka: ${msg}`;
  toast.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:2147483647;background:#7f1d1d;color:#fff;padding:12px 14px;border-radius:14px;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.35)";
  document.body.append(toast);
  setTimeout(() => toast.remove(), 6000);
}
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
    if (!openBosPanelImpl) throw new Error("panel belum terinisialisasi");
    openBosPanelImpl();
    bosPanelOpenedAt = Date.now();
  } catch (err) {
    // Jalur terakhir: buang sheet lama, bangun ulang dari nol, buka lagi.
    try {
      openBosPanelImpl = null;
      document.getElementById("bos-sheet")?.remove();
      document.getElementById("bos-backdrop")?.remove();
      initBosPanel();
      const impl = openBosPanelImpl as (() => void) | null;
      if (!impl) throw new Error("panel gagal dibangun ulang");
      impl();
      bosPanelOpenedAt = Date.now();
    } catch (err2) { showBosPanelError(err2); }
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
    const themeBtn = target?.closest?.("[data-bos-theme-pick]") as HTMLElement | null;
    if (themeBtn) { setBosTheme(themeBtn.dataset.bosThemePick || "terang"); return; }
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
      <div class="themes">${THEMES.map(([id, label, pal]) => `<button class="theme ${id} ${getTheme() === id ? "on" : ""}" data-theme="${id}">${label}<small>${pal}</small></button>`).join("")}</div>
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
    if (sheet.getBoundingClientRect().height === 0) throw new Error("panel terbuka tapi tidak terlihat");
  };
}
