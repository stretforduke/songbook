# Editing the songbook

You only need a web browser and a GitHub account that has been given access to this repository. The song files here are the master copy.

## Correct a song
1. Open the [`_songs`](_songs) folder and click the song.
2. Click the pencil icon (**Edit this file**).
3. Make your change, then click **Commit changes** (twice).

The website updates in a few minutes.

## Add a song
1. Open the [`_songs`](_songs) folder, then **Add file** → **Create new file**.
2. Name it with the song number, then the song and artist, in small letters with hyphens, ending `.md`, for example `448-wonderwall-oasis.md`.
3. Copy this in and change it:

```
---
number: 448
title: "Song Title"
artist: "Artist Name"
difficulty: Easy
books: [main]
added: 2026-12-30
---
<span class="label">Intro:</span> **(C)** **(G)**

**(C)** First line of the **(G)** first verse
Second line of the **(F/)** first **(C/)** verse

<div class="chorus" markdown="1">
<span class="label">Chorus:</span>
**(F)** This is in a **(G)** box
</div>

**(<u>C</u>)**
```

- **number** must not be used by another song, and must match the start of the file name. The files are listed in number order, so take the next one after the last. Never renumber existing songs.
- **books** says which songbooks the song is in: `main`, `christmas`, `halloween`, `madchester`, `movie`. List more than one like this: `books: [main, movie]`.
- Songs are shown in alphabetical order on the website, whatever their number.
- **added** is the date you add the song, written year-month-day. Don't change it when you correct a song later.
- **difficulty** is `Easy`, `Medium` or `Hard`.

## Writing the words and chords
| To get | Type |
|---|---|
| A chord | `**(C)**` |
| 2 beats | `**(C/)**` |
| 3 beats | `**(C//)**` |
| Single strum (underlined) | `**(<u>C</u>)**` |
| Grey crossed-out words (not sung, as in an instrumental) | `<span class="struck">words</span>` |
| A heading such as Intro or Chorus | `<span class="label">Intro:</span>` |
| A new verse | Leave an empty line |
| A box round the chorus | The `<div …>` and `</div>` lines shown above |

Don't start a line with `-`, `#` or `*` on its own, or with spaces.

Chord boxes are drawn for you, in every key. If you use a chord the songbook has never had, add its fingering to [`_data/chords.yml`](_data/chords.yml).

## Publish new PDFs
The PDFs don't change every time you edit. When you're ready:

1. Open the **Actions** tab.
2. Click **Publish songbook PDFs** on the left.
3. Click **Run workflow**. Leave the list on **changed** to rebuild only the songbooks you have altered, or pick **all** or one songbook.
4. Click the green **Run workflow** button.

After a few minutes the Downloads page links to the new PDFs, dated today. Songbooks that weren't rebuilt keep their old date. Running it again on the same day replaces that day's files.

Don't delete old releases: a songbook that hasn't changed still links to one.

## If something goes wrong
A red cross on the **Actions** tab means nothing new was published, and the website still shows the last good version. Click the failed run to see which file and what to fix, such as two songs with the same number.
