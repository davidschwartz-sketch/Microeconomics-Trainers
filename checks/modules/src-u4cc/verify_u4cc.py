# -*- coding: utf-8 -*-
"""What the Unit 4 Concept Check asserts, checked rather than taken on trust.

Most of a concept check is definitional, and a definition cannot be derived.
But several cards make claims that CAN be checked, and those are the ones a
scratch script is for:

  * the two numeric cards (CR4 and the merger formula), with every distractor
    traced to a named slip;
  * card 7.2's claim that two markets can share a CR4 and differ sharply on
    HHI;
  * cards 6.3 and 6.5, which say the monopolistic-competition tangency always
    sits left of least-cost scale -- checked against the cost function the
    monopolistic-competition module itself uses;
  * card 7.7's description of a prisoner's dilemma;
  * card 7.8, which says a game with no dominant strategy for either player can
    still have one, two, or no equilibrium at all -- checked by searching small
    games for an example of each.

Nothing here is two-step arithmetic: the course description caps this module
at one step, and the two numeric cards are one multiplication and one sum.
"""
from __future__ import print_function
import itertools
from fractions import Fraction as F

BAR = '=' * 74

# ------------------------------------------------- the two numeric cards
CR4_SHARES = [20, 20, 20, 20]
CR4 = sum(CR4_SHARES)

MERGE_A, MERGE_B = 20, 15
DELTA = 2 * MERGE_A * MERGE_B
# every wrong answer the card offers, and the slip that produces it
MERGE_WRONG = {
    MERGE_A * MERGE_B: 'the cross term with the doubling dropped',
    MERGE_A + MERGE_B: 'the two shares added instead of multiplied',
    2 * DELTA: 'the cross term doubled a second time',
}

# --------------------------------------- CR4 and HHI can disagree sharply
MKT_EVEN = [25, 25, 25, 25]
MKT_DOMINANT = [70, 10, 10, 10]
cr4 = lambda shares: sum(sorted(shares, reverse=True)[:4])
hhi = lambda shares: sum(s * s for s in shares)

# ------------------------- monopolistic competition: where the tangency is
# the cost function the monopolistic-competition module uses: TC = 8 + 2Q + Q^2/2
FC, MC_SLOPE = F(8), F(1, 2)
atc = lambda q: FC / q + 2 + MC_SLOPE * q
atc_slope = lambda q: -FC / (q * q) + MC_SLOPE


def least_cost_scale():
    """Where ATC bottoms out: its slope is zero there."""
    q = F(1, 100)
    while atc_slope(q) < 0:
        q += F(1, 100)
        assert q < 100, 'ATC never stops falling'
    return q


def tangency(slope):
    """The quantity where a demand curve of this slope touches ATC: the only
    place the two curves share a slope."""
    q = F(1, 100)
    while abs(atc_slope(q) - slope) > F(1, 1000):
        q += F(1, 1000)
        assert q < 100, 'no tangency for a demand curve of slope %s' % slope
    return q


# ------------------------------------------------------- the small games
def solve(cells, minimize=False):
    """Dominant strategies and pure equilibria of a two-by-two game, found by
    looking at all of it rather than by reasoning about it."""
    better = (lambda a, b: a < b) if minimize else (lambda a, b: a > b)
    p = lambda i, j, who: cells[(i, j)][who]
    dr = [i for i in (0, 1) if all(better(p(i, j, 0), p(1 - i, j, 0)) for j in (0, 1))]
    dc = [j for j in (0, 1) if all(better(p(i, j, 1), p(i, 1 - j, 1)) for i in (0, 1))]
    ns = [(i, j) for i, j in itertools.product((0, 1), (0, 1))
          if not better(p(1 - i, j, 0), p(i, j, 0))
          and not better(p(i, 1 - j, 1), p(i, j, 1))]
    return (dr[0] if dr else None, dc[0] if dc else None, ns)


JAIL = {(0, 0): (5, 5), (0, 1): (20, 2), (1, 0): (2, 20), (1, 1): (15, 15)}


def dilemma_shape(cells, minimize):
    """Is this the prisoner's-dilemma shape card 7.7 describes: a dominant
    strategy for each player, and the cell they both reach worse for BOTH of
    them than some other cell?"""
    dr, dc, ns = solve(cells, minimize)
    if dr is None or dc is None or len(ns) != 1:
        return False
    i, j = ns[0]
    better = (lambda a, b: a < b) if minimize else (lambda a, b: a > b)
    return any(better(cells[(a, b)][0], cells[(i, j)][0])
               and better(cells[(a, b)][1], cells[(i, j)][1])
               for a, b in itertools.product((0, 1), (0, 1)))


def never_indifferent(cells):
    """No player is ever indifferent between their own two moves. Without
    this, "no dominant strategy" can be true merely because of a tie, which
    is not the case any card is about."""
    return (all(cells[(0, j)][0] != cells[(1, j)][0] for j in (0, 1))
            and all(cells[(i, 0)][1] != cells[(i, 1)][1] for i in (0, 1)))


def census_no_dominant(top=5):
    """Every two-by-two game on payoffs 1..top in which neither player holds a
    dominant strategy and nobody is indifferent, counted by how many pure
    equilibria it has. This is what licenses card 7.8's wording: the answer
    turns out to be two or none, never exactly one."""
    counts, example = {}, {}
    for combo in itertools.product(range(1, top + 1), repeat=8):
        cells = {(0, 0): combo[0:2], (0, 1): combo[2:4],
                 (1, 0): combo[4:6], (1, 1): combo[6:8]}
        if not never_indifferent(cells):
            continue
        dr, dc, ns = solve(cells)
        if dr is None and dc is None:
            counts[len(ns)] = counts.get(len(ns), 0) + 1
            example.setdefault(len(ns), cells)
    return counts, example


def main():
    print(BAR); print('THE TWO NUMERIC CARDS'); print(BAR)
    print('  CR4: %s = %d' % (' + '.join(map(str, CR4_SHARES)), CR4))
    assert CR4 == 80, 'the CR4 example should come to 80'
    assert len(CR4_SHARES) == 4, 'CR4 adds exactly four shares'
    print('  merger: 2 x %d x %d = %d' % (MERGE_A, MERGE_B, DELTA))
    assert DELTA == 600, 'the merger example should come to 600'
    for wrong, why in sorted(MERGE_WRONG.items()):
        print('     %-6d %s' % (wrong, why))
        assert wrong != DELTA, 'a wrong answer collides with the right one'
    assert sorted(MERGE_WRONG) == [35, 300, 1200], (
        'the card offers 300, 35 and 1,200 against the right 600')
    # and the formula is the cross term: (a+b)^2 - a^2 - b^2
    assert DELTA == (MERGE_A + MERGE_B) ** 2 - MERGE_A ** 2 - MERGE_B ** 2, (
        '2ab has to be what the merger actually adds to the index')
    # one step only, as the course description caps this module
    assert DELTA == 2 * MERGE_A * MERGE_B and CR4 == sum(CR4_SHARES), (
        'both numeric cards must be a single operation')

    print('')
    print(BAR); print('CR4 AND HHI CAN DISAGREE (card 7.2)'); print(BAR)
    for name, shares in (('even', MKT_EVEN), ('dominant firm', MKT_DOMINANT)):
        print('  %-14s shares %-20s CR4 %3d   HHI %5d'
              % (name, shares, cr4(shares), hhi(shares)))
    assert cr4(MKT_EVEN) == cr4(MKT_DOMINANT), 'the two markets should share a CR4'
    assert hhi(MKT_DOMINANT) > hhi(MKT_EVEN), 'squaring should separate them'
    print('  same CR4, HHI %d apart' % (hhi(MKT_DOMINANT) - hhi(MKT_EVEN)))

    print('')
    print(BAR); print('THE TANGENCY SITS LEFT OF LEAST-COST SCALE (cards 6.3, 6.5)'); print(BAR)
    qmin = least_cost_scale()
    print('  ATC bottoms out at Q = %s, where ATC = %s'
          % (float(qmin), round(float(atc(qmin)), 3)))
    for slope in (F(1), F(3, 2), F(2), F(5, 2)):
        qt = tangency(-slope)
        print('  demand of slope -%-4s touches ATC at Q = %-6s %s least-cost scale'
              % (float(slope), round(float(qt), 3),
                 'BELOW' if qt < qmin else 'at or above'))
        assert qt < qmin, (
            'a downward-sloping demand curve should only ever touch ATC on its '
            'falling stretch, which is left of the minimum')
    assert abs(atc_slope(qmin)) < F(1, 50), 'the minimum is where ATC stops falling'
    print('  every downward-sloping demand curve touches ATC before its minimum,')
    print('  which is exactly the excess capacity the cards describe')

    print('')
    print(BAR); print('THE GAMES (cards 7.7, 7.8)'); print(BAR)
    dr, dc, ns = solve(JAIL, minimize=True)
    print('  jail game: dominant for both = %s; settles on %s'
          % ('yes' if dr is not None and dc is not None else 'no', ns))
    assert dilemma_shape(JAIL, minimize=True), (
        'card 7.7 describes a dominant strategy each and a jointly better cell '
        'they do not reach')
    counts, example = census_no_dominant()
    print('  every game on payoffs 1-5 with no dominant strategy either side,')
    print('  and nobody indifferent, counted by how many equilibria it has:')
    for k in sorted(set(list(counts) + [0, 1, 2])):
        print('    %d equilibria: %6d games%s'
              % (k, counts.get(k, 0),
                 '   e.g. ' + str({a: tuple(b) for a, b in sorted(example[k].items())})
                 if counts.get(k) else ''))
    assert counts.get(2), 'card 7.8 needs a no-dominant game with two equilibria'
    assert counts.get(0), 'card 7.8 needs a no-dominant game with none'
    # This is the part the build brief got wrong, and the reason the card's
    # explanation says "two or none" rather than "one, two or none". With
    # nobody indifferent, each player's best reply flips with the rival's
    # move, so the two best-reply maps compose to either the identity (two
    # equilibria) or the swap (none). Exactly one is not reachable.
    assert not counts.get(1), (
        'exactly one equilibrium turned out to be reachable after all, so the '
        'wording on card 7.8 needs revisiting')
    print('  so "no dominant strategy" leaves TWO equilibria or NONE, never one,')
    print('  and settles nothing about which')

    print('')
    print(BAR)
    print('all verified')
    print(BAR)


main()
