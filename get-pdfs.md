---
layout: default
title: Downloads
permalink: /downloads/
---
# Downloads

Printable songbooks as A4 PDFs, with the same song numbers as the website. Each one is dated when it was last published.

<table class="key">
{% for b in site.data.books %}{% assign pdf = site.data.pdf.books[b.id] %}{% if pdf %}
  <tr><th>{{ b.name }}</th><td>{{ pdf.edition }}</td><td><a href="{{ pdf.landscape }}" download>Landscape</a></td><td><a href="{{ pdf.portrait }}" download>Portrait</a></td></tr>
{% endif %}{% endfor %}
</table>
