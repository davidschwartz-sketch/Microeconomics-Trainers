# -*- coding: utf-8 -*-
"""Assemble unit4-payoff-matrices.html from the verified bank, the head and
the tail. Every matrix the page draws is re-solved here from the numbers the
page will actually receive, so the panel and the card cannot disagree."""
from __future__ import print_function
import io, json, os
import verify_pay as V          # importing it re-runs its assertions
import pay_cards as S

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Microeconomics-Trainers/unit4-payoff-matrices.html'
bank = json.load(io.open(os.path.join(HERE, 'pay_bank.json'), encoding='utf-8'))

BANDS = [
    dict(min=90, label='Exam-ready', tone='good',
         note='You can read a cell, find a dominant strategy where there is one, and find every '
              'equilibrium a game has \u2014 including when it has two, or none.'),
    dict(min=75, label='Solid', tone='good',
         note='The two tests are mostly apart. Look at the slip named below, then run the deck '
              'again at AP-style.'),
    dict(min=55, label='Developing', tone='mid',
         note='Dominance and equilibrium are still running together somewhere, or the awkward '
              'cases are. The two tables below say which.'),
    dict(min=0, label='Not yet', tone='poor',
         note='Go back to the two tests \u2014 better in every column, and a cell neither player '
              'would leave \u2014 and work them one cell at a time before drilling again.'),
]
assert [b['min'] for b in BANDS] == [90, 75, 55, 0]
assert all(set(b) == {'min', 'label', 'tone', 'note'} for b in BANDS), (
    'the end screen reads min, label, tone and note off each band')


def solve(m):
    """Solve a matrix from the JSON the page is handed, independently of the
    Python that produced it."""
    better = (lambda a, b: a < b) if m['minimize'] else (lambda a, b: a > b)
    p = lambda i, j, who: m['cells'][i][j][who]
    dr = [i for i in range(2) if all(better(p(i, j, 0), p(1 - i, j, 0)) for j in range(2))]
    dc = [j for j in range(2) if all(better(p(i, j, 1), p(i, 1 - j, 1)) for i in range(2))]
    ns = [[i, j] for i in range(2) for j in range(2)
          if not better(p(1 - i, j, 0), p(i, j, 0)) and not better(p(i, 1 - j, 1), p(i, j, 1))]
    return (dr[0] if dr else None, dc[0] if dc else None, ns)


# ------------------------------------------------------------------ checks
areas = bank['areas']
single_cards = set()
for cd in bank['cards']:
    cid = cd['id']
    assert cd['area'] in areas, '%s: area off the list' % cid
    panels = cd['panel']['show'] + cd['panel'].get('after', [])
    assert panels, '%s: nothing on the panel' % cid
    for m in panels:
        assert len(m['rows']) == 2 and len(m['cols']) == 2, (
            '%s: this course is two choices each' % cid)
        assert len(m['cells']) == 2 and all(len(r) == 2 for r in m['cells']), (
            '%s: a matrix that is not two by two' % cid)
        if m.get('single'):
            single_cards.add(cid)
            assert all(c[1] is None for r in m['cells'] for c in r), (
                '%s: a one-player table carries the other player\u2019s payoff' % cid)
            continue
        dr, dc, ns = solve(m)
        # a card may decline to mark something; it may never mark it wrongly,
        # and an unmarked panel may never be read as "there is none"
        if m['showDom']:
            assert (m['domRow'], m['domCol']) == (dr, dc), (
                '%s: panel says %s / %s, its numbers say %s / %s'
                % (cid, m['domRow'], m['domCol'], dr, dc))
        else:
            assert m['domRow'] is None and m['domCol'] is None, (
                '%s: dominance marked on a panel that is not showing it' % cid)
        if m['showNash']:
            assert sorted(m['nash']) == sorted(ns), (
                '%s: panel marks %s, its numbers give %s' % (cid, m['nash'], ns))
        else:
            assert m['nash'] == [], '%s: an equilibrium marked on a panel not showing one' % cid
assert len(single_cards) == 1, (
    'exactly one card asks about a single player\u2019s payoffs, not %s' % sorted(single_cards))

# the three structural cases the module is built to teach must each be present
shapes = {'two equilibria': 0, 'no equilibrium': 0, 'one dominant only': 0}
for cd in bank['cards']:
    for m in cd['panel']['show']:
        if m.get('single'):
            continue
        dr, dc, ns = solve(m)
        if len(ns) == 2:
            shapes['two equilibria'] += 1
        if len(ns) == 0 and m['showNash']:
            shapes['no equilibrium'] += 1
        if (dr is None) != (dc is None):
            shapes['one dominant only'] += 1
for k, v in shapes.items():
    assert v >= 1, 'no card in the deck shows the case: %s' % k

PINNED = bank['pinned']
ids = [c['id'] for c in bank['cards']]
assert len(set(PINNED)) == len(PINNED), 'a card is pinned twice: %s' % PINNED
for pid in PINNED:
    assert pid in ids, 'the deck is pinned to open with %s, which is not in it' % pid
# the reading card opens, and marks nothing; the dilemma follows it
_first = bank['cards'][ids.index(PINNED[0])]['panel']['show'][0]
assert not _first['showDom'] and not _first['showNash'], (
    '%s opens the deck as the reading card but its panel marks a dominant strategy or an '
    'equilibrium' % PINNED[0])
assert bank['cards'][ids.index(PINNED[1])]['panel']['show'][0]['minimize'], (
    '%s follows it as the classic dilemma but is not the minimizing game' % PINNED[1])

head = io.open(os.path.join(HERE, 'page_pay_head.html'), encoding='utf-8').read()
tail = io.open(os.path.join(HERE, 'page_pay_tail.js'), encoding='utf-8').read()
js = ('const CARDS = %s;\n\nconst TRAPS = %s;\n\nconst AREAS = %s;\n\n'
      'const PINNED = %s;\n\nconst BANDS = %s;\n\n'
      % (json.dumps(bank['cards'], ensure_ascii=False, indent=1),
         json.dumps(bank['traps'], ensure_ascii=False, indent=1),
         json.dumps(bank['areas'], ensure_ascii=False),
         json.dumps(PINNED, ensure_ascii=False),
         json.dumps(BANDS, ensure_ascii=False, indent=1)))
html = head + js + tail

probe = html.replace('http://www.w3.org/2000/svg', '')
for bad in ['http://', 'https://', '<link', 'localStorage', 'sessionStorage', 'fetch(',
            'XMLHttpRequest', '@font-face', '<script src']:
    assert bad not in probe, 'the page is not self-contained: %s' % bad

# the toggle this format uses, and the one it must not
assert '>AP-style<' in html, 'the toggle must read exactly "AP-style"'
assert 'AP Exam Difficulty' not in html, 'this is a quiz-card module, not a step-through'
# the two required lines, and nothing the course description leaves out
assert 'This is practice feedback, not an AP score prediction.' in html
assert 'AP&reg; is a trademark registered by the College Board' in html
low = html.lower()
for off in S.OFF_COURSE:
    assert off not in low, 'the page mentions something off the course description: %s' % off

io.open(OUT, 'w', encoding='utf-8').write(html)
print('wrote %s' % OUT)
print('  %d cards, %d options, %d bytes' % (len(bank['cards']), len(bank['cards']) * 4, len(html)))
print('  shapes covered: %s' % ', '.join('%s x%d' % (k, v) for k, v in sorted(shapes.items())))
print('  the deck opens with %s and shuffles the other %d'
      % (' then '.join(PINNED), len(bank['cards']) - len(PINNED)))
