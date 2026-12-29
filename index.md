---
layout: default
title: Songs
---
<img class="logo" src="{{ '/assets/brand/logo.png' | relative_url }}" alt="Stretford Uke" width="220" height="220">
<h1>Songs</h1>
<p><a href="{{ '/live/' | relative_url }}">Join the jam</a>: follow along on your own screen.</p>
<p class="download">Download the songbook, {{ site.data.pdf.edition }} (PDF):
  <a href="{{ site.data.pdf.landscape }}" download>landscape</a> ·
  <a href="{{ site.data.pdf.portrait }}" download>portrait</a></p>
<div class="controls">
  <input id="q" type="search" placeholder="Song number, title or artist…" aria-label="Search songs" autofocus>
  <div class="chips" id="books" role="group" aria-label="Songbook">
    {% for b in site.data.books %}<button data-b="{{ b.id }}"{% if forloop.first %} class="on"{% endif %}>{{ b.name }}</button>{% endfor %}<button data-b="all">All</button>
  </div>
  <div class="chips" id="levels" role="group" aria-label="Difficulty">
    <button data-d="all" class="on">All levels</button><button data-d="easy">Easy</button><button data-d="medium">Medium</button><button data-d="hard">Hard</button>
  </div>
</div>
<ul class="song-list" id="list">
{% for s in site.data.ordered %}
  <li data-n="{{ s.number }}" data-b="{{ s.books | join: ' ' }}" data-text="{{ s.title | downcase | escape }} {{ s.artist | downcase | escape }}" data-d="{{ s.difficulty | downcase }}">
    <a href="{{ s.url | relative_url }}"><span class="num">{{ s.number }}</span> <strong>{{ s.title }}</strong> <span class="artist">{{ s.artist }}</span></a>
    <span class="badge {{ s.difficulty | downcase }}">{{ s.difficulty }}</span>
  </li>
{% endfor %}
</ul>
<p id="none" hidden>No songs match.</p>
<script src="{{ '/assets/js/search.js' | relative_url }}"></script>
