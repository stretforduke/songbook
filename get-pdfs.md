---
layout: default
title: Downloads
permalink: /downloads/
---
# Downloads

Printable songbooks as A4 PDFs, with the same song numbers as the website. Edition of {{ site.data.pdf.edition }}.

<table class="key">
{% for b in site.data.books %}{% assign pdf = site.data.pdf.books[b.id] %}{% if pdf %}
  <tr><th>{{ b.name }}</th><td><a href="{{ pdf.landscape }}" download>Landscape</a></td><td><a href="{{ pdf.portrait }}" download>Portrait</a></td></tr>
{% endif %}{% endfor %}
</table>
