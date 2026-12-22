import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const source = new URL("../src-tauri/icons/android/", import.meta.url);
const destination = new URL("../src-tauri/gen/android/app/src/main/res/", import.meta.url);
const configPath = new URL("../src-tauri/tauri.conf.json", import.meta.url);
const { productName } = JSON.parse(readFileSync(configPath, "utf8"));
const zhAppLabel = (productName || "叠号").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const enAppLabel = "Diehao";

cpSync(source, destination, { recursive: true });

const stringsPath = new URL("values/strings.xml", destination);
const strings = readFileSync(stringsPath, "utf8");
const replaceLabels = (xml, label) =>
  xml.replace(
    /(<string name="(?:app_name|main_activity_title)">)[^<]*(<\/string>)/g,
    (_match, openingTag, closingTag) => `${openingTag}"${label}"${closingTag}`,
  );

const defaultStrings = replaceLabels(strings, enAppLabel);
if (defaultStrings !== strings) {
  writeFileSync(stringsPath, defaultStrings);
}

const zhDir = new URL("values-zh/", destination);
mkdirSync(zhDir, { recursive: true });
const zhStringsPath = new URL("strings.xml", zhDir);
writeFileSync(zhStringsPath, replaceLabels(strings, zhAppLabel));

// --- Plengerz permanent signing key ---
// GitHub Actions runners generate a fresh random debug keystore per run, so
// every debug APK had a different signature and Android refused to install
// it over the previous version ("package conflicts"). Pin one fixed key:
// write the keystore into the generated Android project and point both the
// debug and release build types at it. From the first APK signed with this
// key onward, updates install over the old version with data intact.
// NOTE: this is a personal debug key embedded in the repo; only install
// Plengerz APKs built by Bos's own Actions runs.
const plengerzKeystoreB64 = [
  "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",
  "ZpgzuQpOELQECHjjpDMYl/+QAgIIAA==",
].join("");
const plengerzGradlePath = new URL(
  "../src-tauri/gen/android/app/build.gradle.kts",
  import.meta.url,
);
const plengerzKeystorePath = new URL(
  "../src-tauri/gen/android/app/plengerz-debug.p12",
  import.meta.url,
);
writeFileSync(plengerzKeystorePath, Buffer.from(plengerzKeystoreB64, "base64"));
let plengerzGradle = readFileSync(plengerzGradlePath, "utf8");
if (!plengerzGradle.includes("plengerzSigning")) {
  const signingBlock = [
    "    // plengerzSigning: fixed key so updates install over old versions",
    "    signingConfigs {",
    '        create("plengerz") {',
    '            storeFile = file("plengerz-debug.p12")',
    '            storePassword = "plengerz-debug"',
    '            keyAlias = "plengerz"',
    '            keyPassword = "plengerz-debug"',
    '            storeType = "PKCS12"',
    "        }",
    "    }",
  ].join("\n");
  plengerzGradle = plengerzGradle.replace(
    /android\s*\{/,
    (m) => `${m}\n${signingBlock}`,
  );
  for (const variant of ["debug", "release"]) {
    const pattern = new RegExp(`getByName\\("${variant}"\\)\\s*\\{`);
    if (pattern.test(plengerzGradle)) {
      plengerzGradle = plengerzGradle.replace(
        pattern,
        (m) => `${m}\n            signingConfig = signingConfigs.getByName("plengerz")`,
      );
    }
  }
  if (!plengerzGradle.includes('signingConfigs.getByName("plengerz")')) {
    throw new Error("Plengerz signing patch did not apply to build.gradle.kts");
  }
  writeFileSync(plengerzGradlePath, plengerzGradle);
}
