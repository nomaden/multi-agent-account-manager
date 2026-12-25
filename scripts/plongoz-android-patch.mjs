// PlongoZ v0.9.22 — patch proyek Android hasil generate Tauri.
//
// src-tauri/gen/android di-gitignore dan dibuat ulang di CI oleh
// `tauri android init`, jadi AndroidManifest.xml / MainActivity.kt /
// app/build.gradle.kts TIDAK ada di repo. Script ini dipanggil dari
// tauri.android.conf.json (beforeDevCommand/beforeBuildCommand) sesudah
// sync-android-resources.mjs, dan mem-patch hasil generate itu:
//   1. AndroidManifest: android:windowSoftInputMode="adjustResize"
//      pada activity utama (.MainActivity).
//   2. MainActivity: inset IME native — padding bawah konten =
//      max(inset IME, inset systemBars), supaya composer WebView
//      nempel di atas keyboard, bukan ketutup overlay keyboard.
//   3. build.gradle.kts release: isMinifyEnabled (R8) +
//      isShrinkResources = true, abiFilters arm64-v8a saja
//      (build CI memang --target aarch64; ini mengunci split-nya).
// Idempotent: jalan berkali-kali tidak menggandakan patch.
// Gagal keras (exit != 0) kalau file hasil generate tidak ditemukan
// atau pola tidak dikenali — lebih baik build merah kelihatan
// daripada patch diam-diam tidak terpasang.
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

// ---------- 2. MainActivity inset IME ----------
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
if (!mainActivity.includes("plongozImeInset")) {
  const imports = [
    "import android.view.View",
    "import androidx.core.view.ViewCompat",
    "import androidx.core.view.WindowInsetsCompat",
    "import kotlin.math.max",
  ].filter((line) => !mainActivity.includes(line));
  if (!/^package\s+[\w.]+/m.test(mainActivity)) fail("baris package MainActivity.kt tidak dikenali");
  mainActivity = mainActivity.replace(
    /^(package\s+[\w.]+.*)$/m,
    `$1\n\n${imports.join("\n")}`,
  );
  const insetCode = [
    "    // plongozImeInset: composer di atas keyboard (PlongoZ v0.9.22)",
    "    val plongozContent = findViewById<View>(android.R.id.content)",
    "    ViewCompat.setOnApplyWindowInsetsListener(plongozContent) { view, insets ->",
    "      val ime = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom",
    "      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars()).bottom",
    "      view.setPadding(0, 0, 0, max(ime, bars))",
    "      insets",
    "    }",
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
console.log(`[plongoz-android-patch] MainActivity inset IME max(ime, systemBars) OK: ${mainActivityPath}`);

// ---------- 3. build.gradle.kts: R8 + shrinkResources + arm64 ----------
const gradlePath = join(root, "app/build.gradle.kts");
if (!existsSync(gradlePath)) fail(`app/build.gradle.kts tidak ditemukan: ${gradlePath}`);
let gradle = readFileSync(gradlePath, "utf8");
const releaseRe = /getByName\("release"\)\s*\{/;
if (!releaseRe.test(gradle)) fail('blok getByName("release") tidak ditemukan di build.gradle.kts');
for (const [key, line] of [
  ["isMinifyEnabled", "            isMinifyEnabled = true // plongoz R8"],
  ["isShrinkResources", "            isShrinkResources = true // plongoz shrinkResources"],
]) {
  const keyRe = new RegExp(`${key}\\s*=\\s*(?:true|false)`);
  if (keyRe.test(gradle)) {
    gradle = gradle.replace(keyRe, `${key} = true`);
  } else {
    gradle = gradle.replace(releaseRe, (m) => `${m}\n${line}`);
  }
}
if (!gradle.includes("plongozAbiArm64")) {
  if (/defaultConfig\s*\{/.test(gradle)) {
    gradle = gradle.replace(
      /defaultConfig\s*\{/,
      (m) => `${m}\n        // plongozAbiArm64: split arm64 saja, sesuai --target aarch64 di CI\n        ndk { abiFilters += listOf("arm64-v8a") }`,
    );
  } else {
    fail("blok defaultConfig tidak ditemukan di build.gradle.kts");
  }
}
writeFileSync(gradlePath, gradle);
console.log("[plongoz-android-patch] build.gradle.kts: R8 minify + shrinkResources + abiFilters arm64-v8a OK");
