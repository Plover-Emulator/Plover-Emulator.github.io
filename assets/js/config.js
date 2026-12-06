/*
  Plover site configuration — edit this file, not the HTML.

  Every value below that is `null` means "not available yet". The site then shows
  a clearly marked placeholder instead of a link. Nothing here is invented:
  fill things in only when they exist.
*/
window.PLOVER = {
  links: {
    github: "https://github.com/Plover-Emulator", // organization page
    issues: null,          // bug reports,   e.g. ".../issues/new?template=bug_report.md"
    featureRequests: null, // feature requests
    discussions: null,     // community discussions
    announcements: null,   // project announcements
    contact: null          // e.g. "mailto:hello@example.com"
  },

  // Fill in once a real build exists. While apkUrl is null the Download button stays disabled.
  release: {
    version: null,    // e.g. "0.1.0"
    date: null,       // e.g. "2026-01-31"
    apkUrl: null,     // direct link to the APK or the GitHub release page
    minAndroid: null, // e.g. "Android 8.0+"
    size: null        // e.g. "12 MB"
  },

  // Newest first. Leave empty until there is real release history.
  // Entry shape:
  // { version: "0.1.0", date: "2026-01-31",
  //   added: ["..."], improved: ["..."], fixed: ["..."], known: ["..."] }
  changelog: []
};
