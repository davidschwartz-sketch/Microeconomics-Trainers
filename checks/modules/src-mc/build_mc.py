# -*- coding: utf-8 -*-
"""Assemble unit4-monopolistic-competition.html from the verified bank, the
head and the tail. Every figure in GEO comes from the same module the question
bank uses, so the panel and the question cannot disagree."""
from __future__ import print_function
import io, json, os
from fractions import Fraction as F
import verify_mc as V
import mc_steps as S

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Microeconomics-Trainers/unit4-monopolistic-competition.html'
bank = json.load(io.open(os.path.join(HERE, 'mc_bank.json'), encoding='utf-8'))
f = lambda x: float(F(x))

def panel(a, slope, q, p, xmax, ymax, tick, vtick, **extra):
    g = dict(a=f(a), slope=f(slope), q=f(q), p=f(p),
             atcQ=f(S.atc(q)), profit=f((F(p) - S.atc(q)) * F(q)),
             qmin=f(S.QMIN), atcmin=f(S.ATCMIN),
             xmax=f(xmax), ymax=f(ymax), tick=f(tick), vtick=f(vtick),
             pointKey='point', atcKey='atc', profitKey='profit')
    g.update(extra)
    return g

GEO = {
    'M1': panel(S.A1, S.S1, S.Q1, S.P1, 11, 24, 2, 4),
    # the wide frame holds the pre-entry curve; the narrow one is for the tangency
    'M2': panel(S.A2, S.S2, S.Q2, S.P2, 7, 13, 1, 2,
                ghost=dict(a=f(S.A1), slope=f(S.S1)),
                wide=dict(xmax=11.5, ymax=24.0, tick=2.0, vtick=4.0)),
    'M3': panel(S.A2, S.S2, S.Q2, S.P2, 7, 13, 1, 2,
                pointKey='point', atcKey='atc', profitKey=None),
    'M4': panel(S.A2, S.S2, S.Q2, S.P2, 7, 13, 1, 2,
                pointKey='point', atcKey=None, profitKey=None),
    'M5': panel(S.A5, S.S5, S.Q5, S.P5, 5, 13, 1, 2, showAvc=True),
    'M6': panel(S.A6, S.S6, S.Q6, S.P6, 7, 14, 1, 2),
    'M7': panel(S.A6, S.S6, S.Q6, S.P6, 7, 14, 1, 2,
                ghost=dict(a=f(S.A2), slope=f(S.S2)),
                pointKey='point', atcKey=None, profitKey=None,
                elasAfter=f(S.E_AFTER), elasBefore=f(S.E_BEFORE)),
    'M8': panel(S.A2, S.S2, S.Q2, S.P2, 7, 13, 1, 2,
                pointKey='point', atcKey='atc', profitKey=None),
}

ORDER = [dict(fixed='M1'), dict(fixed='M2'), dict(shuffle=['M3', 'M4', 'M5']),
         dict(fixed='M6'), dict(fixed='M7'), dict(fixed='M8')]
flat = [i for g in ORDER for i in (g.get('shuffle') or [g['fixed']])]
ids = [pr['id'] for pr in bank['problems']]
assert sorted(flat) == sorted(ids), 'the order misses or repeats a problem: %s' % flat

for pr in bank['problems']:
    g = GEO[pr['id']]
    # the marked point has to sit on its own demand curve and come from MR = MC
    assert abs(g['p'] - (g['a'] - g['slope'] * g['q'])) < 1e-9, (
        '%s: the marked point is off its own demand curve' % pr['id'])
    assert abs(g['q'] - (g['a'] - 2) / (2 * g['slope'] + 1)) < 1e-9, (
        '%s: the marked quantity is not where MR meets MC' % pr['id'])
    # ATC on the panel must be ATC from the cost function
    assert abs(g['atcQ'] - f(S.atc(F(g['q']).limit_denominator()))) < 1e-9, (
        '%s: the ATC reading is not this firm\'s ATC' % pr['id'])
    assert abs((g['p'] - g['atcQ']) * g['q'] - g['profit']) < 1e-9, (
        '%s: the rectangle is not the profit it prints' % pr['id'])
    watched = {g[k] for k in ('pointKey', 'atcKey', 'profitKey') if g.get(k)}
    watched |= {'shift', 'tangency', 'minatc', 'gap', 'pc', 'compare', 'avc',
                'elasAfter', 'elasBefore', 'mcgap', 'atcgap'}
    for st in pr['steps']:
        if st['reveal'] is None:
            continue
        assert st['reveal'] in watched, (
            '%s %s reveals %r, which this panel does not watch'
            % (pr['id'], st['id'], st['reveal']))
    if any(st['reveal'] == 'shift' for st in pr['steps']):
        assert g.get('ghost'), '%s reveals a shift with no earlier curve to show' % pr['id']
    if any(st['reveal'] == 'avc' for st in pr['steps']):
        assert g.get('showAvc'), '%s reveals AVC without drawing it' % pr['id']

# the tangency has to be real: equal heights AND equal slopes
g2 = GEO['M2']
assert abs(g2['atcQ'] - g2['p']) < 1e-9, 'M2: demand must meet ATC at the long-run quantity'
assert abs(f(S.atc_slope(S.Q2)) + g2['slope']) < 1e-9, (
    'M2: the ATC slope there must equal the demand slope, or the picture lies')

BANDS = [
    dict(min=90, label='Exam-ready', tone='good',
         note='The short run, what entry does to demand, and the tangency long run are secure '
              '\u2014 and so is what the zero profit still does not buy.'),
    dict(min=75, label='Solid', tone='good',
         note='The story is mostly there. Look at the slip named below, then run it again at '
              'AP Exam Difficulty.'),
    dict(min=55, label='Developing', tone='mid',
         note='Zero profit and efficiency are still running together somewhere. The tally below '
              'says where.'),
    dict(min=0, label='Not yet', tone='poor',
         note='Go back to MR = MC, then to the tangency, then to the gap between the firm\u2019s '
              'quantity and least-cost scale, before drilling again.'),
]
assert [b['min'] for b in BANDS] == [90, 75, 55, 0]
assert all(set(b) == {'min', 'label', 'tone', 'note'} for b in BANDS), (
    'the end screen reads min, label, tone and note off each band')

head = io.open(os.path.join(HERE, 'page_mc_head.html'), encoding='utf-8').read()
tail = io.open(os.path.join(HERE, 'page_mc_tail.js'), encoding='utf-8').read()
js = ('const ORDER = %s;\n\nconst PROBLEMS = %s;\n\nconst GEO = %s;\n\n'
      'const TRAPS = %s;\n\nconst BANDS = %s;\n\n'
      % (json.dumps(ORDER),
         json.dumps(bank['problems'], ensure_ascii=False, indent=1),
         json.dumps(GEO, ensure_ascii=False, indent=1),
         json.dumps(bank['traps'], ensure_ascii=False, indent=1),
         json.dumps(BANDS, ensure_ascii=False, indent=1)))
html = head + js + tail

probe = html.replace('http://www.w3.org/2000/svg', '')
for bad in ['http://', 'https://', '<link', 'localStorage', 'sessionStorage', 'fetch(',
            'XMLHttpRequest', '@font-face', '<script src']:
    assert bad not in probe, 'the page is not self-contained: %s' % bad

io.open(OUT, 'w', encoding='utf-8').write(html)
steps = sum(len(pr['steps']) for pr in bank['problems'])
print('wrote %s' % OUT)
print('  %d problems, %d steps, %d options, %d bytes'
      % (len(bank['problems']), steps, steps * 4, len(html)))
print('  order: %s' % ' | '.join('{%s}' % ','.join(g['shuffle']) if 'shuffle' in g else g['fixed']
                                 for g in ORDER))
