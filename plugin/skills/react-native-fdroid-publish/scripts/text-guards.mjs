// Pure text guards shared by glab-fdroid.mjs (before posting) and scripts/check.mjs (CI).

// Library names a reviewer needs to verify a removal ("Google Play Services",
// "Play Install Referrer") pass; a store, a store link or another platform does not.
export const OTHER_STORES =
  /\b(?:Apple|App Store|iPhone|iPad|iOS|TestFlight|Google Play(?! Services)|Play Store|Play Console)\b|apps\.apple\.com|play\.google\.com/iu;

// The lines of a live template a filled-in body must still carry: headings,
// field labels, every checkbox's wording, the label command and Closes rfp#N.
// When editing an existing merge request, pass { quickActions: false }: GitLab
// ran `/label ...` when the MR opened and removed the line from the stored body.
export function templateGaps(template, body, { quickActions = true } = {}) {
  const lines = body.split('\n').map((line) => line.trim());
  const gaps = [];
  for (const raw of template.split('\n')) {
    const line = raw.trim();
    const box = /^[*-] \[[ xX]\] (.+)$/u.exec(line);
    if (box) {
      if (!body.includes(box[1].trim())) gaps.push(line);
    } else if (line.startsWith('Closes rfp#')) {
      if (!/^Closes rfp#\d+$/mu.test(body)) gaps.push(line);
    } else if (line.startsWith('/label ')) {
      if (quickActions && !lines.includes(line)) gaps.push(line);
    } else {
      const head = /^#{2,4} [^:]*:?/u.exec(line)?.[0] ?? /^[A-Z][^:]{1,60}:(?=\s*$)/u.exec(line)?.[0];
      if (head && !lines.some((l) => l.startsWith(head))) gaps.push(line);
    }
  }
  return gaps;
}

// fdroiddata's merge request template is for new apps, and says: "For updates or
// other types of MRs replace the text below". An update's body is free text, so it
// is refused only when it is empty or still carries the new-app template.
export function updateBodyProblems(body) {
  const problems = [];
  if (body.trim() === '') problems.push('is empty');
  if (/TEMPLATE FOR NEW APP INCLUSION|Abstract for new app inclusion/iu.test(body)) {
    problems.push('still holds the new-app template; for an update, F-Droid says to replace it');
  }
  if (/^\/label ~"New App"/mu.test(body)) problems.push('carries the /label ~"New App" line');
  if (/^Closes rfp#/mu.test(body)) problems.push('closes an RFP; an update has none');
  return problems;
}

// Titles fdroiddata expects: "New app: <App>" (its template's checklist) and
// "Update <App> to <version>" (what its maintainers and checkupdates-bot use).
export function titleProblem(kind, title) {
  if (kind === 'mr' && !/^New app: \S/u.test(title)) return `"${title}" should read "New app: <App>"`;
  if (kind === 'update' && !/^Update \S.* to \S+$/u.test(title)) {
    return `"${title}" should read "Update <App> to <version>"`;
  }
  return null;
}
