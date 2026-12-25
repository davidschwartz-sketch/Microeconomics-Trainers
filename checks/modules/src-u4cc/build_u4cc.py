# -*- coding: utf-8 -*-
"""Assemble unit4-concepts-check.html from the verified bank, the head and the
engine. The checks here are on the JSON the page will actually receive."""
from __future__ import print_function
import io, json, os
import verify_u4cc as V          # importing it re-runs its assertions
import u4cc_cards as S

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Microeconomics-Trainers/unit4-concepts-check.html'
bank = json.load(io.open(os.path.join(HERE, 'u4cc_bank.json'), encoding='utf-8'))

BANDS = [
    dict(min=90, label='Mastered', tone='good',
         note='The vocabulary is secure. You can tell the four structures apart by their own '
              'defining features, say which rule sets a monopolist\u2019s quantity and which sets '
              'its price, and keep zero profit and efficiency as separate ideas.'),
    dict(min=80, label='Strong', tone='good',
         note='Solid command of the terms. Look at the areas below where you dropped marks, '
              'and at the slip named above them, then run the deck again.'),
    dict(min=70, label='Developing', tone='mid',
         note='Most of it is there, but some definitions are still blurred at the edges. The '
              'two tables below show which, and what the wrong answers had in common.'),
    dict(min=55, label='Shaky', tone='poor',
         note='Enough of the vocabulary is unsettled to cost you marks on questions you could '
              'otherwise answer. Review the areas below before drilling again.'),
    dict(min=0, label='Needs Review', tone='poor',
         note='Go back to the Unit 4 notes and the definitions first. More practice without '
              'review will not close a gap this size.'),
]
assert [b['min'] for b in BANDS] == [90, 80, 70, 55, 0]
assert all(set(b) == {'min', 'label', 'tone', 'note'} for b in BANDS), (
    'the end screen reads min, label, tone and note off each band')

cards, areas, traps = bank['cards'], bank['areas'], bank['traps']

# ------------------------------------------------------------------ checks
assert len(cards) == 60, '%d cards' % len(cards)
for c in cards:
    assert c['correct'] == 0, '%s: the right answer is not first in the data' % c['prompt'][:40]
    assert len(c['options']) == 4 and len(set(c['options'])) == 4
    assert len(c['traps']) == 4 and c['traps'][0] is None
    for t in c['traps'][1:]:
        assert t in traps, 'a card carries the unknown trap %s' % t
    assert c['category'] in areas

# the sizes the unit calls for, read off the bank rather than restated
want = {'Market Structures': 10, 'Barriers to Entry': 6, 'Monopoly': 10, 'Regulation': 5,
        'Price Discrimination': 8, 'Monopolistic Competition': 9,
        'Oligopoly and Game Theory': 12}
for area in areas:
    got = sum(1 for c in cards if c['category'] == area)
    assert got == want[area], '%s has %d cards, the unit calls for %d' % (area, got, want[area])

ext = [c for c in cards if c['extension']]
assert len(ext) == 2, '%d course-extension cards, the unit calls for 2' % len(ext)
for c in ext:
    assert c['category'] == 'Oligopoly and Game Theory'

# the two numeric cards say what the scratch script derived, and nothing else
nums = [c for c in cards if any(ch.isdigit() for ch in ''.join(c['options']))]
merger = [c for c in cards if '{:,}'.format(V.DELTA) in c['options'][0]]
assert len(merger) == 1, 'the merger card is not identifiable'
assert merger[0]['options'][0] == '{:,}'.format(V.DELTA), (
    'the merger card\u2019s answer is not the %s the formula gives' % V.DELTA)
for wrong in merger[0]['options'][1:]:
    v = int(wrong.replace(',', ''))
    assert v in V.MERGE_WRONG, '%s is a figure no named slip produces' % wrong

head = io.open(os.path.join(HERE, 'page_u4cc_head.html'), encoding='utf-8').read()
tail = io.open(os.path.join(HERE, 'page_u4cc_tail.js'), encoding='utf-8').read()
js = ('const CARDS = %s;\n\nconst TRAPS = %s;\n\nconst AREAS = %s;\n\nconst BANDS = %s;\n\n'
      % (json.dumps(cards, ensure_ascii=False, indent=1),
         json.dumps(traps, ensure_ascii=False, indent=1),
         json.dumps(areas, ensure_ascii=False),
         json.dumps(BANDS, ensure_ascii=False, indent=1)))
html = head + js + tail

probe = html.replace('http://www.w3.org/2000/svg', '')
for bad in ['http://', 'https://', '<link', 'localStorage', 'sessionStorage', 'fetch(',
            'XMLHttpRequest', '@font-face', '<script src']:
    assert bad not in probe, 'the page is not self-contained: %s' % bad

# this format has no toggle, in either unit's wording
for toggle in ['AP-style', 'AP Exam Difficulty', 'lvl1Btn', 'lvl2Btn', 'Helpful Review']:
    assert toggle not in html, 'a difficulty toggle appeared: %s' % toggle
assert 'This is practice feedback, not an AP score prediction.' in html
assert ('AP&reg; is a trademark registered by the College Board, which is not affiliated '
        'with and does not endorse this product.') in html
assert 'Unit 4 vocabulary' in html, 'the caveat still has to name this unit'
# "Unit 3" may appear in a source comment explaining where the engine came
# from; what must not carry it is anything a student reads
visible = html[:html.index('<script>')] + json.dumps(cards, ensure_ascii=False)
assert 'Unit 3' not in visible, 'a Unit 3 reference survived into something a student sees'
low = html.lower()
for off in S.OFF_COURSE:
    assert off not in low, 'the page mentions something off the course description: %s' % off

io.open(OUT, 'w', encoding='utf-8').write(html)
print('wrote %s' % OUT)
print('  %d cards, %d options, %d bytes' % (len(cards), len(cards) * 4, len(html)))
print('  %s' % ', '.join('%s %d' % (a, want[a]) for a in areas))
print('  %d course-extension cards, %d trap tags, no toggle' % (len(ext), len(traps)))
