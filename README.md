# Stretford Uke Songbook (web)

Jekyll site for the Stretford Uke songbook, made for GitHub Pages. It has all 367 songs from version 3.4 of the book.

## Using the songbook
- Every song has a number. Type it in the search box, or in the **No.** box on any song.
- On a tablet each song is sized to fit the screen, in two columns in landscape. Phones scroll, as do a few very long songs.
- The **Instructions** page explains the chord markings.
- The Downloads page has a PDF of each songbook, A4 landscape and portrait, with the same song numbers.

## Editing
Songs are edited here on GitHub. See [EDITING.md](EDITING.md), which also explains how to publish new PDFs.

## Leading a jam
- Players open [`/live/`](https://stretforduke.github.io/songbook/live/) (the QR code is on the leader page) and their screens follow the leader.
- Once a leader has signed in on a device, the song list shows a **Lead the jam** link there.
- Leaders open [`/lead/`](https://stretforduke.github.io/songbook/lead/), sign in with Google and pick a song, or tap **Random** for a suggestion (it avoids songs played in the last 12 hours).
- Players can use old iPads: the player pages avoid anything newer than iOS 9. Leading needs iPadOS 13.4 or later.
- On phones the song controls are behind **⋯**. For full screen, use **Share → Add to Home Screen**.
- On iPads and computers, the columns button switches your own screen between one and two columns.
- **− Key +** on a song page changes its key on that screen. In a jam, the leader's **Key** buttons change it for everyone.
- A song is logged as played once it has been up for a minute with a leader page open. Order the leader's list by **Most played** or **Least played**.
- The current song is held in a Firebase Realtime Database (project `stretford-uke-songbook`). Who can lead is set by the email addresses in its **Rules** tab, not in this repository; `tools/database.rules.json` is a copy of the rules without them. The play log is under `plays`, where entries can be deleted.

## Publishing from the leader screens

The Publish buttons on `/gigs/` start the GitHub actions with a fine-grained token: this repository only, permission **Actions: read and write**. Paste it into the Firebase console as `secrets/github` (never into a file here); the rules let only leaders read it. Renew it there when it expires.

## Gig songbooks

1. Sign in on `/gigs/` (linked from the leader page), give the gig a name and date, add the songs in playing order under headings such as "Set 1" and "Encore", and press Save.
2. Press **Publish** on the same screen. It saves, then runs the **Publish gig songbooks** action, which builds every upcoming gig that is new or has changed, and lists it under Gigs on the Downloads page until the end of the gig date.

To update a book, change the list, save and run the action again. Saved set lists can be read by anyone, and the names and dates are published, so keep private bookings vague. The database needs the `gigs` rules from `tools/database.rules.json`.

To try the build on your own computer: `python3 tools/make_pdf.py gigs` (it does not publish).

## Requests and reports
- Anyone can ask for a song (**Request** in the top menu, or after a search finds nothing) or report a problem in one (**?** on a song page, or **⋯** on a phone, then tap the lines that are wrong).
- Leaders read them at `/inbox/` (linked from the leader page) and mark them **Done**. They are kept under `feedback` in the database: anyone can add one, only leaders can read or change them. The database rules must include `feedback`.

## How publishing works
- Every change to `main` rebuilds the website (`.github/workflows/site.yml`). Pages is set to deploy from GitHub Actions.
- **Actions → Publish songbook PDFs → Run workflow** rebuilds the PDFs of the songbooks that changed (or one, or all), publishes them as a [release](https://github.com/stretforduke/songbook/releases) and updates the Downloads page (`.github/workflows/pdf.yml`).

## Run locally
    git pull
    bundle install
    python3 tools/build_chords.py     # checks the songs and draws the chord boxes
    bundle exec jekyll serve          # http://localhost:4000/songbook/

## Layout
- `_songs/`: one markdown file per song (the master copy), named `number-title-artist.md`
- `_data/books.yml`: the songbooks. Each one gets its own PDFs.
- `_plugins/songs.rb`: alphabetical order, web addresses without the number, previous/next
- `_data/chords.yml`: chord fingerings
- `_layouts/`, `_includes/`, `assets/`: page design, scripts and branding
