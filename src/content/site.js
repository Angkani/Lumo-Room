/* =====================================================================
   LUMO SETTINGS  -  this is the only part you need to edit.
   Photos and videos live in Google Drive. For every file:
     1. Right-click the file in Drive > Share > General access > "Anyone with the link".
     2. Copy link, paste it between the quotes below. Full links are fine.
   Use FILE links (not folder links). Photos: JPG or PNG. Team photos: PNG with a transparent background.
   Looks (text sizes, weights, brightness, roundness, colours) are NOT here: open  src/styles/01-tweaks.css  (the EASY TWEAKS file).
   ===================================================================== */
var CONFIG = {
  /* ---------- FONTS (easy to change) ----------
     Names must match Google Fonts exactly (fonts.google.com). Pick a font there, copy its name.
     display  = big headings / brand name        body = paragraphs         mono = only the camera timecode in the hero
     accent   = the highlighted words in headings (like "every stage") when they settle. Trendy editorial italic.
     pool     = fonts the highlighted words flip through, one time, when they first appear. Add or remove any names you like.
                Use  "Name"  for normal fonts, or  "Name:ital@0;1"  if the font has an italic version.
     flipMs   = how long the flipping lasts (ms). It happens one time, when the word first appears.
     custom   = your own font files (put the .woff2/.ttf in the  static  folder), e.g.
                custom:[{name:"My Font", url:"myfont.woff2"}]  then use "My Font" in any field above.
     Leave display / body / mono empty ("") to keep the defaults. */
  fonts: {
    display: "",
    body:    "",
    mono:    "",
    accent:  "Instrument Serif:ital@0;1",
    pool: [
      "Playfair Display:ital@0;1",
      "Cormorant Garamond:ital@0;1",
      "DM Serif Display:ital@0;1",
      "Fraunces:ital@0;1",
      "Libre Caslon Display",
      "Italiana",
      "Marcellus",
      "Yeseva One",
      "Abril Fatface",
      "Allura",
      "Great Vibes",
      "Bebas Neue"
    ],
    flipMs: 1200,
    custom: []
  },
  /* Logo. Works in light and dark mode:
       logo      = the normal logo, used on light backgrounds (and on dark ones too if logoDark is empty)
       logoDark  = optional version made for dark backgrounds (for example a white or gold logo)
       logoMono  = true turns a single-colour logo into black (light mode) or white (dark mode) automatically.
                   Use it when you only have one PNG with a transparent background. */
  logo:     "1t22Q6tN3MnSkDGYouzBvUytIhNB1DYsG",
  logoDark: "1U4PjwtIARXxuzzbwEScw_9-EedazWfuY",
  logoMono: false,

  /* Browser-tab icon (favicon). Easiest and most reliable: upload a square PNG (at least 256x256, ideally 512x512)
     to the  static  folder, name it favicon.png, and write "favicon.png" below.
     A Google Drive link also works. Leave empty to keep the built-in gold "L" icon. */
  favicon:  "1BassKqe-3YZ88D5ZNwib7YkMeuO7DuIe",

  heroPhoto: "1UFVmoxU0pjAFWeJ29ftk-wzWQftj2w1C",   // studio photo for the home hero (also shown while the video loads)
  heroVideo: "",   // optional short loop, MP4 (H.264), about 10-15 seconds, under ~30 MB. Overrides the photo once it plays.
  groupPhoto: "",  // optional PNG of the three of you together (transparent background). Shows at the top of the team page.

  email:   "lumoproduction.business@gmail.com",
  phone:   "(+63) 932-504-8023",   // include country code, no spaces. Used for Call and Viber.
  address: "Studio address line",

  /* Social media, shown as icons in the footer. Paste the full link to each page or profile.
     Only the links you fill in are shown, so leave a name empty ("") to hide it.
     You can add any name you like: facebook, instagram, tiktok, youtube, x, linkedin, threads, behance, vimeo, pinterest, telegram, whatsapp, viber, website. */
  social: { facebook: "https://www.facebook.com/lumoroom.ph/", instagram: "https://www.instagram.com/lumoroom/", tiktok: "https://www.tiktok.com/@lumo.room", youtube: "" },
  /* REAL BRAND ICONS (optional).
     The site already has simple built-in icons. To show the official logos instead:
       1. Use the folder  static/icons  (in your GitHub repo, so Vercel serves it).
       2. Drop one file per icon in it, named in lowercase like the key above: instagram.svg, facebook.svg, tiktok.svg, behance.svg, youtube.svg ...
          One-colour SVG files work best: they follow light and dark mode and turn dark on the gold hover. PNG also works (instagram.png).
       3. Nothing else to do. If a file is missing, that one icon keeps the built-in version.
     folder = where the files are ("" turns this off).   files = optional per-icon override: a file name, or a Google Drive link, e.g.  files: { instagram: "1AbC..." } */
  icons: { folder: "icons/", files: {} },


  /* CATALOG PAGE: how many big landscape albums sit side by side on a computer (1, 2 or 3). Phones always show one.
     1 = wide cinematic rows, 2 = the default, 3 = a denser grid. */
  catalog: { columns: 2 },

  /* CAMERA SCREEN: the first section of the home page looks like a camera viewfinder.
     On a computer, hover a setting (shutter, aperture, ISO, white balance, picture profile like S-Log3, focus, format) and scroll to change it.
     On a phone it stays calm: one tap on the "Look" line at the bottom switches the whole look (Studio, Low light, S-Log3, Mono).
     show  = true or false, turns the viewfinder overlay on or off.
     focus = true or false, the autofocus effect: the focus box finds its point, the picture goes soft then snaps sharp.
             (how soft, how fast, where the point sits and how sharp the picture ends are in EASY TWEAKS at the top: --cam-focus-*, --cam-sharpen)
     peek  = true or false. true = on the first visit the options above and below each setting fade in once, softly, as a hint. false = no hint (the settings only show their options when hovered).
     hint  = true or false. The small line above the settings on a computer ("Hover a setting and scroll · click the picture to focus"). false = hidden.
     start = the settings it opens with, written as the text you see on screen, e.g.  start: { iso: "1600", pp: "S-Log3" }
             names you can use: ss, f, iso, wb, pp, af, fmt.  Leave {} for the defaults. */
  /* marker = the tiny mark in front of "Latest", "Recently delivered", "Cam A" and the pop-up notice.
     "none"    nothing at all, the labels just stand on their own    (default: clean and seamless)
     "line"    a short gold hairline that draws itself in
     "plus"    a thin camera-registration cross
     "slash"   a typographic  /
     "bracket" a small autofocus bracket that locks on */
  marker: "none",

  camera: { show: true, focus: true, peek: false, hint: false, start: {} },

  /* How many photos each "Recently delivered" card on the home page cycles through. Fewer = a lighter, faster page. (The album pages always show every photo.) */
  slideshowPhotos: 5,

  /* THE ROLLING BAR under the menu.
     Pick which albums roll there, in one of three ways (first one that applies wins):
       1. ids: ["p1","p3"]       list the project ids you want, in the order you want
       2. mark projects with  recent:true  in the PROJECTS list below
       3. leave both empty and the 5 newest projects roll
     badge = the small gold tag in front of each album (a project can override it with its own badge:"...")
     label = the word pinned at the left of the bar,  speed = how fast it rolls (pixels per second, 30 slow, 80 fast) */
  ticker: { ids: [], label: "Latest", icon: "bell", badge: "New album", speed: 50 },   // icon: "bell" shows a notification bell at the left end of the bar. icon: "" shows the word in "label" instead.

  /* FEATURED FILMS (the rolling strip on Home, after "Recently delivered", and the Films page).
     Every film of every project is included on its own. In the admin you can switch one off, or add films that belong to no project.
     Written by hand? Put videos on a project in src/content/projects.js, and extra films in the FILMS list there.
     show  = true or false, turns the Home strip off (the Films page and the player stay)
     speed = how fast the strip rolls (pixels per second, 20 slow, 60 fast)
     max   = most films on the Home strip (0 = all of them)
     rollFrom   = from this many films the strip rolls by itself (default 5). With fewer it is a quiet row with arrow buttons you slide.
     rollOnPhone = true: on a phone it always rolls, even with 2 or 3 films.  false: phones get the slider too.
     The strip always lets a visitor take over: it stops under the mouse, you can drag or swipe it, and the arrow buttons step it.
     autoSeconds = on an album page with more than one film, how long each film stays before the next one slides in (the long pill fills up as the timer). 0 = never switch by itself. */
  films: { show: true, speed: 40, max: 0, rollFrom: 5, rollOnPhone: true, autoSeconds: 5, topVideo: "" },   // topVideo: the Drive link of the film that should be the big one at the top of the Films page. "" = the newest film. (The admin has a switch for this too.)

  /* INQUIRY FORM  (Book a shoot / Rent equipment)
     notesMax = the most characters a visitor can type in "Details" / "Notes" (a live counter shows under the box). Up to 900. */
  inquiry: { notesMax: 600 },

  /* BRANDS STRIP: a slow rolling line of logos just above the footer.
     With the admin on, edit it there (page "Brands"). Without it, list them here:
       items: [ { name: "Acme", logo: "Drive link of the logo", logoDark: "", url: "https://acme.com" } ]
     name = shown as plain text when there is no logo (or if the logo cannot load).   logo = a PNG or SVG with a transparent background looks best.
     logoDark = optional second logo for dark mode.   url = optional, makes the logo a link.
     A logo can also be a file in the static folder, e.g.  logo: "brands/acme.svg".
     mono = true turns every logo into one quiet colour (the classy default), false keeps the logos in their own colours.
     pages = where it shows.   speed = pixels per second.   Leave items empty and the strip is not shown at all. */
  brands: { label: "Brands we have worked with", mono: true, speed: 28, pages: ["home", "catalog", "films"], items: [] },

  /* HOW INQUIRIES ARE SENT
       "gmail" = opens Gmail in the browser (new tab) with the message already written and addressed to the email above. The client presses Send.
                 On phones it opens their email app instead. A Copy button is always shown too. This never opens Outlook on a PC.
       "form"  = sends silently to your Google Form through the server (api/inquiry.js). If that fails, it falls back to the Gmail option.
                 The Google Form link and its question codes are NOT written here on purpose: they live in Vercel > Settings > Environment Variables
                 (FORM_URL and FORM_FIELDS). See README.md, section "Turn on silent inquiries". Switch to "form" only after you tested it. */
  delivery: "gmail",

  /* Your final web address, used for link previews (WhatsApp, Messenger, Google). Example: "https://lumoroom.ph". Leave "" to use the Vercel address automatically. */
  siteUrl: ""
};
