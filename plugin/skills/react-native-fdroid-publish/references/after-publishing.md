# After it is published

A merged merge request is not a published app. Between the two, F-Droid's next build cycle has to
pick up the recipe, build it, sign it and publish a new index. Track that with public URLs, schedule
a check rather than guessing a date, and add the badges only once the package page answers.

## 1. Track the merge until the page is live

Every URL here is public; none needs a GitLab login.

| Stage | How to check | What it shows |
| --- | --- | --- |
| Merged | `https://gitlab.com/api/v4/projects/fdroid%2Ffdroiddata/merge_requests/<iid>` (or `glab-fdroid.mjs status`) | `state` is `merged`; keep `merged_at` and `merge_commit_sha` |
| In a build cycle | `https://f-droid.org/repo/status/running.json` (the cycle in progress) and `build.json` (the last finished one) | `startTimestamp`, `fdroiddata.commitId`, `successfulBuildIds`, `failedBuilds` |
| Cycle contains the merge | `https://gitlab.com/api/v4/projects/fdroid%2Ffdroiddata/repository/merge_base?refs[]=<merge_commit_sha>&refs[]=<cycle commitId>` | the cycle includes the recipe only when the merge base **is** the merge commit |
| Built | `https://monitor.f-droid.org/builds/log/<applicationId>/<versionCode>` | 404 until F-Droid has built that version; then the build log |
| Published | `https://f-droid.org/api/v1/packages/<applicationId>` and `https://f-droid.org/packages/<applicationId>/` | 404 until the index carries the app; then `suggestedVersionCode` and the package page |

⚠️ **Do not promise "a day or two".** A cycle builds the fdroiddata commit it started from. A merge
that lands during a cycle waits for the next one. OmniMorse merged on 12 December 2026 at 12:51
UTC, while a cycle that had started on 10 December was still running. The cycle that included the
merge started 34 hours after the merge, and the app reached F-Droid's index on 16 December at
16:16 UTC: 4 days and 3½ hours after the merge.
Read the timestamps; report the stage reached, not a date.

A version in `failedBuilds`, or a build log that ends in an error, needs a fix through a new
fdroiddata merge request: read it the way [pipeline-failures.md](pipeline-failures.md) reads a
merge request pipeline.

### Schedule the next check

Polling wastes the owner's attention; one scheduled check does not. When the agent can schedule
work (a scheduled task in the Claude desktop app, a cloud scheduled task, cron), **offer** a
one-time check about a day after the cycle that contains the merge started, and create it only
when the owner agrees. The scheduled run starts with no memory of this conversation, so its prompt
must carry everything:

- the repository path, the `applicationId`, the `versionCode` and the merge request link;
- the five checks in the table above;
- **when the page answers 200**: section 2 below, ending with an open pull request, never a merge;
- **when it does not**: report the stage reached, quote any failure, open nothing;
- the owner's limits: no merge, no edit to the repository description or any public page without
  his go-ahead, his git identity, and how his branches work (Git Flow: from `develop`);
- where to record the result (the project's status notes, if it keeps any).

Without a scheduler, give the owner the package-page URL and the day worth checking it.

## 2. Once the page is live: badges wherever the project shows one

**Inventory first.** Search the working repository for every place that already shows a store
badge or a store link, and propose the F-Droid badge for each:

```bash
git grep -n -i -E "badge|get-it-on|download-on|apps\.apple\.com|play\.google\.com|f-droid\.org"
```

The usual places:

| Place | What to add |
| --- | --- |
| `README.md` of the project | the badge beside the existing ones, the same height, plus a line in the status section |
| A landing page published from the repository (`docs/index.html`, GitHub Pages) | the badge in the download area, in every language the page serves |
| Support or privacy pages that link to the stores | a link to the package page |
| The build mirror's `README.md` | the badge. The mirror workflow keeps this file across pushes, so editing it once is safe |
| The repository description and website field (`gh repo view --json description,homepageUrl`) | propose the text; it is a public edit, so ask |
| Sites outside the repository (a portfolio or personal site, social posts) | list them for the owner; they are his to change |

**The badge itself:**

- Official artwork: `https://f-droid.org/badge/get-it-on.png`. Localized versions use the
  language code, `get-it-on-<lang>.png` (`-pt`, `-es`), and regional versions add the region in
  lower case after a hyphen (`-pt-br`, `-es-419`). `-pt-BR` and `-pt_BR` answer 404, and some regional
  files are the same image as the bare language. Both `f-droid.org/badge/` and
  `fdroid.gitlab.io/artwork/badge/` serve the same names, and there is no published list.
  Check each one with `curl` before using it.
- Commit a copy beside the project's other badges rather than hotlinking it from a README.
- Link it to `https://f-droid.org/packages/<applicationId>/`, alt text "Get it on F-Droid".
- On a page with several languages, give each language its own alt text. A copied key can carry
  another app's name: OmniMorse's site nearly announced the wrong app to screen readers.
- Match the height of the badges already there.
- A README may show every store's badge. Only texts that reach F-Droid must avoid naming other
  stores ([writing-for-fdroid.md](writing-for-fdroid.md)).

Open one pull request for the repository's changes and leave the merge to the owner.

## 3. Also once it is live

- **Privacy policy**: add a short F-Droid section to the published policy and to `PRIVACY.md` in
  the same commit: that build has no crash reporting, no update checks, no internet permission (if
  stripped), and where any data that leaves the phone goes (speech to the recogniser the user
  selected). Name an anti-feature only if the **merged** recipe declares one: reviewers remove
  them, and OmniMorse's policy had to be corrected after it claimed `NonFreeNet`. Keep the
  store sections as they are; the store build still does what they say.
- Tell users the two installs are separate: F-Droid's APK is signed with F-Droid's key, so it
  cannot update over a Play install and vice versa.

## Every release after that

1. Release a plain `vX.Y.Z` as usual. The mirror workflow pushes a new snapshot and tag.
2. F-Droid's `checkupdates` sees the tag (`AutoUpdateMode: Version`, `UpdateCheckMode: Tags`) and
   adds a build entry by copying the last one with the new version and commit.
3. It builds, signs and publishes in a later cycle, tracked with the same URLs as section 1.

⚠️ When an upgrade changes what the build needs (a patch no longer applies, a new `scanignore`
path, a new CMake version), the automatic build fails silently on F-Droid's side. Watch the app's
build log at `https://monitor.f-droid.org/builds/log/<applicationId>/<versionCode>` after each
release, and send an fdroiddata merge request updating the recipe when it fails.

⚠️ **An Expo SDK or React Native upgrade breaks the copied entry.** `checkupdates` copies the
previous build entry, which still holds the old SDK's `prebuild` and `scanignore` lines. Don't wait
for it to fail: run `local-verification.md` on the release before tagging, then send an update
merge request with the new entry right after the tag (`gitlab.md`, "An update merge request").
Miroji 1.8.0 (SDK 57) went this way: all 9 jobs green, merged the same day without comments.

## Done

The package page answers 200 and the API lists the version, the badge is in every place the
inventory found and the owner approved, the privacy policy has its F-Droid section, and the next
plain release reached F-Droid without manual steps.
