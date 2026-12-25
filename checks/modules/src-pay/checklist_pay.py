# -*- coding: utf-8 -*-
"""The build brief's checklist, re-derived from the SHIPPED page.

Nothing here imports the build. It parses the matrices out of the published
HTML and solves them from first principles, so it is checking the file a
student opens rather than the Python that made it.
"""
import io, json, re, itertools, sys

HTML = io.open('/home/user/Microeconomics-Trainers/unit4-payoff-matrices.html',
               encoding='utf-8').read()
m = re.search(r'const CARDS = (\[.*?\n\]);\n', HTML, re.S)
CARDS = json.loads(m.group(1))
BY = {c['id']: c for c in CARDS}

def solve(mat):
    better = (lambda a, b: a < b) if mat['minimize'] else (lambda a, b: a > b)
    p = lambda i, j, w: mat['cells'][i][j][w]
    dr = [i for i in (0, 1) if all(better(p(i, j, 0), p(1 - i, j, 0)) for j in (0, 1))]
    dc = [j for j in (0, 1) if all(better(p(i, j, 1), p(i, 1 - j, 1)) for i in (0, 1))]
    ns = [(i, j) for i, j in itertools.product((0, 1), (0, 1))
          if not better(p(1 - i, j, 0), p(i, j, 0)) and not better(p(i, 1 - j, 1), p(i, j, 1))]
    return (dr[0] if dr else None, dc[0] if dc else None, ns)

def grid(cid, which=0, after=False):
    c = BY[cid]
    return (c['panel']['after'] if after else c['panel']['show'])[which]

def name(mat, i, j):
    return '(%s, %s)' % (mat['rows'][i], mat['cols'][j])

fails = []
def check(label, cond, detail=''):
    print('  %s  %s%s' % ('[x]' if cond else '[ ] FAIL', label,
                          ('  -- ' + detail) if detail else ''))
    if not cond:
        fails.append(label)

print('\nRE-DERIVED FROM THE SHIPPED PAGE\n')

# card 2
g = grid('P2')
dr, dc, ns = solve(g)
check('Card 2: Confess dominant for both (minimizing), Nash = (Confess, Confess) = (15, 15)',
      g['minimize'] and g['rows'][dr] == 'Confess' and g['cols'][dc] == 'Confess'
      and ns == [(1, 1)] and g['cells'][1][1] == [15, 15],
      'row=%s col=%s nash=%s' % (g['rows'][dr], g['cols'][dc], [name(g, *n) for n in ns]))

# card 3
g = grid('P3'); dr, dc, ns = solve(g)
check('Card 3: High dominant for both, Nash = (High, High) = (32, 32)',
      g['rows'][dr] == 'High output' and g['cols'][dc] == 'High output'
      and ns == [(1, 1)] and g['cells'][1][1] == [32, 32])

# card 4
g = grid('P4'); dr, dc, ns = solve(g)
joint = {(i, j): sum(g['cells'][i][j]) for i, j in itertools.product((0, 1), (0, 1))}
best = max(joint, key=joint.get)
check('Card 4: Low dominant for both, Nash = (Low, Low) = (6, 6)',
      g['rows'][dr] == 'Low fare' and g['cols'][dc] == 'Low fare'
      and ns == [(1, 1)] and g['cells'][1][1] == [6, 6])
check('Card 4: best merged cell = (High, High) = 20, not a sum of all four cells',
      best == (0, 0) and joint[best] == 20
      and sum(joint.values()) == 64 and '$20' in BY['P4']['key'],
      'cells total %s; all four together %d' % (joint, sum(joint.values())))

# card 5, re-derived from the two one-player tables on the page
a, b = grid('P5'), grid('P5', after=True)
hi = [a['cells'][0][j][0] for j in (0, 1)]
lo = [a['cells'][1][j][0] for j in (0, 1)]
rise = b['cells'][0][0][0] - a['cells'][0][0][0]
k = 0
while not all(hi[j] + k > lo[j] for j in (0, 1)):
    k += 1
tie5 = any(hi[j] + 5 == lo[j] for j in (0, 1))
check('Card 5: minimum whole-dollar increase = $6 (and $5 is an exact tie, not dominance)',
      k == 6 and tie5 and not all(hi[j] + 5 > lo[j] for j in (0, 1))
      and rise == 6 and BY['P5']['key'] == '$6',
      'High %s, Low %s, minimum +$%d, page raises by $%d' % (hi, lo, k, rise))

# card 6
g = grid('P6'); dr, dc, ns = solve(g)
check('Card 6: Up dominant for Row only; Nash = (Up, Left) = (6, 3)',
      g['rows'][dr] == 'Up' and dc is None and ns == [(0, 0)] and g['cells'][0][0] == [6, 3])

# card 7
g = grid('P7'); dr, dc, ns = solve(g)
check('Card 7: no dominant strategy either side; two Nash, (Albany, Binghamton) = (4, 6) '
      'and (Binghamton, Albany) = (5, 8)',
      dr is None and dc is None and sorted(ns) == [(0, 1), (1, 0)]
      and g['cells'][0][1] == [4, 6] and g['cells'][1][0] == [5, 8])

# card 8
g = grid('P8'); dr, dc, ns = solve(g)
check('Card 8: no dominant strategy either side; NO equilibrium',
      dr is None and dc is None and ns == [])

# card 9
g0, g1 = grid('P9', 0), grid('P9', 1)
d0r, d0c, n0 = solve(g0)
d1r, d1c, n1 = solve(g1)
moved = [(i, j) for i, j in itertools.product((0, 1), (0, 1))
         if g0['cells'][i][j] != g1['cells'][i][j]]
check('Card 9 before: no dominant strategy, two Nash, (Rail, Rail) and (Truck, Truck)',
      d0r is None and d0c is None and sorted(n0) == [(0, 0), (1, 1)])
check('Card 9 after: Truck dominant for the row firm, unique Nash (Truck, Truck) = (70, 60)',
      g1['rows'][d1r] == 'Truck' and n1 == [(1, 1)] and g1['cells'][1][1] == [70, 60])
check('Card 9: the $20 fell only in the Rail row, and only on the row firm',
      sorted(moved) == [(0, 0), (0, 1)]
      and all(g1['cells'][0][j][0] == g0['cells'][0][j][0] - 20 for j in (0, 1))
      and all(g1['cells'][i][j][1] == g0['cells'][i][j][1]
              for i, j in itertools.product((0, 1), (0, 1))))

# card 11
g = grid('P11'); dr, dc, ns = solve(g)
check('Card 11: no dominant strategy either side; two Nash, (Up, Left) = (6, 6) and '
      '(Down, Right) = (4, 4); (6,6) better for BOTH',
      dr is None and dc is None and sorted(ns) == [(0, 0), (1, 1)]
      and g['cells'][0][0] == [6, 6] and g['cells'][1][1] == [4, 4]
      and g['cells'][0][0][0] > g['cells'][1][1][0]
      and g['cells'][0][0][1] > g['cells'][1][1][1])

# card 12
g = grid('P12'); dr, dc, ns = solve(g)
check('Card 12: Advertise dominant for both, Nash = (20, 20); (Not, Not) = (30, 30) jointly '
      'better but unstable',
      g['rows'][dr] == 'Advertise' and g['cols'][dc] == 'Advertise'
      and ns == [(0, 0)] and g['cells'][0][0] == [20, 20]
      and g['cells'][1][1] == [30, 30]
      and g['cells'][1][1][0] > g['cells'][0][0][0]
      and g['cells'][1][1][1] > g['cells'][0][0][1]
      and (1, 1) not in ns)

# the exclusions, the toggle, the palette, the end screen
BANNED = ['mixed strateg', 'mixed-strateg', 'randomi', 'probabilit', 'game tree',
          'extensive form', 'subgame', 'sequential game', 'backward induction',
          'three players', 'third player', 'coin flip', 'at random']
low = HTML.lower()
hit = [b for b in BANNED if b in low]
check('No mixed strategies, game trees, or more than two players or actions anywhere',
      not hit and all(len(mm['rows']) == 2 and len(mm['cols']) == 2
                      for c in CARDS for mm in c['panel']['show'] + c['panel'].get('after', [])),
      'found: %s' % hit if hit else '%d matrices, all 2x2' %
      sum(1 for c in CARDS for mm in c['panel']['show'] + c['panel'].get('after', [])))
check('Toggle reads exactly "AP-style"',
      '>AP-style<' in HTML and 'AP Exam Difficulty' not in HTML)
PAL = {'--bg': '#FBF6EE', '--surface': '#FFFFFF', '--surface-alt': '#F4EBDA',
       '--border': '#E7DCC6', '--ink': '#2B2118', '--ink-soft': '#6B5D4C',
       '--accent': '#D9A441', '--correct': '#2F7D4F', '--correct-soft': '#E5F2E9',
       '--incorrect': '#C23B3B', '--incorrect-soft': '#FBEAEA'}
missing = [k for k, v in PAL.items() if ('%s: %s' % (k, v)) not in HTML]
check('Palette hex values match exactly; system font stack only',
      not missing and '-apple-system' in HTML and 'Georgia' not in HTML
      and '@font-face' not in HTML, 'missing: %s' % missing if missing else '')
check('End screen: score, band, trap tally and both required lines',
      'resultsScore' in HTML and 'resultsBand' in HTML and 'trapBody' in HTML
      and 'This is practice feedback, not an AP score prediction.' in HTML
      and 'AP&reg; is a trademark registered by the College Board, which is not affiliated '
          'with and does not endorse this product.' in HTML)

print('')
if fails:
    print('  %d CHECKLIST ITEM(S) FAILED' % len(fails))
    sys.exit(1)
print('  all verified')
