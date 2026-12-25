# -*- coding: utf-8 -*-
"""Every payoff matrix in Unit 4 Module 9, solved from scratch.

Nothing here is asserted from the build brief and then echoed back. Each game
is written down as four cells, and the dominant strategies and the Nash
equilibria are found by exhaustive search over the game itself. The claims the
module makes are then checked AGAINST that search. A claim that does not
survive stops the build.

Every game is two players, two strategies each, pure strategies only.
"""
from __future__ import print_function
import itertools

ROW, COL = 0, 1


class Game(object):
    def __init__(self, name, rows, cols, cells, minimize=False, note=''):
        assert len(rows) == 2 and len(cols) == 2, 'this course is 2x2 only'
        self.name, self.rows, self.cols = name, list(rows), list(cols)
        self.minimize = bool(minimize)
        self.note = note
        # cells[(i, j)] = (row player's payoff, column player's payoff)
        self.cells = {}
        for i in range(2):
            for j in range(2):
                v = cells[(i, j)]
                assert len(v) == 2, '%s: a cell must hold both players' % name
                self.cells[(i, j)] = (v[0], v[1])

    # ---- the only comparison in the file; every result below runs through it
    def better(self, a, b):
        """Is a a better outcome for a player than b?"""
        return a < b if self.minimize else a > b

    def pay(self, i, j, who):
        return self.cells[(i, j)][who]

    def dominant(self, who):
        """The strategy that is STRICTLY better against every move the other
        player can make, or None. A tie is not dominance."""
        out = []
        for mine in range(2):
            other_choices = range(2)
            if all(self.better(self._p(who, mine, theirs), self._p(who, 1 - mine, theirs))
                   for theirs in other_choices):
                out.append(mine)
        assert len(out) <= 1, '%s: two dominant strategies at once' % self.name
        return out[0] if out else None

    def _p(self, who, mine, theirs):
        return self.pay(mine, theirs, who) if who == ROW else self.pay(theirs, mine, who)

    def best_replies(self, who, theirs):
        """Every move that is at least as good as any other, given the rival's."""
        vals = [self._p(who, m, theirs) for m in range(2)]
        top = min(vals) if self.minimize else max(vals)
        return [m for m in range(2) if vals[m] == top]

    def nash(self):
        """Every cell both players are content with: each one's move is a best
        reply to the other's. Found by trying all four, not by reasoning."""
        out = []
        for i, j in itertools.product(range(2), range(2)):
            if i in self.best_replies(ROW, j) and j in self.best_replies(COL, i):
                out.append((i, j))
        return out

    def joint(self, i, j):
        return self.pay(i, j, ROW) + self.pay(i, j, COL)

    def best_joint(self):
        """The single cell a merged firm would pick: the best COMBINED total,
        which is a cell, never the sum of every cell."""
        keys = list(itertools.product(range(2), range(2)))
        tot = {k: self.joint(*k) for k in keys}
        top = min(tot.values()) if self.minimize else max(tot.values())
        return [k for k in keys if tot[k] == top], top

    def label(self, i, j):
        return '(%s, %s)' % (self.rows[i], self.cols[j])

    def report(self):
        dr, dc = self.dominant(ROW), self.dominant(COL)
        print('  %s%s' % (self.name, '   [lower is better]' if self.minimize else ''))
        head = ' ' * 16 + ''.join('%-14s' % c for c in self.cols)
        print(head)
        for i in range(2):
            print('    %-12s' % self.rows[i]
                  + ''.join('%-14s' % ('%s, %s' % self.cells[(i, j)]) for j in range(2)))
        print('      dominant: row = %s, column = %s'
              % (self.rows[dr] if dr is not None else 'none',
                 self.cols[dc] if dc is not None else 'none'))
        ns = self.nash()
        print('      Nash: %s' % (', '.join('%s = %s' % (self.label(i, j), self.cells[(i, j)])
                                            for i, j in ns) if ns
                                  else 'NONE in pure strategies'))
        if self.note:
            print('      %s' % self.note)


# ===================================================================== games
G = {}

# --- card 1: reading a cell. Eight payoffs, all different, so a number can
#     only have come from one place in the table.
G['read'] = Game('Reading a matrix: Castle Foods and Dunmore Dairy',
                 ['High price', 'Low price'], ['High price', 'Low price'],
                 {(0, 0): (12, 9), (0, 1): (4, 15),
                  (1, 0): (16, 5), (1, 1): (7, 6)})

# --- card 2: the classic, in years of jail, where LOWER is better
G['jail'] = Game('Two suspects, years in jail', ['Stay silent', 'Confess'],
                 ['Stay silent', 'Confess'],
                 {(0, 0): (5, 5), (0, 1): (20, 2),
                  (1, 0): (2, 20), (1, 1): (15, 15)}, minimize=True)

# --- card 3: the duopoly, with Module 8's own Cournot payoffs
G['duo'] = Game('Harrow and Kelso, output choice', ['Low output', 'High output'],
                ['Low output', 'High output'],
                {(0, 0): (36, 36), (0, 1): (30, 40),
                 (1, 0): (40, 30), (1, 1): (32, 32)},
                note='the same four payoffs as the duopoly matrix in Module 8')

# --- card 4: airlines, and what a merged firm would pick
G['air'] = Game('Two airlines, fare choice', ['High fare', 'Low fare'],
                ['High fare', 'Low fare'],
                {(0, 0): (10, 10), (0, 1): (2, 14),
                 (1, 0): (14, 2), (1, 1): (6, 6)})

# --- card 6: one player has a dominant strategy and the other does not
G['one'] = Game('Northgate and Pellow', ['Up', 'Down'], ['Left', 'Right'],
                {(0, 0): (6, 3), (0, 1): (4, 2),
                 (1, 0): (3, 1), (1, 1): (2, 4)})

# --- card 7: two equilibria, neither player holding a dominant strategy
G['chain'] = Game('Two chains choosing a town', ['Albany', 'Binghamton'],
                  ['Albany', 'Binghamton'],
                  {(0, 0): (2, 4), (0, 1): (4, 6),
                   (1, 0): (5, 8), (1, 1): (3, 1)})

# --- card 8: no cell is a mutual best reply
G['none'] = Game('Redfern and Shaw', ['Up', 'Down'], ['Left', 'Right'],
                 {(0, 0): (4, 1), (0, 1): (1, 3),
                  (1, 0): (2, 3), (1, 1): (3, 1)})

# --- card 9: the same game before and after one firm's cost rises
RAIL_BEFORE = {(0, 0): (50, 40), (0, 1): (60, 30),
               (1, 0): (45, 55), (1, 1): (70, 60)}
RAIL_RISE = 20
# the rise falls on the ROW firm, and only in its Rail row
RAIL_AFTER = dict(RAIL_BEFORE)
for _j in (0, 1):
    _r, _c = RAIL_BEFORE[(0, _j)]
    RAIL_AFTER[(0, _j)] = (_r - RAIL_RISE, _c)
G['rail0'] = Game('Freight, before the cost rise', ['Rail', 'Truck'], ['Rail', 'Truck'],
                  RAIL_BEFORE)
G['rail1'] = Game('Freight, after rail costs the row firm $%d more' % RAIL_RISE,
                  ['Rail', 'Truck'], ['Rail', 'Truck'], RAIL_AFTER)

# --- card 10: a true claim of dominance, to be justified rather than found
G['just'] = Game('Orrin Tools and its rival', ['Expand', 'Hold'], ['Expand', 'Hold'],
                 {(0, 0): (8, 4), (0, 1): (11, 2),
                  (1, 0): (5, 7), (1, 1): (9, 6)})

# --- card 11: two equilibria, one of them better for BOTH players
G['assure'] = Game('Two suppliers choosing a standard', ['Up', 'Down'], ['Left', 'Right'],
                   {(0, 0): (6, 6), (0, 1): (3, 5),
                    (1, 0): (5, 3), (1, 1): (4, 4)})

# --- card 12: advertising, closing the module where Module 8 left off
G['ads'] = Game('Two firms choosing whether to advertise', ['Advertise', 'Do not advertise'],
                ['Advertise', 'Do not advertise'],
                {(0, 0): (20, 20), (0, 1): (40, 10),
                 (1, 0): (10, 40), (1, 1): (30, 30)})

# --- card 5 is a dominance question about the ROW player only, so only the
#     row player's payoffs exist. It is not a Game: there is no second player's
#     number to find a Nash equilibrium with.
FIVE = {('High', 'col-High'): 9, ('High', 'col-Low'): 3,
        ('Low', 'col-High'): 14, ('Low', 'col-Low'): 5}


def five_dominant(raise_high):
    """Is High strictly better than Low in BOTH columns once High's payoffs
    rise by `raise_high` in each one?"""
    return all(FIVE[('High', c)] + raise_high > FIVE[('Low', c)]
               for c in ('col-High', 'col-Low'))


def five_minimum():
    k = 0
    while not five_dominant(k):
        k += 1
        assert k < 1000, 'no whole-dollar rise ever makes High dominant'
    return k


# =================================================================== checks
def main():
    bar = '=' * 74
    print(bar); print('THE TWELVE GAMES'); print(bar)
    for key in ('read', 'jail', 'duo', 'air', 'one', 'chain', 'none',
                'rail0', 'rail1', 'just', 'assure', 'ads'):
        G[key].report()
        print('')

    # ---- card 1: a number in this table can only come from one place
    vals = [v for c in G['read'].cells.values() for v in c]
    assert len(set(vals)) == len(vals), 'card 1: two payoffs share a number'
    assert G['read'].pay(1, 0, COL) == 5, 'card 1: the asked cell moved'
    assert G['read'].pay(1, 0, ROW) == 16 and G['read'].pay(0, 1, COL) == 15 \
        and G['read'].pay(0, 1, ROW) == 4, 'card 1: a distractor is not what it claims'

    # ---- card 2: minimizing, Confess dominant both sides, Nash (15, 15)
    j = G['jail']
    assert j.minimize
    assert j.rows[j.dominant(ROW)] == 'Confess' and j.cols[j.dominant(COL)] == 'Confess'
    assert j.nash() == [(1, 1)] and j.cells[(1, 1)] == (15, 15)
    assert j.joint(0, 0) < j.joint(1, 1), 'card 2: both staying silent should serve them better'

    # ---- card 3: High dominant both sides, Nash (32, 32)
    d = G['duo']
    assert d.rows[d.dominant(ROW)] == 'High output' and d.cols[d.dominant(COL)] == 'High output'
    assert d.nash() == [(1, 1)] and d.cells[(1, 1)] == (32, 32)
    assert d.joint(0, 0) > d.joint(1, 1), 'card 3: the cartel cell should pay the pair more'

    # ---- card 4: Low dominant both sides, Nash (6, 6); merged firm picks ONE cell
    a = G['air']
    assert a.rows[a.dominant(ROW)] == 'Low fare' and a.cols[a.dominant(COL)] == 'Low fare'
    assert a.nash() == [(1, 1)] and a.cells[(1, 1)] == (6, 6)
    cells, total = a.best_joint()
    assert cells == [(0, 0)] and total == 20, 'card 4: the merged firm picks (High, High) = 20'
    # the figures the card's wrong answers are built from, each one a real
    # slip rather than an invented number
    one_firm_all_four = sum(a.pay(i, jj, ROW) for i in range(2) for jj in range(2))
    every_number = sum(a.joint(i, jj) for i in range(2) for jj in range(2))
    assert one_firm_all_four == 32, 'card 4: adding one firm\'s four payoffs should give 32'
    assert every_number == 64, 'card 4: adding every number should give 64'
    assert a.joint(1, 1) == 12, 'card 4: the equilibrium cell is worth 12 between them'
    assert a.joint(0, 1) == a.joint(1, 0) == 16, 'card 4: the lopsided cells are worth 16'
    for wrong in (one_firm_all_four, every_number, a.joint(1, 1), a.joint(0, 1)):
        assert wrong != total, 'card 4: a wrong figure collides with the answer'

    # ---- card 5: the minimum whole-dollar rise, and what each near miss does
    assert not five_dominant(4), 'card 5: $4 should not be enough'
    tie = [c for c in ('col-High', 'col-Low')
           if FIVE[('High', c)] + 5 == FIVE[('Low', c)]]
    assert tie == ['col-High'], 'card 5: $5 should tie in exactly one column'
    assert not five_dominant(5), 'card 5: a tie is not strict dominance'
    assert five_dominant(6) and five_minimum() == 6, 'card 5: the minimum is $6'
    gaps = sorted(FIVE[('Low', c)] - FIVE[('High', c)] for c in ('col-High', 'col-Low'))
    assert gaps == [2, 5], 'card 5: the two gaps are what the distractors are built from'
    assert five_minimum() == max(gaps) + 1, 'card 5: the binding gap is the larger one'

    # ---- card 6: one dominant strategy, one player without
    o = G['one']
    assert o.rows[o.dominant(ROW)] == 'Up' and o.dominant(COL) is None
    assert o.nash() == [(0, 0)] and o.cells[(0, 0)] == (6, 3)
    # the card's sharpest wrong answer says LEFT is dominant for the column
    # player. It has to be tempting and false: the move the column player
    # really makes, and still not dominant.
    up = o.rows.index('Up')
    assert o.best_replies(COL, up) == [0], (
        'card 6: Left has to be the column player\'s reply to the row player\'s own best move')
    assert o.cols[o.nash()[0][1]] == 'Left', 'card 6: the equilibrium has to sit in Left'
    down = 1 - up
    assert o.best_replies(COL, down) == [1], (
        'card 6: Left has to LOSE the other row, or it would be dominant after all')

    # ---- card 7: no dominant strategy anywhere, and TWO equilibria
    c = G['chain']
    assert c.dominant(ROW) is None and c.dominant(COL) is None
    assert sorted(c.nash()) == [(0, 1), (1, 0)]
    assert c.cells[(0, 1)] == (4, 6) and c.cells[(1, 0)] == (5, 8)

    # ---- card 8: no dominant strategy, and NO equilibrium in pure strategies
    n = G['none']
    assert n.dominant(ROW) is None and n.dominant(COL) is None
    assert n.nash() == [], 'card 8: this game is supposed to have no pure equilibrium'

    # ---- card 9: two equilibria before, one dominant strategy and one after
    b, af = G['rail0'], G['rail1']
    assert b.dominant(ROW) is None and b.dominant(COL) is None
    assert sorted(b.nash()) == [(0, 0), (1, 1)]
    assert b.cells[(0, 0)] == (50, 40) and b.cells[(1, 1)] == (70, 60)
    assert af.rows[af.dominant(ROW)] == 'Truck'
    assert af.nash() == [(1, 1)] and af.cells[(1, 1)] == (70, 60)
    # the rise lands on the row firm's Rail row and nowhere else
    for i in range(2):
        for jj in range(2):
            r0, c0 = b.cells[(i, jj)]
            r1, c1 = af.cells[(i, jj)]
            assert c0 == c1, 'card 9: the column firm should not have been touched'
            assert r1 == r0 - (RAIL_RISE if i == 0 else 0), (
                'card 9: the rise landed in the wrong row')

    # ---- card 10: the claim being justified has to be TRUE
    ju = G['just']
    assert ju.rows[ju.dominant(ROW)] == 'Expand', 'card 10: the claimed dominance must hold'
    # and each wrong justification has to be tempting: true as a statement, or
    # true of this table, while still being the wrong test
    assert all(ju.pay(0, jj, ROW) > ju.pay(0, jj, COL) for jj in range(2)), (
        'card 10: the beats-the-rival-in-the-cell distractor should look right here')
    allvals = [v for cell in ju.cells.values() for v in cell]
    assert max(allvals) == ju.pay(0, 1, ROW) == 11, (
        'card 10: the largest-number distractor should point into the Expand row')

    # ---- card 11: two equilibria, and one of them better for BOTH
    s = G['assure']
    assert s.dominant(ROW) is None and s.dominant(COL) is None
    assert sorted(s.nash()) == [(0, 0), (1, 1)]
    assert s.cells[(0, 0)] == (6, 6) and s.cells[(1, 1)] == (4, 4)
    assert s.pay(0, 0, ROW) > s.pay(1, 1, ROW) and s.pay(0, 0, COL) > s.pay(1, 1, COL), (
        'card 11: (Up, Left) must be better for each player, not merely larger in total')

    # ---- card 12: dominant both sides, and the jointly better cell unstable
    ad = G['ads']
    assert ad.rows[ad.dominant(ROW)] == 'Advertise' and ad.cols[ad.dominant(COL)] == 'Advertise'
    assert ad.nash() == [(1 - 1, 1 - 1)] == [(0, 0)] and ad.cells[(0, 0)] == (20, 20)
    assert ad.pay(1, 1, ROW) > ad.pay(0, 0, ROW) and ad.pay(1, 1, COL) > ad.pay(0, 0, COL), (
        'card 12: not advertising must pay both of them more')
    assert ad.pay(0, 1, ROW) > ad.pay(1, 1, ROW), (
        'card 12: a firm must gain by advertising while the other does not')
    assert (1, 1) not in ad.nash(), 'card 12: the jointly better cell must not be an equilibrium'

    # ---- the shape of the whole module
    print(bar)
    print('CARD 5  the minimum rise')
    print(bar)
    for k in range(0, 8):
        hi = [FIVE[('High', c)] + k for c in ('col-High', 'col-Low')]
        lo = [FIVE[('Low', c)] for c in ('col-High', 'col-Low')]
        verdict = ('High dominant' if five_dominant(k)
                   else ('tie in one column' if any(h == l for h, l in zip(hi, lo))
                         else 'Low still better somewhere'))
        print('  +$%d:  High %s against Low %s  ->  %s'
              % (k, ' | '.join(map(str, hi)), ' | '.join(map(str, lo)), verdict))
    print('  minimum whole-dollar rise = $%d' % five_minimum())

    print('')
    print(bar)
    print('all verified')
    print(bar)


main()
