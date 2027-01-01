---
layout: default
title: Downloads
permalink: /downloads/
---
# Downloads

Printable songbooks as A4 PDFs, with the same song numbers as the website. Each one is dated when it was last published.

{% assign today = site.time | date: "%Y-%m-%d" %}
<div id="gigs" hidden>
<h2>Gigs</h2>
<table class="key">
{% for g in site.data.gigpdf.gigs %}{% if g.date >= today %}
  <tr data-date="{{ g.date }}"><th>{{ g.name | escape }}</th><td>{{ g.date | date: "%-d %B %Y" }}</td><td><a href="{{ g.landscape }}" download>Landscape</a></td><td><a href="{{ g.portrait }}" download>Portrait</a></td></tr>
{% endif %}{% endfor %}
</table>
<h2>Songbooks</h2>
</div>

<table class="key">
{% for b in site.data.books %}{% assign pdf = site.data.pdf.books[b.id] %}{% if pdf %}
  <tr><th>{{ b.name }}</th><td>{{ pdf.edition }}</td><td><a href="{{ pdf.landscape }}" download>Landscape</a></td><td><a href="{{ pdf.portrait }}" download>Portrait</a></td></tr>
{% endif %}{% endfor %}
</table>

<script>
// a gig stays listed until the end of its day
(function(){
  var box=document.getElementById('gigs'),rows=box.querySelectorAll('tr[data-date]'),now=new Date(),i,left=0;
  var today=now.getFullYear()+'-'+('0'+(now.getMonth()+1)).slice(-2)+'-'+('0'+now.getDate()).slice(-2);
  for(i=0;i<rows.length;i++){
    if(rows[i].getAttribute('data-date')<today)rows[i].parentNode.removeChild(rows[i]);else left++;
  }
  if(left)box.removeAttribute('hidden');
})();
</script>
