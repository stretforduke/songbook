# Stretford Uke Songbook (web)

Jekyll site for the Stretford Uke songbook, made for GitHub Pages. It has all 367 songs from version 3.4 of the book.

## Using the songbook
- Every song has a number. Type it in the search box, or in the **No.** box on any song.
- On a tablet each song is sized to fit the screen, in two columns in landscape. Phones scroll, as do a few very long songs.
- The **Instructions** page explains the chord markings.
- The home page has PDFs of the whole book, A4 landscape and portrait, with the same song numbers.

## Run locally
    bundle install
    bundle exec jekyll serve      # http://localhost:4000

## Publish on GitHub Pages
Settings → Pages → Deploy from a branch → `main` / `(root)`.
For a project site (https://USER.github.io/REPO/) set `baseurl: "/REPO"` in `_config.yml`.

## Layout
- `_songs/`: one markdown file per song
- `_layouts/`, `_includes/`, `assets/`: page design, scripts, chord boxes and branding

## Updating the songs
The song pages and chord boxes are generated from the landscape Word songbook by a converter script (`tools/convert.py`), which is kept locally and is not part of this repository. Changes made by hand in `_songs/` are lost the next time it is run.

## Updating the PDF
The PDFs are kept in [GitHub Releases](https://github.com/stretforduke/songbook/releases), not in the repository. After changing songs, rebuild both (needs Google Chrome). The date in the file names and on the cover is today's unless you give one, for example `2027-01-09`:

    python3 tools/make_pdf.py

Then run the `gh release create` command it prints, and commit and push `_data/pdf.yml`. To fix a mistake on the same day, rebuild and run `gh release upload DATE downloads/*DATE*.pdf --clobber`.
