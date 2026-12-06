/*
  Plover site configuration — edit this file, not the HTML.

  Every value below that is `null` means "not available yet". The site then shows
  a clearly marked placeholder instead of a link. Nothing here is invented:
  fill things in only when they exist.
*/
window.PLOVER = {
  links: {
    github: "https://github.com/Plover-Emulator", // organization page
    issues: "https://github.com/Plover-Emulator/Plover/issues",
    discussions: "https://github.com/Plover-Emulator/Plover/discussions",
    contact: "mailto:ploveremu@tutamail.com"
  },

  // Fill in once a real build exists. While apkUrl is null the Download button stays disabled.
  release: {
    version: null,    // e.g. "0.1.0"
    date: "December 19, 2026, 3:00 PM Central",
    launchAt: "2026-12-19T15:00:00-06:00", // drives the live countdown (US Central, UTC-6 in December)
    apkUrl: null,     // direct link to the APK or the GitHub release page
    minAndroid: "Android 11 or newer",
    size: null        // e.g. "12 MB"
  },

  // Newest first. Leave empty until there is real release history.
  // Entry shape:
  // { version: "0.1.0", date: "2026-01-31",
  //   added: ["..."], improved: ["..."], fixed: ["..."], known: ["..."] }
  changelog: [],

  // Posts for the Announcements page, newest first. Leave empty until you have real news.
  // Entry shape: { title: "Hello, Plover", date: "2026-12-10", body: "First paragraph.\n\nSecond paragraph." }
  announcements: [],

  // Feature request form. With endpoint = null, "Send" opens the visitor's email app
  // (addressed to links.contact), which needs no setup. To send straight from the page,
  // create a form at a service such as Formspree and paste its endpoint URL here.
  forms: { endpoint: null },

  // Text shown by the game checker when a game is detected as RPG Maker XP.
  gameChecker: {
    passMessage: "This is an RPG Maker XP game. It will work with Plover."
  }
};
