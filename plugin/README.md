# React Native F-Droid Publish

A Claude Code plugin with one skill, `react-native-fdroid-publish`, that takes a React Native or
Expo Android app onto [F-Droid](https://f-droid.org): the inclusion audit, an F-Droid build
variant, patches for Expo modules that link Google libraries, the build mirror F-Droid compiles
from, local verification, the `fdroiddata` recipe, and the GitLab request, merge request, pipeline
and review. Ask your agent to "publish this app on F-Droid" to start.

Source, install options and the project page:
<https://github.com/RogerioDoCarmo/react-native-fdroid-publish>

## What it runs and sends

The skill is instructions and templates; your agent runs the commands it describes, in your
project, with your approval. Specifically:

- **`scripts/glab-fdroid.mjs`** calls `glab api` against gitlab.com with **your own** `glab` login:
  it forks `fdroid/fdroiddata`, creates a branch and the recipe file in your fork, opens the RFP,
  comments on it, opens the merge request, and reads pipeline status. It never reads, prints or
  stores a token. Every public text is shown to you before it is posted, and refused if it drops a
  line of F-Droid's current template or names another app store.
- **`glab-fdroid.mjs template` and `check`** download F-Droid's current RFP and merge request
  templates from gitlab.com (public files, no login) so every text starts from the live version.
- **`scripts/scan_source.py`** runs F-Droid's own `fdroidserver` scanner on a local directory.
  Nothing leaves your machine.
- Read-only status checks may use `curl` against gitlab.com's public API.
- The templates are files you add to your own repository (a GitHub Actions workflow that pushes a
  snapshot to a mirror repository you own, with a token you create).

Nothing is sent anywhere else.

## License

MIT. See the repository's [LICENSE](https://github.com/RogerioDoCarmo/react-native-fdroid-publish/blob/main/LICENSE).
