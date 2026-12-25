# -*- coding: utf-8 -*-
"""Assemble unit4-oligopoly-collusion.html from the verified bank, the head
and the tail. Every figure in GEO comes from the same module the question bank
uses, so a panel and the question beside it cannot disagree."""
from __future__ import print_function
import io, json, os
from fractions import Fraction as F
import verify_olig as V          # importing it re-runs its assertions
import olig_steps as S

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Microeconomics-Trainers/unit4-oligopoly-collusion.html'
bank = json.load(io.open(os.path.join(HERE, 'olig_bank.json'), encoding='utf-8'))
f = lambda x: float(F(x))

NAMES = ['Harrow', 'Kelso']
FRAME = dict(a=f(S.A0), slope=f(S.SL), mc=f(S.MC), xmax=13.0, ymax=26.0, tick=2.0, vtick=4.0)


def market(marks, **extra):
    g = dict(panel='market', marks=marks)
    g.update(FRAME)
    g.update(extra)
    return g


def mark(key, q, p, label, profitKey=None, profit=None, profitNote=None,
         slices=None, flagLeft=False):
    return dict(key=key, q=f(q), p=f(p), label=label, profitKey=profitKey,
                profit=None if profit is None else f(profit),
                profitNote=profitNote, slices=slices, flagLeft=flagLeft)


def slice_(frm, to, label, needs=None, cls='profit'):
    return dict(**{'from': f(frm), 'to': f(to), 'label': label, 'needs': needs, 'cls': cls})


SHARE_SQ = [s * s for s in S.SHARES]
GEO = {
    'O1': dict(panel='shares', names=['Firm ' + x for x in S.FIRMS], shares=S.SHARES,
               cr4=S.CR4, hhi=S.HHI,
               waiting='Six firms and their shares. CR4 and HHI are filled in as you work '
                       'each one out.'),
    'O2': dict(panel='shares', markets=[
        dict(name='Market A', shares=S.MKT_A, cr4=sum(S.MKT_A), hhi=S.HHI_A),
        dict(name='Market B', shares=S.MKT_B, cr4=sum(S.MKT_B), hhi=S.HHI_B)],
        waiting='Two markets with four firms each. Their measures are filled in as you '
                'calculate them.'),
    'O3': dict(panel='shares', names=['Firm ' + x for x in S.FIRMS], shares=S.SHARES,
               cr4=S.CR4, hhi=S.HHI, merge=[S.MA, S.MB], delta=S.DELTA, newHhi=S.HHI_NEW,
               newShares=S.MERGED_SHARES,
               newNames=['Firm %s + %s' % (S.BUYER, S.TARGET) if x == S.MA + S.MB
                         else 'Firm ' + S.FIRMS[S.SHARES.index(x)]
                         for x in S.MERGED_SHARES],
               waiting='The same six firms, before the merger. The index moves as you work '
                       'the change out.'),
    'O4': market([mark('collude', S.QC, S.PCOL, 'the agreement',
                       profitKey='colludeProfit', profit=S.JOINT,
                       profitNote='joint profit of %s, shaded' % S.d(S.JOINT),
                       slices=[slice_(0, S.QC, '%s joint' % S.d(S.JOINT))])]),
    'O5': market([mark('war', S.QW, S.price(S.QW), 'the price war',
                       profitKey='warProfit', profit=0,
                       profitNote='no rectangle at all: price has reached marginal cost',
                       flagLeft=True)]),
    'O6': dict(panel='matrix', ledger=[], marks=[
        mark('nash', S.QN, S.PNASH, 'each choosing alone',
             profitKey='nashProfit', profit=S.PROF_N * 2,
             profitNote='%s each, %s between them' % (S.d(S.PROF_N), S.d(S.PROF_N * 2)),
             slices=[slice_(0, S.qn, S.d(S.PROF_N)),
                     slice_(S.qn, S.QN, S.d(S.PROF_N))])],
        waiting='The same market. The payoff matrix takes over once both outputs are in.',
        **FRAME),
    'O7': market([mark('cartel3', S.QC, S.PCOL, 'three acting as one',
                       profitKey='cartel3Profit', profit=S.JOINT,
                       profitNote='%s each, %s for the group' % (S.d(S.PROF3), S.d(S.JOINT)),
                       slices=[slice_(0, S.EACH3, S.d(S.PROF3)),
                               slice_(S.EACH3, 2 * S.EACH3, S.d(S.PROF3)),
                               slice_(2 * S.EACH3, S.QC, S.d(S.PROF3))])]),
    'O8': market([mark('cheat', S.QCHEAT, S.PCHEAT, 'one firm cheating',
                       profitKey='cheatProfit', profit=S.CHEATER + 2 * S.HONEST,
                       profitNote='%s to the cheat, %s to each firm that kept to it'
                                  % (S.d(S.CHEATER), S.d(S.HONEST)),
                       slices=[slice_(0, S.EACH3, S.d(S.HONEST), needs='cheatOthers'),
                               slice_(S.EACH3, 2 * S.EACH3, S.d(S.HONEST), needs='cheatOthers'),
                               slice_(2 * S.EACH3, S.QCHEAT, S.d(S.CHEATER))])]),
    'O9': dict(panel='matrix', marks=[], ledger=[
        dict(key='rounds', label='Cooperate in every round',
             pays=[f(S.COOP)] * S.ROUNDS, total=f(S.ALWAYS), defectAt=None,
             note='%s a round for five rounds, %s in all' % (S.d(S.COOP), S.d(S.ALWAYS))),
        dict(key='early', label='Produce 4 in round 1, then both at 4',
             pays=[f(S.DEFECT)] + [f(S.NASHPAY)] * (S.ROUNDS - 1), total=f(S.EARLY), defectAt=1,
             note='%s once, then %s for the rest: %s' % (S.d(S.DEFECT), S.d(S.NASHPAY),
                                                         S.d(S.EARLY))),
        dict(key='late', label='Cooperate, then produce 4 in the final round',
             pays=[f(S.COOP)] * (S.ROUNDS - 1) + [f(S.DEFECT)], total=f(S.LATE),
             defectAt=S.ROUNDS,
             note='%s four times, then %s: %s' % (S.d(S.COOP), S.d(S.DEFECT), S.d(S.LATE)))],
        waiting='The same matrix, now played five times over. Each path is tallied as you '
                'work it out.',
        **FRAME),
}

ORDER = [dict(fixed='O1'), dict(shuffle=['O2', 'O3']), dict(fixed='O4'), dict(fixed='O5'),
         dict(fixed='O6'), dict(fixed='O7'), dict(fixed='O8'), dict(fixed='O9')]
flat = [i for g in ORDER for i in (g.get('shuffle') or [g['fixed']])]
ids = [pr['id'] for pr in bank['problems']]
assert sorted(flat) == sorted(ids), 'the order misses or repeats a problem: %s' % flat
assert flat[-1] == 'O9', 'the beyond-the-exam problem must come last'

BANDS = [
    dict(min=90, label='Exam-ready', tone='good',
         note='Both measures are secure, and so is the difference between what a cartel earns '
              'and whether it holds together.'),
    dict(min=75, label='Solid', tone='good',
         note='The method is mostly there. Look at the slip named below, then run it again at '
              'AP Exam Difficulty.'),
    dict(min=55, label='Developing', tone='mid',
         note='Collusion, the Nash outcome and a price war are still running together somewhere. '
              'The tally below says where.'),
    dict(min=0, label='Not yet', tone='poor',
         note='Go back to CR4 against HHI, then to the three duopoly outcomes in order, before '
              'drilling again.'),
]
assert [b['min'] for b in BANDS] == [90, 75, 55, 0]
assert all(set(b) == {'min', 'label', 'tone', 'note'} for b in BANDS), (
    'the end screen reads min, label, tone and note off each band')

# ------------------------------------------------------------------ checks
for pr in bank['problems']:
    pid = pr['id']
    g = GEO[pid]
    assert g['panel'] == bank['panels'][pid], '%s: the panel disagrees with the bank' % pid
    pr['given'] = bank['given'].get(pid, [])

    if g['panel'] == 'shares':
        if g.get('markets'):
            for m in g['markets']:
                assert sum(m['shares']) == m['cr4'], '%s: %s does not add to its CR4' % (pid, m['name'])
                assert sum(s * s for s in m['shares']) == m['hhi'], (
                    '%s: %s does not square to its HHI' % (pid, m['name']))
        else:
            assert sum(sorted(g['shares'], reverse=True)[:4]) == g['cr4'], (
                '%s: the table does not add to its CR4' % pid)
            assert sum(SHARE_SQ) == g['hhi'], '%s: the table does not square to its HHI' % pid
            if g.get('merge'):
                assert 2 * g['merge'][0] * g['merge'][1] == g['delta'], (
                    '%s: the change printed is not 2ab' % pid)
                assert g['hhi'] + g['delta'] == g['newHhi'], (
                    '%s: the new index is not the old one plus the change' % pid)
                assert sum(s * s for s in g['newShares']) == g['newHhi'], (
                    '%s: the merged shares do not square to the new index' % pid)
                assert sum(g['newShares']) == sum(g['shares']), (
                    '%s: the merger changed the size of the market' % pid)
                assert len(g['newNames']) == len(g['newShares'])
    else:
        # every marked point sits on the demand curve the panel draws
        for m in g['marks']:
            assert abs(m['p'] - (g['a'] - g['slope'] * m['q'])) < 1e-9, (
                '%s: %s is off the demand curve' % (pid, m['key']))
            if m['profitKey'] is not None:
                assert abs((m['p'] - g['mc']) * m['q'] - m['profit']) < 1e-9, (
                    '%s: the rectangle is not the profit it prints' % pid)
                if m['slices']:
                    widths = [sl['to'] - sl['from'] for sl in m['slices']]
                    assert abs(sum(widths) - m['q']) < 1e-9, (
                        '%s: the slices do not cover the quantity' % pid)
                    edges = sorted((sl['from'], sl['to']) for sl in m['slices'])
                    for (a1, b1), (a2, b2) in zip(edges, edges[1:]):
                        assert abs(b1 - a2) < 1e-9, '%s: the slices overlap or leave a gap' % pid
            assert 0 <= m['q'] <= g['xmax'] and 0 <= m['p'] <= g['ymax'], (
                '%s: %s is off the panel' % (pid, m['key']))

    if g.get('ledger'):
        for r in g['ledger']:
            assert abs(sum(r['pays']) - r['total']) < 1e-9, (
                '%s: the %s row does not add to its total' % (pid, r['key']))
            assert len(r['pays']) == S.ROUNDS, '%s: the %s row is not %d rounds long' % (
                pid, r['key'], S.ROUNDS)

    # every reveal has to be something this panel actually draws
    drawable = set()
    if g['panel'] == 'shares':
        drawable |= {'cr4', 'hhi', 'cr4both', 'hhiA', 'hhiB', 'contrast', 'delta', 'newhhi'}
    drawable |= {m['key'] for m in g.get('marks', [])}
    drawable |= {m['profitKey'] for m in g.get('marks', []) if m['profitKey']}
    drawable |= {sl['needs'] for m in g.get('marks', []) for sl in (m['slices'] or [])
                 if sl['needs']}
    if g['panel'] == 'matrix':
        drawable |= {'matrix', 'nashCell', 'deviate'}
        drawable |= {r['key'] for r in g.get('ledger', [])}
    asked = ({st['reveal'] for st in pr['steps'] if st['reveal']} | set(pr['given'])
             | {k for st in pr['steps'] for k in st.get('before', [])})
    for st in pr['steps']:
        for k in ([st['reveal']] if st['reveal'] else []) + st.get('before', []):
            assert k in drawable, (
                '%s %s draws %r, which this panel does not draw' % (pid, st['id'], k))
    for k in pr['given']:
        assert k in drawable, '%s is given %r, which this panel does not draw' % (pid, k)
    # and the other way: a mark no step ever asks for would never be drawn, so
    # it is dead data dressed up as a diagram
    for m in g.get('marks', []):
        assert m['key'] in asked, (
            '%s draws %r, which no step reveals' % (pid, m['key']))
        if m['profitKey']:
            assert m['profitKey'] in asked, (
                '%s shades %r, which no step reveals' % (pid, m['profitKey']))
    for r in g.get('ledger', []):
        assert r['key'] in asked, '%s tallies %r, which no step reveals' % (pid, r['key'])

# the matrix the page draws has to be the matrix the questions are about
M = bank['matrix']
assert M['choices'] == [3, 4] and len(M['rows']) == 2 and all(len(r) == 2 for r in M['rows'])
i, j = M['nash']
for a in (0, 1):
    for b in (0, 1):
        q1, q2 = M['choices'][a], M['choices'][b]
        p = S.price(q1 + q2)
        assert F(M['rows'][a][b][0]) == p * q1 and F(M['rows'][a][b][1]) == p * q2, (
            'the matrix cell (%d, %d) is not what the demand curve gives' % (q1, q2))
# and it has to be an equilibrium: neither firm gains by moving alone
for a in (0, 1):
    assert F(M['rows'][i][j][0]) >= F(M['rows'][a][j][0]), 'the marked cell is not a best reply'
for b in (0, 1):
    assert F(M['rows'][i][j][1]) >= F(M['rows'][i][b][1]), 'the marked cell is not a best reply'

head = io.open(os.path.join(HERE, 'page_olig_head.html'), encoding='utf-8').read()
tail = io.open(os.path.join(HERE, 'page_olig_tail.js'), encoding='utf-8').read()
js = ('const ORDER = %s;\n\nconst PROBLEMS = %s;\n\nconst GEO = %s;\n\n'
      'const MATRIX = %s;\n\nconst NAMES = %s;\n\nconst TRAPS = %s;\n\nconst BANDS = %s;\n\n'
      % (json.dumps(ORDER),
         json.dumps(bank['problems'], ensure_ascii=False, indent=1),
         json.dumps(GEO, ensure_ascii=False, indent=1),
         json.dumps(M, ensure_ascii=False, indent=1),
         json.dumps(NAMES, ensure_ascii=False),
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
