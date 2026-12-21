# Mobile App Security Hunting
Signals: react-native, reactnative, expo-, expo_public, flutter, capacitor, cordova, firestore, firebase, supabase, asyncstorage, async_storage, userdefaults, sharedpreferences, shared_preferences, nsapptransportsecurity, nsallowsarbitraryloads, x509trustmanager, trustmanager, hostnameverifier, onreceivedsslerror, storekit, billingclient, purchasetoken, playintegrity, appattest, devicecheck, code_verifier, code_challenge, client_secret, wkwebview, loadfileurl, zipentry, dexclassloader, fileprovider, contentprovider, rawquery, codepush, originwhitelist, javascriptchannel, methodchannel, service_role, receipt, purchase, subscription, appaccounttoken, obfuscatedaccountid, androidpublisher, revenuecat, request\.auth, rules_version
Path signals: (^|/)(AndroidManifest\.xml|Info\.plist|PrivacyInfo\.xcprivacy|firestore\.rules|storage\.rules|database\.rules\.json|google-services\.json|GoogleService-Info\.plist|app\.json|app\.config\.(js|ts)|eas\.json|capacitor\.config\.(ts|json)|pubspec\.yaml|Podfile|network_security_config\.xml)$, \.(swift|kt|kts|m|mm|dart|entitlements)$, (^|/)supabase/

Added to the Cloudflare security-audit skill by the local `security-review` skill (see `NOTICE.md`). Sources: OWASP Mobile Top 10 (2024), OWASP MASVS 2 and MASWE, Android Developers "Security risks", Apple platform security and App Store Review Guidelines, Google Play policy, RFC 8252.

#### When to use this file

Reach for this file when the target is an iOS, Android, React Native, Expo, Flutter, Capacitor, or Cordova app, or the backend, database rules, or purchase server of such an app. Use it with `DESKTOP-MOBILE-AND-LOCAL-IPC.md`, which holds the deep-link, WebView bridge, exported component, keychain attribute, backup, biometric, clipboard, and pinning classes. This file adds what that one does not: the server's trust in the client, database rules, purchases, secrets in the shipped app, mobile sign-in, and the platform and framework classes below. The full reference with store policy is `../MOBILE.md`.

## Core discipline (include in every agent prompt for this domain)

```
- The user controls the device and can read every string of the app and send any request. A check that only the app makes is no control: report the server route or database rule that trusts the client.
- Other attackers: another app on the device (intents, links; not the sandbox), remote content in a WebView or link, a network attacker, a reader of a backup or shared file. The holder of the unlocked device is out of scope unless the threat model says otherwise.
- Read the release build: merged manifest, release build type, entitlements, Info.plist. Debug-only code and config is not shipped.
- Missing root or jailbreak detection, obfuscation, anti-tamper, or pinning is not a finding (MASVS-RESILIENCE). Store and privacy policy items go in `notes`.
```

## Client-trust and backend-rule attack classes (subagent_type: `general`)
Signals: receipt, purchase, premium, subscription, entitlement, firestore, firebase, supabase, integrity, attest, devicecheck, role, admin

**Decision made only in the app**
A premium flag, role, price, quota, discount, feature flag, or admin check lives only in app code, and the API or database accepts the request without its own check. The attacker is the user with a modified client or a direct API call. The app line is not the defect: cite the server route or rule that trusts the value.

**Purchase state from the client**
The server grants a purchase, subscription, or credit from a receipt status, product ID, or flag that the app sends, without verifying it with the store (App Store Server API or a StoreKit 2 signed transaction checked against Apple's chain; Google Play Developer API `purchases.products` or `purchases.subscriptionsv2`). Check binding to the account (`appAccountToken`, `obfuscatedAccountId`), one-time use of a transaction on many accounts, refunds and revocations, and sandbox receipts accepted in production.

**Open database and storage rules**
Firestore, Realtime Database, or Cloud Storage rules that allow with `true`, a test-mode date, or only `request.auth != null` on per-user data (every signed-in user, anonymous ones too, reaches every user's data); write rules that let a user set their own `role`, `premium`, balance, or owner field; a Realtime Database grant on a parent, which no child rule can narrow. Supabase tables in an exposed schema without row level security, a `using (true)` policy, or a `security definer` function or view that skips RLS. The anon key and `google-services.json` are public by design: the rules are the control.

**Attestation verdict believed from the device**
Play Integrity, App Attest, DeviceCheck, or a root check whose result the app reports as "ok". The server must verify the signed verdict with a server nonce bound to the action and the app identity. A missing attestation is hardening.

## Shipped-secret and mobile sign-in attack classes (subagent_type: `general`)
Signals: secret, api_key, apikey, private_key, oauth, pkce, code_verifier, redirect, client_id, authorize, build_config, expo_public, dotenv

**Secret compiled into the app**
Every string, resource, JS bundle, Dart snapshot, `BuildConfig` field, `EXPO_PUBLIC_` or react-native-config value, and Info.plist entry ships to every user; obfuscation does not hide it. A finding needs a key with more power than a public client should have: a cloud admin or service-account key, a Supabase `service_role` key, a payment secret key, an LLM, SMS, or email provider key that bills the owner, or an HMAC secret the server uses to trust requests. Client keys (Firebase API key, a Maps key restricted to the app, Stripe publishable key, Supabase anon key, Sentry DSN) are not findings.

**Native OAuth without PKCE, or with a client secret**
A native app is a public client (RFC 8252). Look for a code flow without S256 `code_challenge`, a `client_secret` in the app, the implicit flow, an unchecked `state`, a custom-scheme redirect that another app can register, and sign-in to a third-party provider inside an embedded WebView instead of `ASWebAuthenticationSession` or Custom Tabs.

**Token handoff through links, clipboard, or push**
Magic-link, reset, invite, or OAuth callback tokens arriving through a custom scheme, an unverified link, the clipboard, or a push payload, accepted without binding to the session that started the flow.

## Android platform attack classes (subagent_type: `general`)
Signals: trust, hostname, onreceivedsslerror, rawquery, contentprovider, fileprovider, zipentry, dex, external, world, debuggable, obscured, affinity, universal

**Certificate validation turned off**
A `X509TrustManager` whose `checkServerTrusted` does not throw, a `HostnameVerifier` that returns true, `onReceivedSslError` that calls `proceed()`, or user CAs trusted in the release network security config. A network attacker reads and changes the traffic: rate it as a dropped control. Check that the code is not in `src/debug` or a branch that R8 removes.

**Provider and file-sharing exposure**
An exported `ContentProvider`, or one reached through `grantUriPermissions`, that concatenates a caller `selection` into SQL, or opens a caller path that `../` or an encoded slash moves; a FileProvider with `<root-path>` or a broad `<files-path path=".">` over tokens and databases. A custom permission at `normal` or `dangerous` level is open to any app; `signature` is the control.

**Archive extraction and code loading**
A `ZipEntry` name joined to a directory without a canonical-path check (Zip Slip) overwrites app files. `DexClassLoader`, `System.load`, or a `.dex`, `.so`, or JS bundle loaded from external storage or the network without a signature check runs attacker code.

**Overlay, task, and shared-storage leaks**
A payment or permission screen without `filterTouchesWhenObscured` (tapjacking); a `taskAffinity` of another app or `allowTaskReparenting` (task hijacking); a credential in external storage, `MODE_WORLD_READABLE`, or a public `MediaStore` collection. Most are `low` or `medium`.

## iOS platform attack classes (subagent_type: `general`)
Signals: userdefaults, keychain, arbitrary, insecure, wkwebview, loadfileurl, uipasteboard, protection, accessible, openurlcontexts

**Transport security turned off for real traffic**
`NSAllowsArbitraryLoads`, or an `NSExceptionDomains` entry with `NSExceptionAllowsInsecureHTTPLoads` or a lower TLS version, for a host that carries credentials, personal data, or code; an `http://` API base URL; a `URLSession` challenge handler that trusts the server without evaluating it. An exception for a media host without credentials is hardening.

**Credential outside the Keychain, or with a weak class**
Tokens or keys in `UserDefaults`, a plist, Core Data, or a file without `NSFileProtectionComplete`; an app-group container shared with a less-trusted extension; Keychain items with `kSecAttrAccessibleAlways*`, or without `ThisDeviceOnly` for a device-bound credential. A change that moves a credential from the Keychain to plain storage weakens a control (`reopened`): name the reader that gains, such as an unencrypted backup, and keep it `low` or `medium`.

**WKWebView file and message scope**
`loadFileURL(_:allowingReadAccessTo:)` with a directory wider than the bundled page while the page loads remote or user content; a `WKScriptMessageHandler` that does not check `frameInfo.securityOrigin` before a privileged action.

**URL handlers that act on arrival**
`application(_:open:options:)`, `scene(_:openURLContexts:)`, or `continueUserActivity` code that acts, switches account, or forwards a token from a custom-scheme URL. `sourceApplication` is not authentication.

## Cross-platform framework attack classes (subagent_type: `general`)
Signals: asyncstorage, mmkv, sharedpreferences, originwhitelist, onmessage, injectedjavascript, javascriptchannel, methodchannel, capacitor, cordova, allownavigation, codepush, linking

**Credential in plain framework storage**
`AsyncStorage`, `MMKV` without a key, `shared_preferences`, Hive without a cipher, or WebView `localStorage` holding refresh tokens, passwords, or private keys, where `expo-secure-store`, `react-native-keychain`, or `flutter_secure_storage` is the control. Report it when a less-trusted reader exists (backup without exclusion, shared path) or the change removes the secure store; otherwise it is hardening.

**Framework WebView bridge open to any origin**
`react-native-webview` with `originWhitelist={['*']}` or an untrusted `source`, and an `onMessage` handler that acts without checking `nativeEvent.url`; `injectedJavaScript` that hands a token to a page that can navigate away; a `webview_flutter` `JavaScriptChannel` with the same gap; Capacitor `allowNavigation: ['*']` or a remote `server.url` with native plugins; Cordova `<access origin="*">`.

**Deep link into a privileged screen**
React Navigation `linking`, Expo Router, `go_router`, or `onGenerateRoute` that map URL parameters into a screen that pays, transfers, changes credentials, deletes data, or calls an authenticated API on arrival without a user confirmation.

**Code the app downloads after review**
`expo-updates` without `codeSigningCertificate`, CodePush or a self-hosted OTA server without signature or over HTTP, or `eval` of downloaded scripts. Whoever controls the update channel runs code in every install.

## More attack classes (subagent_type: `general`)

**Store and privacy policy items**
Signals: nsprivacy, query_all, manage_external, read_sms, access_background, request_install, accessibility
Not trust-boundary defects: put them in `notes`. A privacy manifest that misses a required-reason API or tracking domain the code uses; a sensitive Android permission (`QUERY_ALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`, SMS or call log, background location, `REQUEST_INSTALL_PACKAGES`, an accessibility service) added without the core feature that store policy requires; account sign-up without in-app account deletion.

## Universal moves (apply across the above)

- List every route, rule, and function that the app calls, and decide for each one whether the server or the rule enforces the check that the app shows to the user.
- Read the release outputs: merged manifest, release build type, release entitlements, privacy manifest, and the values compiled into the bundle.
- Validate on an emulator or simulator with dummy accounts only. Never use a real store purchase, a production Firebase or Supabase project, or another user's data.

## Validation rules (apply before reporting ANY finding here)

1. Name the attacker from the core discipline, the entry (intent, link, WebView page, network, modified client, backup), and the gain.
2. Client trust: cite the server route or rule that accepts the client's value; when the server is not in the repository, name that server fact.
3. Storage: name the less-trusted reader and the path it reads, or it is hardening. Transport: show credentials, personal data, or code on the weakened path in the release build.
4. A debug source set, `debug-overrides`, a `BuildConfig.DEBUG` branch, or a later manifest merge can change the answer; when you cannot see it, lower the confidence and name the fact.
