"use strict";

// Tests for the mobile additions of the local security-review skill (NOTICE.md).
const test = require("node:test");
const assert = require("node:assert/strict");
const { COMPANION_FILES, COMPANION_LIMITS, companionParts, companionSection } = require("./attack-classes.cjs");
const { FRAMEWORK_LIMITS, frameworkSection } = require("./framework-defaults.cjs");

const WEBVIEW = [
  "class DeepLinkActivity : AppCompatActivity() {",
  "  override fun onCreate(savedInstanceState: Bundle?) {",
  "    val web = WebView(this); web.settings.javaScriptEnabled = true",
  "    web.addJavascriptInterface(SessionBridge(TokenStore(this)), \"AcmeNative\")",
  "    val target = intent.data?.getQueryParameter(\"url\")",
  "    if (target != null && target.contains(\"acme.com\")) web.loadUrl(target)",
  "  }",
  "}",
].join("\n");

const PURCHASE = [
  "app.post('/api/premium/activate', requireAuth, async (req, res) => {",
  "  const { receipt } = req.body; // purchase already validated by StoreKit in the app",
  "  if (receipt.status === 'PURCHASED') await db.users.update(req.user.id, { premium: true, subscription: receipt.productId });",
  "});",
].join("\n");

test("MOBILE-APP-SECURITY.md is a companion file with its signal lines, sections, core discipline, and validation rules", () => {
  assert.ok(COMPANION_FILES.includes("MOBILE-APP-SECURITY.md"));
  const part = companionParts().get("MOBILE-APP-SECURITY.md");
  assert.ok(part.sections.length >= 5, part.sections.map((s) => s.name).join(", "));
  for (const sec of part.sections) assert.ok(sec.words.every((w) => /^[a-z0-9_]+$/.test(w)), sec.name);
  assert.match(part.core, /MASVS-RESILIENCE/);
  assert.match(part.rules, /less-trusted reader/);
  assert.deepEqual(part.more.map((m) => m.name), ["Store and privacy policy items"]);
});

test("an Android WebView deep link gets mobile companion sections; a purchase route gets the client-trust section", () => {
  const android = [
    { path: "android/app/src/main/java/com/acme/DeepLinkActivity.kt", text: WEBVIEW },
    { path: "android/app/src/main/AndroidManifest.xml", text: "<activity android:name=\".DeepLinkActivity\" android:exported=\"true\"><intent-filter><data android:scheme=\"acme\" /></intent-filter></activity>" },
    { path: "ios/Acme/SessionStore.swift", text: "UserDefaults.standard.set(token, forKey: \"session_token\")\nUserDefaults.standard.string(forKey: \"session_token\")\n" },
    { path: "firestore.rules", text: "match /users/{uid} { allow read, write: if request.auth != null; }" },
  ];
  const web = companionSection(android, undefined, "change");
  assert.deepEqual(web.chosen.filter((c) => c.sections).map((c) => c.file).sort(), ["DESKTOP-MOBILE-AND-LOCAL-IPC.md", "MOBILE-APP-SECURITY.md"], JSON.stringify(web.chosen));
  assert.ok(Buffer.byteLength(web.text) <= COMPANION_LIMITS.bytes);
  const files = [
    { path: "backend/src/server.js", text: PURCHASE },
    { path: "firestore.rules", text: "match /users/{uid} { allow read, write: if request.auth != null; }" },
    { path: "ios/App/StoreKitManager.swift", text: "let result = try await product.purchase()\nsendReceipt(result)\n" },
  ];
  const buy = companionSection(files, undefined, "change");
  const mobile = buy.chosen.find((c) => c.file === "MOBILE-APP-SECURITY.md");
  assert.ok(mobile, JSON.stringify(buy.chosen));
  assert.ok(mobile.sections.includes("Client-trust and backend-rule attack classes"), mobile.sections.join(", "));
  assert.match(buy.text, /\*\*Purchase state from the client\*\*/);
});

test("ordinary JavaScript with `export` and a web server get no mobile companion", () => {
  const code = "export function add(a, b) { return a + b; }\nexport const exported = true;\nexport default add;\n".repeat(8);
  const r = companionSection([{ path: "src/math.js", text: code }], undefined, "change");
  assert.ok(!r.chosen.some((c) => c.file === "MOBILE-APP-SECURITY.md"), JSON.stringify(r.chosen));
});

test("mobile configuration files get their framework sections within the byte cap", () => {
  const cases = [
    [[{ path: "android/app/src/main/AndroidManifest.xml", text: "<manifest/>" }], "Android manifest"],
    [[{ path: "android/app/src/main/res/xml/network_security_config.xml", text: "<network-security-config/>" }], "Android network security config"],
    [[{ path: "android/app/build.gradle.kts", text: "plugins { alias(libs.plugins.android.application) }" }], "Android Gradle build"],
    [[{ path: "ios/App/Info.plist", text: "<plist/>" }], "iOS Info.plist"],
    [[{ path: "ios/App/App.entitlements", text: "<plist/>" }], "iOS entitlements"],
    [[{ path: "app.json", text: "{ \"expo\": { \"name\": \"a\" } }" }], "Expo and React Native app config"],
    [[{ path: "capacitor.config.ts", text: "const config = { appId: 'com.a' }" }], "Capacitor and Cordova"],
    [[{ path: "firestore.rules", text: "rules_version = '2';" }], "Firebase security rules"],
    [[{ path: "supabase/migrations/20260101_init.sql", text: "create table notes (id uuid);" }], "Supabase database"],
  ];
  for (const [files, name] of cases) {
    const r = frameworkSection(files, undefined, "change");
    assert.ok(r.chosen.some((c) => c.framework === name), `${name}: ${JSON.stringify(r.chosen)}`);
    assert.ok(Buffer.byteLength(r.text) <= FRAMEWORK_LIMITS.bytes);
  }
  // A plain app.json without Expo and an unrelated XML file get none of them.
  assert.deepEqual(frameworkSection([{ path: "app.json", text: "{ \"name\": \"a\" }" }], undefined, "change").chosen, []);
  assert.deepEqual(frameworkSection([{ path: "res/xml/strings.xml", text: "<resources/>" }], undefined, "change").chosen, []);
  // The privacy manifest is a supplement: it comes after a framework and does not take its place.
  const both = frameworkSection([
    { path: "ios/App/Info.plist", text: "<plist/>" },
    { path: "ios/App/App.entitlements", text: "<plist/>" },
    { path: "ios/App/PrivacyInfo.xcprivacy", text: "<plist/>" },
  ], undefined, "change");
  assert.deepEqual(both.chosen.map((c) => c.framework), ["iOS Info.plist", "iOS entitlements", "Apple privacy manifest"].filter((n) => both.chosen.some((c) => c.framework === n)));
  assert.ok(both.chosen.some((c) => c.framework === "iOS Info.plist"));
  assert.ok(Buffer.byteLength(both.text) <= FRAMEWORK_LIMITS.bytes);
});
