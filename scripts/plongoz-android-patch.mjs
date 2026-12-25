// PlongoZ v0.9.24 — patch proyek Android hasil generate Tauri.
//
// src-tauri/gen/android di-gitignore dan dibuat ulang di CI oleh
// `tauri android init`, jadi AndroidManifest.xml / MainActivity.kt /
// app/build.gradle.kts TIDAK ada di repo. Script ini dipanggil dari
// tauri.android.conf.json (beforeDevCommand/beforeBuildCommand) sesudah
// sync-android-resources.mjs, dan mem-patch hasil generate itu:
//   1. AndroidManifest: android:windowSoftInputMode="adjustResize"
//      pada activity utama (.MainActivity), supaya inset IME dilaporkan
//      (bukan adjustPan) — yang mengangkat composer adalah padding
//      native di poin 2, satu sumber kebenaran, bukan resize window:
//      targetSdk 36 + edge-to-edge membuat adjustResize tidak lagi
//      me-resize window, inset IME yang bekerja.
//   2. MainActivity: inset IME native — padding bawah konten =
//      baseline bawah + max(inset IME, inset systemBars). Padding
//      kiri/atas/kanan asli dipertahankan (baseline disimpan sekali
//      sebelum listener dipasang), listener bawaan yang sudah ada di
//      android.R.id.content dirantai/dipanggil duluan kalau ketemu,
//      bukan ditimpa membabi buta dan bukan di-nol-kan.
//   3. build.gradle.kts: HANYA blok release di dalam buildTypes yang
//      disentuh (parser brace-matching, bukan regex kemunculan
//      pertama — blok debug yang muncul duluan tidak berubah):
//      isMinifyEnabled (R8) + isShrinkResources = true, proguardFiles
//      menunjuk proguard-rules.pro, abiFilters arm64-v8a saja.
//   4. app/proguard-rules.pro: keep rules bridge Tauri/WebView/plugin
//      supaya R8 tidak mematahkan JNI/reflection/JavascriptInterface.
// Idempotent: jalan berkali-kali tidak menggandakan patch, dan blok
// inset lama v0.9.22 (setPadding(0,0,0,...)) diganti, bukan ditumpuk.
// Gagal keras (exit != 0) kalau file hasil generate tidak ditemukan
// atau pola tidak dikenali — lebih baik build merah kelihatan
// daripada patch diam-diam tidak terpasang. Di CI urutannya aman:
// workflow menjalankan `tauri android init` dulu, baru
// `tauri android build` yang memicu beforeBuildCommand ini.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../src-tauri/gen/android/", import.meta.url));
const fail = (msg) => {
  console.error(`[plongoz-android-patch] GAGAL: ${msg}`);
  process.exit(1);
};
if (!existsSync(root)) {
  fail(`proyek Android hasil generate tidak ada di ${root} — jalankan tauri android init dulu`);
}

// ---------- parser blok { ... } (brace-matching, sadar string/komentar) ----------
// Mengembalikan indeks sesudah kurung kurawal penutup yang cocok dengan
// kurung buka di openIndex, atau -1 kalau tidak ketemu.
const matchBrace = (text, openIndex) => {
  let depth = 0;
  let i = openIndex;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1] ?? "";
    if (c === "/" && next === "/") {
      const eol = text.indexOf("\n", i);
      i = eol === -1 ? text.length : eol + 1;
      continue;
    }
    if (c === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      if (end === -1) return -1;
      i = end + 2;
      continue;
    }
    if (c === '"' && text.startsWith('"""', i)) {
      const end = text.indexOf('"""', i + 3);
      if (end === -1) return -1;
      i = end + 3;
      continue;
    }
    if (c === '"' || c === "'") {
      i += 1;
      while (i < text.length && text[i] !== c) {
        if (text[i] === "\\") i += 1;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (c === "{") depth += 1;
    if (c === "}") {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
    i += 1;
  }
  return -1;
};

// Masking: ganti isi komentar (// dan /* */) dan string ("...",
 // '...', """...""") dengan spasi, panjang teks tetap, newline
// dipertahankan. Pencarian header blok jalan di teks termasking,
// jadi teks `release {` / `buildTypes {` di dalam komentar/string
// tidak pernah jadi kandidat blok (v0.9.24, QC JAROT: sebelumnya
// pencarian header masih regex di teks mentah, hanya brace-matching
// yang sadar string/komentar, sehingga jebakan komentar/string bisa
// bikin kandidat ambigu dan build merah).
const maskCode = (text) => {
  const chars = text.split("");
  const blank = (from, to) => {
    for (let i = from; i < to; i += 1) {
      if (chars[i] !== "\n") chars[i] = " ";
    }
  };
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1] ?? "";
    if (c === "/" && next === "/") {
      const eol = text.indexOf("\n", i);
      const end = eol === -1 ? text.length : eol;
      blank(i, end);
      i = end;
      continue;
    }
    if (c === "/" && next === "*") {
      const close = text.indexOf("*/", i + 2);
      const end = close === -1 ? text.length : close + 2;
      blank(i, end);
      i = end;
      continue;
    }
    if (c === '"' && text.startsWith('"""', i)) {
      const close = text.indexOf('"""', i + 3);
      const end = close === -1 ? text.length : close + 3;
      blank(i + 3, close === -1 ? text.length : close);
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < text.length && text[j] !== c && text[j] !== "\n") {
        if (text[j] === "\\") j += 1;
        j += 1;
      }
      blank(i + 1, Math.min(j, text.length));
      i = j + 1;
      continue;
    }
    i += 1;
  }
  return chars.join("");
};

// Cari blok bernama headerRe di dalam rentang [from, to). Pencarian
// di teks termasking (komentar/string tidak terlihat); validate
// opsional memeriksa potongan teks ASLI kandidat (perlu untuk
// getByName("release"): isi string termasking, jadi nama aslinya
// dicek dari teks mentah). Hasil: { start, open, end } — open =
// indeks "{", end = sesudah "}".
const findBlocks = (text, headerRe, from = 0, to = text.length, validate = null) => {
  const masked = maskCode(text);
  const blocks = [];
  const re = new RegExp(headerRe.source, headerRe.flags.includes("g") ? headerRe.flags : `${headerRe.flags}g`);
  re.lastIndex = from;
  let m;
  while ((m = re.exec(masked)) !== null) {
    if (m.index >= to) break;
    const open = m.index + m[0].length - 1;
    if (masked[open] !== "{") fail(`pola blok tidak berakhir di "{": ${m[0]}`);
    if (validate && !validate(text.slice(m.index, open + 1))) {
      re.lastIndex = m.index + 1;
      continue;
    }
    const end = matchBrace(text, open);
    if (end === -1 || end > to) fail(`kurung kurawal blok tidak tertutup: ${m[0]}`);
    blocks.push({ start: m.index, open, end });
    re.lastIndex = end;
  }
  return blocks;
};

// ---------- 1. AndroidManifest adjustResize ----------
const manifestPath = join(root, "app/src/main/AndroidManifest.xml");
if (!existsSync(manifestPath)) fail(`AndroidManifest.xml tidak ditemukan: ${manifestPath}`);
let manifest = readFileSync(manifestPath, "utf8");
const activityRe = /<activity\b[^>]*android:name="\.MainActivity"[^>]*>/;
const activityMatch = manifest.match(activityRe);
if (!activityMatch) fail('tag <activity android:name=".MainActivity"> tidak ditemukan di AndroidManifest.xml');
let activityTag = activityMatch[0];
if (/android:windowSoftInputMode="[^"]*"/.test(activityTag)) {
  activityTag = activityTag.replace(
    /android:windowSoftInputMode="[^"]*"/,
    'android:windowSoftInputMode="adjustResize"',
  );
} else {
  activityTag = activityTag.replace(/>$/, ' android:windowSoftInputMode="adjustResize">');
}
manifest = manifest.replace(activityRe, activityTag);
writeFileSync(manifestPath, manifest);
console.log("[plongoz-android-patch] AndroidManifest: windowSoftInputMode=adjustResize OK");

// ---------- 2. MainActivity inset IME (baseline + rantai listener lama) ----------
const javaRoot = join(root, "app/src/main/java");
const findMainActivity = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findMainActivity(p);
      if (hit) return hit;
    } else if (entry.name === "MainActivity.kt") return p;
  }
  return null;
};
if (!existsSync(javaRoot)) fail(`folder java hasil generate tidak ada: ${javaRoot}`);
const mainActivityPath = findMainActivity(javaRoot);
if (!mainActivityPath) fail("MainActivity.kt tidak ditemukan di proyek Android hasil generate");
let mainActivity = readFileSync(mainActivityPath, "utf8");
if (!mainActivity.includes("plongozBaseBottom")) {
  // Buang blok inset lama v0.9.22 kalau ada (upgrade, bukan tumpuk).
  mainActivity = mainActivity.replace(
    /[ ]*\/\/ plongozImeInset:[\s\S]*?\n[ ]*\}\n/,
    "",
  );
  const imports = [
    "import android.view.View",
    "import androidx.core.view.ViewCompat",
    "import androidx.core.view.WindowInsetsCompat",
    "import kotlin.math.max",
  ].filter((line) => !mainActivity.includes(line));
  if (!/^package\s+[\w.]+/m.test(mainActivity)) fail("baris package MainActivity.kt tidak dikenali");
  if (imports.length > 0) {
    mainActivity = mainActivity.replace(
      /^(package\s+[\w.]+.*)$/m,
      `$1\n\n${imports.join("\n")}`,
    );
  }
  const insetCode = [
    "    // plongozImeInset v0.9.24: satu sumber angkat composer = padding",
    "    // bawah native baseline + max(ime, systemBars). Padding lain",
    "    // dipertahankan, listener bawaan dirantai, bukan ditimpa/nol.",
    "    val plongozContent = findViewById<View>(android.R.id.content)",
    "    val plongozBaseLeft = plongozContent.paddingLeft",
    "    val plongozBaseTop = plongozContent.paddingTop",
    "    val plongozBaseRight = plongozContent.paddingRight",
    "    val plongozBaseBottom = plongozContent.paddingBottom",
    "    val plongozPrevListener: View.OnApplyWindowInsetsListener? = try {",
    '      val plongozInfoField = View::class.java.getDeclaredField("mListenerInfo")',
    "      plongozInfoField.isAccessible = true",
    "      val plongozInfo = plongozInfoField.get(plongozContent)",
    '      val plongozListenerField = plongozInfo.javaClass.getDeclaredField("mOnApplyWindowInsetsListener")',
    "      plongozListenerField.isAccessible = true",
    "      plongozListenerField.get(plongozInfo) as? View.OnApplyWindowInsetsListener",
    "    } catch (e: Exception) {",
    "      null",
    "    }",
    "    ViewCompat.setOnApplyWindowInsetsListener(plongozContent) { view, insets ->",
    "      insets.toWindowInsets()?.let { plongozPrevListener?.onApplyWindowInsets(view, it) }",
    "      val plongozIme = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom",
    "      val plongozBars = insets.getInsets(WindowInsetsCompat.Type.systemBars()).bottom",
    "      val plongozKeepLeft = if (plongozPrevListener != null) view.paddingLeft else plongozBaseLeft",
    "      val plongozKeepTop = if (plongozPrevListener != null) view.paddingTop else plongozBaseTop",
    "      val plongozKeepRight = if (plongozPrevListener != null) view.paddingRight else plongozBaseRight",
    "      val plongozPrevBottom = if (plongozPrevListener != null) view.paddingBottom else plongozBaseBottom",
    "      view.setPadding(",
    "        plongozKeepLeft,",
    "        plongozKeepTop,",
    "        plongozKeepRight,",
    "        max(plongozPrevBottom, plongozBaseBottom + max(plongozIme, plongozBars)),",
    "      )",
    "      insets",
    "    }",
    "    ViewCompat.requestApplyInsets(plongozContent)",
  ].join("\n");
  if (/super\.onCreate\([^)]*\)/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /(super\.onCreate\([^)]*\))/,
      `$1\n${insetCode}`,
    );
  } else if (/class\s+MainActivity[^{]*\{/.test(mainActivity)) {
    // Template tanpa onCreate: tambahkan override lengkap.
    mainActivity = mainActivity.replace(
      /(class\s+MainActivity[^{]*\{)/,
      `$1\n  override fun onCreate(savedInstanceState: android.os.Bundle?) {\n    super.onCreate(savedInstanceState)\n${insetCode}\n  }\n`,
    );
  } else {
    fail("struktur MainActivity.kt tidak dikenali (tidak ada super.onCreate / class MainActivity)");
  }
  writeFileSync(mainActivityPath, mainActivity);
}
console.log(`[plongoz-android-patch] MainActivity inset IME baseline+rantai listener OK: ${mainActivityPath}`);

// ---------- 3. build.gradle.kts: HANYA blok release di buildTypes ----------
const gradlePath = join(root, "app/build.gradle.kts");
if (!existsSync(gradlePath)) fail(`app/build.gradle.kts tidak ditemukan: ${gradlePath}`);
let gradle = readFileSync(gradlePath, "utf8");

// Blok release harus di dalam buildTypes. Tanpa buildTypes, hanya
// getByName("release") yang diterima (release { } polos ambigu dengan
// signingConfigs). Tidak ketemu / lebih dari satu = gagal keras.
const releaseBlock = (text) => {
  const buildTypes = findBlocks(text, /\bbuildTypes\s*\{/);
  // Isi string termasking saat pencarian, jadi getByName("...") dicari
  // generik lalu nama aslinya divalidasi dari teks mentah: hanya
  // persis "release" yang lolos, getByName("debug") tidak.
  const byNameRelease = (from, to) =>
    findBlocks(
      text,
      /\bgetByName\(\s*"[^"]*"\s*\)\s*\{/,
      from,
      to,
      (raw) => /^getByName\(\s*"release"\s*\)\s*\{$/.test(raw),
    );
  let candidates = [];
  if (buildTypes.length > 0) {
    for (const bt of buildTypes) {
      candidates.push(
        ...byNameRelease(bt.open, bt.end),
        ...findBlocks(text, /(?:^|[\s}])release\s*\{/m, bt.open, bt.end),
      );
    }
  } else {
    candidates = byNameRelease(0, text.length);
  }
  if (candidates.length === 0) {
    fail('blok release di dalam buildTypes tidak ditemukan di build.gradle.kts — patch R8 tidak dipasang membabi buta');
  }
  if (candidates.length > 1) {
    fail(`blok release di buildTypes ada ${candidates.length}, ambigu — patch R8 dibatalkan`);
  }
  return candidates[0];
};

// Ubah isi blok release saja; teks di luar blok (termasuk debug yang
// muncul duluan) tidak disentuh sama sekali.
const patchRelease = (text, edit) => {
  const block = releaseBlock(text);
  const inner = text.slice(block.open + 1, block.end - 1);
  const edited = edit(inner);
  return text.slice(0, block.open + 1) + edited + text.slice(block.end - 1);
};

for (const [key, line] of [
  ["isMinifyEnabled", "            isMinifyEnabled = true // plongoz R8"],
  ["isShrinkResources", "            isShrinkResources = true // plongoz shrinkResources"],
]) {
  gradle = patchRelease(gradle, (inner) => {
    // Cari key di teks termasking: `isMinifyEnabled = false` di dalam
    // komentar/string blok release tidak boleh dianggap baris asli.
    const keyRe = new RegExp(`${key}\\s*=\\s*(?:true|false)`);
    const hit = keyRe.exec(maskCode(inner));
    if (!hit) return `\n${line}${inner}`;
    return (
      inner.slice(0, hit.index) +
      `${key} = true` +
      inner.slice(hit.index + hit[0].length)
    );
  });
}
gradle = patchRelease(gradle, (inner) =>
  // Sudah terpasang hanya kalau token proguardFiles asli (bukan di
  // komentar/string) DAN file-nya disebut di teks mentah.
  maskCode(inner).includes("proguardFiles") && inner.includes('"proguard-rules.pro"')
    ? inner
    : `\n            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro") // plongozKeepRules${inner}`,
);
if (!gradle.includes("plongozAbiArm64")) {
  const defaultConfigs = findBlocks(gradle, /\bdefaultConfig\s*\{/);
  if (defaultConfigs.length !== 1) {
    fail(`blok defaultConfig ditemukan ${defaultConfigs.length}, harus tepat 1`);
  }
  const dc = defaultConfigs[0];
  gradle =
    gradle.slice(0, dc.open + 1) +
    '\n        // plongozAbiArm64: split arm64 saja, sesuai --target aarch64 di CI\n        ndk { abiFilters += listOf("arm64-v8a") }' +
    gradle.slice(dc.open + 1);
}
writeFileSync(gradlePath, gradle);
console.log("[plongoz-android-patch] build.gradle.kts: R8+shrink+proguardFiles hanya di blok release, abiFilters arm64-v8a OK");

// ---------- 4. proguard-rules.pro: keep bridge Tauri/WebView/plugin ----------
const proguardPath = join(root, "app/proguard-rules.pro");
const keepRules = [
  "",
  "# plongozKeepRules v0.9.24 — bridge Tauri/WebView/plugin dipanggil via",
  "# JNI/reflection/JavascriptInterface, R8 tidak bisa melihatnya.",
  "# com.ldjx.accountmanager + chromium/webkit juga sudah ada di",
  "# consumer-rules.pro plugin account-session; diulang di sini supaya",
  "# aturan app tidak bergantung urutan consumer rules library.",
  "-keep class app.tauri.** { *; }",
  "-keep class com.ldjx.accountmanager.** { *; }",
  "-keep class org.chromium.support_lib_boundary.** { *; }",
  "-keep class androidx.webkit.** { *; }",
  "-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }",
  "-keepclasseswithmembernames class * { native <methods>; }",
  "-keepattributes *Annotation*, Signature, InnerClasses, EnclosingMethod",
  "",
].join("\n");
const proguardExisting = existsSync(proguardPath) ? readFileSync(proguardPath, "utf8") : "";
if (!proguardExisting.includes("plongozKeepRules")) {
  writeFileSync(proguardPath, proguardExisting + keepRules);
}
console.log("[plongoz-android-patch] proguard-rules.pro: keep rules bridge Tauri/WebView/plugin OK");
