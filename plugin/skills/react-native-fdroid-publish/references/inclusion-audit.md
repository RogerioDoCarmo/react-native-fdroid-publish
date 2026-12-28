# Inclusion audit

What F-Droid's [inclusion policy](https://f-droid.org/docs/Inclusion_Policy/) rejects, and how to
find each thing in a React Native project. The policy forbids proprietary code in the APK, names
Firebase and Crashlytics outright, forbids an app downloading code outside F-Droid's review, and
asks for a build flavour without such dependencies when upstream has them.

## First: is the app old enough?

Quality point 6 of the policy: the app "should have been actively developed for at least 6 months
in public", unless it "has been proven to have some users", **the author has been maintaining other apps on
F-Droid**, or it is "developed only for an event". The merge request template tells reviewers to
"pay special attention" to it, and they do. OmniMorse's merge request was closed at 67 days, with
its pipeline green.

⚠️ **This rule moves.** It read "3 months" when Miroji and OmniMorse were submitted; "in public"
was added on 1 December 2026 and the minimum rose to **6 months** on 10 December 2026. Read the
live [policy](https://f-droid.org/docs/Inclusion_Policy/) at audit time and again before the merge
request goes out, and quote the number it gives that day.

- Count from the day the source became **public** (project sheet), not the first commit: a repo
  that was private for its first weeks counts from when it was opened. Under 6 months with no
  exception: do the
  technical work now, and open the merge request only after the date.
- An exception that applies goes **in the merge request**, beside that checkbox, with a link
  (the author's other app's F-Droid page). OmniMorse qualified through Miroji but never said so.
- Never argue the "some users" exception from another store's numbers: F-Droid texts name no
  other store (`writing-for-fdroid.md`), and the app is judged on its own there.

**Done when** the date the app reaches 6 months in public is on the project sheet, and either it has
passed or an exception with its proof is written down.

## The four classes

Give every native dependency and every network use one of these:

| Class | Meaning | Example |
| --- | --- | --- |
| **keep** | FOSS all the way down | `expo-audio` → AndroidX Media3 (Apache-2.0) |
| **patch** | FOSS module that links a Google library you do not use | `expo-camera` → ML Kit; `expo-application` → Play Install Referrer |
| **remove** | proprietary or code-downloading, and the app can live without it | Firebase Crashlytics, `expo-updates`, analytics, ads |
| **keep + anti-feature** | FOSS code that depends on a particular non-free network service | a hard-coded proprietary online API → `NonFreeNet` |

## What to look for

| Look for | Where it hides | Class |
| --- | --- | --- |
| the `@react-native-firebase` packages, `com.google.firebase`, `google-services` | `package.json`, config plugins, `google-services.json` | remove |
| `com.google.android.gms` (Play Services) | transitive, through Expo modules | patch or remove |
| `com.google.mlkit`, `play-services-code-scanner`, `camera-mlkit-vision` | `expo-camera/android/build.gradle` | patch |
| `com.android.installreferrer` | `expo-application/android/build.gradle` | patch |
| `expo-updates` | `package.json`, `app.json` → `updates`, `runtimeVersion` | remove: it downloads JavaScript F-Droid never reviewed |
| `expo-dev-client` | `package.json` → `dependencies`, where `expo install` puts it | remove in the mirror, with the excluded packages; keep it in the source repository (below) |
| Analytics, ads, remote config | `package.json` | remove |
| Prebuilt AARs | every Expo module's `local-maven-repo/` | made irrelevant by `buildFromSource: [".*"]` |
| `INTERNET`, `ACCESS_NETWORK_STATE` | React Native's core manifest adds `INTERNET` for the Metro dev server | strip in the release manifest when nothing needs it |

⚠️ **Search the dependency tree, not just `package.json`.** Run `grep -rE
--include=build.gradle 'firebase|gms|mlkit|installreferrer' node_modules` and read every hit. Miroji's only problem, ML Kit, came in
through `expo-camera`, which the app used only for the front-camera preview.

⚠️ **A compile-only switch is not removal.** Expo SDK 57 added
`expo.camera.barcode-scanner-enabled=false`, which only demotes ML Kit to `compileOnly`: it is
still fetched, still compiled against, and still flagged by the scanner.

⚠️ **A debug-only dependency is still a finding.** `expo-dev-client` brings in
`expo-dev-launcher`, whose `build.gradle` declares `play-services-code-scanner` and ML Kit
`barcode-scanning` for debug builds only, for the launcher's QR scanner (measured on SDK 57,
`expo-dev-launcher` 57.0.23). Release builds compile the launcher to stubs, so no store build or
APK contains it, and it looks safe. F-Droid's scanner reads Gradle files, not build types, and
`buildFromSource` hides nothing from it. With `scandelete: node_modules` the scanner deletes that
file, autolinking can no longer build the module, and the build fails days later on F-Droid's
server. `expo install` puts the package in `dependencies`, so the recipe's `--prod` install keeps
it. Uninstall it in the mirror **before prebuild**, with the other excluded packages, and keep it
in the source repository for development builds. An `exp+<slug>` scheme in the mirrored
`AndroidManifest.xml` is the visible sign it was removed too late: its config plugin ran at
prebuild. The scanner doesn't flag that scheme, but it is a leftover of a package the build no
longer has. The mirror's install-and-scan step (`build-mirror.md`) is what
catches the next one.

## `INTERNET`

Ask "does the F-Droid build need the network at all?" before anything else.

- Miroji declared `INTERNET` only because React Native's core manifest does, for debug builds to
  reach Metro. A reviewer asked "why does it require INTERNET?". Stripping it left `CAMERA` alone.
- OmniMorse's store build needs it for Crashlytics and updates, so it is stripped in the F-Droid
  variant only.

Strip it with a release manifest overlay (`tools:node="remove"`), and verify with `aapt2 dump
permissions` on the release APK, not by reading the manifest: the main manifest still lists it.

## Anti-features

Declare one when FOSS code depends on a particular non-free service the user can avoid; it is a
label, not a rejection. `NonFreeDep` is wrong when the feature does not _require_ non-free software
and the app is fully usable without it.

Keep such a feature behind its own switch, so a reviewer who disagrees costs a one-word edit.

### Speech recognition usually needs none

The platform `SpeechRecognizer` is an API, not a service. Created with no component
(`SpeechRecognizer.createSpeechRecognizer(context)`, which `expo-speech-recognition` does), it binds
to whichever recogniser the user picked in the system settings: Google's on most phones, a FOSS or
on-device one on many F-Droid users' phones. The app then depends on no particular service, and
the user chooses who hears the audio. OmniMorse declared `NonFreeNet` for this (after
`com.omiyawaki.osrswiki`'s precedent, "Voice search uses the platform SpeechRecognizer, often
Google online"), and its reviewer suggested dropping it and asked "Can it work with other speech
recognise apps?". The recipe dropped it, with the pipeline still green.

⚠️ **That answer is only true if the availability check is too.** OmniMorse's was not: listening
already used the chosen recogniser, but before listening the app asked
`ExpoSpeechRecognitionModule.getSupportedLocales()`, which on Android 13+ queries the **on-device**
recogniser (absent without Google's services) and on Android 12 and older is always empty. A
de-Googled phone with a working recogniser was told speech input was unavailable, without trying.
On Android, ask only `isRecognitionAvailable()` (is any recogniser installed?) and let `start()`
report a language the chosen one lacks (`language-not-supported`). Keep the locale list for iOS.

Before writing the merge request, check on a phone or emulator **without Google's services**:
install a FOSS recogniser from F-Droid, select it under the system's voice-input settings, and
dictate. If that works, declare no anti-feature, and say in the merge request notes that speech
uses whichever recogniser the user selects. Declare `NonFreeNet` only if the app names a
proprietary recogniser itself (a `component`, a Google package in the intent, or an on-device
requirement) and cannot work with any other.

## Usefulness

Reviewers ask whether anyone will use the app. Miroji (a front-camera mirror) was asked "Isn't this
a function supported by the stock camera?". Have the answer ready: what the app does that the
alternatives do not, and what it _cannot_ do (permissions, no network, no storage). It was merged
after that answer.

Quality point 5 asks for "some unique value", and the merge request template's Abstract asks for
it outright ("the unique functions it provides over other similar apps in F-Droid"). Search
`https://search.f-droid.org/?q=<subject>` before writing it, and name the closest apps.

## Done

The age gate has an answer (the date, or an exception with proof). Each dependency on the project
sheet has a class and a one-line reason. The network question has an answer. The owner has
approved what the F-Droid build loses.
