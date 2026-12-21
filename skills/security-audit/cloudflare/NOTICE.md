# Notice

This directory is a copy of the `skills/security-audit` directory of https://github.com/cloudflare/security-audit-skill at commit `8304034de403082b389a20eeef0e19ad4bc2078c` (2026-12-15), with the repository's `README.md`. It is MIT licensed: see `LICENSE` (Copyright (c) 2025-2026 Cloudflare, Inc.).

The `security-audit` skill of the dascia-kit (the parent directory, formerly the local `security-review` skill) changed these files:

- `SKILL.md` is now `CLOUDFLARE-SKILL.md`, so that skill installers, which look for every `SKILL.md` in the subdirectories, do not take this directory for a separate skill. The references to it in `CLOUDFLARE-SKILL.md`, `README.md`, `UNIT-REVIEW.md`, `DIFF-REVIEW.md`, `DELEGATION.md`, `RECONNAISSANCE.md`, `HUNTING.md`, `VALIDATION-AND-REPORTING.md`, `advise.cjs`, and `unit-review/merge-units.cjs` name the new file. The install check of `README.md` (`ls "$SKILLS/security-audit/SKILL.md"`) is about the upstream skill and is unchanged.
- `MOBILE-APP-SECURITY.md`: new companion class file for iOS, Android, React Native, Expo, Flutter, Capacitor, and Cordova apps and their backends.
- `attack-classes.cjs`: `COMPANION_FILES` lists `MOBILE-APP-SECURITY.md`.
- `ATTACK-CLASSES.md`: the pointer for desktop and mobile targets names `MOBILE-APP-SECURITY.md`.
- `FRAMEWORK-DEFAULTS.md`: new sections for Android manifest, Android network security config, Android Gradle build, iOS Info.plist, iOS entitlements, Apple privacy manifest, Expo app config, Capacitor and Cordova, Firebase security rules, and Supabase database.
- `unit-review/plan-units.cjs`: `.entitlements` and `.xcprivacy` files are configuration that a unit review reads.
- `mobile-additions.test.cjs`: new tests for these changes.

To update from upstream, copy the new upstream directory over this one, apply the list above again, and run every test suite of `.github/workflows/tests.yml` of the upstream repository.
