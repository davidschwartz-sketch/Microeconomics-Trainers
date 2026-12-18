# -*- coding: utf-8 -*-
"""Emit unit4-regulating-a-monopoly.html FROM the verified bank."""
from __future__ import print_function
import io, json, os
from fractions import Fraction as F
import verify_reg as V

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = '/home/user/Microeconomics-Trainers'
OUT = os.path.join(REPO, 'unit4-regulating-a-monopoly.html')

bank = json.load(io.open(os.path.join(HERE, 'reg_bank.json'), encoding='utf-8'))
PROBLEMS, TRAPS = bank['problems'], bank['traps']
f = float
A, B, MC, FC = V.A, V.B, V.MC0, V.FC
p, atc = V.p, V.atc

MARKETS = {
    'nat':   dict(a=f(A), b=f(B), mc=f(MC), fc=f(FC)),
    'ord':   dict(a=f(A), b=f(B), mc=f(MC), fc=0.0),
    'ord20': dict(a=f(A), b=f(B), mc=f(MC), fc=f(V.LUMP)),
    'ceil':  dict(a=f(A), b=f(B), mcSlope=f(V.SLOPE), fc=0.0),
}

GEO = {
    'R1': dict(q=f(V.Q1), p=f(p(V.Q1)), atcQ=f(atc(V.Q1)), profit=f(V.profit(V.Q1)),
               cs=f(V.cs(V.Q1))),
    'R2': dict(q=f(V.Q2), p=f(p(V.Q2)), atcQ=f(atc(V.Q2)), profit=0.0, cs=f(V.cs(V.Q2)),
               roots=[f(r) for r in sorted(V.ROOTS)]),
    'R3': dict(q=f(V.Q3), p=f(p(V.Q3)), atcQ=f(atc(V.Q3)), profit=f(V.profit(V.Q3)),
               cs=f(V.cs(V.Q3))),
    'R4': dict(points=[dict(q=f(V.Q1), p=f(p(V.Q1)), label='$%g total' % f(V.TS[1])),
                       dict(q=f(V.Q2), p=f(p(V.Q2)), label='$%g total' % f(V.TS[2])),
                       dict(q=f(V.Q3), p=f(p(V.Q3)), label='$%g total' % f(V.TS[3]))],
               q=f(V.Q1), p=f(p(V.Q1)),
               wedges=[dict(key='dwl', q=f(V.Q1), p=f(p(V.Q1)), qEff=f(V.Q3),
                            pEff=f(p(V.Q3)), dwl=f(V.DWL1)),
                       dict(key='dwl2', q=f(V.Q2), p=f(p(V.Q2)), qEff=f(V.Q3),
                            pEff=f(p(V.Q3)), dwl=f(V.DWL2))]),
    'R5': dict(twoQ=[4.0, 8.0]),
    'R6': dict(q=f(V.Q6), p=f(p(V.Q6)), atcQ=f(MC), profit=f(V.profit(V.Q6, 0)),
               cs=f(V.cs(V.Q6))),
    'R7': dict(ceil=f(V.CEIL), q=f(V.Q7), p=f(V.CEIL), atcQ=f(V.vcr(V.Q7) / V.Q7),
               profit=f(V.profr(V.Q7, V.CEIL)), qEff=f(V.Q7e), pEff=f(p(V.Q7e)),
               qu=f(V.Q7u), pu=f(p(V.Q7u)), mrAtQ=f(V.mr(V.Q7)),
               wedges=[dict(key='dwl', q=f(V.Q7), p=f(V.CEIL), qEff=f(V.Q7e),
                            pEff=f(p(V.Q7e)), dwl=f(V.DWL7))]),
    'R8': dict(q=f(V.Q6), p=f(p(V.Q6)),
               shifts=[dict(mc=f(MC - V.SUB), q=f(V.Q8s), p=f(p(V.Q8s)), label='subsidy'),
                       dict(mc=f(MC + V.TAX), q=f(V.Q8t), p=f(p(V.Q8t)), label='tax')]),
    'R9': dict(q=f(V.Q9), p=f(p(V.Q9)), atcQ=f(MC + V.LUMP / V.Q9),
               profit=f(V.profit(V.Q9, V.LUMP))),
}

ORDER = [dict(fixed='R6'), dict(fixed='R1'), dict(shuffle=['R2', 'R3', 'R5']),
         dict(fixed='R4'), dict(shuffle=['R7', 'R8', 'R9'])]

# ------------------------------------------------------------------ the joins
ids = [pr['id'] for pr in PROBLEMS]
flat = [i for g in ORDER for i in (g.get('shuffle') or [g['fixed']])]
assert sorted(flat) == sorted(ids), 'the order misses or repeats a problem: %s' % flat
for pr in PROBLEMS:
    assert pr['market'] in MARKETS, '%s names a market with no geometry' % pr['id']
    assert pr['id'] in GEO, '%s has no diagram data' % pr['id']
    g, mk = GEO[pr['id']], MARKETS[pr['market']]
    if 'q' in g:
        assert abs(g['p'] - (mk['a'] - mk['b'] * g['q'])) < 1e-9, (
            '%s: the marked point is not on its own demand curve' % pr['id'])
    if 'atcQ' in g and mk.get('mcSlope') is None:
        assert abs(g['atcQ'] - (mk['mc'] + mk['fc'] / g['q'])) < 1e-9, (
            '%s: the ATC mark is not on its own ATC curve' % pr['id'])
    if 'atcQ' in g and 'profit' in g:
        assert abs((g['p'] - g['atcQ']) * g['q'] - g['profit']) < 1e-9, (
            '%s: the profit rectangle does not equal the profit' % pr['id'])
    for w in g.get('wedges', []):
        mcAt = (mk['mcSlope'] * w['qEff']) if mk.get('mcSlope') is not None else mk['mc']
        assert abs(w['pEff'] - mcAt) < 1e-9, (
            '%s: a wedge apex is not where demand meets MC' % pr['id'])
        assert abs(w['p'] - (mk['a'] - mk['b'] * w['q'])) < 1e-9, (
            '%s: a wedge corner is not on the demand curve' % pr['id'])
        mcq = (mk['mcSlope'] * w['q']) if mk.get('mcSlope') is not None else mk['mc']
        tri = 0.5 * (w['qEff'] - w['q']) * (w['p'] - mcq)
        assert abs(tri - w['dwl']) < 1e-9, (
            '%s: a wedge is labelled %s but measures %.3f' % (pr['id'], w['dwl'], tri))
    rev = {st['reveal'] for st in pr['steps']}
    for w in g.get('wedges', []):
        assert w['key'] in rev, '%s: a wedge keyed %r that no step reveals' % (pr['id'], w['key'])
    for st in pr['steps']:
        if st['reveal'] is None:
            continue
        base = st['reveal'].split(':')[0]      # a staged key is drawn by its base
        assert "'%s'" % base in io.open(os.path.join(HERE, 'page_reg_tail.js'),
                                                encoding='utf-8').read(), (
            '%s %s reveals %r and the page never mentions it' % (pr['id'], st['id'], st['reveal']))

FRAME = dict(xmax=f(A / B * F(11, 10)), ymax=f(A * F(11, 10)))
for k, mk in MARKETS.items():
    assert mk['a'] / mk['b'] <= FRAME['xmax'] and mk['a'] <= FRAME['ymax'], k
for pid, g in GEO.items():
    for q in [g.get('q'), g.get('qEff'), g.get('qu')] + [x['q'] for x in g.get('shifts', [])] \
             + [x['q'] for x in g.get('points', [])] + (g.get('roots') or []) + (g.get('twoQ') or []):
        if q is not None:
            assert 0 < q < FRAME['xmax'], '%s: Q = %s is off the panel' % (pid, q)

BANDS = [
    dict(min=90, label='Exam-ready', tone='good',
         note='The three benchmarks are secure: which rule sets which price, what each leaves '
              'the firm, and why the self-sustaining one is the one regulators reach for.'),
    dict(min=75, label='Solid', tone='good',
         note='The rules are mostly apart. Look at the slip named below, then run it again at '
              'AP Exam Difficulty.'),
    dict(min=55, label='Developing', tone='mid',
         note='P = ATC and P = MC are still running together somewhere. The tally below says '
              'where.'),
    dict(min=0, label='Not yet', tone='poor',
         note='Go back to the three benchmarks — the firm’s own MR = MC, then P = ATC, then '
              'P = MC — before drilling again.'),
]
assert BANDS[0]['min'] == 90

problems = [dict(id=pr['id'], title=pr['title'], scenario=pr['scenario'], setup=pr['setup'],
                 market=pr['market'], given=[],
                 steps=[dict(id=st['id'], review=st['review'], ap=st['ap'], key=st['key'],
                             keyWhy=st['keyWhy'], reveal=st['reveal'],
                             wrong=[dict(text=w['text'], trap=w['trap'], why=w['why'])
                                    for w in st['wrong']])
                        for st in pr['steps']])
            for pr in PROBLEMS]

head = io.open(os.path.join(HERE, 'page_reg_head.html'), encoding='utf-8').read()
tail = io.open(os.path.join(HERE, 'page_reg_tail.js'), encoding='utf-8').read()
js = ('const ORDER = %s;\n\nconst PINNED_TAIL = [];\n\nconst PROBLEMS = %s;\n\n'
      'const MARKETS = %s;\n\nconst GEO = %s;\n\nconst TRAPS = %s;\n\nconst BANDS = %s;\n\n'
      'const FRAME = %s;\n'
      % (json.dumps(ORDER), json.dumps(problems, ensure_ascii=False, indent=1),
         json.dumps(MARKETS, ensure_ascii=False, indent=1),
         json.dumps(GEO, ensure_ascii=False, indent=1),
         json.dumps(TRAPS, ensure_ascii=False, indent=1),
         json.dumps(BANDS, ensure_ascii=False, indent=1),
         json.dumps(FRAME)))
html = head + js + tail

probe = html.replace('http://www.w3.org/2000/svg', '')
for bad in ['http://', 'https://', '<link', 'localStorage', 'sessionStorage', 'fetch(',
            'XMLHttpRequest', '@font-face', '<script src']:
    assert bad not in probe, 'the page is not self-contained: %s' % bad

io.open(OUT, 'w', encoding='utf-8').write(html)
steps = sum(len(pr['steps']) for pr in problems)
print('wrote %s' % OUT)
print('  %d problems, %d steps, %d options, %d bytes'
      % (len(problems), steps, steps * 4, len(html)))
print('  markets: %s' % ', '.join(sorted(MARKETS)))
print('  frame: Q to %.1f, $ to %.1f' % (FRAME['xmax'], FRAME['ymax']))
print('  order: %s' % ' | '.join('{%s}' % ','.join(g['shuffle']) if 'shuffle' in g else g['fixed']
                                 for g in ORDER))
