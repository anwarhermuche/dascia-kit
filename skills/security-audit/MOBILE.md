# Segurança de apps mobile: referência para revisão

Esta é a referência mobile da skill `security-audit`. Ela vale para apps iOS, Android, React Native, Expo, Flutter, Capacitor, Cordova e Kotlin Multiplatform, e para o backend, as regras de banco e o servidor de compras desses apps. Pesquisa feita em 15/12/2026 com estas versões: OWASP Mobile Top 10 edição 2024 (ainda a mais nova), OWASP MASVS v2.1.0, OWASP MASWE v1.0.0 (agosto de 2026, com os IDs renumerados de 0001 a 0078), OWASP MASTG v2.0.0, documentação Android até o Android 17 (API 37), regra de target API do Google Play de 31/08/2026 e App Review Guidelines de dezembro de 2026.

O contrato de achado é o mesmo do resto da skill: quem ataca, o que controla, o caminho com `arquivo:linha`, o controle que falta e o que ganha. Este arquivo diz onde olhar e como separar falha de verdade de barulho. As classes que entram no pacote de revisão estão em `cloudflare/MOBILE-APP-SECURITY.md` e `cloudflare/DESKTOP-MOBILE-AND-LOCAL-IPC.md`, e os padrões de configuração (manifesto, Info.plist, Expo, Capacitor, Firebase, Supabase) em `cloudflare/FRAMEWORK-DEFAULTS.md`.

## Quem ataca um app

O dono do aparelho controla o aparelho. Ele, um cliente modificado e qualquer pessoa que baixe o app leem todas as strings do binário e mandam qualquer requisição ao backend. Por isso, uma checagem feita só no app não protege nada: o achado está na rota do servidor ou na regra do banco que confia no app.

Os outros atacantes plausíveis são quatro. Outro app instalado no mesmo aparelho, que manda intents, abre links e registra esquemas, mas não lê o sandbox do seu app. Conteúdo remoto que chega a uma WebView ou a um link. Um atacante de rede, como um Wi-Fi público ou um proxy. Quem recebe um backup, um arquivo compartilhado ou um bug report.

Ficam fora do escopo, a não ser que o modelo de ameaça diga o contrário (fraude, DRM, banco, carteira): a pessoa que segura o aparelho desbloqueado e o próprio usuário com root ou jailbreak no aparelho dele.

## Três destinos para o que você encontra

Achado é o que cumpre o contrato, com um dos atacantes acima. Vai em `findings`.

Risco de loja ou de privacidade é o que fere uma regra da App Store ou do Google Play sem cruzar fronteira de confiança: manifesto de privacidade incompleto, permissão sensível sem a função que a política exige, criar conta sem poder excluir no app, coleta que o formulário Data safety ou o rótulo de privacidade da Apple não declaram, target API abaixo do exigido. Vai em `notes`, começando por `Loja:`, com o número da regra.

Endurecimento é o que a MASVS-RESILIENCE e as boas práticas pedem mas cuja falta não é falha: detecção de root e jailbreak, ofuscação, anti-debug, anti-Frida, pinning, atestação ausente. A própria MASVS diz: "The absence of these measures does not in itself constitute a vulnerability". Vai em `notes`, começando por `Endurecimento:`, só se valer a pena citar.

## A regra do armazenamento

Guardar token, senha ou chave fora do cofre da plataforma (Keychain, Keystore, `expo-secure-store`, `react-native-keychain`, `flutter_secure_storage`) é uma fraqueza (MASWE-0001). Ela vira achado em três casos. Quando existe um leitor com menos confiança: armazenamento externo ou compartilhado, `MODE_WORLD_READABLE`, um container de App Group lido por uma extensão menos confiável, um backup que inclui o arquivo sem exclusão, ou um log que sobe para um SDK de terceiro. Quando a mudança tira o segredo de um cofre e põe em armazenamento comum: isso enfraquece um controle que existia (`change: reopened`). Numa revisão do app inteiro, o histórico do git mostra se isso aconteceu num commit recente. E quando o modelo de ameaça inclui extração forense ou aparelho perdido. Nos outros casos, vai em `notes` como endurecimento. A severidade de um achado de armazenamento quase sempre é `low` ou `medium`.

## Prontidão para a loja

Antes de publicar, passe por estes pontos e relate o que faltar como risco de loja. Na Apple: `PrivacyInfo.xcprivacy` do app e dos SDKs com toda required reason API usada (rejeição ITMS-91053 e ITMS-91061), ATT antes de qualquer tracking, exclusão de conta dentro do app (5.1.1(v)), Sign in with Apple ou login equivalente quando há login social (4.8), textos `NS*UsageDescription` coerentes, nenhuma exceção de ATS sem justificativa, nenhum código baixado que mude funções (2.5.2) e nenhuma API privada. No Google Play: `targetSdk` no nível exigido (API 36 para apps novos e atualizações desde 31/08/2026), formulário Data safety batendo com o que o app e os SDKs coletam, permissões restritas só com a função que a política exige (SMS, registro de chamadas, `QUERY_ALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`, localização em segundo plano, `REQUEST_INSTALL_PACKAGES`, serviço de acessibilidade, alarme exato, intent de tela cheia), exclusão de conta no app e por link web, e desenvolvedor verificado (obrigatório no Brasil desde 30/09/2026 em aparelhos certificados). Nas duas lojas: política de privacidade publicada e cadastrada (Apple 5.1.1(i)), conteúdo digital pago só por compra dentro do app (Apple 3.1.1 e política de pagamentos do Google Play) com a compra verificada no servidor, e respostas de privacidade verdadeiras; por exemplo, com tráfego em HTTP o app não pode responder no Data safety que os dados vão criptografados em trânsito.

Estes prazos e números valem para dezembro de 2026. Compare com a data de hoje e confira na fonte quando já tiver passado muito tempo.

## 1. OWASP Mobile Top 10 (2024)

**M1 Improper Credential Usage.** Credenciais hardcoded, credenciais de usuário guardadas no aparelho, transmissão insegura. Sinais: Android `const val API_SECRET =`, `buildConfigField "String", "..._SECRET"`, `res/values/strings.xml` com chaves, `assets/*.json` com `"type": "service_account"`; iOS `Info.plist` ou `.xcconfig` com segredos, `let secret = "..."`; RN `EXPO_PUBLIC_*`, `react-native-config`, `.env`; Flutter `String.fromEnvironment`, `--dart-define`, `.env` listado em `assets:` do `pubspec.yaml`. Real: chave que dá poder de servidor (admin, cobrança, escrita). Ruído: chave publicável por desenho (Firebase `apiKey`, Stripe `pk_`, Supabase publishable/anon com RLS).

**M2 Inadequate Supply Chain Security.** Dependências com CVE, SDK malicioso, build e OTA sem integridade. Sinais: versões dinâmicas (`implementation 'x:y:+'`, `^` largo sem lockfile), repositórios JitPack de forks, pods órfãos, CodePush ou servidor OTA próprio sem assinatura, scripts `postinstall`. Real: CVE alcançável ou canal de update sem assinatura. Ruído: CVE em código não alcançável.

**M3 Insecure Authentication/Authorization.** A OWASP manda assumir que todo controle no cliente pode ser contornado e que o backend deve verificar papéis sozinho. Sinais: `if (user.isAdmin)` lido de `SharedPreferences`, `UserDefaults` ou JWT decodificado no cliente para liberar ação; `LAContext.evaluatePolicy` ou `BiometricPrompt` sem `CryptoObject` destravando dados; login offline; PIN de 4 dígitos; autenticação por device ID. Real: o endpoint do backend não confere identidade ou papel. Ruído: esconder botão na UI quando o servidor também bloqueia.

**M4 Insufficient Input/Output Validation.** SQLi em `ContentProvider` e `rawQuery`, XSS em WebView (`loadData`, `evaluateJavascript` com dado externo), path traversal (`ZipEntry`, `DISPLAY_NAME`, `uri.getLastPathSegment()`), desserialização (`ObjectInputStream`, `NSKeyedUnarchiver` sem secure coding), parâmetros de deep link. Real: dado de fonte externa chega ao sink sem validação.

**M5 Insecure Communication.** Sinais: `cleartextTrafficPermitted="true"`, `usesCleartextTraffic="true"`, `NSAllowsArbitraryLoads`, `TrustManager` vazio, `HostnameVerifier` que retorna `true`, `onReceivedSslError { handler.proceed() }`, `URLSession` aceitando qualquer `serverTrust`, Dart `badCertificateCallback = (...) => true`. Real: validação de certificado desligada em release ou HTTP com dado sensível. Ruído: HTTP para localhost ou só em `debug-overrides`.

**M6 Inadequate Privacy Controls.** PII em logs, URLs, analytics e crash reports; permissões excessivas; IDFA sem ATT; SDK coletando sem declaração. Real: PII sai do aparelho sem base ou fica em local acessível a terceiros.

**M7 Insufficient Binary Protections.** Falta de ofuscação e anti-tamper. A OWASP diz que a necessidade depende de haver conteúdo crítico no binário ou de popularidade. Quase sempre é endurecimento; o problema real costuma ser M1 (segredo no binário) ou M3 (checagem só no cliente).

**M8 Security Misconfiguration.** `android:debuggable="true"` em release, `allowBackup` com dado sensível, componente exportado sem permissão, `FileProvider` com `<root-path>`, `WebView.setWebContentsDebuggingEnabled(true)` sem guarda de `BuildConfig.DEBUG`, `get-task-allow` em entitlements de release, `isInspectable = true` em release.

**M9 Insecure Data Storage.** Tokens em `SharedPreferences`, `UserDefaults`, `AsyncStorage`, `shared_preferences`, SQLite ou Room sem cifra, armazenamento externo, cache HTTP, cache de teclado, snapshots, backups. Real: segredo de sessão ou PII sensível fora do Keystore/Keychain e acessível a um leitor com menos confiança (veja "A regra do armazenamento" no início).

**M10 Insufficient Cryptography.** `Cipher.getInstance("AES")` (no Android cai em ECB), IV fixo, chave hardcoded em `SecretKeySpec`, MD5/SHA-1 para senha, `java.util.Random`, `Math.random`, Dart `Random()` no lugar de `Random.secure()`, `CC_MD5`, `kCCOptionECBMode`, `crypto-js` com chave literal.

Fontes: https://owasp.org/www-project-mobile-top-10/ https://owasp.github.io/www-project-mobile-top-10/2023-risks https://owasp.github.io/www-project-mobile-top-10/2023-risks/m3-insecure-authentication-authorization.html https://owasp.github.io/www-project-mobile-top-10/2023-risks/m7-insufficient-binary-protection.html

## 2. OWASP MASVS v2.1.0, MASWE v1.0.0 e MASTG v2

Controles (texto oficial):

| Controle | Texto |
|---|---|
| MASVS-STORAGE-1 | The app securely stores sensitive data. |
| MASVS-STORAGE-2 | The app prevents leakage of sensitive data. |
| MASVS-CRYPTO-1 | The app employs current strong cryptography and uses it according to industry best practices. |
| MASVS-CRYPTO-2 | The app performs key management according to industry best practices. |
| MASVS-AUTH-1 | The app uses secure authentication and authorization protocols and follows the relevant best practices. |
| MASVS-AUTH-2 | The app performs local authentication securely according to the platform best practices. |
| MASVS-AUTH-3 | The app secures sensitive operations with additional authentication. |
| MASVS-NETWORK-1 | The app secures all network traffic according to the current best practices. |
| MASVS-NETWORK-2 | The app performs identity pinning for all remote endpoints under the developer's control. |
| MASVS-PLATFORM-1/2/3 | IPC mechanisms / WebViews / user interface used securely. |
| MASVS-CODE-1..4 | Up-to-date platform version; enforced updates; components without known vulnerabilities; validates and sanitizes all untrusted inputs. |
| MASVS-RESILIENCE-1..4 | Platform integrity; anti-tampering; anti-static analysis; anti-dynamic analysis. |
| MASVS-PRIVACY-1..4 | Minimizes access; prevents identification; transparent about collection; user control over data. |

MASVS v2 tirou os níveis L1/L2/R do padrão; perfis (L1, L2, R, P) vivem nos metadados de MASWE/MASTG.

Atenção à numeração. O MASWE v1.0.0 (agosto de 2026) renumerou tudo de 0001 a 0078 e guarda o ID antigo no campo `maswe-beta`. Textos anteriores, inclusive as notas da MASTG v2.0.0 (junho de 2026), ainda citam IDs beta (ex.: "MASWE-0027" para PRNG previsível, hoje MASWE-0012). Ao citar, use o ID novo e, se ajudar, o beta entre parênteses.

**MASVS-RESILIENCE é defesa em profundidade.** O texto oficial diz: "The absence of these measures does not in itself constitute a vulnerability." Root/jailbreak detection (MASWE-0051), detecção de emulador (0053), attestation ausente (0054, 0056), ofuscação ausente (0059, 0060), anti-debug (0064) e detecção de Frida (0065) não viram achado sozinhos. Exceções: MASWE-0061 (artefatos de debug) e MASWE-0063 (`debuggable`, WebView debugging) têm impacto direto.

MASWE v1.0.0 mais úteis em revisão de fonte (ID novo; beta antigo entre parênteses):

STORAGE: 0001 dados sem cifra em armazenamento privado (beta 0006); 0002 fora do armazenamento privado (0007); 0003 chaves fora do Keystore; 0004 dado sensível hardcoded no pacote (0005, 0013); 0005 dado sensível em logs (0001); 0006 não excluído de backup (0004).

CRYPTO: 0007 cifra imprópria; 0008 hash impróprio; 0012 RNG impróprio (beta 0027); 0013 geração de chave; 0014 derivação de chave; 0016 acesso à chave sem restrição.

AUTH: 0018 falta de authn/authz em componentes (exported, providers, receivers); 0020 autenticação local contornável (beta 0044); 0021 fallback não biométrico; 0022 chave não invalidada com nova biometria; 0024 dado acessível após logout.

NETWORK: 0026 tráfego sem cifra (beta 0050); 0027 validação de certificado insegura (beta 0052); 0028 pinning inseguro.

PLATFORM: 0029 deep links inseguros; 0030 clipboard; 0032 intents inseguros (implicit, redirection, PendingIntent); 0033 funcionalidade nativa exposta em WebView; 0034 WebView com acesso a recursos locais; 0035 WebView carregando conteúdo não confiável; 0037 notificações; 0038 screenshots; 0039 overlay; 0040 acessibilidade.

CODE: 0044 dependências vulneráveis; 0049 carga dinâmica insegura; 0050 dado não confiável (SQLi, path traversal, zip, XXE, desserialização).

Testes MASTG v2 com foco em referência estática: Android 0212 (chave hardcoded), 0231 (logging), 0235/0237 (cleartext nativo e cross-platform), 0262 (backup), 0282/0283/0284 (trust, hostname, erro SSL em WebView), 0286 (CAs de usuário), 0287 (SharedPreferences), 0334 (nativo exposto em WebView), 0339 (SQLi em provider), 0357 (provider de arquivo amplo), 0364/0365/0366 (activities, services, receivers exportados), 0372 (implicit intents internos), 0381 (PendingIntent), 0393 (App Links não verificados), 0394 (handlers de scheme), 0398 (`WebViewClient`), 0399 (SafeBrowsing desligado). iOS: 0266/0268/0270 (biometria por evento, fallback, mudança de enrollment), 0276 a 0280 (pasteboard), 0299/0300 (Data Protection), 0322/0342 (ATS), 0333/0335 (WebView com leitura de arquivo ampla), 0370/0371/0395 (URL scheme e Universal Links), 0376 a 0380 (bridges e `evaluateJavaScript`), 0388 (App Group), 0396/0397 (delegates que pulam validação).

Fontes: https://mas.owasp.org/MASVS/ https://github.com/OWASP/masvs/releases https://raw.githubusercontent.com/OWASP/masvs/master/Document/11-MASVS-RESILIENCE.md https://mas.owasp.org/MASWE/ e https://github.com/OWASP/maswe (release v1.0.0) https://github.com/OWASP/mastg/releases/tag/v2.0.0

## 3. Android

**Componentes exportados.** Até o Android 11, um componente com `<intent-filter>` ficava exportado por padrão; desde o Android 12 (API 31) `android:exported` é obrigatório quando há intent filter. `<provider>` era exportado por padrão até a API 16. Sinal: `exported="true"` em activity, service, receiver ou provider sem `android:permission` com `protectionLevel="signature"`. Permissão custom `normal` ou `dangerous` não protege. No Android 14+, `registerReceiver` sem `RECEIVER_EXPORTED`/`RECEIVER_NOT_EXPORTED` lança exceção. Confirmar: a entrada faz algo sensível sem autenticação (troca de conta, envio de arquivo, ação de pagamento)?

**Intent redirection.** `val next = intent.getParcelableExtra<Intent>("next"); startActivity(next)` numa activity exportada, ou `Intent.parseUri(deepLinkParam, URI_INTENT_SCHEME)` seguido de `startActivity`. Dá acesso a componentes não exportados e, com `FLAG_GRANT_READ_URI_PERMISSION`, a providers privados. Seguro: não reencaminhar; validar com `resolveActivity()` contra allowlist de pacote e classe; `IntentSanitizer.Builder().allowComponent(...).build().sanitizeByThrowing(...)`; limpar flags de grant; usar `PendingIntent`. Android 16 traz proteção padrão; `removeLaunchSecurityProtection()` desliga e merece atenção. Checar `getCallingActivity() != null` não autentica ninguém.

**Implicit intents e PendingIntent.** Implicit intent com extras sensíveis vaza para quem registrar o filtro; use `setPackage`/`setComponent`. No Android 14+, implicit intents só chegam a componentes exportados e `PendingIntent` mutável com intent implícito lança exceção. Sinal clássico: `PendingIntent.getActivity(ctx, 0, Intent(), FLAG_MUTABLE)` ou base intent sem componente. Seguro: `FLAG_IMMUTABLE` com componente explícito; mutável só quando necessário (inline reply), sempre explícito; `FLAG_ONE_SHOT` contra replay. Não autenticar parceiro só por `PendingIntent.getCreatorPackage()`.

**ContentProvider e FileProvider.** Path traversal em `openFile()` com `File(base, uri.lastPathSegment)` sem `canonicalPath`; SQLi em `query()` concatenando `selection`. Seguro: `selectionArgs`, `SQLiteQueryBuilder.setStrict(true)` e `setProjectionMap`. `grantUriPermissions="true"` vira problema somado a intent redirection. `FileProvider` deve ser `exported="false"`; `<root-path>`, `path="."`, `path="/"` ou `<external-path>` amplos expõem o sandbox. No lado cliente (Dirty Stream), nunca usar `OpenableColumns.DISPLAY_NAME` como caminho; gerar nome próprio ou sanitizar e canonizar.

**WebView.** Combinação crítica: `setJavaScriptEnabled(true)` com `addJavascriptInterface(obj, "Android")` e URL não confiável. A interface vai para todos os frames e não há como checar origem. Sinais: `loadUrl(intent.getStringExtra("url"))`; `shouldOverrideUrlLoading` validando host com `contains`, `startsWith` ou `endsWith` sem o ponto, ou sem checar scheme (`javascript:`, `content:`, `file:`); `setAllowFileAccess(true)` (padrão true até API 29, false desde a 30); `setAllowFileAccessFromFileURLs(true)` e `setAllowUniversalAccessFromFileURLs(true)` (padrão false desde API 16, deprecados na 30); `setAllowContentAccess(true)`; `onReceivedSslError` com `proceed()`; `MIXED_CONTENT_ALWAYS_ALLOW`; `setSafeBrowsingEnabled(false)`; `evaluateJavascript` com concatenação. Seguro: `Uri.parse` e comparação exata de scheme e host; `WebViewAssetLoader` em vez de `file://`; bridge por `WebViewCompat.addWebMessageListener` com `allowedOriginRules`; `postWebMessage` sem `*`.

**Rede.** Padrões do Network Security Config: API 28+ bloqueia cleartext e confia só em `system`; API 24 a 27 permite cleartext; até a API 23 confia também em `user`. Sinais: `<base-config cleartextTrafficPermitted="true">`, `<certificates src="user"/>` fora de `<debug-overrides>`, `overridePins="true"`. `<debug-overrides>` só vale com `debuggable=true` e não é achado. Código: `X509TrustManager` com `checkServerTrusted` vazio, `getAcceptedIssuers()` vazio, `HostnameVerifier { _, _ -> true }`, `ALLOW_ALL_HOSTNAME_VERIFIER`, OkHttp com `sslSocketFactory(trustAll)`, `SSLSocket` cru sem verificação de hostname. Certificate Transparency: opt-in no Android 16, padrão desde o Android 17 (API 37), opt-out por `<certificateTransparency enabled="false"/>`.

**Armazenamento, logs, backup, debuggable.** `MODE_WORLD_READABLE`/`WRITEABLE` lançam `SecurityException` para targets novos e são achado em código legado. Arquivo sensível em `getExternalStorageDirectory()` ou `getExternalCacheDir()` é achado. `Log.d(TAG, "token=$token")`: apps de terceiros não leem logcat alheio desde o Android 4.1, então o risco real é bug report, ADB e SDK de crash que sobe log; severidade média ou baixa. Backup: `allowBackup` é true por padrão; para targets 31+ `allowBackup="false"` desliga nuvem mas não a transferência entre aparelhos; exclusões vão em `android:dataExtractionRules` (12+) e `android:fullBackupContent` (11-). Só é achado com segredo em claro no backup; dado cifrado com chave do Keystore não restaura. `android:debuggable="true"` hardcoded no manifest principal ou `debuggable true` em `release` é real; o AGP já liga em debug.

**UI.** Tapjacking: Android 12+ bloqueia toques de overlays não confiáveis de outro UID (SAW só com opacidade >= 0,8); oclusão parcial continua possível. Mitigação: `filterTouchesWhenObscured="true"`, ignorar `FLAG_WINDOW_IS_PARTIALLY_OBSCURED`, `setHideOverlayWindows(true)`, `accessibilityDataSensitive` (API 34). Screenshots: `FLAG_SECURE`, `setRecentsScreenshotEnabled(false)` (API 33). StrandHogg: `taskAffinity` e `allowTaskReparenting`; corrigido no SO a partir da API 30 e reforçado no Android 15; só vale falar com `minSdk < 30` em app de alto valor.

**Zip e código dinâmico.** `File(dest, entry.name)` sem checar `canonicalPath.startsWith(dest.canonicalPath + File.separator)` é zip slip. Com target 34+, `ZipFile` e `ZipInputStream.getNextEntry()` lançam `ZipException` para `..` ou `/` inicial, salvo `ZipPathValidator.clearCallback()`; não cobre TAR, 7z, zip4j nem nativo. `DexClassLoader`, `PathClassLoader`, `InMemoryDexClassLoader`, `System.load(path)`, `createPackageContext(pkg, CONTEXT_INCLUDE_CODE or CONTEXT_IGNORE_SECURITY)`: achado quando o arquivo vem de local gravável por outros ou sem assinatura verificada. Target 34+ exige arquivo read-only.

**App Links e deep links.** HTTPS com `android:autoVerify="true"` e `/.well-known/assetlinks.json` com pacote e SHA-256 do certificado; no Android 12+ link web não verificado abre no navegador. Scheme custom pode ser registrado por qualquer app. Handler deve tratar parâmetros como hostis: nada de ação automática, nada de `url=` direto na WebView, nada de token por scheme custom. Android 16 tem opt-in `android:intentMatchingFlags="enforceIntentFilter"`.

**Keystore e biometria.** Seguro: `KeyGenParameterSpec.Builder(...).setUserAuthenticationRequired(true).setInvalidatedByBiometricEnrollment(true)` e `biometricPrompt.authenticate(promptInfo, BiometricPrompt.CryptoObject(cipher))`, usando o cipher no callback. Fraco: `authenticate(promptInfo)` sem `CryptoObject` e `onAuthenticationSucceeded { unlock() }` (contornável com hook). `setUserAuthenticationParameters(timeout > 0, ...)` abre janela de uso. `androidx.security:security-crypto` (`EncryptedSharedPreferences`, `MasterKey`) foi deprecado na 1.1.0 (julho de 2025); deprecado não quer dizer vulnerável.

**Play Integrity.** O veredito tem de ser decifrado e verificado no servidor: `requestPackageName`, `requestHash` (standard) ou `nonce` (classic) ligado à ação, `timestampMillis`, `appRecognitionVerdict == PLAY_RECOGNIZED`, `certificateSha256Digest`, `deviceRecognitionVerdict` com `MEETS_DEVICE_INTEGRITY`, `appLicensingVerdict`. Achado: decisão tomada no app, servidor que só checa presença do token ou nonce reaproveitado. Ausência da API é resiliência.

**Páginas "Security risks" do developer.android.com (todos os títulos, por categoria MASVS).** STORAGE: Improperly Exposed Directories to FileProvider; Log Info Disclosure; Path traversal; Sensitive Data Stored in External Storage; WebViews -- Unsafe File Inclusion; Zip Path Traversal. CRYPTO: Broken or risky cryptographic algorithm; Hardcoded Cryptographic Secrets; Weak PRNG. NETWORK: Cleartext communications; Insecure DNS Setup; Unsafe Download Manager. PLATFORM: Content resolvers; Implicit Intent hijacking; Insecure API usage; Insecure broadcast receivers; Intent redirection; Permission-based access control to exported components; Pending Intents; Sender of Pending Intents; Sticky Broadcasts; StrandHogg Attack / Task Affinity Vulnerability; Tapjacking; Unsafe use of deep links; WebView -- Native bridges; android:debuggable; android:exported. CODE: Cross-App Scripting; Custom Permissions; createPackageContext; Dynamic code loading; Improperly trusting ContentProvider-provided filename; Insecure API or Library; Insecure Machine-to-Machine communication setup; Security best practices for backups; Secure Clipboard Handling; SQL injection; Test/Debug Features; Unsafe Deserialization; Unsafe HostnameVerifier; Unsafe X509TrustManager; Use of native code; XML External Entities Injection; Webviews - Unsafe URI Loading.

**Campanhas do App Security Improvement (Play).** Com prazo: Exposed Firebase Cloud Messaging Server Keys (2021), Intent Redirection (2019), JavaScript Interface Injection, Scheme Hijacking, Cross App Scripting, File-based Cross-Site Scripting, SQL Injection (2018), Path Traversal (2017), Insecure Hostname Verification, Fragment Injection (2016), TrustManager (2016), Webview SSLErrorHandler (2015), além de SDKs e bibliotecas vulneráveis (OpenSSL, libpng, libjpeg-turbo, GnuTLS, Apache Cordova, SDKs de anúncio). Só aviso: Implicit PendingIntent (2022), Implicit Internal Intent (2021), Unsafe Encryption Mode (2020), Unsafe Encryption (2019), Zipfile Path Traversal (2019), tokens OAuth embutidos (Facebook, Foursquare, Google refresh), Google Play Billing interception, Developer URL Leaked Credentials, Embedded Keystore files, Amazon Web Services embedded credentials.

Fontes: https://developer.android.com/privacy-and-security/risks https://developer.android.com/privacy-and-security/risks/intent-redirection https://developer.android.com/privacy-and-security/risks/pending-intent https://developer.android.com/privacy-and-security/risks/file-providers https://developer.android.com/privacy-and-security/risks/untrustworthy-contentprovider-provided-filename https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges https://developer.android.com/privacy-and-security/risks/webview-unsafe-file-inclusion https://developer.android.com/privacy-and-security/risks/unsafe-uri-loading https://developer.android.com/privacy-and-security/risks/unsafe-trustmanager https://developer.android.com/privacy-and-security/risks/backup-best-practices https://developer.android.com/privacy-and-security/risks/tapjacking https://developer.android.com/privacy-and-security/risks/strandhogg https://developer.android.com/privacy-and-security/risks/zip-path-traversal https://developer.android.com/privacy-and-security/security-config https://developer.android.com/privacy-and-security/security-best-practices https://developer.android.com/privacy-and-security/googleplay-asi https://developer.android.com/about/versions/14/behavior-changes-14 https://developer.android.com/about/versions/15/behavior-changes-15 https://developer.android.com/about/versions/16/behavior-changes-16 https://developer.android.com/identity/sign-in/biometric-auth https://developer.android.com/google/play/integrity/verdicts https://developer.android.com/jetpack/androidx/releases/security

## 4. iOS

**App Transport Security.** `NSAllowsArbitraryLoads = YES` desliga ATS para domínios fora de `NSExceptionDomains`, exige justificativa na revisão e é ignorado (iOS 10+) se existir `NSAllowsArbitraryLoadsInWebContent`, `NSAllowsArbitraryLoadsForMedia` ou `NSAllowsLocalNetworking`. Em `NSExceptionDomains`, olhar `NSExceptionAllowsInsecureHTTPLoads`, `NSExceptionMinimumTLSVersion` baixo, `NSExceptionRequiresForwardSecrecy = NO`, `NSIncludesSubdomains`. Network.framework e sockets não passam por ATS. Bypass de confiança: `urlSession(_:didReceive:completionHandler:)` ou `webView(_:didReceive:completionHandler:)` chamando `.useCredential` com `URLCredential(trust:)` sem `SecTrustEvaluateWithError`; Alamofire `DisabledTrustEvaluator`; AFNetworking `allowInvalidCertificates = YES`. Pinning nativo: `NSPinnedDomains`.

**Keychain.** Evitar `kSecAttrAccessibleAlways` e `kSecAttrAccessibleAlwaysThisDeviceOnly` (deprecados). Padrão `kSecAttrAccessibleWhenUnlocked`. Sufixo `ThisDeviceOnly`: não vai para iCloud Keychain nem migra para outro aparelho. `kSecAttrSynchronizable = true` sincroniza. Para dado muito sensível, Apple sugere `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly`. Itens de Keychain sobrevivem à desinstalação; app que não limpa no primeiro launch reaproveita sessão antiga.

**Data Protection.** O padrão de arquivos é `NSFileProtectionCompleteUntilFirstUserAuthentication`. Arquivo sensível pede `.completeFileProtection` em `Data.write(to:options:)`, `FileProtectionType.complete`, `NSPersistentStoreFileProtectionKey` no Core Data ou o entitlement `com.apple.developer.default-data-protection`. Exclusão de backup: `isExcludedFromBackupKey`.

**UserDefaults e plists.** `UserDefaults.standard.set(token, forKey:)` grava plist em claro no container e vai para backup: fraqueza de storage (MASWE-0001), que vira achado pela regra do armazenamento. Segredo em `Info.plist` ou recurso do bundle é público. App Groups (`containerURL(forSecurityApplicationGroupIdentifier:)`) são lidos por todas as extensões do grupo.

**URL schemes e Universal Links.** A Apple diz que scheme custom é vetor de ataque, que o identificador reverso não impede outro app de registrar o mesmo scheme, e recomenda Universal Links. Handlers: `application(_:open:options:)`, `scene(_:openURLContexts:)`, `.onOpenURL`. `sourceApplication` vem nil quando o app de origem é de outro time, então não serve como autenticação. Universal Links: entitlement `com.apple.developer.associated-domains` com `applinks:` e `apple-app-site-association` em `/.well-known/`; o handler de `NSUserActivityTypeBrowsingWeb` também valida parâmetros.

**WKWebView.** JavaScript liga por `WKWebpagePreferences.allowsContentJavaScript` (padrão true; `preferences.javaScriptEnabled` é deprecado). `userContentController.add(self, name: "bridge")` expõe o handler; em `userContentController(_:didReceive:)` conferir `message.frameInfo.isMainFrame` e `message.frameInfo.securityOrigin` (protocol e host) antes de agir. `evaluateJavaScript` com string interpolada de dado externo é XSS; usar `callAsyncJavaScript(_:arguments:in:in:)` com `WKContentWorld`. `loadFileURL(_:allowingReadAccessTo:)` com o diretório Documents ou `/` dá leitura ampla. `setValue(true, forKey: "allowFileAccessFromFileURLs")` é API privada que relaxa origem. `isInspectable = true` em release é config errada. Endurecimento: `limitsNavigationsToAppBoundDomains` com `WKAppBoundDomains`. `UIWebView`: a App Store recusa apps novos com ele desde abril de 2020 e updates desde dezembro de 2020; hoje só aparece em SDK velho ou código morto.

**LocalAuthentication.** Padrão fraco: `LAContext().evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, ...) { success, _ in if success { showVault() } }`. É um booleano contornável por hook em aparelho comprometido (MASWE-0020). Seguro: item de Keychain com `SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet, nil)`, ou chave no Secure Enclave (`kSecAttrTokenIDSecureEnclave`) assinando desafio do servidor. `.biometryAny` aceita digital nova; `.userPresence` aceita senha do aparelho, aceitável para muitos apps. Severidade: alta só se a biometria protege segredo local ou autoriza ação sem fator no servidor.

**Pasteboard.** `UIPasteboard.general.string = otp` deixa o dado para outros apps e para o Universal Clipboard. Seguro: `setItems(_:options:)` com `.localOnly: true` e `.expirationDate`, ou limpar depois do uso. Campos `isSecureTextEntry` já bloqueiam cópia.

**Screenshots e app switcher.** O snapshot sai ao ir para background; cobrir a tela em `sceneWillResignActive`. `UIScreen.capturedDidChangeNotification` detecta gravação; `userDidTakeScreenshotNotification` só avisa depois. Achado de baixa severidade, salvo tela com dado altamente sensível.

**App Attest e DeviceCheck.** O servidor gera desafio único, valida a cadeia `x5c` até a raiz App Attest, confere `nonce = SHA256(authData || SHA256(challenge))` na extensão `1.2.840.113635.100.8.2`, RP ID igual a `SHA256(teamID.bundleID)`, `counter == 0`, `aaguid` (`appattest` em produção, não `appattestdevelop`), `credentialId == keyId`, guarda a chave pública e valida asserts com contador crescente. Achado: atestação gerada e nunca verificada, desafio gerado no cliente, ambiente de desenvolvimento aceito em produção.

**Privacy manifest.** `PrivacyInfo.xcprivacy` com `NSPrivacyTracking`, `NSPrivacyTrackingDomains`, `NSPrivacyCollectedDataTypes`, `NSPrivacyAccessedAPITypes`. Categorias de required reason API: FileTimestamp, SystemBootTime (`systemUptime`, `mach_absolute_time`), DiskSpace, ActiveKeyboards, UserDefaults (razão `CA92.1` para dados do próprio app). Desde 1/5/2024 o upload sem declaração é recusado (ITMS-91053); desde 12/2/2025 SDKs da lista da Apple precisam de manifest e assinatura (ITMS-91061). Sem consentimento ATT, requisições aos domínios em `NSPrivacyTrackingDomains` falham.

**App Review (segurança e privacidade).** 5.1.1(i) política de privacidade no app e no App Store Connect; (ii) consentimento mesmo para dado "anônimo" e funcionalidade paga não pode depender dele; (iii) minimização, preferir pickers; (iv) não forçar permissão; (v) uso sem login quando não há recurso de conta, e quem cria conta tem de deletar conta no app (desde 30/6/2022; com Sign in with Apple, revogar tokens pela REST API); (ix) áreas reguladas publicadas por pessoa jurídica. 5.1.2(i) ATT para tracking e permissão explícita para compartilhar com terceiros, incluindo IA de terceiros. 4.8: login social para a conta principal exige opção equivalente que limite dados a nome e email, permita ocultar email e não rastreie sem consentimento. 2.5.2 proíbe baixar código que introduz ou muda funcionalidade; 2.5.19 proíbe recurso escondido, inclusive por ofuscação. 3.1.1 exige IAP para destravar conteúdo digital.

Fontes: https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowsarbitraryloads https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility https://developer.apple.com/documentation/localauthentication/accessing-keychain-items-with-face-id-or-touch-id https://developer.apple.com/documentation/foundation/fileprotectiontype/complete https://developer.apple.com/documentation/xcode/defining-a-custom-url-scheme-for-your-app https://developer.apple.com/documentation/webkit/wkscriptmessage/frameinfo https://developer.apple.com/documentation/uikit/uipasteboard/optionskey/localonly https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server https://developer.apple.com/documentation/bundleresources/privacy-manifest-files https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacytrackingdomains https://developer.apple.com/forums/thread/772176 (prazos de privacy manifest) https://developer.apple.com/app-store/review/guidelines/ https://developer.apple.com/support/offering-account-deletion-in-your-app/ https://developer.apple.com/news/?id=12232019b (UIWebView)

## 5. Frameworks cross-platform

**React Native e Expo.** A doc oficial diz que nada no código é secreto e que `react-native-dotenv` e `react-native-config` não guardam segredo. `AsyncStorage` não tem cifra: token ali, ou em `redux-persist` sobre ele, é fraqueza de storage (regra do armazenamento). `react-native-mmkv` sem `encryptionKey` também é claro. Strings do bundle Hermes (`index.android.bundle`, `main.jsbundle`) saem fácil com descompiladores; bytecode não protege. Expo: variáveis `EXPO_PUBLIC_*` são inlinadas e "visible in plain-text"; o mesmo vale para `extra` do `app.config` lido por `Constants.expoConfig`. `expo-secure-store` usa Keychain (`keychainAccessible` padrão `WHEN_UNLOCKED`) e Keystore no Android; valores grandes podem falhar no iOS. Deep links: `Linking.getInitialURL()`, `Linking.addEventListener('url')`, `linking` do React Navigation; no Expo Router toda rota é deep-linkável, então tela protegida precisa de guarda de auth no layout. A doc do RN avisa que deep link não é seguro e recomenda OAuth com PKCE (`react-native-app-auth`). `react-native-webview`: `originWhitelist` (padrão `http://*`, `https://*`) restringe navegação, não `onMessage`; `onMessage` precisa checar `event.nativeEvent.url`; sinais ruins: `originWhitelist={['*']}`, `source={{ uri: params.url }}`, `injectedJavaScript` com token, `allowFileAccess`, `allowUniversalAccessFromFileURLs`, `mixedContentMode="always"`, `webviewDebuggingEnabled` em release. OTA: o App Center (CodePush) foi aposentado em 31/3/2025 e o `code-push-server` arquivado em 20/5/2025, restando forks; EAS Update tem code signing opcional (`updates.codeSigningCertificate`, `codeSigningMetadata`), e sem ele o app confia só no servidor e no HTTPS. Servidor OTA comprometido executa JS em todas as instalações.

**Flutter.** `shared_preferences` grava em claro (`NSUserDefaults`, XML de `SharedPreferences`). `flutter_secure_storage` v11: no Android usa RSA OAEP com AES-GCM (largou `EncryptedSharedPreferences`), no iOS `KeychainAccessibility` padrão `unlocked`; a versão web é experimental. `webview_flutter`: `setJavaScriptMode(JavaScriptMode.unrestricted)` com `addJavaScriptChannel(...)`; a `JavaScriptMessage` não traz origem, então a defesa é restringir navegação em `NavigationDelegate(onNavigationRequest:)` e não carregar conteúdo de terceiros. Platform channels (`MethodChannel`) rodam no mesmo processo e não são superfície entre apps, mas o lado nativo de plugins pode registrar componentes exportados. A doc do Flutter diz que `--obfuscate` só renomeia símbolos, não cifra recursos nem protege contra engenharia reversa. `--dart-define` vai para `libapp.so`; `flutter_dotenv` exige o `.env` em `assets:`, então ele é empacotado. TLS: `HttpClient()..badCertificateCallback = (c, h, p) => true` e o mesmo via `IOHttpClientAdapter` do Dio.

**Capacitor e Cordova.** Capacitor: `server.url` (live reload) esquecido em produção carrega código remoto; `server.cleartext: true`, `server.allowNavigation: ['*']`, `android.allowMixedContent: true`, `webContentsDebuggingEnabled: true`; `@capacitor/preferences` não é armazenamento seguro. Todo plugin é ponte nativa para qualquer JS da WebView, então XSS vira acesso nativo; a doc pede CSP, PKCE e Universal Links. Cordova: `<access origin="*"/>`, `<allow-navigation href="*"/>` e `<allow-intent href="*"/>` são sinais; a doc recomenda CSP porque allowlist de rede não barra redirect. `cordova-android` antigo teve campanhas ASI.

**Kotlin Multiplatform.** Os riscos são os da plataforma do `actual`. Sinais: segredos em BuildKonfig, `multiplatform-settings` sobre `SharedPreferences`/`NSUserDefaults` para token, Ktor Darwin com `handleChallenge` aceitando tudo, Ktor OkHttp com trust manager custom.

Fontes: https://reactnative.dev/docs/security https://docs.expo.dev/guides/environment-variables/ https://docs.expo.dev/versions/latest/sdk/securestore/ https://docs.expo.dev/eas-update/code-signing/ https://docs.expo.dev/router/introduction/ https://raw.githubusercontent.com/react-native-webview/react-native-webview/master/docs/Reference.md https://github.com/microsoft/code-push-server https://docs.flutter.dev/deployment/obfuscate https://pub.dev/packages/flutter_secure_storage https://pub.dev/documentation/webview_flutter/latest/webview_flutter/WebViewController/addJavaScriptChannel.html https://capacitorjs.com/docs/guides/security https://cordova.apache.org/docs/en/latest/guide/appdev/allowlist/index.html

## 6. Segredos e confiança no backend

**Tudo no app é público.** RN, Flutter, Expo e a RFC 8252 (seção 8.5: segredo embutido em app distribuído não é confidencial) dizem o mesmo. Separar: identificadores publicáveis (Firebase `AIza...`, Maps restrita por pacote e SHA-1, Stripe `pk_live_`, Supabase anon ou `sb_publishable_`, DSN do Sentry, chave pública de SDK de billing, chave search-only do Algolia) de segredos (Stripe `sk_live_` e `rk_live_`, Supabase `service_role` ou `sb_secret_`, AWS `AKIA...` com secret, JSON de service account, chave legada de servidor FCM, chaves de LLM `sk-` e `sk-ant-`, token do Twilio, SendGrid `SG.`, token secreto do Mapbox `sk.`). Exceção: a doc do Firebase diz que chave restrita a serviços Firebase não é segredo, mas manda nunca liberar Gemini Developer API ou Firebase AI Logic numa chave pública; chave Firebase sem restrição com Generative Language API habilitada vira abuso de cobrança.

**Firebase.** `google-services.json` e `GoogleService-Info.plist` não são segredo; o controle está nas Security Rules e no App Check. Achados: RTDB `".read": true, ".write": true`; Firestore `allow read, write: if true;` ou modo de teste `if request.time < timestamp.date(...)`; `if request.auth != null` sem checar `request.auth.uid == userId` (com auth anônima, qualquer um lê tudo); Storage com as mesmas regras. App Check complementa, não substitui regra.

**Supabase.** A chave publishable/anon é segura no cliente "only when Row Level Security is enabled". Achados: tabela no schema exposto sem `enable row level security`, policy `using (true)`, função `security definer` exposta por RPC, bucket público com dado pessoal, `service_role`/secret no app (ignora RLS).

**OAuth no mobile.** RFC 8252: PKCE obrigatório para cliente nativo público, servidor deve recusar pedido sem PKCE, nada de user-agent embutido (WebView) para login, preferir redirect HTTPS reivindicado (App Links/Universal Links); scheme custom permite interceptação, que o PKCE mitiga. RFC 9700 (jan/2025): PKCE obrigatório para público, implicit desaconselhado, ROPC (`grant_type=password`) proibido, refresh token de cliente público com sender constraint ou rotação. Sinais: `client_secret` no app, `response_type=token`, login OAuth dentro de `WebView`/`WKWebView` (usar `ASWebAuthenticationSession`, Custom Tabs, AppAuth), sem `code_challenge`, sem `state`.

**JWT e sessão.** Access e refresh token em `AsyncStorage`, `SharedPreferences`, `UserDefaults`, `shared_preferences` ou `localStorage` de WebView é fraqueza (o padrão é Keychain/Keystore); vira achado pela regra do armazenamento, quase sempre `low` ou `medium`. Decodificar JWT no cliente para mostrar UI é normal; achado é o servidor confiar em papel vindo do app.

**Pinning.** MASVS-NETWORK-2 existe, mas pinning protege contra CA falsa ou MITM corporativo, não contra o dono do aparelho (que remove com Frida). A doc Android avisa para ter pin de backup e lembra que `expiration` facilita bypass. Falta de pinning sozinha não é achado, salvo exigência explícita (banco, governo, carteira). Pin quebrado (sem backup, expirado, `overridePins` em release) é achado de disponibilidade ou segurança.

**Checagem só no cliente.** `if (prefs.getBoolean("premium"))`, entitlement do SDK de billing, Remote Config ou role decodificada liberando conteúdo que o backend serve sem conferir. Achado real quando o endpoint de conteúdo ou ação premium não valida assinatura no servidor.

**Compras.** Apple: `verifyReceipt` deprecado desde 5/6/2023; usar App Store Server API, App Store Server Library (`verifyAndDecodeTransaction`) e Server Notifications; StoreKit 2 já verifica `VerificationResult` no aparelho, o que basta só para destravar conteúdo local. Google: mandar `purchaseToken` ao backend, verificar com `purchases.products.get` ou `purchases.subscriptionsv2.get`, deduplicar por `purchaseToken` (não `orderId`), não liberar em `PENDING`, reconhecer no servidor, tratar `linkedPurchaseToken`, Voided Purchases API e `obfuscatedAccountId`.

**Push.** O payload visível aparece na tela bloqueada e passa pelos servidores do provedor. Não pôr OTP, PII ou token no `alert`; usar `mutable-content: 1` com Notification Service Extension para buscar ou decifrar; no Android `setVisibility(VISIBILITY_PRIVATE)` com `setPublicVersion`. Chave de servidor FCM ou service account no app é crítico (campanha ASI).

Fontes: https://www.rfc-editor.org/rfc/rfc8252.html https://www.rfc-editor.org/rfc/rfc9700.html https://firebase.google.com/docs/projects/api-keys https://supabase.com/docs/guides/api/api-keys https://reactnative.dev/docs/security https://developer.android.com/privacy-and-security/security-config https://raw.githubusercontent.com/OWASP/masvs/master/controls/MASVS-NETWORK-2.md https://developer.apple.com/documentation/storekit/verificationresult https://developer.apple.com/documentation/appstorereceipts https://developer.android.com/google/play/billing/security https://support.google.com/faqs/topic/11015404

## 7. Políticas de loja com efeito em segurança

**Google Play.**
Target API: desde 31/8/2026, apps novos e updates miram Android 16 (API 36) (Wear OS e Automotive 35; TV e XR 34), com extensão até 1/11/2026; apps existentes precisam de API 35+ para continuar visíveis em aparelhos novos. Sinal: `targetSdkVersion` abaixo disso.

Data safety: o desenvolvedor responde sozinho pela declaração completa, incluindo SDKs; divergência gera enforcement. Revisor deve sinalizar SDK de analytics, ads ou crash que coleta PII não refletida.

Permissões restritas no manifest (inclusive vindas de SDK pelo manifest merge): `READ_SMS`/`READ_CALL_LOG` (só handler padrão), `QUERY_ALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`, `ACCESS_BACKGROUND_LOCATION`, `READ_MEDIA_IMAGES`/`READ_MEDIA_VIDEO` (preferir Photo Picker), `USE_FULL_SCREEN_INTENT` (alarme e chamada), `USE_EXACT_ALARM`/`SCHEDULE_EXACT_ALARM`, `REQUEST_INSTALL_PACKAGES`, `BIND_VPN_SERVICE`, `AccessibilityService` (`isAccessibilityTool` só para app de acessibilidade; o resto exige divulgação e consentimento e não pode contornar controles do sistema).

Exclusão de conta: caminho no app e link web funcional; reter dado só por motivo legítimo e declarado.

Verificação de desenvolvedor: desde 30/9/2026, em aparelhos certificados no Brasil, Indonésia, Singapura e Tailândia, só instala app registrado por desenvolvedor verificado (expansão global prevista para 2027).

**Apple.** Privacy manifest e required reason APIs (ITMS-91053, ITMS-91061); ATT com `NSUserTrackingUsageDescription` e `requestTrackingAuthorization` antes de IDFA ou tracking; exclusão de conta 5.1.1(v); 4.8 login services; `NS*UsageDescription` coerente com o uso real; 2.5.2 e 2.5.19 contra código baixado e recurso escondido; UIWebView recusado. Rejeições comuns ligadas a código: required reason API sem declaração, SDK listado sem manifest, criar conta sem deletar, exigir login sem recurso de conta, `NSAllowsArbitraryLoads` sem justificativa, uso de API privada.

Fontes: https://support.google.com/googleplay/android-developer/answer/11926878 https://support.google.com/googleplay/android-developer/answer/10787469 https://support.google.com/googleplay/android-developer/answer/9888170 https://support.google.com/googleplay/android-developer/answer/13327111 https://developer.android.com/developer-verification https://android-developers.googleblog.com/2026/06/android-developer-verification.html https://developer.apple.com/app-store/review/guidelines/ https://developer.apple.com/documentation/apptrackingtransparency

## 8. Casos reais 2023 a 2026

**Dirty Stream (Microsoft, maio de 2024).** Xiaomi File Manager e WPS Office confiavam no nome de arquivo vindo de `ContentProvider` ao copiar compartilhamentos, permitindo sobrescrever arquivos internos (código, prefs, tokens). Lição: gerar nome próprio. https://www.microsoft.com/en-us/security/blog/2024/05/01/dirty-stream-attack-discovering-and-mitigating-a-common-vulnerability-pattern-in-android-apps/

**Element Android CVE-2024-26131 e CVE-2024-26132 (Shielder, abril de 2024).** `MainActivity` exportada reencaminhava `EXTRA_NEXT_INTENT` (pulando PIN) e `IncomingShareActivity` enviava arquivos privados a salas via provider não exportado. Lição: intent aninhado só com allowlist; `FileProvider` com caminho estreito. https://www.shielder.com/blog/2024/04/element-android-cve-2024-26131-cve-2024-26132-never-take-intents-from-strangers/

**Samsung Dialer SVE-2025-1217 (Zerodroid, 2025).** Activity tirava um `Intent` de `android.intent.extra.INTENT` e chamava `startActivity`. Lição: o padrão segue vivo em apps de OEM. https://www.zerodroid.io/research/samsung-dialer-duplicate

**PendingIntent provenance confusion (arXiv 2603.02539, março de 2026).** SDKs autenticavam parceiros por `getCreatorPackage()`; PendingIntents roubados via `NotificationListenerService` eram reapresentados. Lição: autenticar com `Binder.getCallingUid()` e verificação no servidor. https://arxiv.org/abs/2603.02539

**Tea (julho de 2025).** Bucket Firebase Storage legado sem autenticação expôs cerca de 72 mil imagens, entre elas cerca de 13 mil selfies e documentos. Lição: revisar regras de Storage e buckets antigos. https://www.bleepingcomputer.com/news/security/tea-app-leak-worsens-with-second-database-exposing-user-chats/

**Firebase mal configurado (env.fail via GitGuardian, 2024).** 916 sites com Firebase aberto, 125 milhões de registros e 19,8 milhões de senhas em claro. Lição: regras `if true` e `auth != null` sem dono. https://blog.gitguardian.com/misconfigurations-in-google-firebase-lead-to-over-19-8-million-leaked-secrets/

**Cybernews, apps iOS (2025).** 156 mil apps, 71% com pelo menos um segredo hardcoded, 815 mil segredos, 836 endpoints de storage sem autenticação. Lição: segredo no bundle é público. https://cybernews.com/security/ios-apps-leak-hardcoded-secrets-research/

**Cybernews, apps Android de IA (2025).** 38.630 apps, 72% vazando segredos, 285 Firebase sem autenticação, muitos já com tabela "poc" de exploração automatizada. https://cybernews.com/security/android-ai-apps-leaking-google-secrets/

**SparkCat (Kaspersky, fevereiro de 2025; variante em abril de 2026).** SDK malicioso disfarçado de analytics, em apps da App Store e do Play, lia a galeria por OCR atrás de frases de recuperação de carteira. Lição: SDK de terceiro é código seu (M2). https://securelist.com/sparkcat-stealer-in-app-store-and-google-play/115385/

**CocoaPods trunk (EVA, julho de 2024).** CVE-2024-38368 (tomada de pods órfãos) e CVE-2024-38366 (RCE no trunk) ameaçavam a cadeia de dependências iOS. Lição: fixar versões e checksums. https://nvd.nist.gov/vuln/detail/cve-2024-38368

Fontes: https://www.microsoft.com/en-us/security/blog/2024/05/01/dirty-stream-attack-discovering-and-mitigating-a-common-vulnerability-pattern-in-android-apps/ https://www.shielder.com/blog/2024/04/element-android-cve-2024-26131-cve-2024-26132-never-take-intents-from-strangers/ https://www.zerodroid.io/research/samsung-dialer-duplicate https://arxiv.org/abs/2603.02539 https://www.bleepingcomputer.com/news/security/tea-app-leak-worsens-with-second-database-exposing-user-chats/ https://blog.gitguardian.com/misconfigurations-in-google-firebase-lead-to-over-19-8-million-leaked-secrets/ https://cybernews.com/security/ios-apps-leak-hardcoded-secrets-research/ https://cybernews.com/security/android-ai-apps-leaking-google-secrets/ https://securelist.com/sparkcat-stealer-in-app-store-and-google-play/115385/ https://thehackernews.com/2024/07/critical-flaws-in-cocoapods-expose-ios.html

Nota de incerteza: os números dos estudos da Cybernews e do env.fail vêm dos próprios pesquisadores, sem auditoria independente; o detalhe do SVE-2025-1217 vem de writeup de pesquisador (a Samsung marcou como duplicado).

## 9. Sinal no código, classe e o que confirmar antes de reportar

| # | Sinal no código | Classe | O que confirmar |
|---|---|---|---|
| 1 | `exported="true"` sem `android:permission` | Componente exposto (MASWE-0018) | Faz ação sensível ou devolve dado? Não é launcher nem só abre tela pública? |
| 2 | `getParcelableExtra<Intent>(...)` seguido de `startActivity`/`startService` | Intent redirection | Componente alcançável por outro app; sem allowlist nem `IntentSanitizer` |
| 3 | `Intent.parseUri(param, URI_INTENT_SCHEME)` | Intent redirection via deep link | `param` vem de URL externa; flags de grant não limpas |
| 4 | `PendingIntent` com `FLAG_MUTABLE` e intent sem componente | PendingIntent mutável | Entregue a outro app (notificação, widget, SDK). O risco vale em aparelhos até o Android 13; com `targetSdk` 34 ou mais, no Android 14 em diante a criação lança exceção e o efeito vira queda do app |
| 5 | `sendBroadcast(intent)` implícito com extras sensíveis | Implicit intent hijacking | Sem `setPackage` nem permissão; dado sensível no extra |
| 6 | `registerReceiver(r, filter)` sem flag de export | Receiver exposto | Receiver de ação custom; `targetSdk < 34`; handler faz algo sensível |
| 7 | `openFile()` com `uri.lastPathSegment`/`uri.path` | Path traversal em provider | Provider exportado ou alcançável por grant; sem checagem de `canonicalPath` |
| 8 | `query()` concatenando `selection` | SQLi em ContentProvider | Provider exportado; `selectionArgs` não usados; dados de outras tabelas |
| 9 | `<root-path>` ou `path="."` em `file_paths.xml` | FileProvider amplo | Existe fluxo que concede URI a terceiro (share, redirection) |
| 10 | `cursor.getString(DISPLAY_NAME)` usado em `File(dir, name)` | Dirty Stream | Recebe arquivos de outros apps (share target); sem sanitização |
| 11 | `File(dest, entry.name)` em loop de `ZipInputStream` | Zip slip | Origem do zip não confiável; sem canonical check; lib fora de `java.util.zip` ou `targetSdk < 34` |
| 12 | `DexClassLoader`/`System.load` de caminho gravável | Carga dinâmica insegura | Arquivo baixado ou em storage externo sem assinatura |
| 13 | `addJavascriptInterface` com `setJavaScriptEnabled(true)` | Bridge nativa exposta | WebView carrega conteúdo fora do controle do dev ou URL externa |
| 14 | `webView.loadUrl(intent.getStringExtra("url"))` | WebView com URL não confiável | Activity exportada ou deep link; sem allowlist de scheme e host |
| 15 | `host.endsWith("example.com")`, `contains(...)` | Validação de host fraca | Sem ponto antes do domínio; scheme não checado |
| 16 | `setAllowUniversalAccessFromFileURLs(true)` | WebView file access | Carrega `file://` com conteúdo influenciável |
| 17 | `onReceivedSslError { handler.proceed() }` | TLS desligado na WebView | Incondicional ou fora de debug |
| 18 | `setWebContentsDebuggingEnabled(true)` | Debug em release | Sem guarda de `BuildConfig.DEBUG` |
| 19 | `checkServerTrusted` vazio, `getAcceptedIssuers` vazio | Trust-all | Usado no cliente de produção |
| 20 | `HostnameVerifier { _, _ -> true }` | Hostname não verificado | Usado em release |
| 21 | `cleartextTrafficPermitted="true"` no `base-config` | Cleartext | Endpoints reais em HTTP com dado sensível; não é só localhost |
| 22 | `<certificates src="user"/>` fora de `debug-overrides` | Confiança em CA de usuário | Build de release; app sensível |
| 23 | `android:debuggable="true"` | Debug em release | No manifest de release ou buildType `release` |
| 24 | Token em `getSharedPreferences(...).edit().putString` | Storage em claro (MASWE-0001) | É credencial ou PII sensível; sem Keystore |
| 25 | `getExternalStorageDirectory()` com dado sensível | Storage externo | Dado sensível; legível por outros apps na `minSdk` |
| 26 | `allowBackup` padrão e token em claro | Backup | Sem `dataExtractionRules`/`fullBackupContent` excluindo; dado restaurável |
| 27 | `Log.*` com token, senha ou PII | Vazamento em log | Em release; SDK de crash sobe logs |
| 28 | `Cipher.getInstance("AES")` ou `/ECB/` | Modo inseguro | Protege dado sensível |
| 29 | `SecretKeySpec("literal".toByteArray(), ...)` | Chave hardcoded | Protege algo que importa |
| 30 | `java.util.Random`/`Math.random` em token | RNG fraco | Valor usado como segredo, nonce ou ID não adivinhável |
| 31 | `BiometricPrompt.authenticate(promptInfo)` sem `CryptoObject` | Biometria por evento | Biometria protege segredo local ou ação sem fator no servidor |
| 32 | Veredito Play Integrity avaliado no app | Integridade no cliente | Servidor não decifra nem confere `requestHash`, pacote e timestamp |
| 33 | `NSAllowsArbitraryLoads = YES` | ATS desligado | Tráfego real em HTTP; não é só WebView de conteúdo arbitrário |
| 34 | `.useCredential` com `serverTrust` sem avaliar | Trust-all iOS | Sem `SecTrustEvaluateWithError`; caminho de produção |
| 35 | `kSecAttrAccessibleAlways*` | Keychain fraca | Item sensível; app não precisa disso em background |
| 36 | `UserDefaults.set(token, ...)` | Storage em claro iOS | Credencial ou PII sensível |
| 37 | `evaluatePolicy(...) { success ... }` liberando cofre | LocalAuthentication bypass | Dado local sensível depende só do booleano |
| 38 | `UIPasteboard.general.string = otp` | Clipboard | Dado sensível; sem `.localOnly`/`.expirationDate` |
| 39 | `userContentController(_:didReceive:)` sem checar `frameInfo` | Bridge WKWebView | WebView carrega terceiros ou iframes; handler faz ação sensível |
| 40 | `loadFileURL(_, allowingReadAccessTo: docsDir)` | Leitura ampla de arquivo | Conteúdo carregado é influenciável; pasta contém dado sensível |
| 41 | `application(_:open:options:)` executando ação | URL scheme inseguro | Ação sem confirmação; parâmetros não validados |
| 42 | Token em `AsyncStorage.setItem` | Storage em claro RN | Credencial; existe alternativa Keychain/Keystore |
| 43 | `EXPO_PUBLIC_*SECRET*`, `react-native-config` com chave privada | Segredo no bundle | Chave tem poder de servidor ou cobrança |
| 44 | `<WebView originWhitelist={['*']} onMessage=...>` | Bridge RN aberta | `onMessage` faz ação sem checar `nativeEvent.url`; conteúdo de terceiros |
| 45 | Rota sensível no Expo Router sem guarda | Deep link sem auth | Tela abre por link sem sessão ou executa ação |
| 46 | `shared_preferences` com token | Storage em claro Flutter | Credencial |
| 47 | `.env` em `assets:` com `flutter_dotenv` | Segredo empacotado | Conteúdo é segredo de servidor |
| 48 | `badCertificateCallback = (...) => true` | Trust-all Dart | Fora de debug |
| 49 | `addJavaScriptChannel` com navegação livre | Bridge Flutter | Sem `onNavigationRequest` restritivo; canal faz ação sensível |
| 50 | Firestore `allow read, write: if true` ou `auth != null` sem dono | Regras abertas | Coleção com dado de usuário; regras deployadas |
| 51 | `service_role`/`sb_secret_` ou `sk_live_` no app | Segredo de servidor | Chave real (não placeholder); escopo da chave |
| 52 | `client_secret`, `response_type=token`, login OAuth em WebView | OAuth mobile inseguro | Cliente público; sem PKCE; IdP aceita |
| 53 | `isPremium` local liberando download de API | Checagem só no cliente | Backend serve conteúdo sem validar compra |

Fontes: https://developer.android.com/privacy-and-security/risks https://mas.owasp.org/MASWE/ https://developer.android.com/about/versions/14/behavior-changes-14 https://developer.apple.com/documentation/localauthentication/accessing-keychain-items-with-face-id-or-touch-id https://reactnative.dev/docs/security https://firebase.google.com/docs/projects/api-keys https://www.rfc-editor.org/rfc/rfc8252.html

## 10. Armadilhas de falso positivo

**Sem root/jailbreak detection, ofuscação, anti-debug ou anti-Frida.** MASVS-RESILIENCE é defesa em profundidade e a própria MASVS diz que a ausência não é vulnerabilidade. Citar só se o modelo de ameaça exige (fraude, DRM) e como endurecimento.

**Sem certificate pinning.** Pinning não protege contra o dono do aparelho e mal feito derruba o app. Achado só com requisito explícito ou pin quebrado.

**API key do Firebase, `google-services.json`, `GoogleService-Info.plist`.** São identificadores; a segurança está nas regras. Exceção: chave sem restrição com APIs pagas habilitadas (Gemini).

**Chaves publicáveis.** Stripe `pk_`, Supabase anon/publishable (se houver RLS), DSN do Sentry, chave de Maps restrita, chaves públicas de SDK de billing ou push. Confirmar o tipo antes de chamar de segredo.

**`exported="true"` na activity launcher, em receivers de broadcasts do sistema protegidos por permissão, ou em serviços com `BIND_*` de sistema.** São exigidos pela plataforma.

**`<debug-overrides>`, `network_security_config` de debug, `debuggable` em buildType debug, `usesCleartextTraffic` só em `src/debug`.** Não chegam ao release. Conferir o source set.

**`allowBackup="true"` sozinho.** Só vira achado com dado sensível em claro e restaurável.

**Log de dados não sensíveis, ou log removido pelo R8/ProGuard (`-assumenosideeffects class android.util.Log`).** Conferir a regra antes.

**HTTP para `localhost`, `10.0.2.2` ou IP de rede local em código de desenvolvimento.** Android 17 já trata localhost à parte.

**`setJavaScriptEnabled(true)` sozinho.** Precisa de conteúdo não confiável e de bridge ou acesso a arquivo.

**Uso de `EncryptedSharedPreferences` ou `security-crypto`.** Deprecado, mas não inseguro; é dívida técnica.

**`evaluatePolicy` para destravar só a UI quando o servidor exige token próprio.** O bypass não dá acesso a nada que o servidor não liberaria.

**Falta de `FLAG_SECURE` ou de proteção contra screenshot em telas comuns.** Só importa em tela com OTP, cartão ou documento.

**Tapjacking e StrandHogg em apps com `minSdk >= 31` e `minSdk >= 30`.** O SO já mitiga o caso principal; sobra oclusão parcial em botões críticos.

**`MD5`/`SHA-1` para checksum, cache key ou ETag.** Não é uso criptográfico.

**`Random()` para animação, jitter ou amostragem.** Só importa quando o valor é segredo.

**Strings descompiladas do Hermes ou do Dart que são URLs públicas, nomes de evento ou IDs de projeto.** Não são segredos.

**Ausência de Play Integrity ou App Attest.** Resiliência; o achado é integrar mal (verificar no cliente).

Fontes: https://raw.githubusercontent.com/OWASP/masvs/master/Document/11-MASVS-RESILIENCE.md https://firebase.google.com/docs/projects/api-keys https://supabase.com/docs/guides/api/api-keys https://developer.android.com/privacy-and-security/security-config https://developer.android.com/privacy-and-security/risks/tapjacking https://developer.android.com/privacy-and-security/risks/strandhogg https://developer.android.com/privacy-and-security/risks/backup-best-practices https://developer.android.com/jetpack/androidx/releases/security
