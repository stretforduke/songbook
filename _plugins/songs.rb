require 'date'

# Song files are named "012-title-artist.md". This keeps the number out of the web address,
# puts the songs in alphabetical order and works out each song's previous and next.
module Songbook
  # alphabetical by title, ignoring "The", capitals and punctuation
  def self.sort_key(title)
    title.unicode_normalize(:nfkd).gsub(/[^\x00-\x7f]/, '').downcase.gsub('&', ' and ')
         .gsub(/[^a-z0-9 ]/, '').squeeze(' ').strip.sub(/\Athe /, '')
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  songs = site.collections['songs'].docs
  since = Date.today << 3   # the printed books mark songs added in the last three months, as the website does
  songs.each do |song|
    song.data['is_new'] = !song.data['added'].nil? && song.data['added'].to_s[0, 10] >= since.iso8601
    song.data['key'] = song.basename_without_ext.sub(/\A\d+-/, '')
    song.data['permalink'] = "/songs/#{song.data['key']}/"
  end
  ordered = songs.sort_by do |s|
    [Songbook.sort_key(s.data['title'].to_s), s.data['artist'].to_s.downcase, s.data['number'].to_i]
  end
  site.data['ordered'] = ordered

  # the arrows on a song page stay within the first songbook the song belongs to
  lists = Hash.new { |h, book| h[book] = ordered.select { |s| Array(s.data['books']).include?(book) } }
  ordered.each do |song|
    list = lists[Array(song.data['books']).first]
    i = list.index(song)
    { 'prev_song' => (i.positive? ? list[i - 1] : nil), 'next_song' => list[i + 1] }.each do |name, other|
      song.data[name] = other && { 'key' => other.data['key'], 'title' => other.data['title'] }
    end
  end
end

# A printable page for every songbook, landscape and portrait. tools/make_pdf.py turns them into PDFs.
module Songbook
  class PrintPages < Jekyll::Generator
    def generate(site)
      site.data['books'].each do |book|
        %w[landscape portrait].each do |orientation|
          page = Jekyll::PageWithoutAFile.new(site, site.source, "print/#{book['id']}-#{orientation}", 'index.html')
          page.data.merge!('layout' => 'print', 'title' => "Printable #{book['name']} songbook (#{orientation})",
                           'orientation' => orientation, 'book' => book['id'], 'book_name' => book['name'])
          site.pages << page
        end
      end
    end
  end
end
