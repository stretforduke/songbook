---
layout: default
title: Chords
permalink: /chords/
---
<h1>Chord reference</h1>
<p>Standard GCEA ukulele tuning. Every chord used in the songbook appears here.</p>
<div class="chord-grid">
{% assign all = "" | split: "" %}{% for s in site.songs %}{% for c in site.data.songchords[s.slug] %}{% assign all = all | push: c %}{% endfor %}{% endfor %}
{% assign all = all | uniq | sort %}
{% for c in all %}{% if c contains "~" %}{% continue %}{% endif %}{% assign f = c | replace: "#", "sharp" | replace: "*", "star" | replace: "+", "plus" %}<img src="{{ '/assets/chords/' | append: f | append: '.svg' | relative_url }}" alt="{{ c | split: "~" | first }}" width="80" height="115">{% endfor %}
</div>
