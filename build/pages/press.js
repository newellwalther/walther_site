(function () {
    var SECTIONS = [
      { key: 'press',       label: 'Press',        note: 'newspapers & republications' },
      { key: 'publication', label: 'Publications', note: 'comics & print' },
      { key: 'exhibition',  label: 'Exhibitions',  note: 'records, booklets & catalogs' },
      { key: 'profile',     label: 'Profiles',     note: 'institutional biographies' }
    ];
    var LANG = { vi: 'Tiếng Việt', en: 'English', fr: 'Français' };
    var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    function fmt(d) {
      if (!d) return '';
      var p = d.split('-');
      if (p.length === 1) return p[0];
      if (p.length === 2) return MONTHS[+p[1] - 1] + ' ' + p[0];
      return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0];
    }
    function dateText(e) {
      if (e.dateLabel) return e.dateLabel;
      return e.dateEnd ? fmt(e.date) + ' –<br>' + fmt(e.dateEnd) : fmt(e.date);
    }
    function esc(s) {
      return String(s || '').replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    }
    function clip(e, i) {
      var cls = ['clip'];
      if (e.feature) cls.push('feature');
      else if (e.kind === 'republication') cls.push('reprint');
      else if (i % 3 === 1) cls.push('tilt-l');
      else if (i % 3 === 2) cls.push('tilt-r');

      var note = '';
      if (e.kind === 'republication') note = 'Republication' + (e.republicationOf ? ' · after ' + esc(e.republicationOf) : '');
      if (e.status === 'listed') note = (note ? note + ' · ' : '') + 'link not checked';
      if (e.author) note = (note ? note + ' · ' : '') + 'by ' + esc(e.author);

      var lang = e.lang || e.language;
      return '<a class="' + cls.join(' ') + '" href="' + esc(e.url) + '" target="_blank" rel="noopener"' +
        ' lang="' + esc(lang) + '">' +
        '<div class="clip-date">' + dateText(e) + '</div>' +
        '<div class="clip-body">' +
          '<div class="clip-pub">' + esc(e.publication) +
            (lang !== 'en' ? '<span class="lang">' + (LANG[lang] || lang) + '</span>' : '') + '</div>' +
          '<h3 class="clip-title">' + esc(e.title) + '</h3>' +
          (e.translation ? '<div class="clip-translation" lang="en">' + esc(e.translation) + '</div>' : '') +
          '<p class="clip-desc" lang="en">' + esc(e.description) + '</p>' +
          (note ? '<div class="clip-note" lang="en">' + note + '</div>' : '') +
        '</div></a>';
    }

    // newest first; republications follow the original they copy
    function order(list) {
      var originals = list.filter(function (e) { return e.kind !== 'republication'; })
        .sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      var reprints = list.filter(function (e) { return e.kind === 'republication'; });
      var out = [];
      originals.forEach(function (o) {
        out.push(o);
        reprints.filter(function (r) { return r.republicationOf === o.publication; })
          .forEach(function (r) { out.push(r); r._placed = true; });
      });
      reprints.forEach(function (r) { if (!r._placed) out.push(r); });
      return out;
    }

    fetch('press-data.json').then(function (r) { return r.json(); }).then(function (data) {
      var all = data.entries || [];
      var html = '';
      SECTIONS.forEach(function (s) {
        var items = order(all.filter(function (e) { return e.category === s.key && e.status !== 'unverified'; }));
        if (!items.length) return;
        html += '<section class="press-section"><h2>' + s.label + '<small>' + s.note + '</small></h2>' +
          items.map(clip).join('') + '</section>';
      });
      var open = all.filter(function (e) { return e.status === 'unverified'; });
      if (open.length) {
        html += '<section class="research"><h2>Still Being Traced</h2>' +
          '<p class="lede">Reported or remembered, not yet confirmed.</p><ul>' +
          open.map(function (e) {
            return '<li><a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.publication) +
              '</a>, ' + esc(fmt(e.date)) + '. ' + esc(e.description) + '</li>';
          }).join('') + '</ul></section>';
      }
      document.getElementById('press-archive').innerHTML = html;
    }).catch(function () {
      document.getElementById('press-archive').innerHTML =
        '<p>The archive could not load. The full list is in <a href="press-data.json">press-data.json</a>.</p>';
    });
  })();
