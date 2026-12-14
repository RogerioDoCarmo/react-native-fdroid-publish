# A test build on a real phone

Before submitting, put the F-Droid build on a physical device. Build it from the scanned tree
(`local-verification.md`), with two edits so it installs **beside** the store build:

| Edit | Where | Example |
| --- | --- | --- |
| Application ID suffix | `android/app/build.gradle` → `applicationId` | `com.example.app.fdroidtest` |
| Launcher label | `android/app/src/main/res/values/strings.xml` → `app_name` | `MyApp F-Droid` |

Then `./gradlew assembleRelease`. The release build is signed with the debug key unless a release
key is configured, which is what you want for a test APK.

Name the file meaningfully, `<app>-<version>-<versionCode>-fdroid-test.apk`, not
`app-release.apk`.

## Why a separate ID

⚠️ **The owner keeps the store build installed.** Same application ID with a different signing
key means Android refuses the install until the store build is removed. During a Play closed test
that device is a counted tester; uninstalling it can break the 12-testers-for-14-days requirement.
The test ID removes the question.

The same applies to the APK F-Droid's CI signs in the merge request pipeline (the "Signed APK" Code
Quality link): it carries the **real** application ID with a throwaway key. Do not install it on a
phone that has the store build.

## Delivery

- Send the APK to the owner directly, or
- **Firebase App Distribution** (if the project already uses it): the APK's package must match the
  Firebase app's package exactly, or the upload is rejected. Register a separate Firebase Android
  app for the test ID (`firebase apps:create ANDROID "<App> F-Droid test" --package-name
  <id>.fdroidtest`), with the owner's go-ahead, and distribute to the owner's own tester group.
  Firebase is only the delivery channel here; nothing of it is in the APK.

## Keeping it current

Each release that reaches F-Droid leaves the last test build behind, and nothing says so. Refresh
it when a new version is in the recipe, and when the owner asks whether testers have the current
one. Firebase's command line tool cannot list past App Distribution releases (it only distributes
and manages testers), so write down the release id and version of every upload in the project's
notes, or ask the owner to look in the console.

**Build what F-Droid builds.** After the first submission, build from the mirror, not the scanned
tree:

1. Clone the mirror at the tag the recipe pins (`git clone --depth 1 --branch vX.Y.Z <mirror>`)
   into a short folder you can delete afterwards, never the drive root. Check that `HEAD` is the
   recipe's `commit:`.
2. Run the recipe's `init` steps: the install with the package manager version it pins, then each
   `patch` line.
3. Run the recipe's `prebuild` lines that shape the APK (architectures, legacy packaging). One phone
   architecture is enough locally; skip the JDK edits when the local JDK already matches.
4. Make the two test edits above, then `./gradlew assembleRelease`.

⚠️ **Same signer, or testers must uninstall.** A mirror that commits `android/app/debug.keystore`
signs every test build with the same debug certificate, so each one installs as an update over the
last. Compare `apksigner verify --print-certs` with the previous build before sending; a new
certificate means every tester removes the old build first.

**Check the APK before uploading**, with `aapt2 dump badging`, `aapt2 dump permissions` and
`apksigner`:

| Check | Expect |
| --- | --- |
| Package and version code | `<id>.fdroidtest` and the recipe's version code |
| Permissions | no `android.permission.INTERNET`, if the F-Droid build strips it |
| Hardware features | optional ones listed as `uses-feature-not-required` |
| New native modules | their components present (OmniMorse 0.3.13: `expo.modules.sharing.SharingFileProvider`) |
| Signer | the same certificate as the previous test build |

**Release notes** list what changed since the previous test build, from the mirror's Fastlane
changelogs, and name what to try on the phone.

⚠️ **Windows: allow an hour.** A cold build from a fresh clone took OmniMorse about 10 minutes of
install and an hour of Gradle, against 3 minutes for a warm rebuild. Say so before starting.

## Done

The owner reports the test build working on a physical phone: each kept feature exercised, each
removed one absent. After later releases: the test build carries the version F-Droid carries, and
its release id is written down.
