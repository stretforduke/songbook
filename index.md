---
layout: default
title: Songs
---
<h1 class="sr-only">Songs</h1>
<a class="jam-banner" href="{{ '/live/' | relative_url }}">
  <span class="text"><strong>Join the jam</strong><span>Follow the leader on your own screen</span></span>
  <span class="go" aria-hidden="true">›</span>
</a>
<a class="lead-link" id="lead-link" href="{{ '/lead/' | relative_url }}" hidden>
  <strong>Lead the jam</strong><span aria-hidden="true">›</span>
</a>
<div class="finder">
  <input id="q" type="search" placeholder="Song number, title or artist…" aria-label="Search songs" autofocus>
  <div class="filters">
    <select id="books" aria-label="Songbook">
      {% for b in site.data.books %}<option value="{{ b.id }}">{{ b.name }} songbook</option>{% endfor %}<option value="all">All songbooks</option>
    </select>
    <select id="levels" aria-label="Difficulty">
      <option value="all">All levels</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
    </select>
  </div>
</div>
<div class="sortbar">
  <select id="sort" aria-label="Sort the songs">
    <option value="title">Sort: A to Z</option><option value="number">Sort: Number</option><option value="newest">Sort: Newest</option>
  </select>
</div>
<ul class="song-list" id="list">
{% for s in site.data.ordered %}
  <li data-n="{{ s.number }}" data-b="{{ s.books | join: ' ' }}" data-text="{{ s.title | downcase | escape }} {{ s.artist | downcase | escape }}" data-d="{{ s.difficulty | downcase }}" data-added="{{ s.added | date: '%Y-%m-%d' }}">
    <a href="{{ s.url | relative_url }}"><span class="num">{{ s.number }}</span> <strong>{{ s.title }}</strong> <span class="artist">{{ s.artist }}</span></a>
    <span class="badge {{ s.difficulty | downcase }}">{{ s.difficulty }}</span>
  </li>
{% endfor %}
</ul>
<div id="none" hidden>
  <p>No songs match.</p>
  <a class="req-link" id="req-link" href="{{ '/request/' | relative_url }}">Request this song ›</a>
</div>
<script src="{{ '/assets/js/search.js' | relative_url }}"></script>
