# HOW THE LUMO WEBSITE WORKS (for the whole team)

This guide is for **everyone**: editors who add projects, owners who manage the team, and anyone curious how the
site is put together. You do not need to know how to code.

> First-time technical setup (Vercel, MongoDB Atlas, passwords for the server) is in **README-SETUP.md**.

---

## 1. The 60-second version

* The public website (Home, Rental, Catalog, Behind the Lens) is a set of **fast, finished pages**.
* The **Catalog** and the **Recently delivered bar** come from the **admin page** at **`yoursite.com/admin`**.
* In the admin you **add a project** (title, category, date, client, photos from Google Drive, ...), then press **Publish**.
* About **one minute** after Publish, the public site shows it.
* Photos always stay in **Google Drive**. The admin only remembers *which* photos, not the files.
* After you sign in you land on **Home** (section 9f): whether the website is up to date, what needs your attention, and the next things to do.

```
 You (admin)  ──save──►  Database (Atlas)  ──Publish──►  Website rebuilds  ──►  Visitors see it
   draft stays private                       (~1 minute)
```

**Save** = stored for the team. **Publish** = goes live. Saving never changes the live website by itself.

---

## 2. Who can do what

| | Editor | Owner |
|---|:---:|:---:|
| Sign in, see all projects | ✅ | ✅ |
| Add and edit projects, choose photos | ✅ | ✅ |
| Publish, unpublish, archive, restore | ✅ | ✅ |
| Read the Activity log | ✅ | ✅ |
| **Delete** a project forever | ❌ | ✅ |
| Add / remove people, reset passwords and 2-step | ❌ | ✅ |
| Change the "Recent" rules (Site settings) | ❌ | ✅ |
| Open the **Desk**: make and edit documents, record payments, print | ✅ (limited, switchable per person) | ✅ |
| Desk: delete documents, settings, inventory, income charts, records, activity log, backup / restore | ❌ | ✅ |
| Switch the Desk on or off for one person (Team page, **Desk: on/off**) | ❌ | ✅ |

Give most teammates **Editor**. Keep **Owner** for two trusted people (so there is always a backup).
The system never lets the last owner be removed.

---

## 3. Signing in

1. Open `yoursite.com/admin`.
2. Type your **email** and **password**.
3. Type the **6-digit code** from your authenticator app (it changes every 30 seconds).

**First time?** An owner gives you a **temporary password**. Sign in with it, choose your **own** password,
then set up the authenticator app (scan the QR code) and **save your 8 recovery codes**.

* **Lost your phone?** Choose "Use a recovery code instead" and type one. Each code works only once.
  No codes? Ask an owner to press **Reset 2-step** for you.
* **Forgot your password?** Ask an owner to press **Reset password**. You get a new temporary one.
* You are signed out automatically after **2 hours** of no activity and **12 hours** at most.
* **Remember this device (so you do not retype the password and code every time).** Tick **Remember this device for 30 days** on the sign-in
  screen, then sign in normally once (password and code). On that browser the admin opens by itself from then on, even after you close it or
  leave it idle. It is meant for **your own computer or phone**, never a shared one.
  * It is forgotten after **30 days without a visit**, and at the most **90 days** after the sign-in where you typed the password and code.
  * **Sign out** forgets the device. **My account** lists your remembered devices; press **Forget** on any you do not recognise.
    "Sign out on all devices", a changed password, or an owner switching you off / resetting your password or 2-step also forgets them all.
  * It only works in the **same kind of browser** that was remembered (a browser update is fine). Its secret code is **replaced at every use**, so a
    copied cookie stops working and the whole device is forgotten if an old copy is ever replayed.
  * **Managing people** (the Team page: add, role, switch off, reset, remove) still asks for a **fresh 6-digit code** on a remembered device, valid
    for 15 minutes. Everyday work never asks.
  * Your **password is never stored** by the site. To avoid retyping it elsewhere, let your browser or password manager save it: the sign-in form is
    set up for that (email, password and one-time-code fields).
* After 5 wrong passwords for the same email, sign-in is paused for 15 minutes. This protects you from guessers.
* **Never share your login**, even with a teammate. Ask an owner to add them. Everything you do is recorded under your name.

---

## 4. Adding a project (step by step)

**Projects > + New project.** Fill the form top to bottom.

### 4.1 Basics

| Field | What to type | Example | Shown on the site? |
|---|---|---|---|
| **Title** | The album name | `Maria & Jose's Wedding` | Yes |
| **Category** | Pick an existing one, or type a new one | `Wedding` | Yes (becomes a filter button on the Catalog) |
| **Date delivered** | The day you delivered it | `10 Dec 2026` | Yes |
| **Client** | Who it was for | `Maria Santos` | **No. Team only.** |

Tip: type categories the same way every time. `wedding` and `Wedding` are treated as the same, and the first spelling used is kept.

### 4.2 Details

| Field | What to type | Shown on the site? |
|---|---|---|
| **What was included** | Up to 8 words separated by commas: `Photo, Film` | Yes |
| **Short story** | Optional. One paragraph (up to 600 characters) | Yes, only if you fill it |
| **Link to the full gallery** | The client's Google Sites gallery link. Leave empty to show "coming soon" | Yes (button) |

Links must be `https://`. Things like `javascript:` are refused for safety.

### 4.3 Photos (from Google Drive)

**Step 1. Make the photos shareable.** In Google Drive select the photos (or their folder), **Share > General access >
Anyone with the link > Viewer.** (If you skip this, the website cannot show them. The form will tell you with a
"Will not load" message on the picture.)

**Step 2. Copy the links.** In Drive, right-click a photo > **Share > Copy link**, then paste it into the box in the
next step. Repeat for each photo (or use folder import if your owner turned it on). Any of these work:

* the normal share link `https://drive.google.com/file/d/XXXX/view?usp=sharing`
* an "open" link `https://drive.google.com/open?id=XXXX`
* or just the ID `XXXX`

**Step 3. Paste them into "Add from Google Drive" and press Add photos.**
You can paste **many at once**: one per line, or separated by commas or spaces. The form picks the ID out of each
link for you and ignores doubles. Anything it cannot read is listed so you can fix it.

**Folder link?** If your owner switched on *folder import* (README-SETUP section 9), paste the **folder** link and every
picture inside is added. If it is not switched on, the form tells you.

**Step 4. Arrange them.**
* The **first photo is the thumbnail** (the album cover on the Catalog and the Home page).
* The **star** makes a photo the thumbnail. The **left / right** buttons move it. The **✕** (cross) removes it. You can also **drag and drop**.
* **Select many:** tick the **circle** in a photo's corner (hold **Shift** to tick a whole run). A bar appears with
  *Select all, Clear, Earlier, Later, To the start, To the end* and *Remove*. **Drag any ticked photo and the whole selection
  moves with it**: drop it on the left half of a photo to go before it, the right half to go after it. A photo you did not tick
  moves alone. (On a phone use the bar's buttons: touch screens cannot drag.)
* **Click a photo to enlarge it.** In the big view you can step through the photos (‹ ›, or the arrow keys), make a photo the
  thumbnail, or remove it.
* **Crop:** in the big view pick a shape: **Original** (no crop), **Square**, **Portrait 4:5**, **Portrait 2:3**, **Landscape 3:2**,
  **Wide 16:9**, or **Custom** (any shape). Drag the box to move it and drag its handles to resize (arrow keys nudge it, Shift + arrows resize it).
  **Apply crop**, or just move to the next photo / press **Done**, keeps it; **Esc** closes without applying. Then **Save** the project.
  The crop is **non-destructive**: your file in Drive is never changed. The website cuts the cropped part out when it shows the photo,
  everywhere (cards, the album, the full-screen viewer). A **Cropped** tag shows on cropped photos. Choose **Original** to undo.
* The small **Preview** card on the right shows roughly how the album will look.

> *"Why can't I just pick photos from inside Google Drive?"* Google's picker needs every teammate to sign in with Google
> and needs a separate Google "app approval". That adds a second login and extra code from Google into the admin.
> Pasting links is just as fast, works for everyone, and keeps the admin simple and safe.

### 4.4 Films (optional)

A project can carry **as many films as you like** (the admin allows up to 30 per project). If it has none, the project page looks exactly as it did before: no empty space.

* The film shows **first on the project page, right under the title**, almost full width. Click it and a full-screen player opens.
* With **more than one** film, a small switcher appears **inside the picture** (no extra buttons outside it): a pill with dots for
  up to 7 films, and a compact **← 02 / 09 →** counter beyond that.
* **It changes film by itself, every 5 seconds.** The **long pill is the timer**: it fills up from left to right, and when it is full the next
  film slides in, its pill takes over and fills again, and after the last film it goes round to the first. (With 8 or more films a thin line under
  the counter is the timer.) It **waits** while the mouse is over the picture, while someone is working the switcher with the keyboard, while the
  film player is open, and while the picture is off screen or the tab is in the background. Clicking a pill or an arrow picks a film and restarts
  its timer. For visitors who asked their device for **reduced motion** it never switches by itself.
  Change the time with `autoSeconds` under `films` in `site.js` (2 to 60 seconds, `0` = never).
* **On a phone** you can also **swipe the picture** left and right to change film (the picture follows your finger a little). Swiping up and down
  still scrolls the page, and a plain tap still opens the player.
  The player's "Now playing" list on the right then shows the project's other films. With only one film it shows the project's photos instead.
* **Where the film lives:** Google Drive, like the photos. Export it as **MP4 (H.264)**, upload it, share it as
  **"Anyone with the link: Viewer"**, then paste the link into the **Films** card. A preview picture appears so you know it is the right file.
  1080p and under about 150 MB plays smoothest. **YouTube and Vimeo links are not accepted** (this keeps the site private and fast).
* **Name (optional):** shown on the player. Empty = the project's name.
* **Thumbnail:** three choices. **Video frame** (the default: the picture Google Drive makes from the film), **Project photo**
  (click one of this project's photos), or **Other photo** (paste a Drive link of any picture). A small preview shows the result.
* **Show on Featured films:** on by default. Untick it to keep that film only on its project page.
* Each film is a row you can **open or close** (with many films only the first stays open). **↑ ↓** change the order (the first film
  shows under the title). **Remove** takes a film off the project (the file stays in Drive).

### 4.5 Where it shows

* **Status**
  * **Draft** = only the team sees it. Use while you are still adding photos.
  * **Published** = shows on the website after the next **Publish**.
  * **Archived** = hidden but kept. Bring it back anytime.
* **Recently delivered bar**: see section 5.
* **Highlight**: pins the project to the **top of the Catalog page** and gives it a "Highlights" tag on the bar.
  *(A separate "Highlights" section on the Home page is a design change we can add later. Right now Highlight = pinned first.)*
* **Tag text (optional)**: the small label on the Recent bar. Empty means "New album" (or "Highlights" for highlighted ones).

### 4.6 Save

* **Save** keeps your work. The project stays however you set its status.
* **Save & publish to site** sets it to Published, saves, and starts a website rebuild in one click.
* If you leave the page with unsaved changes, the admin asks first.
* If someone else edited the same project while you had it open, the save is refused with their name, so
  nobody silently erases anybody's work. Reload the project and redo your change.

---

## 4b. The Projects page: list, live preview and the ⋯ menu

On a wide screen the **Projects** page has two sides.

* **Left:** the list (search and the All / Published / Drafts / Archived tabs).
* **Right:** a **preview of the project you click**. It does **not** open the editor: clicking only selects. Press **Edit project**
  (top of the preview, or in the ⋯ menu) to change it.
  * **Gallery site** tab: loads the project's real **"Link to the full gallery"** website right inside the page, so you can look
    at the client's gallery without leaving. **Desktop / Tablet / Phone** change the width, **Reload** reloads it,
    **Open gallery ↗** opens it in a new tab. *If the preview stays blank or says "refused to connect", that gallery website does not allow
    being shown inside another page.* **Google Sites never allows it**, so for those projects the tab opens on **Snapshot** instead
    (below). A project with no gallery link says so and offers to add one.
  * **Live / Snapshot** (new): **Live** is the real website in a frame. **Snapshot** asks Google to open the website on its own computers and
    send back a **picture** of it: press **Take a snapshot**, wait 20 to 40 seconds. It is a screenshot (you cannot click inside it), kept only
    until you close the page; **Take a new one** refreshes it, and Desktop / Phone choose the screen size. It needs a one-time setup by an
    owner (README-SETUP, section 10); until then the tab explains that and offers **Open gallery ↗**. The gallery must be public.
  * **On a big monitor** (1500 px wide or more) the first project is opened for you, so the right side is never an empty box.
  * **Details** tab: cover, number of photos and films, what was included, who changed it last, the film list and the photo strip.
* **⋯ beside each project:** **Edit project**, **Open gallery site**, **Make / Remove highlight**, **Mark as published** or
  **Move back to drafts**, **Archive** (asks first) or **Restore to drafts**, and **Delete forever…** (owners only, asks first).
  These save straight away; press **Publish** afterwards to put them on the website. It works with the keyboard too
  (Tab to the ⋯, Enter, arrow keys, Esc).
* On a **phone or narrow window** there is no room for a preview, so a click opens the editor like before; the ⋯ menu still works.

> **How the gallery preview stays safe.** The admin page is locked so it can never show another website inside itself.
> The preview therefore runs in a tiny separate page, `/pv`, which holds no login, no data and no admin code. It only accepts
> an `https://` address that belongs to a **different** website, puts it in a sandboxed frame (it cannot navigate the admin away,
> cannot read the admin, sends no referrer), and can itself only be shown inside our own admin. Nothing from the gallery site can reach your account.

---

## 5. "Recently delivered": automatic, but you stay in control

The bar and the Home page's "Recently delivered" cards show **recent projects**. The rule:

1. Projects set to **Always** show first.
2. Then **Automatic** projects fill the remaining spots, **newest first**, but only if they were delivered within
   the last **60 days**.
3. Never more than **6** items.
4. **Never** = never on the bar. **Drafts and Archived** are never on the bar.

(60 days and 6 items are the defaults. An **owner** can change them in **Site settings**.)

| You want | Set "Recently delivered bar" to |
|---|---|
| New projects to appear and fade out by themselves | **Automatic** (default for every new project) |
| A great older project to stay up | **Always show on Recent** |
| A project in the Catalog but not on the bar | **Never show on Recent** |

In the project list, a blue **On Recent bar** tag tells you which projects will be on the bar after the next Publish.

**Fading out by itself:** because the website is rebuilt only on Publish, a project older than the window would stay
on the bar until the next rebuild. The optional **daily check** (README-SETUP section 8) rebuilds the site by itself
when the list changes. Without it, the bar simply updates the next time someone presses Publish.

If no project qualifies at all, the site shows the 5 newest projects instead of an empty bar.

---

## 6. Publishing

* The top right shows **Unpublished changes** (gold dot) when saved work is not live yet.
* Press **Publish changes**, confirm, and the website rebuilds. It is live in **about a minute**.
  You can keep working while it builds.
* Any teammate can publish. Everything published at that moment goes live, including other people's finished work,
  so tell the team before you press it if somebody is mid-edit (keep their project on **Draft** until it is ready).
* "Published 2 h ago by Vann" tells you who published last.
* If Publish shows an error, tell an owner. Common causes are in README-SETUP section 12.

---

## 7. Archive vs Delete

* **Archive**: hides it from the website, keeps everything, one click to **Restore as draft**. Use this by default.
* **Delete forever** (owners only): removes the record. The photos in Google Drive are **not** touched.

---

## 8. Team page (owners)

**Team** lists everyone with: role, "2-step on", and last sign-in.

* **Add a teammate**: name, email, role. A temporary password is shown **once**: copy it and send it privately.
* **Role**: change Editor/Owner (the person is signed out so the new permission applies cleanly).
* **Reset password**: signs them out everywhere and creates a new temporary password. (They sign in with it, enter their 2-step code, then choose a new password.)
* **Reset 2-step**: for a lost phone with no recovery codes. They set it up again next time they sign in.
* **Switch off**: they cannot sign in, but their history stays. Use this when someone leaves the team.
* **Remove**: deletes the account. Projects they added stay.
* You cannot remove, switch off or demote **yourself**, and the **last owner** can never be removed.

## 9. Activity

**Activity** shows who did what and when: sign-ins, wrong passwords, projects added/edited/published, team changes.
Red lines are things that look suspicious (wrong codes, blocked attempts, someone trying something their role does not
allow). **Check it now and then.** If you see sign-ins you do not recognize, tell an owner: they reset your password and
2-step, and you can press **My account > Sign out on all devices**. Entries are kept for about 13 months.

---

## 9b. Films and Brands (the two extra pages in the menu)

**Featured films** on the website (the Home strip after "Recently delivered", and the Films page) are filled **automatically**:
every film inside a project is on it, newest first, with the project's name under it. Nothing to do. To keep a project film
off it, untick *Show on Featured films* in that project, or use the switch on the **Films** page (below).

**How the Home strip moves:** with **fewer than 5** featured films it does **not** scroll by itself. It is a calm row you **slide**
(**drag** it with the mouse, swipe, or scroll; there are no arrow buttons). From **5 films** it rolls by itself like the "Recently delivered" bar.
**On a phone it always rolls**, even with 2 or 3 films. You can change these in `site.js` under `films`:
`rollFrom` (default 5) and `rollOnPhone` (default true).

**A visitor can always take over a rolling strip**, so a film they just missed can still be opened:
* **Point at it** with the mouse and it eases to a stop (the cursor stays quiet: no word is shown on it). Move away and it rolls on.
* **Drag it** with the mouse, **swipe it** with a finger, or use the trackpad / sideways wheel. It coasts to a stop and then **waits a moment**
  before rolling again, so the film you were reaching for can be tapped. Scrolling the page up and down still works over it.
* A rolling strip never ends: it simply goes round.
* **Keyboard:** Tab to a film and the strip stops and brings it into view; Enter opens it.
* A click that ends a drag never opens a film by accident.

**The big film at the top of the Films page.** The Films page opens with **one wide, cinematic film** (much larger than the rest, with its
title on it and a big play button). By default it is the **newest** film. On the **Films** menu page, the card **Big film at the top of the Films
page** lets you choose: **Automatic** (the newest) or **I choose** and pick any film that is on Featured films. It saves at once; press **Publish** to
apply it. If the film you picked is later switched off or deleted, the page quietly goes back to the newest one.

**Films (menu)** lists **every** film on the website in two sections:
* **From projects:** each film you put inside a project shows here **automatically** (name, which project, "film 2 of 5"), with a
  **switch** to put it on or take it off Featured films without opening the project. To change the file, name or thumbnail, open the project.
  A film of a draft or archived project is marked "not on the site yet".
* **Not part of a project:** films that belong to **no project**: a showreel, a brand video, behind the scenes.
* **Name**, **Small line** (shown instead of a project name, e.g. "Brand film · 2026"), **Film** link, **Thumbnail**
  (video frame or a Drive photo), **Date** (they are sorted newest first; empty = oldest), an optional **Link** (a "Visit" button
  on the player, https only) and **Status**: *Shown* or *Hidden* (draft).
* Editors can add, edit and hide films. Only **owners** can delete one.

**Brands (menu)** is the rolling logo strip above the footer. Add a brand with a **logo** (transparent PNG, wide and simple,
about 600 px across), a **name** (used as text when there is no logo) and an optional **link**.
The logo can come from **Google Drive** (paste the Drive link) **or from the web**: on any website right-click the logo, choose
**Copy image address**, and paste it into the logo box (an address that starts with `https://`). A preview shows it before you save.
*A web logo is loaded straight from that website, so if they take it down the logo disappears from your site. For a lasting logo use Drive.*
Addresses that start with `data:` or `blob:` (what some "copy image" options give) cannot be used; the box tells you.
The website shows every logo in one soft colour so they sit together. If a logo is dark and disappears on the dark theme,
open *A different logo for dark mode* and add a light version. Use the **left / right** buttons to set the order. The whole list is
saved at once; with no brands the strip stays hidden. Up to 40.

All of this follows the same rule as projects: **Save**, then **Publish**.

---

## 9c. Behind the Lens and Rental gear (two more pages in the menu)

(In the menu the second one is called **Rental gear**, to tell it apart from the Desk's rentals; the public page is still **Rental**.)

Both pages work the same way as the rest: **Save** (or **Save & publish to site**), and **Publish** when you are ready. Nothing is uploaded here.
**Every picture and icon is only a link**, so the database stays tiny. A link can be:

* a **Google Drive** share link (the file shared as "Anyone with the link: Viewer"), or
* **any picture on the web**: right-click it on the website and choose **Copy image address**, then paste the address (it starts with `https://`).
  It is loaded straight from that website, so if they remove it, it disappears from yours. For anything that must last, use Drive.

**Behind the Lens (menu).** One card per person. Cards start **closed** (a short summary) so the page stays short; press **Edit** to open one.
* **Name, nickname, role, camera tag, quote, About.**
* **Photos:** the **cut-out** (a PNG with a see-through background) and an optional **backdrop**, plus **Size / Tilt / Left-right / Up-down** to
  position the cut-out. A small preview shows roughly how it sits (a photo from the web is not drawn in the preview, but it shows on the real site).
* **Quick facts** (label and answer), **Skills** (separate with commas).
* **Software** and **Links** (Instagram, Portfolio…): each one has a single **Logo** box. **Leave it empty** and the icon is chosen for you
  (we match the name, like Photoshop or Instagram). To use a specific logo just **paste it**: a Google Drive link, a web address
  (right-click the logo on its website and choose **Copy image address**), or the **embed code** (`<img src="…">`), whichever you have. A small preview
  shows it. The **No icon** switch beside the box turns the icon off for that line. A pasted logo keeps its own colours.
* **Email / Phone** (a phone number also gives a Viber button), and **Hide this card on the website** (keeps everything, takes it off the page).
* The **up / down** buttons reorder the cards, **Remove** asks first. A **Group photo** under the cards is optional. Up to 12 cards.

**Rental (menu).** The list is on the left, the editor on the right (on a phone the two take turns).
* The list shows each item's photo, name, short line and labels, with two switches: **Booked** and **Show** (on the website). They save at once.
  The **up / down** buttons change the order inside a category. Search and the category menu narrow the list.
* **New item** or click an item: **Name, Category** (tap one of your categories, or type a new name and a new filter button appears), **Short line**, **Rate** (shown in the item
  window instead of "Rate on request"), **Description**, **Booked** with **Back on** (e.g. "Dec 30"), **Hide on the website**, a **Label** (owned, suggested…),
  **Photos** (up to 12; the first is the one on the list; **Paste several links** adds many at once), **What is included** (one per line),
  **Specs** (label and value), and **Pairs well with** (other items offered as add-ons).
* **Duplicate** makes a copy to edit. **Delete** is for **owners** only and asks first (it also removes the item from other items' pairings).
* **Add a category** (button at the top, or inside the card below): type a name, pick an icon if you like, press **Add category**. It is saved straight away and
  shows up as a chip when you add or edit an item. A category with no item yet is **not shown on the website** (it appears as soon as one item uses it);
  an empty one has a **Remove** button.
* **Categories and what shows on the page** (a folded card): the order of the filter buttons, an icon for each (or Automatic), **Rename** (its items move with it,
  or merge into another category by giving that name), and which **labels** show on the website.
* Up to 400 items.

**The first time.** Your existing crew (`team.js`) and gear (`gear.js`) are copied into the database **once**, by the first build after this update.
Until then both pages say *"Not copied into the admin yet"*: press **Publish** once and reload. After that the admin is the truth and those two files are no longer read.

---


## 9d. How the admin feels (round 5)

* **Icons.** Every arrow, cross and "open" mark in the admin is a small drawn icon (one thin, rounded style that takes the colour of its button), not a text
  character. They are drawn by `aic()` in `src/admin/01-core.js`; to add one, add its path to the `AIC` list there.
* **Motion.** One easing and a few durations everywhere (the `MOTION` block at the end of `src/admin/admin.css`, the code in `src/admin/12-motion.js`):
  pages rise in one after another; the gold marker in the side menu glides to the page you are on; the dark pill in a choice control (Thumbnail, Preview width,
  Top film…) slides to the one you pick; cards (films, crew) grow and shrink when they open and close; lists slide into their new order when you press up / down;
  rows ease in when added and shrink away when removed; windows, menus and toasts fade and rise; buttons lift on hover and press in on click.
  If a person's computer is set to **reduce motion**, all of it switches off by itself.
* The admin's strict page policy is unchanged: no inline scripts or styles, nothing loaded from other websites. Motion only changes classes and a few style
  values from the script file.

## 9e. The Desk: receipts, quotations, invoices and payments (owners fully, the team in a limited way)

The **Desk** is the business back office: it makes quotations, invoices, receipts and equipment checklists, records payments,
keeps an inventory, and shows the money overview. You open it from the **Website · Admin · Desk** switch at the top of the admin menu (address: `/desk`).

**Who can see it.** A fully signed-in **owner**, or an **editor whose Desk switch is on** (it is on by default for editors; an owner can turn it off per
person on the **Team** page with **Desk: on / off**, and it takes effect on their very next click). Everybody else (visitors, search engines, switched-off
editors, people who are signed out or have not typed their code yet) gets the same
plain "Not found" they would get for a page that does not exist. There is no login form on `/desk` and no link to it anywhere public.
The Desk's code is not part of the public website folder: the server sends it only after it has checked the sign-in.
A remembered device (section 3) walks in quietly, like everywhere else.

**What the team (editors) can and cannot do in the Desk.** This is enforced by the server, not just by hiding buttons.

| | Owner | Editor with Desk |
|---|:---:|:---:|
| Open the Desk, see documents, print, download a PDF | ✅ | ✅ |
| Create, edit, duplicate and convert documents; add the website's gear to them | ✅ | ✅ |
| Record payments | ✅ | ✅ |
| Overview: the "needs attention" tiles | ✅ | ✅ |
| Overview income charts and the report page, Records (exports, payments list, **Activity log**) | ✅ | ❌ |
| **Delete** a document | ✅ | ❌ |
| Settings, numbering, divisions, inventory (stock / rate / availability), logos | ✅ | ❌ |
| *Log past work*, *Back up data*, restore a backup, wipe | ✅ | ❌ |
| Who the page is "Working as" | any team member | **locked to their own account name** |

Good to know: the **"Working as" list fills itself** from the Team accounts that have the Desk (no typing); the Desk's own *Team* box in Settings is now only for
people **without** an account. Everything an editor does is stamped in the activity log with their own account name, whatever their browser claims.
An editor cannot reserve numbers in the settings, so if two people start the same "next number" at the same moment, the server gives the newer document the next
free number and the page tells them ("That number was already taken, so it is now …"). One honest limit: the income charts are only *hidden* for editors,
because the page needs all documents to show the list (editors can already see every document and its payments); what the server truly refuses is changing
or deleting anything beyond documents and payments, and reading the activity log.
If an editor opens the Desk before an owner ever has, it asks them to wait: an owner opens the Desk once to set it up.

**Jumping between the parts.** At the top of the admin menu and of the Desk menu sits a small switch, **Website · Admin · Desk**. A gold-edged pill glides to
whatever you point at (or tab to). Pressing one opens that part **in a new tab** (from v2.9), so what you are doing stays exactly as it is: you can keep a quotation
open in the Desk and look something up in the admin. The part you are already in does nothing when pressed. The same goes for **New quotation** and **Open the Desk** on
the admin's Home page and the **Desk** item in the admin menu. Editors without the Desk see only **Website · Admin**. These links exist only inside the two private pages;
the public website still has no link to either. (Pressing the same part twice opens a second tab. Two Desk tabs are safe: the Desk warns when another tab changed
the same document, but one Desk tab is calmer.)

**The logo on paper.** Every printed quotation, invoice, receipt and checklist, and the round seal on the back of the slip, carries **the website's logo** (the `logo` in `site.js`)
automatically, so a new website logo reaches the paper by itself. In *Settings* each division can instead use **its own picture** (a Drive link) or the **drawn mark** that
the Desk came with; the line under the buttons says which one is printing. If the logo cannot load, the paper shows the drawn mark (the preview) or leaves the space empty
(the print window) instead of a broken picture, and printing waits a moment for the logo before it opens the printer.
**Empty space around the logo file is cut away for you.** Many logo files have a wide see-through (or white) margin around the actual mark, which used to make the logo look tiny on paper.
Every logo printed by the Desk is now asked for with `?t=1` (`/m/<code>?w=800&t=1`): the server (`api/m.js`) takes the full-size file from Drive, trims the empty margin, and hands back
just the mark (a PNG that keeps its see-through, or a JPEG for a file saved on white). The paper then gives that mark a generous height (taller than the name beside it; a wide wordmark is allowed to be much wider than a square mark), and a bigger square on the seal at the back. You do not need to edit the logo file or re-upload anything. If a file cannot be trimmed (not a picture, or completely
empty) it is printed as it is. The website itself still uses the normal, untrimmed picture.

**What looks the same, what is new.** The Desk keeps every feature and animation of the original single file. Only the look follows the website:
the website's gold and dark colours and its fonts (Outfit for headings and buttons, Albert Sans for text). The **printed paper** (quotation, invoice,
receipt, checklist) keeps its own design and its Montserrat font on purpose. Fonts are served by the Desk itself, nothing is loaded from other websites.

**Your rental inventory is the website's gear.** In the **Rentals** workspace, *Inventory → Items* shows the gear you manage on the admin's **Rental gear** page (name, photo,
short line, what is included). Those four things are edited on the Rental gear page only (reload the Desk to see changes). In the Desk you add what only the
back office knows: **the rate you actually bill**, **units in stock** (stock is checked on invoices and receipts), and **available / not available**.
Add-ons and packages belong to the Desk. If an item's only photo is a web link (not Google Drive), the Desk shows a small placeholder instead, because it only shows
this site's own picture addresses. In *Settings* you can switch another workspace to use the website's gear instead (only one workspace can).

**Pictures** in the Desk (a logo, a package photo) are **Google Drive links**: *Add Drive link*, paste the link (shared as "Anyone with the link"). Nothing is uploaded.

**Saving.** There is no Save button. About two seconds after you stop typing, the Desk saves what changed. The small word under the menu says **Saved**,
**Saving…**, **Offline — will retry** or **Not saved**. If you close the tab straight away, the last change is still sent. If two devices change the same
document, the newer one wins and you are told. If the sign-in ends while the Desk is open, it shows a message and keeps what you typed until you sign in again.

**Backups.** *Back up data* downloads one file (settings, documents, activity). *Settings → Import backup* restores such a file, and it also accepts the backup
file of the old single-file Desk: your rental items are matched to the website's gear by name (stock and rate come along), and pictures that were uploaded as files
cannot come along (add them again as Drive links). Before anything is replaced, a copy of what is in the Desk now is downloaded automatically. Restoring wipes the Desk
first, so on a remembered device it asks for a fresh authenticator code.

**How little it asks of the free database.**

| What | Database work |
|---|---|
| Opening the Desk | 1 read of the settings, 1 of the documents, 1 of the gear list, plus 1 tiny read of the team's names (one request, no extra sign-in check) |
| Working | nothing at all while you type, move around or leave it open (it never asks "is there news?") |
| Saving | one request about 2 seconds after you stop; **only the documents that changed**; one small record per document (payments are inside it); a brand-new document also costs one quick look-up to make sure its number is free |
| Activity list | read only when you open *Records → Activity*; each line deletes itself after 180 days |
| Pictures and gear | never copied: the gear is read where it already lives, pictures are links |

Rough size: a document is about 1–3 KB, so 1,000 documents are only a few MB of the free 512 MB.

**Printing.** *Print* and *Download PDF* open a print window (`/desk/print`) with A4 or quarter-page A6 and fronts / backs; *Open report page* opens `/desk/report`.
Both are pages of the Desk, so they have the same protection. If your browser blocks pop-ups, allow them for the site.

## 9f. How the admin is laid out (Home, the grouped menu, one look)

This section only says **where things are**. Nothing was removed: every page, button and setting from the earlier sections is still there.

**Home is the landing page.** Signing in opens **Home** (the logo in the menu also goes there). It answers four questions, top to bottom:

* **Your website**: is the live site up to date? If there are saved edits that are not published yet it says so, with the **Publish changes** button and **View website**
  right there (the same button as the top bar). Once everything is live it says "Everything is live" and when it was last published, and by whom.
* **Needs your attention**: draft projects and films that are not on the website yet, and published projects that have no photos. Each row opens the right page.
* **Recently updated**: the last projects touched, with their status.
* **Latest activity**: the last few things the team did (names only, never e-mail addresses).

Beside it: **Getting started** (five steps: connect Google Drive, connect publishing, first project, rental gear, first publish; it disappears once all are done),
**Start something** (New project, New film, Add rental gear, and **New quotation**, which opens the Desk with the New document box already open),
**At a glance** (numbers that are shortcuts to their pages; owners also see Team) and the **Desk** card.

**The menu follows the work.** Home, then **Website** (Projects, Films, Brands, Behind the Lens, Rental gear: everything visitors see), then **Business**
(the Desk; only for people who have it), then **Studio** (Team, Activity, Site settings: how the team and the site are run; Team and Site settings are owners only).
**My account** (password, 2-step code, remembered devices) sits at the bottom of the menu next to Sign out. Two pages were renamed to say what they hold:
**Settings → Site settings** (it holds the "Recently delivered" rules) and **Rental → Rental gear** (so it is not mixed up with the Desk's rentals).

**The top bar says where you are** ("Website / Projects"), and on a project or film page the name of the thing you are editing. The Publish button and the
"Unpublished changes" note stay on the right of every page.

**One look.** The admin and the Desk now use the same two fonts (Outfit for headings, buttons and the menu; Albert Sans for text), served by the site itself
(nothing from other websites), and both menus have the same shape: the **Website · Admin · Desk** switch, then labelled groups. The Desk's menu groups are
**Work** (Overview, Documents) and **Manage** (Records, Inventory, Settings; owners only). The Desk Overview begins with **Start a document**: one button per
document type for each division, and a one-line reminder of how a job goes (quotation → invoice → payments → receipt, plus a checklist when gear goes out).

**Links straight into the Desk.** `/desk#new` opens the Desk with the New document box open; `/desk#documents`, `#overview`, `#records`, `#inventory` and `#settings`
open that page (an editor asking for an owner-only page lands on Documents). The `#` part is tidied away once the Desk has opened.

**Old addresses still work** (`/admin#/projects`, `/admin#/settings` and so on), so bookmarks and links already shared keep working.

**Under the hood.** Home reads the database with one call, `home.get` (`api/_lib/home-ops.js`): a few counts and short lists, for any signed-in person. It sends
no e-mail addresses, no IP addresses and no Drive IDs. The admin's strict page policy only gained `font-src 'self'` (so the two font files can load);
there is still no inline script or style and nothing from other websites. This pass changed how things are arranged, not what the system can do.

## 10. What is NOT in the admin yet

* **Site text, colours, sizes, the hero, the top-bar words:** still in `src/content/site.js` and `src/styles/01-tweaks.css` (see section 12).
* The **Behind the Lens** and **Rental gear** pages are in the admin now (section 9c). `team.js` and `gear.js` are only the **starting copy** and the fallback for a site with no database.

---

## 11. How the site is protected (plain language)

**Can someone just "inspect" the page and get into the admin?** No. Looking at the page only shows the empty screens
(the sign-in form and the admin's buttons). All **data** and all **actions** live on the server and answer **only** to a
signed-in person who passed the 2-step check. Pressing F12 shows no passwords, no database address, no keys.

Layers, from the outside in:

| Layer | What it stops |
|---|---|
| **Password (12+ chars, no easy ones) + 2-step code** | Someone who guesses or steals a password still cannot get in |
| **Stored safely**: passwords are scrambled with scrypt + a server-only secret; 2-step secrets are encrypted | A leaked database is not enough to sign in |
| **Lock after 5 wrong tries**, 5 wrong codes end the attempt, codes can't be reused | Guessing programs |
| **Same message for unknown email / wrong password**, same timing | Finding out who has an account |
| **Session cookie the page's code cannot read** (HttpOnly), only sent from our own site (SameSite=Strict), tied to your browser | Stealing a login through the page, or from another website |
| **Secret request token (CSRF) + same-site check + JSON only** | Another website tricking your browser into clicking things as you |
| **Strict page policy (CSP)**: only our own script, no inline script, nothing from other sites; cannot be put in a frame (the Desk allows style attributes for its paper layout, still no inline script) | Injected or pasted scripts, clickjacking |
| **The gallery preview lives in its own sandboxed page** (`/pv`), never inside the admin | A hostile gallery site cannot touch the admin, and the admin's own policy stays "no other websites" |
| **Pages are built with plain text only**: whatever you type, even `<script>`, is shown as text, never run | Someone typing code into a project title |
| **Every value is checked on the server** (right type, length, link must be https, Drive IDs cleaned); database queries only get checked plain values | Database injection |
| **Roles checked on the server**, last owner protected | A hand-made request pretending to be an owner |
| **Auto sign-out** (2 h idle, 12 h max), one-time recovery codes | Forgotten open laptops, lost phones |
| **Remembered devices** are optional, expire, rotate their secret at every use, only ever store a hash, can be forgotten, and still need a fresh code for managing people | A stolen laptop or a copied cookie |
| **The Desk (`/desk`) is for owners and switched-on editors only, and invisible to everyone else**: the code is sent only after the sign-in is checked, everything else answers "Not found"; editors get a limited Desk (the server refuses delete / settings / inventory / activity log / backup / wipe, and stamps their name on their activity); its data goes through the same locked door and checks as the admin; every field is rebuilt on the server from a fixed list; pictures can only be this site's own picture addresses | A visitor finding the back office, a hand-made request filling the database with junk |
| **Activity log of everything** | Knowing what happened |
| **Publishing only calls Vercel's address**, rebuild only reads published projects | Tricking the server into calling somewhere else |
| **Build stops** if the database cannot be read | An outage or error never wipes the live site |

**What you must do:** use a password manager, never reuse the password, keep the phone with the authenticator safe,
keep the recovery codes somewhere safe, never share logins, switch off people who leave, and keep the GitHub repo **private**.

**Honest limits:** no site is "unhackable". These measures protect against the realistic attacks (guessing, stolen
passwords, leaked database, injected code, other websites, curious visitors). Anyone who gets **your Vercel, GitHub or
Atlas account** can do more than the admin can, so those accounts need strong passwords and 2-step too.
Photos that are shared as "Anyone with the link" can be opened by anyone who has the link, by design. The `/admin` address
is public (the sign-in page has to be), it is just useless without credentials.

---

## 12. Changing things that are not in the admin

Open the file, edit, commit, push. Vercel rebuilds by itself.

* **Names, socials, email, phone, hero photo, fonts, camera feel:** `src/content/site.js`
* **Rental items and Behind the Lens:** use the admin (section 9c). `src/content/gear.js` and `team.js` are only the starting copy, read once by the first build.
* **Sizes, weights, colours, roundness, brightness:** `src/styles/01-tweaks.css`. Every line says what it does.
* **The little bell at the left of the top scrolling bar:** `ticker.icon` in `site.js` (`"bell"`; `""` shows the word instead). The words are `ticker.label`.
* **The little mark before "Latest" / "Cam A":** `marker` in `site.js` (`"none"` default, or `"line"`, `"plus"`, `"slash"`, `"bracket"`).
* **Hero slideshow photos:** `slideshowPhotos` in `site.js`.
* **How long each film stays on a project page before the next one slides in:** `autoSeconds` under `films` in `site.js` (default 5, `0` = off).
* **How much a visitor can type in "Details" / "Notes" of the inquiry form:** `notesMax` under `inquiry` in `site.js` (default 600, at most 900).
  A live counter shows under the box. The server (`api/inquiry.js`) refuses anything over 1000 characters for that field, so the limit cannot be skipped.
* **Arrows and the play button:** the icons live in one list near the top of `src/engine/01-core.js` (`prev`, `next`, `upright`, `down`, `play`).
  Change a shape there and it changes everywhere.
* **Featured films strip and Brands strip, look and speed:** `films` and `brands` in `site.js` (roll speed, how many films on Home, `rollFrom` = from how many films it rolls instead of sliding, `rollOnPhone`, mono or full-colour logos, which pages show the logo strip).
  The films and brands themselves live in the admin. The lists in `projects.js` (`FILMS`) and `site.js` (`brands.items`) are only the
  fallback for a site **without** a database; once the database is on, the admin's lists win and those two are ignored.
* **Projects:** do **not** edit `src/content/projects.js` once the database is on. It is only used as the starting import
  and as a fallback when no database is connected. Use the admin.

For Drive IDs in those files the same rule applies as before: the build scrambles them, visitors only see `/m/m~...` codes.

---

## 13. What the public site hides, and what it honestly does not

**Hidden:** your Google Form link and question IDs; Drive file IDs of **pictures** (scrambled into `/m/m~...` codes only the
server can open; film IDs are scrambled too, see the note below); readable source code (one minified file, no source maps); the database, the admin secrets, the client names.

**Check it yourself (2 minutes):** open the live site, press **F12**, then **Ctrl+Shift+F**, search `mongodb`, `entry.`,
`docs.google.com/forms`, and a Drive ID. **No results.** In **Network > Img**, every picture is `/m/m~...`.

**Not hidden (cannot be, for any website):** code the browser runs can be read by a determined expert (that is why
there are no keys in it); **films**: the Drive file ID is not in the page, but the browser has to receive it at the moment someone presses play, so a determined person can find it (that is why films must be "Anyone with the link"; nothing private belongs there); public contact details and **client gallery links** are public on
purpose; anyone can save a picture they can see.

---

## 14. Quick fixes

| Problem | Try this |
|---|---|
| "Will not load" on a photo in the form | In Drive set sharing to **Anyone with the link: Viewer**. |
| I saved but the site did not change | You have not pressed **Publish** (or it is still building, give it a minute and refresh). |
| It is Published but not on the Recent bar | It is older than the window, or set to **Never**, or the bar is full of newer/Always ones. Set it to **Always**. |
| "Someone changed this project while you were editing" | Reload the project and redo your change. |
| "Session ended, please sign in again" | You were idle for 2 hours, or your password was changed. Sign in again. |
| "Too many attempts" | Wait 15 minutes. |
| Pictures do not show on the public site | Same Drive sharing rule. Also check `MEDIA_SECRET` exists in Vercel. |
| The public site looks like an empty frame (no logo, no hero photo, empty "Latest" bar, frozen `00:00:00:00`) | The page loaded but its script did not start. Since v2.8.1 the site first reloads itself once, then shows **"This page did not finish loading"** with the reason in small print (take a screenshot of it). Usual causes: an ad blocker / VPN / extension (try a private window), or an old page kept by the browser (**Ctrl+Shift+R**). If it shows in every browser and on phones too, open **F12 → Console** and send the red line. |

---

## 15. Words you will see

* **Vercel**: hosts the website and the small server functions.
* **MongoDB Atlas**: the online database that stores the projects, accounts and activity log.
* **Environment variable**: a private setting stored in Vercel, not in the code.
* **Build / rebuild**: Vercel making the finished website from the code + the projects in the database.
* **Deploy Hook**: a private address that tells Vercel "rebuild now". The Publish button uses it.
* **2-step check (2FA / TOTP)**: the 6-digit code from your authenticator app.
* **Recovery code**: a one-time code for when your phone is gone.
* **Session**: your signed-in period.
* **CSRF / CSP / XSS**: names for attacks the admin defends against (see section 11).
