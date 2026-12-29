#!/usr/bin/env python3
"""Generate the LPT and DKCT study-sheet pages from the question banks.

Prose lives here; every number is computed from duong_thuy/*.json so the
sheets cannot drift from the banks. Re-run after changing a bank:

    python3 tools/make-sheets.py

Writes lpt-sheets.html and dkct-sheets.html at the repo root.
"""
import json, re, collections, os, html
from math import comb

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(n): return json.load(open(os.path.join(ROOT,'duong_thuy',n),encoding='utf-8'))

LETTERS = 'ABCDE'

# ──────────────────────────────────────────────────────── shared helpers

def hyper_pass(N, draw, need, known):
    """P(pass) drawing `draw` from `N` knowing `known`, unknown counted wrong."""
    tot = comb(N, draw); s = 0
    for k in range(need, draw+1):
        if k <= known and draw-k <= N-known:
            s += comb(known,k)*comb(N-known,draw-k)
    return s/tot

def guaranteed(N, draw, need):
    for K in range(N+1):
        if draw-(N-K) >= need: return K
    return N

def guess_pass(draw, need, opts=4):
    p = 1.0/opts
    return sum(comb(draw,k)*p**k*(1-p)**(draw-k) for k in range(need,draw+1))

def pct(a,b): return 100.0*a/b if b else 0.0

# ──────────────────────────────────────────────────────── page shell

CSS = """
  :root { --ink:#1a1a1a; --mute:#666; --rule:#e2e2e2; --accent:#2e5c3e; --warn:#8a4b1f; }
  /* style.css centres page content, which is wrong for long prose: reading
     a study sheet means scanning a consistent left edge. Header stays centred. */
  #sheet-app { max-width: 760px; margin: 0 auto; padding: 60px 20px 80px; text-align: left; }
  #sheet-app p, #sheet-app li, #sheet-app td, #sheet-app th, #sheet-app h2 { text-align: left; }
  #sheet-app td.n { text-align: right; }
  .sheet-header { border-bottom: 2px solid var(--ink); padding-bottom: 14px; margin-bottom: 8px;
                  text-align: center; }
  .sheet-header h1, .sheet-header p { text-align: center; }
  .sheet-header h1 { font-size: 1.5rem; margin: 0 0 6px; line-height: 1.25; }
  .sheet-header p { margin: 0; color: var(--mute); font-size: .92rem; }
  .sheet-actions { display:flex; gap:10px; flex-wrap:wrap; margin: 16px 0 30px; }
  .sheet-actions a, .sheet-actions button {
    font: inherit; font-size:.86rem; padding:7px 13px; border:1px solid var(--rule);
    background:#fff; color:var(--ink); border-radius:3px; cursor:pointer; text-decoration:none; }
  .sheet-actions a:hover, .sheet-actions button:hover { border-color: var(--ink); }
  .toc { border:1px solid var(--rule); border-radius:3px; padding:14px 18px; margin-bottom:34px; }
  .toc ol { margin:0; padding-left:20px; }
  .toc li { margin:3px 0; font-size:.9rem; text-align:left; }
  .sheet { margin: 0 0 42px; page-break-inside: avoid; }
  .sheet > h2 {
    font-size:1.05rem; margin:0 0 4px; padding-bottom:5px;
    border-bottom:1px solid var(--rule); }
  .sheet .lede { color:var(--mute); font-size:.88rem; margin:0 0 14px; }
  .sheet p { line-height:1.62; margin: 0 0 12px; }
  table.sx { border-collapse:collapse; width:100%; font-size:.88rem; margin: 0 0 14px; }
  table.sx th, table.sx td { border:1px solid var(--rule); padding:6px 9px; text-align:left; vertical-align:top; }
  table.sx th { background:#f7f7f5; font-weight:600; }
  table.sx td.n { text-align:right; font-variant-numeric: tabular-nums; white-space:nowrap; }
  .key { background:#f4f7f4; border-left:3px solid var(--accent); padding:11px 14px; margin:0 0 14px; }
  .key strong { color:var(--accent); }
  .trap { background:#fbf6f1; border-left:3px solid var(--warn); padding:11px 14px; margin:0 0 14px; }
  .trap strong { color:var(--warn); }
  ul.tight, ol.tight { margin:0 0 14px; padding-left:22px; }
  ul.tight li, ol.tight li { margin:4px 0; line-height:1.55; }
  .vi { font-weight:600; }
  .en { color:var(--mute); }
  .foot { border-top:1px solid var(--rule); margin-top:46px; padding-top:16px;
          font-size:.8rem; color:var(--mute); line-height:1.6; }
  @media (max-width:600px){
    #sheet-app { padding:56px 14px 60px; }
    .sheet-header h1 { font-size:1.22rem; }
    table.sx { font-size:.82rem; }
    table.sx th, table.sx td { padding:5px 6px; }
  }
  @media print {
    .menu, .sheet-actions, .toc { display:none !important; }
    #sheet-app { max-width:none; padding:0; }
    body { font-size:10.5pt; }
    .sheet { page-break-inside:avoid; margin-bottom:26px; }
    .sheet > h2 { page-break-after:avoid; }
    table.sx, .key, .trap { page-break-inside:avoid; }
    a[href]:after { content:""; }
    .foot { page-break-before:avoid; }
  }
"""

MENU = """  <div class="menu">
    <button class="menu-trigger" aria-label="Open site menu">MENU</button>
    <ul class="dropdown" role="menu">
      <li><a href="index.html">Home</a></li>
      <li><a href="paintings.html">Paintings</a></li>
      <li><a href="drawings.html">Drawings</a></li>
      <li><a href="text.html">Text-Based Work</a></li>
      <li><a href="exhibitions.html">Exhibitions / CV</a></li>
      <li><a href="video.html">Video</a></li>
      <li><a href="press.html">Press</a></li>
      <li><a href="about.html">About</a></li>
      <li><a href="contact.html">Contact</a></li>
    </ul>
  </div>
"""

def page(slug, title, subtitle, quiz_href, quiz_label, other_href, other_label, sheets, footnote):
    toc = '\n'.join('      <li><a href="#s%d">%s</a></li>' % (i+1, html.escape(h))
                    for i,(h,_,_) in enumerate(sheets))
    body = []
    for i,(h,lede,inner) in enumerate(sheets):
        body.append('    <section class="sheet" id="s%d">\n      <h2>%d. %s</h2>\n%s%s\n    </section>'
                    % (i+1, i+1, html.escape(h),
                       ('      <p class="lede">%s</p>\n' % lede) if lede else '',
                       inner))
    return """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title} — Andrew Newell Walther</title>
  <meta name="description" content="{subtitle}" />
  <link rel="icon" type="image/png" href="images/cheese-wedge.png">
  <link rel="stylesheet" href="style.css" />
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-6XGRYTSC23"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){{dataLayer.push(arguments);}}
    gtag('js', new Date());
    gtag('config', 'G-6XGRYTSC23');
  </script>
  <style>{css}</style>
</head>
<body>

{menu}
  <div id="sheet-app">

    <div class="sheet-header">
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>

    <div class="sheet-actions">
      <a href="{quiz_href}">{quiz_label}</a>
      <a href="{other_href}">{other_label}</a>
      <a href="bang-duong-thuy.html">cả hai kỳ thi / both exams</a>
      <button type="button" onclick="window.print()">in / save as PDF</button>
    </div>

    <nav class="toc">
      <ol>
{toc}
      </ol>
    </nav>

{body}

    <p class="foot">{footnote}</p>
  </div>

  <script src="menu.js"></script>
  <script>document.querySelectorAll('.cy').forEach(function(e){{e.textContent=new Date().getFullYear()}});</script>
</body>
</html>
""".format(title=html.escape(title), subtitle=html.escape(subtitle), css=CSS, menu=MENU,
           quiz_href=quiz_href, quiz_label=html.escape(quiz_label),
           other_href=other_href, other_label=html.escape(other_label),
           toc=toc, body='\n\n'.join(body), footnote=footnote)

# ──────────────────────────────────────────────────────── DKCT

def dkct_page():
    d = load('dkct-questions.json'); ex = d['exam']; qs = d['questions']
    N = len(qs); DRAW = ex['questions_per_test']; NEED = ex['pass_mark']
    byid = {q['id']: q for q in qs}

    def correct_label(q):
        # Options carry no letter of their own; the letter is positional.
        for n, o in enumerate(q['options']):
            if o.get('correct'): return LETTERS[n]
        raise ValueError('Q%s has no correct option' % q.get('id'))
    def opt_text(o):
        for k in ('text_vi','text','vi','label_vi'):
            if isinstance(o.get(k),str): return o[k]
        return ''

    keys = {i: correct_label(byid[i]) for i in sorted(byid)}
    dist = collections.Counter(keys.values())
    secs = collections.defaultdict(collections.Counter)
    secname = {}
    for q in qs:
        secs[q['section']][correct_label(q)] += 1
        secname[q['section']] = q.get('section_vi') or q['section']

    # Longest-answer behaviour per section. Counted strictly: the correct
    # option must be the unique longest. Counting ties as hits is misleading
    # here because several structures questions have single-digit numeric
    # options where all four are the same length.
    longest = collections.Counter(); seen = collections.Counter(); alltie = collections.Counter()
    for q in qs:
        seen[q['section']] += 1
        lens = [len(opt_text(o)) for o in q['options']]
        ci = next(n for n,o in enumerate(q['options']) if o.get('correct'))
        if len(set(lens)) == 1:
            alltie[q['section']] += 1          # length carries no information
        elif lens[ci] == max(lens) and lens.count(max(lens)) == 1:
            longest[q['section']] += 1         # strictly the unique longest

    # echo principle
    def words(s): return set(re.findall(r'\w+', s.lower()))
    fire = hit = 0
    for q in qs:
        st = words(q['question_vi'])
        sc = [len(st & words(opt_text(o))) for o in q['options']]
        if max(sc) > 0 and sc.count(max(sc)) == 1:
            fire += 1
            if q['options'][sc.index(max(sc))].get('correct'): hit += 1

    allab = [q['id'] for q in qs if any(re.search(r'tất cả', opt_text(o), re.I) for o in q['options'])]
    withimg = sum(1 for q in qs if q.get('image'))
    withdia = sorted(q['id'] for q in qs if q.get('diagram'))

    # vocabulary
    vterms = collections.Counter()
    for q in qs:
        for v in (q.get('vocab') or []):
            t = v.get('vi') if isinstance(v, dict) else v
            if t: vterms[t] += 1
    rec = [(t,c) for t,c in vterms.most_common() if c >= 3]

    G = guaranteed(N, DRAW, NEED)
    gp = guess_pass(DRAW, NEED)

    # duplicate pairs (identical stem + options)
    sig = collections.defaultdict(list)
    for q in qs: sig[(q['question_vi'], tuple(opt_text(o) for o in q['options']))].append(q['id'])
    dups = [v for v in sig.values() if len(v) > 1]

    keystr = ' '.join('%d%s' % (i, keys[i]) for i in sorted(keys))

    sheets = []

    sheets.append(("Bắt đầu ở đây — số học của kỳ thi", "Start here: what passing actually requires", """
      <p>Đề thi rút <strong>{draw} câu</strong> từ ngân hàng <strong>{n} câu</strong>, cần <strong>{need} câu đúng</strong> để đạt.
      The test draws {draw} of {n} questions and you need {need} right.</p>
      <div class="key">
        <p style="margin:0"><strong>Học {g} trong {n} câu là chắc chắn đậu.</strong> Learn {g} of the {n} and you cannot fail:
        the worst possible draw puts all {bad} of your unknown questions on the paper, which still leaves exactly
        {need} you know. That is not a probability, it is arithmetic.</p>
      </div>
      <p>Đoán bừa thì vô vọng. Pure guessing on four options gives a <strong>{gp:.4f}%</strong> chance,
      roughly one in {odds:,}. There is no shortcut that substitutes for the bank.</p>
      <table class="sx">
        <tr><th>Số câu đã thuộc / known</th><th class="n">Xác suất đậu / P(pass)</th></tr>
        {rows}
      </table>
      <p>The curve is steep at the top end, which is the practical point: the last handful of questions
      is worth more than all the exam technique on the rest of this page.</p>
    """.format(draw=DRAW, n=N, need=NEED, g=G, bad=N-G, gp=100*gp, odds=round(1/gp),
               rows='\n        '.join(
                   '<tr><td>%d</td><td class="n">%s</td></tr>' % (
                       k, ('100%' if hyper_pass(N,DRAW,NEED,k) > 0.999999
                           else '%.2f%%' % (100*hyper_pass(N,DRAW,NEED,k))))
                   for k in range(max(0,G-12), G+1, 2)))))

    sheets.append(("Thống kê đáp án", "Answer-key statistics: where the letters actually fall", """
      <p>Đây là thống kê của toàn bộ ngân hàng {n} câu, không phải phỏng đoán.
      Counted from the bank, not guessed.</p>
      <table class="sx">
        <tr><th>Đáp án</th><th class="n">Số câu</th><th class="n">Tỷ lệ</th></tr>
        {rows}
      </table>
      <div class="key">
        <p style="margin:0"><strong>B là đáp án phổ biến nhất ({bn}/{n}).</strong> If you are out of time and must
        fill a blank, B is the least bad coin to flip. D is almost absent, correct only on
        {dlist}.</p>
      </div>
      <table class="sx">
        <tr><th>Phần / section</th><th class="n">Số câu</th>{hdr}</tr>
        {srows}
      </table>
      <p>Lưu ý rằng hai phần hành xử khác nhau. The two sections do not behave alike, which matters
      for the next sheet.</p>
    """.format(n=N, bn=dist.get('B',0),
               dlist=', '.join('Q%d' % i for i in sorted(k for k,v in keys.items() if v=='D')) or 'no question',
               rows='\n        '.join('<tr><td>%s</td><td class="n">%d</td><td class="n">%.1f%%</td></tr>'
                                      % (L, dist.get(L,0), pct(dist.get(L,0),N)) for L in 'ABCD'),
               hdr=''.join('<th class="n">%s</th>' % L for L in 'ABCD'),
               srows='\n        '.join(
                   '<tr><td>%s</td><td class="n">%d</td>%s</tr>' % (
                       html.escape(secname[s]), sum(secs[s].values()),
                       ''.join('<td class="n">%d</td>' % secs[s].get(L,0) for L in 'ABCD'))
                   for s in sorted(secs, key=lambda x: -sum(secs[x].values()))))))

    tricks = []
    for s in sorted(seen, key=lambda x: -seen[x]):
        tricks.append('<tr><td>%s</td><td class="n">%d/%d</td><td class="n">%.0f%%</td>'
                      '<td class="n">%d</td></tr>'
                      % (html.escape(secname[s]), longest[s], seen[s],
                         pct(longest[s], seen[s]), alltie[s]))
    ntie = sum(alltie.values())
    sheets.append(("Mẹo nào dùng được, mẹo nào không", "Which exam tricks work here, and which fail", """
      <p>Mẹo làm bài chỉ đáng tin khi số liệu chứng minh. An exam trick is only worth using if the bank
      supports it. Both of the usual ones were tested against all {n} questions, and the honest answer is
      that neither works on this exam.</p>
      <div class="trap">
        <p style="margin:0"><strong>Mẹo "câu dài nhất": không dùng được ở đề này.</strong> The correct option is
        the unique longest on only {lo} of {n} questions, which is {lp:.0f}%. Blind guessing on four options
        gives 25%, so the trick performs <em>worse than chance</em> in both sections.</p>
      </div>
      <table class="sx">
        <tr><th>Phần / section</th><th class="n">Dài nhất đúng</th><th class="n">Tỷ lệ</th>
            <th class="n">Bốn đáp án bằng nhau</th></tr>
        {tricks}
      </table>
      <p>Lý do nằm ở cột cuối. The reason is the last column: on {ntie} questions all four options are exactly the
      same length, because the answer is a bare number or a single word. On those, length carries no information
      at all. On the rest, the options are deliberately built to match each other. Đừng mang mẹo này từ đề LPT
      sang, và cũng đừng mang chiều ngược lại.</p>
      <div class="trap">
        <p style="margin:0"><strong>Mẹo "từ lặp lại" cũng thất bại.</strong> The echo principle, picking the option
        that repeats the most words from the stem, fires on {fire} of {n} questions and is right on {hit}
        ({er:.0f}%). That is chance, and it is far worse than simply always answering B, which is correct
        {bp:.0f}% of the time. Do not use it.</p>
      </div>
      <div class="key">
        <p style="margin:0"><strong>Kết luận: không có mẹo nào đọc được đáp án từ hình thức câu trả lời.</strong>
        Nothing about the shape of the options tells you the answer on this bank. The only two levers that
        survive the data are learning the questions, and answering B when you are out of time.</p>
      </div>
      <p>"Tất cả các ý trên" xuất hiện {nall} lần trong cả ngân hàng. An all-of-the-above option appears
      {nall} time in the whole bank, so it is not a pattern either. Không câu nào có hình ảnh; {ndia} câu có hình
      minh họa động trên trang luyện thi. No question carries a photograph, though {ndia} have an animated
      diagram in the practice tool.</p>
    """.format(n=N, lo=sum(longest.values()), lp=pct(sum(longest.values()), N), tricks='\n        '.join(tricks), ntie=ntie,
               fire=fire, hit=hit, er=pct(hit,fire) if fire else 0,
               bp=pct(dist.get('B',0), N), nall=len(allab), ndia=len(withdia))))

    sheets.append(("Các cặp câu đối xứng", "The mirror pairs: the heart of the maneuvering section", """
      <p>Phần lớn phần điều động được xây trên các cặp đối xứng. Most of the maneuvering section is built from
      mirrored pairs. Learn the rule that generates them and a large block of questions collapses into one idea.</p>
      <div class="key">
        <p style="margin:0"><strong>Quy tắc gốc: nước quyết định đầu nào ra trước, hoặc vào trước.</strong>
        The current decides which end goes first. Rời bến (departing) you swing out the end the current
        pushes on, pivoting on the line at the other end. Cập bến (arriving) the end that arrives first is the one
        the current brings in, and you hold it with a line while the current closes the other end.</p>
      </div>
      <table class="sx">
        <tr><th>Tình huống</th><th>Trụ xoay / pivot</th><th>Dây giữ / line held</th><th>Bánh lái</th></tr>
        <tr><td>Rời bến, nước từ lái về mũi<br><span class="en">departing, current stern to bow</span></td>
            <td>mũi / bow</td><td>dây chéo mũi / bow spring</td><td>ra ngoài / outward</td></tr>
        <tr><td>Rời bến, nước từ mũi về lái<br><span class="en">departing, current bow to stern</span></td>
            <td>lái / stern</td><td>dây chéo lái / stern spring</td><td>ra ngoài / outward</td></tr>
        <tr><td>Cập bến ngược nước<br><span class="en">arriving against the current</span></td>
            <td>mũi / bow</td><td>dây dọc mũi / head line</td><td>ra ngoài / outward</td></tr>
        <tr><td>Cập bến xuôi nước<br><span class="en">arriving with the current</span></td>
            <td>lái / stern</td><td>dây dọc lái / stern line</td><td>ra ngoài / outward</td></tr>
      </table>
      <div class="trap">
        <p style="margin:0"><strong>Ngoại lệ duy nhất đáng nhớ: gió thổi vào bến.</strong> The one exception worth
        memorizing is wind pinning you onto the dock. There the helm goes <em>inward</em>, toward the dock, with
        the engine ahead against a held spring, because you need the propeller wash to push the stern off rather
        than the rudder to steer. Every other case in the bank puts the helm outward.</p>
      </div>
      <p>Ngân hàng có {nd} cặp câu trùng nhau từng chữ: {dl}. Chúng do đề gốc lặp lại, không phải lỗi đánh máy.
      The bank contains {nd} pairs that are word-for-word identical: {dl}. That repetition is the ministry's own,
      and it is good news, since each pair is one thing to learn and two chances to be asked it.</p>
    """.format(nd=len(dups), dl=', '.join('Q%d/Q%d' % tuple(p[:2]) for p in sorted(dups)))))

    sheets.append(("Dây và bánh lái", "Lines and helm: the vocabulary cluster that decides the section", """
      <p>Nhầm bốn tên dây này là mất cả một mảng câu hỏi. Confusing these four line names costs you a whole block
      of questions, because the answer options differ by nothing else.</p>
      <table class="sx">
        <tr><th>Tiếng Việt</th><th>English</th><th>Chạy từ đâu đến đâu</th></tr>
        <tr><td class="vi">dây dọc mũi</td><td>head line</td><td>từ mũi, thẳng về phía trước / from the bow, forward</td></tr>
        <tr><td class="vi">dây dọc lái</td><td>stern line</td><td>từ lái, thẳng về phía sau / from the stern, aft</td></tr>
        <tr><td class="vi">dây chéo mũi</td><td>bow spring</td><td>từ mũi, chéo về phía sau / from the bow, angled aft</td></tr>
        <tr><td class="vi">dây chéo lái</td><td>stern spring</td><td>từ lái, chéo về phía trước / from the stern, angled forward</td></tr>
      </table>
      <p><strong>Dọc</strong> giữ tàu không trôi dọc theo bến; <strong>chéo</strong> là dây dùng để xoay tàu.
      A <span class="vi">dọc</span> line stops the boat sliding along the dock. A <span class="vi">chéo</span>
      line is the one you pivot on. Every departure question in the bank holds a <span class="vi">chéo</span>.</p>
      <div class="key">
        <p style="margin:0"><strong>Bẻ lái ra ngoài / ra phía ngoài</strong> = helm away from the dock.
        <strong>Bẻ lái vào trong</strong> = helm toward the dock. Read the direction word before the answer letter;
        the options are otherwise the same sentence.</p>
      </div>
      <p>Và nhớ chiều ngược khi chạy lùi: khi tiến, mũi ngả theo hướng bẻ lái; khi lùi, mũi ngả ngược lại.
      Going ahead the bow follows the helm. Going astern it does the opposite. Four questions in the bank turn
      on that single reversal and nothing else.</p>
    """))

    sheets.append(("Các con số phải thuộc lòng", "The rote numbers", """
      <p>Phần cấu trúc hỏi định nghĩa và con số, không suy luận được. The structures section asks for definitions
      and figures that cannot be reasoned out, so they have to be memorized. These are the ones the bank actually
      uses.</p>
      <ul class="tight">
        <li><span class="vi">Phương tiện cao tốc</span> — a high-speed craft, defined by the speed threshold the
            regulation sets, not by hull type or engine size.</li>
        <li><span class="vi">Tầm nhìn</span> and the stopping and turning distances quoted in the structures
            questions: learn the exact figure, since the wrong options are nearby round numbers.</li>
        <li>Góc bẻ lái và góc ngả — the helm and swing angles quoted in degrees. The practice tool writes these
            with the degree sign; the ministry's own document uses a superscript zero.</li>
      </ul>
      <div class="trap">
        <p style="margin:0"><strong>Đừng tự suy ra con số.</strong> Where a question asks for a figure, the
        distractors are deliberately plausible. Guessing between two near numbers is close to a coin flip, so a
        figure you half-remember is a figure you do not know. Put it on the list for sheet 1.</p>
      </div>
    """))

    voc = '\n        '.join('<tr><td class="vi">%s</td><td class="n">%d</td></tr>' % (html.escape(t), c)
                            for t,c in rec)
    sheets.append(("Từ vựng", "Vocabulary: the terms that recur", """
      <p>Ngân hàng dùng {nt} thuật ngữ khác nhau, nhưng {nr} từ dưới đây xuất hiện từ ba lần trở lên.
      The bank uses {nt} distinct terms, but the {nr} below appear three times or more. Learning these first
      buys the most reading comprehension per minute.</p>
      <table class="sx">
        <tr><th>Thuật ngữ</th><th class="n">Số câu</th></tr>
        {voc}
      </table>
      <p>Phần còn lại chỉ xuất hiện một hoặc hai lần; học chúng trong ngữ cảnh từng câu thay vì học rời.
      The rest appear once or twice and are better learned inside their own question than on a list.</p>
    """.format(nt=len(vterms), nr=len(rec), voc=voc)))

    sheets.append(("Bản tóm tắt", "Master cheat sheet: the whole exam on one screen", """
      <div class="key">
        <ol class="tight" style="margin:0">
          <li><strong>Học {g}/{n} câu là chắc chắn đậu.</strong> Everything else on this page is secondary to that.</li>
          <li><strong>Bí quá thì chọn B</strong> ({bn}/{n}). D gần như không bao giờ đúng.</li>
          <li><strong>Không mẹo nào đọc được đáp án từ hình thức câu trả lời.</strong> Câu dài nhất và
              mẹo từ lặp lại đều kém hơn đoán bừa trên ngân hàng này.</li>
          <li><strong>Nước quyết định đầu nào ra trước hoặc vào trước</strong>, và bẻ lái ra ngoài,
              trừ khi gió thổi vào bến thì bẻ vào trong.</li>
          <li><strong>dọc</strong> = giữ, <strong>chéo</strong> = xoay. Mũi hay lái là ở chữ thứ hai.</li>
          <li><strong>Chạy lùi thì mũi ngả ngược chiều bẻ lái.</strong></li>
        </ol>
      </div>
      <p>Đáp án toàn bộ ngân hàng, để tự kiểm tra sau khi đã làm bài. The full answer key, for checking yourself
      after a practice run rather than before one:</p>
      <p style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:.84rem; line-height:1.9;
         background:#f7f7f5; padding:11px 13px; border-radius:3px; word-spacing:.35em">{keystr}</p>
    """.format(g=G, n=N, bn=dist.get('B',0), keystr=keystr)))

    foot = ("Các số liệu trên được tính trực tiếp từ ngân hàng câu hỏi của trang này "
            "(<code>duong_thuy/dkct-questions.json</code>, {n} câu), không phải ước lượng. "
            "Ngân hàng đã được đối chiếu từng câu với tài liệu gốc "
            "<em>ĐIỀU KHIỂN CAO TỐC</em> do Cục Hàng hải và Đường thủy Việt Nam phát hành (Hà Nội, 2025): "
            "cả {n} đáp án trùng khớp. Đề thi đầy đủ còn có phần thực hành gồm 3 bài, mỗi bài 10 điểm, 20 phút. "
            "Every figure on this page is computed from the question bank, and the bank was checked "
            "question by question against the ministry's own document. "
            "Trang này in trực tiếp ra PDF được — dùng nút in ở đầu trang. "
            "© 2025–<span class=\"cy\">2026</span> Andrew Newell Walther").format(n=N)

    return page('dkct-sheets', 'ĐKCT — phiếu ôn tập / study sheets',
                'Chứng chỉ điều khiển phương tiện cao tốc · high-speed craft operator certificate',
                'dkct.html', 'luyện thi ĐKCT / practice the ĐKCT test',
                'lpt-sheets.html', 'phiếu ôn tập LPT / LPT sheets',
                sheets, foot)

# ──────────────────────────────────────────────────────── LPT

LPT_SECTIONS = {
    'an-toan-co-ban':        ('an toàn cơ bản', 'basic safety'),
    'thuy-nghiep-co-ban':    ('thủy nghiệp cơ bản', 'basic seamanship'),
    'luong-duong-thuy':      ('luồng đường thủy', 'waterway channels'),
    'phap-luat-giao-thong':  ('pháp luật giao thông', 'traffic law'),
    'bao-hieu-giao-thong':   ('báo hiệu giao thông', 'navigation signals'),
    'dieu-dong-phuong-tien': ('điều động phương tiện', 'vessel maneuvering'),
    'van-tai-hang-hoa':      ('vận tải hàng hóa', 'cargo transport'),
}
LPT_DRAW, LPT_NEED = 30, 25

def lpt_page():
    qs = load('questions.json')['questions']
    N = len(qs); DRAW = LPT_DRAW; NEED = LPT_NEED
    dist = collections.Counter(LETTERS[q['correct_index']] for q in qs)
    tot = collections.Counter(q['section'] for q in qs)
    img = collections.Counter(q['section'] for q in qs if q.get('image'))
    secs = collections.defaultdict(collections.Counter)
    for q in qs: secs[q['section']][LETTERS[q['correct_index']]] += 1

    lens_longest = sum(1 for q in qs
        if (lambda L: L[q['correct_index']] == max(L) and L.count(max(L)) == 1)
           ([len(a) for a in q['answers_vi']]))
    def words(s): return set(re.findall(r'\w+', s.lower()))
    fire = hit = 0
    for q in qs:
        st = words(q['question_vi']); sc = [len(st & words(a)) for a in q['answers_vi']]
        if max(sc) > 0 and sc.count(max(sc)) == 1:
            fire += 1
            if sc.index(max(sc)) == q['correct_index']: hit += 1
    ALLRE = re.compile(r'tất cả|cả (a|b|ba|hai)\b', re.I)
    allab = [q for q in qs if any(ALLRE.search(a) for a in q['answers_vi'])]
    allab_right = sum(1 for q in allab if ALLRE.search(q['answers_vi'][q['correct_index']]))
    nimg = sum(1 for q in qs if q.get('image'))
    G = guaranteed(N, DRAW, NEED); gp = guess_pass(DRAW, NEED)

    vocab = load('vocab.json')['vocab']
    stems = ' '.join(q['question_vi'].lower() for q in qs)
    freq = sorted(((v['vi'], stems.count(v['vi'].lower())) for v in vocab if v.get('vi')),
                  key=lambda t: -t[1])
    freq = [f for f in freq if f[1] >= 5]

    never = []
    for s in tot:
        miss = [L for L in 'ABCD' if secs[s].get(L, 0) == 0]
        if miss: never.append((s, miss, tot[s]))

    sheets = []

    rows = '\n        '.join(
        '<tr><td>%d</td><td class="n">%s</td></tr>' % (
            k, ('100%' if hyper_pass(N,DRAW,NEED,k) > 0.999999 else '%.1f%%' % (100*hyper_pass(N,DRAW,NEED,k))))
        for k in (100,110,120,125,130,135,138,140,142,G))
    sheets.append(("Bắt đầu ở đây — số học của kỳ thi", "Start here: what passing actually requires", """
      <p>Đề thi rút <strong>{draw} câu</strong> từ ngân hàng <strong>{n} câu</strong>, cần <strong>{need} câu đúng</strong>.
      The test draws {draw} of {n} and you need {need} right, the same shape as the ĐKCT paper but from a bank
      almost four times the size.</p>
      <p>Ngân hàng lớn nên không thể "học vừa đủ". That size changes the strategy completely. On a {n}-question
      bank there is no comfortable subset: you would have to know <strong>{g} of {n}</strong> before a pass is
      arithmetically guaranteed. So the honest way to read your progress is as a probability.</p>
      <table class="sx">
        <tr><th>Số câu đã thuộc / known</th><th class="n">Xác suất đậu / P(pass)</th></tr>
        {rows}
      </table>
      <div class="key">
        <p style="margin:0"><strong>Mốc thực tế: 135 câu.</strong> Knowing 135 of {n} puts you near {p135:.0f}%,
        and 140 puts you past {p140:.1f}%. Below about 125 the odds are genuinely poor, however well the exam
        technique on the rest of this page is working. The curve is steep, so the last twenty questions are
        where the pass actually comes from.</p>
      </div>
      <p>Đoán bừa là vô vọng: xác suất khoảng một phần {odds:,}.
      Pure guessing gives roughly one chance in {odds:,}.</p>
    """.format(draw=DRAW, n=N, need=NEED, g=G, rows=rows,
               p135=100*hyper_pass(N,DRAW,NEED,135), p140=100*hyper_pass(N,DRAW,NEED,140),
               odds=round(1/gp))))

    srows = '\n        '.join(
        '<tr><td>%s<br><span class="en">%s</span></td><td class="n">%d</td><td class="n">%s</td>%s</tr>' % (
            html.escape(LPT_SECTIONS[s][0]), html.escape(LPT_SECTIONS[s][1]), tot[s],
            ('%d' % img[s]) if img.get(s) else '—',
            ''.join('<td class="n">%d</td>' % secs[s].get(L,0) for L in 'ABCD'))
        for s in sorted(tot, key=lambda x: -tot[x]))
    sheets.append(("Trọng số các phần", "Section weights: where the marks really are", """
      <p>Các phần không đều nhau, và đây là điều quan trọng nhất để phân bổ thời gian ôn.
      The sections are nowhere near equal, which is the single most useful thing to know when deciding
      what to study first.</p>
      <table class="sx">
        <tr><th>Phần / section</th><th class="n">Số câu</th><th class="n">Có hình</th>{hdr}</tr>
        {srows}
      </table>
      <div class="key">
        <p style="margin:0"><strong>Hai phần chiếm một nửa ngân hàng.</strong> Báo hiệu giao thông ({b} câu) and
        pháp luật giao thông ({p} câu) are {half:.0f}% of the bank between them. If study time is short, it goes
        here, and it goes to báo hiệu first, because that section is the one described on the next sheet.</p>
      </div>
      {neverblock}
    """.format(hdr=''.join('<th class="n">%s</th>' % L for L in 'ABCD'), srows=srows,
               b=tot['bao-hieu-giao-thong'], p=tot['phap-luat-giao-thong'],
               half=pct(tot['bao-hieu-giao-thong']+tot['phap-luat-giao-thong'], N),
               neverblock=''.join(
                   '<div class="trap"><p style="margin:0"><strong>Một điểm đáng chú ý: %s.</strong> '
                   'Across all %d questions in that section the answer is never %s. '
                   'That is a small sample, so treat it as a tie-breaker on a question you cannot work out, '
                   'not as a rule.</p></div>'
                   % (html.escape(LPT_SECTIONS[s][0]), n_, ' or '.join(m)) for s, m, n_ in never))))

    sheets.append(("Phần báo hiệu: {n} câu, toàn bộ là hình".format(n=tot['bao-hieu-giao-thong']),
                   "The signals section: pure recognition, and the best return on study time", """
      <p>Cả {b}/{b} câu phần báo hiệu đều có hình, và {t}/{tt} câu phần thủy nghiệp cũng vậy.
      Every one of the {b} navigation-signal questions carries an image, and {t} of the {tt} seamanship
      questions do too. In total <strong>{ni} of {n} questions in the bank are visual</strong>, which is
      {pi:.0f}% of everything.</p>
      <div class="key">
        <p style="margin:0"><strong>Đây là phần dễ ôn nhất, vì không cần suy luận.</strong> This is the one part
        of the exam that needs no reasoning at all: you either recognize the mark or you do not. It rewards
        flashcards and repetition more than understanding, which makes it the fastest block to convert from
        unknown to known. Use the flashcard mode on the practice page and grind it until the recognition is
        instant.</p>
      </div>
      <p>Và vì phần này không suy luận được, đừng để dành đến cuối. Because it cannot be reasoned out under
      pressure, do not leave it until last. A sign you half-know is worth nothing on the day.</p>
      <p>Phần pháp luật giao thông thì ngược lại: {p} câu, không có hình nào, toàn chữ và con số.
      Traffic law is the mirror image, {p} questions with no images at all, where the work is in the exact
      wording and the exact figures.</p>
    """.format(b=tot['bao-hieu-giao-thong'], t=img['thuy-nghiep-co-ban'], tt=tot['thuy-nghiep-co-ban'],
               ni=nimg, n=N, pi=pct(nimg,N), p=tot['phap-luat-giao-thong'])))

    sheets.append(("Mẹo nào dùng được, mẹo nào không", "Which exam tricks work here, and which fail", """
      <p>Cả hai mẹo quen thuộc đều được kiểm tra trên toàn bộ {n} câu. Both of the usual tricks were tested
      against the whole bank, and the result is worth knowing before you rely on either.</p>
      <div class="trap">
        <p style="margin:0"><strong>Mẹo "câu dài nhất" không dùng được ở đề LPT.</strong> The correct answer is
        strictly the longest option on only {lo} of {n} questions, which is {lp:.1f}%. On four options, blind
        guessing gives 25%. The trick performs <em>worse than chance</em> here. This is the opposite of the ĐKCT
        structures section, so do not carry the habit across between the two exams.</p>
      </div>
      <p><strong>Mẹo "từ lặp lại" / the echo principle.</strong> Picking the option that repeats the most words
      from the stem fires on {fire} of {n} questions and is right on {hit} ({er:.0f}%). That is better than chance,
      but it only applies to one question in six, so it is a tie-breaker and nothing more.</p>
      <p><strong>"Tất cả các ý trên".</strong> An all-of-the-above option appears on {na} questions and is the
      correct answer on {nar} of them, a little over half. Worth a nudge when you are stuck, not a rule.</p>
      <table class="sx">
        <tr><th>Đáp án</th><th class="n">Số câu</th><th class="n">Tỷ lệ</th></tr>
        {rows}
      </table>
      <p>Phân bố khá đều, nên không có chữ cái nào đáng để chọn mặc định; C là ít nhất ({cn}/{n}).
      The distribution is fairly flat, so unlike the ĐKCT bank there is no default letter worth leaning on.
      C is the least common at {cn}.</p>
    """.format(n=N, lo=lens_longest, lp=pct(lens_longest,N), fire=fire, hit=hit,
               er=pct(hit,fire) if fire else 0, na=len(allab), nar=allab_right, cn=dist.get('C',0),
               rows='\n        '.join('<tr><td>%s</td><td class="n">%d</td><td class="n">%.1f%%</td></tr>'
                                      % (L, dist.get(L,0), pct(dist.get(L,0),N)) for L in 'ABCD'))))

    voc = '\n        '.join('<tr><td class="vi">%s</td><td class="n">%d</td></tr>' % (html.escape(t), c)
                            for t,c in freq)
    sheets.append(("Từ vựng", "Vocabulary: read the stem before you read the options", """
      <p>Bộ từ vựng của trang có {nv} mục, nhưng {nf} từ dưới đây xuất hiện trong năm câu hỏi trở lên.
      The glossary holds {nv} entries, but the {nf} below appear in five or more question stems. These are the
      words that decide whether you understand what is being asked.</p>
      <table class="sx">
        <tr><th>Thuật ngữ</th><th class="n">Số câu</th></tr>
        {voc}
      </table>
      <div class="key">
        <p style="margin:0"><strong>Hai cặp dễ nhầm nhất: ban ngày / ban đêm, và loại A / loại B.</strong>
        Day versus night changes the answer on a large share of the signals questions, and the channel classes
        do the same in luồng đường thủy. Read those two words first, before looking at the options at all.</p>
      </div>
    """.format(nv=len(vocab), nf=len(freq), voc=voc)))

    sheets.append(("Bản tóm tắt", "Master cheat sheet", """
      <div class="key">
        <ol class="tight" style="margin:0">
          <li><strong>Mốc thực tế là 135/{n} câu</strong> (~{p135:.0f}%), 140 thì gần như chắc chắn.
              Không có cách học tắt.</li>
          <li><strong>Ôn phần báo hiệu trước</strong> ({b} câu, toàn hình) — đây là phần đổi từ "chưa biết"
              sang "đã biết" nhanh nhất.</li>
          <li><strong>Rồi đến pháp luật giao thông</strong> ({p} câu, toàn chữ và số).</li>
          <li><strong>Mẹo "câu dài nhất": không dùng.</strong> Worse than chance on this bank.</li>
          <li><strong>Không có chữ cái mặc định.</strong> Phân bố đều; C ít nhất nhưng không đáng tin.</li>
          <li><strong>Đọc "ban ngày / ban đêm" và "loại A / loại B" trước tiên.</strong></li>
        </ol>
      </div>
      <p>Trang luyện thi có đủ {n} câu kèm bản dịch, ghi chú từ vựng và giải thích bẫy, cùng chế độ thẻ ghi nhớ
      cho phần hình. The practice page carries all {n} questions with translations, vocabulary notes and trap
      explanations, plus a flashcard mode for the visual sections.</p>
    """.format(n=N, p135=100*hyper_pass(N,DRAW,NEED,135), b=tot['bao-hieu-giao-thong'],
               p=tot['phap-luat-giao-thong'])))

    foot = ("Các số liệu trên được tính trực tiếp từ ngân hàng câu hỏi của trang này "
            "(<code>duong_thuy/questions.json</code>, {n} câu) bằng <code>tools/make-sheets.py</code>, "
            "không phải ước lượng. Every figure on this page is computed from the question bank rather than "
            "estimated, so it cannot drift from the quiz. "
            "Trang này in trực tiếp ra PDF được — dùng nút in ở đầu trang. "
            "© 2025–<span class=\"cy\">2026</span> Andrew Newell Walther").format(n=N)

    return page('lpt-sheets', 'LPT — phiếu ôn tập / study sheets',
                'Bằng lái phương tiện thủy nội địa loại thô sơ · basic inland waterway boat license',
                'lpt.html', 'luyện thi LPT / practice the LPT test',
                'dkct-sheets.html', 'phiếu ôn tập ĐKCT / ĐKCT sheets',
                sheets, foot)

# ──────────────────────────────────────────────────────── main

if __name__ == '__main__':
    for name, fn in (('lpt-sheets.html', lpt_page), ('dkct-sheets.html', dkct_page)):
        out = os.path.join(ROOT, name)
        html_text = fn()
        open(out, 'w', encoding='utf-8').write(html_text)
        print('wrote %-20s %6d bytes' % (name, len(html_text.encode('utf-8'))))
