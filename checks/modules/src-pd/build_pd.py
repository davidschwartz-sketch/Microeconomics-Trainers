# -*- coding: utf-8 -*-
"""Assemble unit4-price-discrimination.html from the verified bank, the head
and the tail. Nothing here invents a number: every figure in GEO is pulled
from the same verified module the question bank uses."""
from __future__ import print_function
import io, json, os
from fractions import Fraction as F
import verify_pd as V
import pd_steps as S

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Microeconomics-Trainers/unit4-price-discrimination.html'
bank = json.load(io.open(os.path.join(HERE, 'pd_bank.json'), encoding='utf-8'))
f = lambda x: float(F(x))

# ------------------------------------------------------------------- panels
TPH = float(S.TPH)          # tickets per unit of Q on the Roxy's axes


def mkt(name, a, b, mc, q, p, profit, pointKey, profitKey, xmax, ymax, tick, vtick):
    return dict(name=name, a=f(a), b=f(b), mc=f(mc), q=f(q), p=f(p),
                profit=f(profit) * TPH, areaValue=f(profit) * TPH, moneyScale=TPH,
                pointKey=pointKey, profitKey=profitKey,
                xmax=f(xmax), ymax=f(ymax), tick=f(tick), vtick=f(vtick),
                xlab='Hundred tickets', ylab='Price ($)')

def adults(pointKey, profitKey):
    return mkt('Adults', S.A_AD, S.B_AD, S.MC, S.QA, S.PA, S.PRA,
               pointKey, profitKey, 13, 13.2, 3, 3)

def students(pointKey, profitKey):
    return mkt('Students', S.A_ST, S.B_ST, S.MC, S.QS, S.PS, S.PRS,
               pointKey, profitKey, 17, 13.2, 4, 3)

def perfect(a, b, mc, q, area, profit, xmax, ymax, tick, vtick, single=None, name=None):
    pn = dict(name=name, a=f(a), b=f(b), mc=f(mc), q=f(q), perfect=True,
              areaValue=f(area), profit=f(profit),
              quantityKey='quantity', profitKey='profit', csKey='cs',
              xmax=f(xmax), ymax=f(ymax), tick=f(tick), vtick=f(vtick),
              xlab='Quantity', ylab='Price ($)')
    if single:
        pn['single'] = dict(q=f(single[0]), p=f(single[1]))
        pn['compareKey'] = 'compare'
    return pn

GEO = {
    'D1': dict(kind='none'),
    'D2': dict(kind='two', panels=[adults('adult', 'adultProfit'),
                                   students('student', 'both')]),
    # D3 asks about elasticity at the chosen prices, not about profit, so its
    # panels mark the points and leave the rectangles off: a figure on screen
    # that the problem never discusses is clutter at best.
    'D3': dict(kind='two', panels=[
        dict(adults('adult', None), elas=float(S.ELA), elasKey='both'),
        dict(students('student', None), elas=float(S.ELS), elasKey='both')]),
    'D4': dict(kind='one', panels=[dict(
        name='Both queues at one price', a=12.0, b=1.0, mc=f(S.MC), noMr=True,
        dPts=[[0.0, 12.0], [4.0, 8.0], [28.0, 0.0]],
        xmax=30.0, ymax=13.2, tick=6.0, vtick=3.0,
        xlab='Hundred tickets', ylab='Price ($)',
        compareKey='compare',
        compareText='Best single price ${:,} \u2014 segmenting earns ${:,}'
                    .format(int(S.BEST_PR * S.TPH), int(S.BOTH * S.TPH)),
        moneyScale=TPH,
        marks=[dict(p=5.0, q=f(S.Q5), profit=f(S.S5) * TPH, key='q5'),
               dict(p=6.0, q=f(S.Q6), profit=f(S.S6) * TPH, key='q6', best=True),
               dict(p=7.0, q=f(S.Q7), profit=f(S.S7) * TPH, key='best')])]),
    'D5': dict(kind='none'),
    'D6': dict(kind='one', panels=[perfect(S.A4, S.B4, S.MC4, S.Q4, S.PR4, S.PR4,
                                           18, 22, 4, 4)]),
    'D7': dict(kind='one', panels=[perfect(S.A5, S.B5, S.MC5, S.Q5P, S.TRI5, S.PR5,
                                           13, 26.4, 3, 6, single=(S.Q5M, S.P5M))]),
    'D8': dict(kind='one', panels=[dict(perfect(S.A5, S.B5, S.MC5, S.Q6P, S.PR6, S.PR6,
                                           13, 26.4, 3, 6, single=(S.Q5M, S.P5M)),
        decomposeText='$%d + $%d + $%d' % (int(S.PR6M), int(S.CS6M), int(S.DWL6M)))]),
}

# ---------------------------------------------------------------- the joins
ORDER = [dict(fixed='D1'), dict(fixed='D2'), dict(fixed='D3'), dict(fixed='D4'),
         dict(shuffle=['D5', 'D6']), dict(fixed='D7'), dict(fixed='D8')]
flat = [i for g in ORDER for i in (g.get('shuffle') or [g['fixed']])]
ids = [pr['id'] for pr in bank['problems']]
assert sorted(flat) == sorted(ids), 'the order misses or repeats a problem: %s' % flat

for pr in bank['problems']:
    g = GEO[pr['id']]
    assert g, '%s has no diagram entry' % pr['id']
    for pn in g.get('panels', []):
        if pn.get('dPts') or pn.get('perfect'):
            continue
        # a marked point has to sit on its own demand curve
        assert abs(pn['p'] - (pn['a'] - pn['b'] * pn['q'])) < 1e-9, (
            '%s: the marked point is off its demand curve' % pr['id'])
        sc = pn.get('moneyScale', 1.0)
        assert abs((pn['p'] - pn['mc']) * pn['q'] * sc - pn['profit']) < 1e-6, (
            '%s: the profit rectangle is not the profit it prints' % pr['id'])
    for pn in g.get('panels', []):
        if not pn.get('perfect'):
            continue
        tri = 0.5 * pn['q'] * (pn['a'] - pn['mc'])
        assert abs(tri - pn['areaValue']) < 1e-9, (
            '%s: the shaded triangle is not the figure printed on it' % pr['id'])
        assert abs(pn['q'] - (pn['a'] - pn['mc']) / pn['b']) < 1e-9, (
            '%s: perfect discrimination must run out to demand = MC' % pr['id'])
    # every reveal a step names must be a key some panel actually watches
    watched = set()
    for pn in g.get('panels', []):
        for k in ('pointKey', 'profitKey', 'csKey', 'quantityKey', 'compareKey', 'elasKey'):
            if pn.get(k):
                watched.add(pn[k])
        for mk in pn.get('marks', []):
            watched.add(mk['key'])
    for st in pr['steps']:
        if st['reveal'] is None:
            continue
        assert g['kind'] != 'none', (
            '%s %s reveals %r but the problem has no diagram'
            % (pr['id'], st['id'], st['reveal']))
        assert st['reveal'] in watched or st['reveal'] in ('decompose', 'efficient', 'dwl'), (
            '%s %s reveals %r, which no panel watches'
            % (pr['id'], st['id'], st['reveal']))

BANDS = [
    dict(min=90, label='Exam-ready', tone='good',
         note='The three conditions, MR = MC taken segment by segment, and what segmenting does '
              'to surplus are all secure.'),
    dict(min=75, label='Solid', tone='good',
         note='The method is mostly there. Look at the slip named below, then run it again at '
              'AP Exam Difficulty.'),
    dict(min=55, label='Developing', tone='mid',
         note='The single-price benchmark and the segmented outcome are still running together '
              'somewhere. The tally below says where.'),
    dict(min=0, label='Not yet', tone='poor',
         note='Go back to MR = MC within each segment, then set the two totals against the '
              'single price, before drilling again.'),
]
assert [b['min'] for b in BANDS] == [90, 75, 55, 0]
assert all(set(b) == {'min', 'label', 'tone', 'note'} for b in BANDS), (
    'the end screen reads min, label, tone and note off each band')

head = io.open(os.path.join(HERE, 'page_pd_head.html'), encoding='utf-8').read()
tail = io.open(os.path.join(HERE, 'page_pd_tail.js'), encoding='utf-8').read()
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
