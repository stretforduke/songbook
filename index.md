---
layout: default
title: Songs
---
<img class="logo" src="{{ '/assets/brand/logo.png' | relative_url }}" alt="Stretford Uke" width="220" height="220">
<h1>Songs</h1>
<p class="download"><a href="{{ '/downloads/stretford-uke-songbook.pdf' | relative_url }}" download>Download the songbook (PDF)</a></p>
<div class="controls">
  <input id="q" type="search" placeholder="Song number, title or artist…" aria-label="Search songs" autofocus>
  <div class="chips" role="group" aria-label="Difficulty">
    <button data-d="all" class="on">All</button><button data-d="easy">Easy</button><button data-d="medium">Medium</button><button data-d="hard">Hard</button>
  </div>
</div>
{% assign sorted = site.songs | sort: "number" %}
<ul class="song-list" id="list">
{% for s in sorted %}
  <li data-n="{{ s.number }}" data-text="{{ s.title | downcase }} {{ s.artist | downcase }}" data-d="{{ s.difficulty | downcase }}">
    <a href="{{ s.url | relative_url }}"><span class="num">{{ s.number }}</span> <strong>{{ s.title }}</strong> <span class="artist">{{ s.artist }}</span></a>
    <span class="badge {{ s.difficulty | downcase }}">{{ s.difficulty }}</span>
  </li>
{% endfor %}
</ul>
<p id="none" hidden>No songs match.</p>
<script src="{{ '/assets/js/search.js' | relative_url }}"></script>
