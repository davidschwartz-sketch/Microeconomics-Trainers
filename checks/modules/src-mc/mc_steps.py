# -*- coding: utf-8 -*-
"""The question bank for Unit 4 Module 7, monopolistic competition.

Every problem shares TC = 8 + 2Q + Q^2/2, so MC = 2 + Q and ATC = 8/Q + 2 + Q/2,
least at Q = 4 where ATC = MC = $6. Nothing below is typed: the helpers at the
top are the only arithmetic, and the guards at the bottom refuse to emit a bank
where a dollar figure in an option cannot be traced to a named error.
"""
from __future__ import print_function
import io, json, re
from fractions import Fraction as F
import verify_mc as V          # importing it runs its assertions

# ----------------------------------------------------------------- helpers
def n(x):
    x = F(x)
    if x.denominator == 1:
        return str(x.numerator)
    return ('%.2f' % float(x)).rstrip('0').rstrip('.')

def d(x):
    x = F(x)
    sign = '-' if x < 0 else ''
    x = abs(x)
    if x.denominator == 1:
        return '%s$%s' % (sign, '{:,}'.format(x.numerator))
    return '%s$%s' % (sign, '{:,.2f}'.format(float(x)))

def qp(q, price):
    return 'Q = %s at P = %s' % (n(q), d(price))

def el(x):
    return '%.2f' % float(x)

PROBLEMS = []

def prob(pid, title, scenario, setup, steps):
    PROBLEMS.append(dict(id=pid, title=title, scenario=scenario, setup=setup, steps=steps))

def step(sid, review, ap, key, keyWhy, wrong, reveal=None):
    return dict(id=sid, review=review, ap=ap, key=key, keyWhy=keyWhy, reveal=reveal,
                wrong=[dict(text=t, trap=tr, why=w) for t, tr, w in wrong])

TRAPS = {
    'profit-persists':   'Expected long-run profit to survive entry',
    'p-equals-mc':       'Took P = MC to hold in the long run',
    'at-min-atc':        'Put the long-run quantity at least-cost scale',
    'calls-it-efficient': 'Called the long-run outcome efficient',
    'idle-machinery':    'Read excess capacity as idle machinery',
    'price-off-mr':      'Read the price off MR or MC, not off demand',
    'figure-swap':       'Right method, wrong figure',
}

# ------------------------------------------------------------- the numbers
FC = F(8)
def tc(q):  return FC + 2 * F(q) + F(1, 2) * F(q) ** 2
def mc(q):  return 2 + F(q)
def atc(q): return tc(q) / F(q)
def avc(q): return 2 + F(q) / 2
def atc_slope(q): return -FC / F(q) ** 2 + F(1, 2)

def solve(a, slope):
    """P = a - slope*Q against MC = 2 + Q; MR = a - 2*slope*Q."""
    q = (F(a) - 2) / (2 * F(slope) + 1)
    p = F(a) - F(slope) * q
    return q, p, (p - atc(q)) * q

def mr_zero(a, slope):
    """Where MR hits zero -- the revenue-maximizing slip."""
    q = F(a) / (2 * F(slope))
    return q, F(a) - F(slope) * q

def flat_mc(a, slope):
    """MR = 2, the slip of treating MC as its intercept."""
    q = (F(a) - 2) / (2 * F(slope))
    return q, F(a) - F(slope) * q

def ped(slope, p, q):
    return (F(1) / F(slope)) * F(p) / F(q)

QMIN, ATCMIN = F(4), F(6)
assert atc(QMIN) == ATCMIN == mc(QMIN) and atc_slope(QMIN) == 0

A1, S1 = F(22), F(2)
Q1, P1, PR1 = solve(A1, S1)
A2, S2 = F(10), F(3, 2)
Q2, P2, PR2 = solve(A2, S2)
A5, S5 = F(7), F(2)
Q5, P5, PR5 = solve(A5, S5)
A6, S6 = F(12), F(2)
Q6, P6, PR6 = solve(A6, S6)

XCAP = QMIN - Q2
AD_SMALL, AD_BIG = F(1), F(3)
E_AFTER = ped(S6, P6, Q6)
E_BEFORE = ped(S2, P2, Q2)

assert (Q1, P1, PR1) == (4, 14, 32)
assert (Q2, P2, PR2) == (2, 7, 0)
assert (Q5, P5, PR5) == (1, 5, F(-11, 2))
assert (Q6, P6, PR6) == (2, 8, 2)
assert XCAP == 2 and E_AFTER == 2 and E_BEFORE == F(7, 3)
assert atc_slope(Q2) == -S2, 'the tangency has to be a real one'

COSTS = ('Total cost is TC = 8 + 2Q + Q\u00b2/2 whatever the firm sells, so marginal cost is '
         'MC = 2 + Q and average total cost is ATC = 8/Q + 2 + Q/2. That ATC is at its lowest '
         'at Q = %s, where it equals %s \u2014 the same place MC cuts it.' % (n(QMIN), d(ATCMIN)))
COST_SET = 'TC = 8 + 2Q + Q\u00b2/2 \u00b7 MC = 2 + Q \u00b7 ATC = 8/Q + 2 + Q/2 \u00b7 least ATC %s at Q = %s' \
           % (d(ATCMIN), n(QMIN))

# ===================================================================== M1
prob('M1', 'A good year at the Pressery',
     'Fold Street Pressery is one of a dozen small juice bars in the district. Each sells a '
     'recipe of its own, so none of them is quite interchangeable with the others, and each '
     'faces a demand curve that slopes down. The Pressery\u2019s is P = 22 \u2212 2Q, in hundreds of '
     'bottles a week. ' + COSTS,
     'D = 22 \u2212 2Q \u00b7 ' + COST_SET, steps=[
    step('1.1',
         'Demand is P = 22 \u2212 2Q, so MR = 22 \u2212 4Q, against MC = 2 + Q. How much does the '
         'Pressery sell, and at what price?',
         'State the quantity and price the firm chooses.',
         qp(Q1, P1),
         'Set MR against MC: 22 \u2212 4Q = 2 + Q gives 20 = 5Q, so Q = %s. The price comes off the '
         'DEMAND curve, not off MR: 22 \u2212 2(%s) = %s. A monopolistically competitive firm solves '
         'this exactly as a monopolist would \u2014 the difference between them shows up later, when '
         'other firms are free to copy it.' % (n(Q1), n(Q1), d(P1)),
         [(qp(Q1, mc(Q1)), 'price-off-mr',
           '%s is what the last bottle COSTS to make at that quantity. What buyers pay is read '
           'up to the demand curve, which puts the price at %s.' % (d(mc(Q1)), d(P1))),
          (qp(flat_mc(A1, S1)[0], flat_mc(A1, S1)[1]), 'figure-swap',
           'That solves 22 \u2212 4Q = 2, treating marginal cost as a flat %s. MC here is 2 + Q: it '
           'rises with output, and at %s units it has reached %s.' % (d(2), n(Q1), d(mc(Q1)))),
          (qp(mr_zero(A1, S1)[0], mr_zero(A1, S1)[1]), 'price-off-mr',
           'That is where MR reaches zero, which maximizes REVENUE. Profit stops growing earlier, '
           'where the last bottle\u2019s revenue still covers its cost.')],
         reveal='point'),

    step('1.2',
         'Total cost is 8 + 2Q + Q\u00b2/2. What is average total cost at %s units?' % n(Q1),
         'Calculate average total cost at that quantity.',
         d(atc(Q1)),
         'Divide total cost by output: TC(%s) = 8 + 8 + 8 = %s, and %s \u00f7 %s = %s. It is no '
         'accident that this is also the least ATC this firm can reach \u2014 %s happens to be the '
         'quantity where MC cuts ATC from below.'
         % (n(Q1), d(tc(Q1)), d(tc(Q1)), n(Q1), d(atc(Q1)), n(Q1)),
         [(d(tc(Q1)), 'figure-swap',
           'That is TOTAL cost at %s units. Average total cost spreads it over the units, which '
           'gives %s.' % (n(Q1), d(atc(Q1)))),
          (d(avc(Q1)), 'figure-swap',
           'That is average VARIABLE cost, 2 + Q/2. Average TOTAL cost also carries the %s of '
           'fixed cost, which adds %s a unit here.' % (d(FC), d(FC / Q1))),
          (d(FC / Q1), 'figure-swap',
           'That is average FIXED cost alone, %s spread over %s units. The variable side adds '
           'another %s on top.' % (d(FC), n(Q1), d(avc(Q1))))],
         reveal='atc'),

    step('1.3',
         'The price is %s and average total cost is %s, over %s units. What is the profit?'
         % (d(P1), d(atc(Q1)), n(Q1)),
         'Calculate the firm\u2019s economic profit.',
         d(PR1),
         '(%s \u2212 %s) \u00d7 %s = %s. Check it as totals: revenue is %s \u00d7 %s = %s and total cost is '
         '%s, which leaves the same %s. This is economic profit, over and above what the owner '
         'could earn elsewhere, and that is exactly what makes it worth somebody else\u2019s while '
         'to copy.' % (d(P1), d(atc(Q1)), n(Q1), d(PR1), d(P1), n(Q1), d(P1 * Q1),
                       d(tc(Q1)), d(PR1)),
         [(d(P1 * Q1), 'figure-swap',
           'That is total revenue, %s \u00d7 %s, with nothing taken off for the %s it cost to make '
           'the bottles.' % (d(P1), n(Q1), d(tc(Q1)))),
          (d(P1 - atc(Q1)), 'figure-swap',
           'That is the margin on ONE unit. Profit is that margin across all %s of them.'
           % n(Q1)),
          (d(F(1, 2) * (P1 - atc(Q1)) * Q1), 'figure-swap',
           'That halves a rectangle. The region between a flat price and a flat ATC over %s '
           'units has square corners.' % n(Q1))],
         reveal='profit'),

    step('1.4',
         'The Pressery is making %s a week. Why will that not last?' % d(PR1),
         'Explain why this profit does not survive into the long run.',
         'Other firms will enter with close substitutes, because nothing stops them',
         'This is the one place monopolistic competition parts company with monopoly. A monopolist '
         'is protected by a barrier \u2014 a patent, a licence, control of an input. A juice bar is '
         'protected by nothing but its recipe, and %s a week is ample reason for somebody to open '
         'a similar one two streets over. Entry carries on until the profit is gone.' % d(PR1),
         [('It will last, because the Pressery\u2019s recipe is a barrier to entry', 'profit-persists',
           'A recipe makes the product different, which is what gives the firm its downward '
           'sloping demand curve. It does not stop anyone opening a juice bar of their own.'),
          ('The Pressery will raise its price until the profit is competed away', 'profit-persists',
           'No firm competes away its own profit. %s is already the price that maximizes it; '
           'moving off that price would lower profit, not raise it.' % d(P1)),
          ('Nothing will change, since the firm is already maximizing profit', 'profit-persists',
           'It is maximizing profit given TODAY\u2019S demand curve. What changes is the demand '
           'curve itself, once rivals arrive and take a share of the buyers.')],
         reveal=None)])

# ===================================================================== M2
prob('M2', 'Entry, and where it stops',
     'Two years on, four more juice bars have opened within a few streets of the Pressery. Its '
     'costs have not changed, but its demand curve has: it is now P = 10 \u2212 1.5Q. ' + COSTS,
     'D = 10 \u2212 1.5Q after entry \u00b7 ' + COST_SET, steps=[
    step('2.1',
         'Rivals arrive selling close substitutes. What happens to the Pressery\u2019s own demand '
         'curve?',
         'State what entry does to the firm\u2019s demand curve.',
         'It shifts LEFT, and it gets MORE elastic',
         'Two things at once, and students usually name only the first. The Pressery now shares '
         'the district with more sellers, so at any price it sells fewer bottles \u2014 the curve '
         'moves left. And buyers now have more places to go if it raises its price, so they walk '
         'away faster \u2014 the curve also gets flatter, which is to say more elastic. Both effects '
         'squeeze the profit.',
         [('It shifts left, keeping the same slope', 'figure-swap',
           'The shift is right and the slope is not. More substitutes means buyers are more '
           'willing to switch, and that shows up as a flatter, more elastic curve.'),
          ('It shifts right, because the district now draws more buyers', 'figure-swap',
           'A larger district might draw more buyers in total, but this firm is now one of many '
           'splitting them. Its own share falls, which moves ITS curve left.'),
          ('It stays where it is, and only the price falls', 'profit-persists',
           'If the curve did not move, the firm would simply keep choosing the same profitable '
           'point on it. The profit disappears precisely because the curve itself moves.')],
         reveal='shift'),

    step('2.2',
         'Entry has stopped, and demand is P = 10 \u2212 1.5Q, so MR = 10 \u2212 3Q. Where does the '
         'Pressery sell now, and at what price?',
         'State the quantity and price after entry.',
         qp(Q2, P2),
         '10 \u2212 3Q = 2 + Q gives 8 = 4Q, so Q = %s, and demand puts the price at '
         '10 \u2212 1.5(%s) = %s. Note how far both have fallen: from %s units at %s before the '
         'rivals arrived.' % (n(Q2), n(Q2), d(P2), n(Q1), d(P1)),
         [(qp(Q2, mc(Q2)), 'price-off-mr',
           '%s is marginal cost at %s units, not the price. Buyers pay what the demand curve '
           'says, %s.' % (d(mc(Q2)), n(Q2), d(P2))),
          (qp(QMIN, A2 - S2 * QMIN), 'at-min-atc',
           'That is the quantity where ATC is least, and it does sit on the demand curve \u2014 but '
           'the firm does not choose it. It chooses where MR meets MC, which is %s units.'
           % n(Q2)),
          (qp(mr_zero(A2, S2)[0], mr_zero(A2, S2)[1]), 'price-off-mr',
           'That is where MR reaches zero, the revenue-maximizing quantity. Profit peaks '
           'earlier, where MR is still equal to MC.')],
         reveal='point'),

    step('2.3',
         'Average total cost at %s units is 8/%s + 2 + %s. What is the Pressery\u2019s profit now?'
         % (n(Q2), n(Q2), n(Q2 / 2)),
         'Calculate economic profit after entry.',
         d(PR2),
         'ATC(%s) = 4 + 2 + 1 = %s, and the price is also %s, so the margin is nothing at all and '
         'the profit is %s. That is not a coincidence of these numbers \u2014 it is where entry '
         'stops. While any economic profit is left, somebody else opens a juice bar; once it is '
         'gone, nobody does.' % (n(Q2), d(atc(Q2)), d(P2), d(PR2)),
         [(d((P2 - mc(Q2)) * Q2), 'figure-swap',
           'That uses MARGINAL cost, %s, in place of average total cost. The margin that matters '
           'for profit is price against ATC, and here they are both %s.'
           % (d(mc(Q2)), d(P2))),
          (d((P2 - ATCMIN) * Q2), 'at-min-atc',
           'That uses the LEAST ATC, %s, which the firm would reach only at %s units. At the %s '
           'it actually makes, ATC is %s.' % (d(ATCMIN), n(QMIN), n(Q2), d(atc(Q2)))),
          (d(P2 * Q2), 'figure-swap',
           'That is total revenue, %s \u00d7 %s, before the %s it cost to make those units is taken '
           'off. Revenue and profit coincide only when cost is nothing.'
           % (d(P2), n(Q2), d(tc(Q2))))],
         reveal='profit'),

    step('2.4',
         'At %s units the demand curve and the ATC curve are both at %s. What makes that a '
         'TANGENCY rather than just a crossing?' % (n(Q2), d(P2)),
         'State what makes the long-run outcome a tangency.',
         'Their slopes match there as well \u2014 both are %s' % n(-S2),
         'Equal heights alone would only mean the curves meet. What makes this a tangency is that '
         'they are going the same direction at that point: the demand curve\u2019s slope is %s '
         'everywhere, and the ATC curve\u2019s slope is \u22128/Q\u00b2 + \u00bd, which at Q = %s works out to '
         '\u22122 + \u00bd = %s. The curves touch and part again without ever crossing, which is why the '
         'firm can reach zero profit but never positive.'
         % (n(-S2), n(Q2), n(atc_slope(Q2))),
         [('They meet at exactly one point, which is what tangency means', 'figure-swap',
           'Meeting once is necessary and not sufficient \u2014 two curves can cross once at an '
           'angle. Tangency needs the slopes to agree too, and here they both come to %s.'
           % n(-S2)),
          ('The demand curve is flat at that point', 'figure-swap',
           'It is not flat anywhere: P = 10 \u2212 1.5Q has the same slope of %s all the way along. '
           'It is the ATC curve that has come round to match it.' % n(-S2)),
          ('ATC is at its minimum there', 'at-min-atc',
           'ATC is still falling at %s units \u2014 its slope there is %s, not zero. It reaches its '
           'minimum at %s, which the firm never gets to.' % (n(Q2), n(atc_slope(Q2)), n(QMIN)))],
         reveal='tangency')])

# ===================================================================== M3
prob('M3', 'The capacity it never uses',
     'The Pressery has settled into its long run: demand P = 10 \u2212 1.5Q, %s units a week at %s, '
     'and no economic profit. ' % (n(Q2), d(P2)) + COSTS,
     'Long run: %s at %s, zero profit \u00b7 ' % (n(Q2), d(P2)) + COST_SET, steps=[
    step('3.1',
         'ATC = 8/Q + 2 + Q/2 and MC = 2 + Q. At what quantity is average total cost lowest?',
         'State the quantity at which average total cost is least.',
         'Q = %s, where MC cuts ATC' % n(QMIN),
         'A rising marginal cost cuts average total cost at exactly the bottom of ATC: below that '
         'quantity each extra unit costs less than the running average and pulls it down, above it '
         'each costs more and pushes it up. Here 2 + Q = 8/Q + 2 + Q/2 gives Q = %s, where both '
         'come to %s. That is the scale this firm is built for.' % (n(QMIN), d(ATCMIN)),
         [('Q = %s, the quantity it actually makes' % n(Q2), 'at-min-atc',
           'That is where the firm operates, and it is NOT the bottom of ATC \u2014 at %s units ATC '
           'is %s, a full %s above its least. The difference between those two quantities is the '
           'whole point of this problem.' % (n(Q2), d(atc(Q2)), d(atc(Q2) - ATCMIN))),
          ('Q = 8, where fixed cost per unit has fallen to %s' % d(FC / 8), 'figure-swap',
           'Average FIXED cost keeps falling for ever, but average TOTAL cost does not: past %s '
           'the rising variable side outweighs it and ATC turns back up.' % n(QMIN)),
          ('There is none \u2014 ATC falls for as long as output rises', 'figure-swap',
           'That would be true if cost were all fixed. Here the variable part grows as Q\u00b2/2, so '
           'ATC is U-shaped and has a bottom, at %s.' % n(QMIN))],
         reveal='minatc'),

    step('3.2',
         'The least-cost scale is %s units and the Pressery makes %s. What is its excess '
         'capacity?' % (n(QMIN), n(Q2)),
         'Calculate the firm\u2019s excess capacity.',
         '%s units' % n(XCAP),
         '%s \u2212 %s = %s. Excess capacity is that gap and nothing else: the distance between the '
         'output at which this firm would make bottles most cheaply and the output it actually '
         'sells. Every monopolistically competitive firm ends up with some, because the tangency '
         'can only happen on the falling part of ATC.' % (n(QMIN), n(Q2), n(XCAP)),
         [('0 units \u2014 in long-run equilibrium a firm is always at its least-cost scale',
           'at-min-atc',
           'True of perfect competition, and false here. The zero-profit point is a tangency with '
           'a DOWNWARD sloping demand curve, which can only touch ATC where ATC is still falling.'),
          ('%s units' % n(QMIN + Q2), 'figure-swap',
           'That adds the two quantities. Excess capacity is the gap between them, %s \u2212 %s.'
           % (n(QMIN), n(Q2))),
          (d(atc(Q2) - ATCMIN), 'figure-swap',
           'That is the gap in COST per unit, %s against %s. Excess capacity is measured in '
           'units of output, not in dollars.' % (d(atc(Q2)), d(ATCMIN)))],
         reveal='gap'),

    step('3.3',
         'What does that excess capacity actually describe?',
         'State what excess capacity means for this firm.',
         'It could make each bottle more cheaply at a larger scale, and does not',
         'The press is not sitting idle and nobody is standing about. The firm is simply operating '
         'at %s units, where each bottle costs %s, when at %s units each would cost %s. It does '
         'not go there because selling %s more would mean dropping the price further than the '
         'extra bottles are worth. The waste is real, and it is the price of having a product of '
         'its own.' % (n(Q2), d(atc(Q2)), n(QMIN), d(ATCMIN), n(XCAP)),
         [('Machinery standing idle on the floor', 'idle-machinery',
           'Nothing is idle. The firm uses whatever it needs for %s units; the point is that the '
           'same equipment would spread its cost better over %s.' % (n(Q2), n(QMIN))),
          ('Staff with nothing to do for part of the shift', 'idle-machinery',
           'Excess capacity is not about anybody being underworked. It is a statement about where '
           'the firm sits on its own ATC curve.'),
          ('Output the firm is prevented from making by its rivals', 'idle-machinery',
           'Nobody prevents it. It could make %s units tomorrow and chooses not to, because the '
           'price it would have to accept makes that unprofitable.' % n(QMIN))],
         reveal=None)])

# ===================================================================== M4
prob('M4', 'The same costs, without the differentiation',
     'Imagine the district\u2019s juice were a commodity instead: one recipe, no brands, every '
     'seller interchangeable, and each one a price-taker. The costs stay exactly as they are. '
     + COSTS + ' The Pressery\u2019s own long run, for comparison, is %s units at %s with no '
     'profit.' % (n(Q2), d(P2)),
     'Perfect competition, same costs \u00b7 against the Pressery at %s and %s' % (n(Q2), d(P2)),
     steps=[
    step('4.1',
         'Where does a perfectly competitive firm with these costs settle in the long run?',
         'State the long-run quantity and price under perfect competition.',
         '%s at %s, where price equals both MC and the least ATC' % (n(QMIN), d(ATCMIN)),
         'Free entry drives price down to the bottom of ATC, and a price-taker produces where '
         'price meets marginal cost. Both conditions land on the same point here, %s units at %s, '
         'because MC cuts ATC exactly at its minimum. Zero profit AND least cost AND price equal '
         'to marginal cost, all at once.' % (n(QMIN), d(ATCMIN)),
         [('%s at %s \u2014 the same outcome, since both end with zero profit' % (n(Q2), d(P2)),
           'calls-it-efficient',
           'Both do end at zero profit, and that is the only thing they share. The competitive '
           'firm gets there at %s units and %s; the Pressery at %s and %s.'
           % (n(QMIN), d(ATCMIN), n(Q2), d(P2))),
          ('%s at %s' % (n(QMIN), d(P1)), 'figure-swap',
           'The quantity is right and the price is the Pressery\u2019s old short-run one. A '
           'price-taker cannot hold a price above the bottom of ATC once entry is free.'),
          ('%s at %s \u2014 competition doubles the output' % (n(2 * QMIN), d(ATCMIN)), 'figure-swap',
           'Each FIRM still produces %s; it is the number of firms that grows. A single firm '
           'going to %s would be pushing up its own ATC past the minimum.' % (n(QMIN), n(2 * QMIN)))],
         reveal='pc'),

    step('4.2',
         'Set the two long runs side by side. How does the Pressery\u2019s differ?',
         'Compare the two long-run outcomes.',
         'A higher price and a smaller quantity \u2014 %s and %s against %s and %s'
         % (d(P2), n(Q2), d(ATCMIN), n(QMIN)),
         '%s against %s is %s more a bottle, and %s against %s is %s fewer bottles. Both firms '
         'earn nothing. The difference is not in the profit, which is zero either way, but in '
         'what buyers pay and how much gets made.'
         % (d(P2), d(ATCMIN), d(P2 - ATCMIN), n(Q2), n(QMIN), n(QMIN - Q2)),
         [('A lower price and a larger quantity, because variety draws buyers in', 'figure-swap',
           'Variety does draw buyers, and it does not lower the price. %s against %s runs the '
           'other way.' % (d(P2), d(ATCMIN))),
          ('Identical on both counts, since both end with zero economic profit',
           'calls-it-efficient',
           'Zero profit says revenue covers cost. It says nothing about the level of either, and '
           'here they differ: %s and %s units against %s and %s.'
           % (d(P2), n(Q2), d(ATCMIN), n(QMIN))),
          ('A higher price at the same quantity', 'figure-swap',
           'The quantity falls as well, from %s to %s. A firm facing a downward sloping demand '
           'curve restricts output to hold its price up.' % (n(QMIN), n(Q2)))],
         reveal='compare'),

    step('4.3',
         'Both firms end up earning nothing. What does the extra %s a bottle, and the %s bottles '
         'that never get made, buy?' % (d(P2 - ATCMIN), n(QMIN - Q2)),
         'State what the higher price and lower quantity buy.',
         'Variety \u2014 a choice of differentiated products instead of one identical good',
         'This is the trade the model is really about. Perfect competition is cheaper and makes '
         'more, and every seller is selling the same thing. Monopolistic competition costs %s '
         'more a bottle and makes %s fewer, and in exchange the district has a dozen recipes '
         'instead of one. Whether that is worth it is not something the diagram can settle.'
         % (d(P2 - ATCMIN), n(QMIN - Q2)),
         [('Nothing at all \u2014 it is pure waste with no offsetting gain', 'calls-it-efficient',
           'The inefficiency is real, and so is what buyers get for it. A model that counts only '
           'the cost of variety and not its value is not finished.'),
          ('Profit for the firm, which is why it bothers to differentiate', 'profit-persists',
           'The firm earns zero in the long run either way. Differentiation buys it profit only '
           'until the next rival opens.'),
          ('Lower costs, since specializing in one recipe is cheaper', 'figure-swap',
           'Costs are identical by construction in this comparison \u2014 same TC, same MC, same ATC. '
           'What differs is where on those curves each firm ends up.')],
         reveal=None)])

# ===================================================================== M5
prob('M5', 'A bad year, and the way out of it',
     'A different juice bar in the same district, Caldwell\u2019s, has had the opposite kind of '
     'year: too many rivals opened at once and its demand curve has fallen to P = 7 \u2212 2Q. Its '
     'costs are the same as everybody\u2019s. ' + COSTS,
     'D = 7 \u2212 2Q \u00b7 ' + COST_SET, steps=[
    step('5.1',
         'MR = 7 \u2212 4Q against MC = 2 + Q. What does Caldwell\u2019s sell, and at what price?',
         'State the quantity and price.',
         qp(Q5, P5),
         '7 \u2212 4Q = 2 + Q gives 5 = 5Q, so Q = %s, and demand puts the price at 7 \u2212 2(%s) = %s. '
         'The rule does not change because the news is bad: a firm minimizing its loss uses the '
         'same MR = MC it uses to maximize a profit.' % (n(Q5), n(Q5), d(P5)),
         [(qp(Q5, mc(Q5)), 'price-off-mr',
           '%s is what the unit COSTS to make at that quantity, not what it sells for. The price '
           'is read up to the demand curve, which puts it at %s.' % (d(mc(Q5)), d(P5))),
          (qp(flat_mc(A5, S5)[0], flat_mc(A5, S5)[1]), 'figure-swap',
           'That treats marginal cost as a flat %s. MC = 2 + Q rises with output, and at %s unit '
           'it has reached %s.' % (d(2), n(Q5), d(mc(Q5)))),
          (qp(mr_zero(A5, S5)[0], mr_zero(A5, S5)[1]), 'price-off-mr',
           'That is where MR hits zero. Selling that far would widen the loss, because every '
           'unit past %s costs more to make than it brings in.' % n(Q5))],
         reveal='point'),

    step('5.2',
         'Average total cost at %s unit is 8 + 2 + %s. What is Caldwell\u2019s profit?'
         % (n(Q5), n(F(1, 2))),
         'Calculate the firm\u2019s economic profit.',
         d(PR5),
         'ATC(%s) = %s against a price of %s, so the firm loses %s on each of its %s units: %s. '
         'The fixed %s is the whole trouble \u2014 spread over a single unit it is crushing, which is '
         'exactly the problem excess capacity describes from the other side.'
         % (n(Q5), d(atc(Q5)), d(P5), d(atc(Q5) - P5), n(Q5), d(PR5), d(FC)),
         [(d(-tc(Q5)), 'figure-swap',
           'That is total COST on its own, with the %s of revenue not yet set against it. The '
           'loss is the difference between the two, not the whole of the cost.' % d(P5 * Q5)),
          (d(P5 * Q5), 'figure-swap',
           'That is total revenue, and it is also positive, which a loss cannot be. The %s it '
           'cost to produce that unit still has to come off.' % d(tc(Q5))),
          (d(2 * PR5), 'figure-swap',
           'That doubles the loss, as though the margin applied to two units. Caldwell\u2019s sells '
           'one: (%s \u2212 %s) \u00d7 %s comes to %s.'
           % (d(P5), d(atc(Q5)), n(Q5), d(PR5)))],
         reveal='profit'),

    step('5.3',
         'Average variable cost at %s unit is 2 + %s = %s, and the price is %s. Should Caldwell\u2019s '
         'shut its doors now?' % (n(Q5), n(Q5 / 2), d(avc(Q5)), d(P5)),
         'State whether the firm should shut down in the short run.',
         'No \u2014 the price covers variable cost, so operating loses less than closing',
         'Shutting now would not escape the %s of fixed cost; it would only give up the %s a unit '
         'the price earns over variable cost. Operating loses %s; closing loses the full %s. The '
         'shutdown rule compares price with AVC, not with ATC, and %s is comfortably above %s.'
         % (d(FC), d(P5 - avc(Q5)), d(-PR5), d(FC), d(P5), d(avc(Q5))),
         [('Yes, because the firm is losing money every week it stays open', 'figure-swap',
           'Losing money is why the question is worth asking, not the answer to it. What decides '
           'it is whether the price clears VARIABLE cost, and %s clears %s.'
           % (d(P5), d(avc(Q5)))),
          ('Yes, because the price is below average total cost', 'figure-swap',
           'Price below ATC means a loss, which is already known. Price below AVC would mean '
           'each unit made the loss worse, and that is not the case here.'),
          ('It makes no difference either way, since the loss is the same', 'figure-swap',
           'It makes a difference of %s a week: %s lost by operating against %s lost by closing.'
           % (d(FC + PR5), d(-PR5), d(FC)))],
         reveal='avc'),

    step('5.4',
         'Caldwell\u2019s and its neighbors are all losing money. What happens over the long run?',
         'Explain what the long run does to firms making losses.',
         'Some close, and the survivors\u2019 demand curves shift RIGHT until the losses are gone',
         'This is problem 2 run backwards. Entry shifts each firm\u2019s demand left until profit '
         'reaches zero; exit shifts the survivors\u2019 demand RIGHT, because the buyers of the '
         'closed bars have to go somewhere, until the losses reach zero. Either way the long run '
         'ends in the same place: demand tangent to ATC, and nothing left over.',
         [('Demand shifts further left as the district shrinks', 'figure-swap',
           'The district shrinks in the number of SELLERS, not buyers. Each survivor picks up a '
           'share of the trade the closures release, which moves its curve right.'),
          ('Nothing changes, and the losses simply continue', 'profit-persists',
           'Nobody absorbs a loss for ever. Exit is what stops it, and it is as much a part of '
           'the model as entry.'),
          ('The survivors raise their prices until they are profitable again', 'profit-persists',
           'Each is already charging the price that suits its own demand curve. What rescues '
           'them is the curve moving, not a decision to charge more on the curve they have.')],
         reveal=None)])

# ===================================================================== M6
AD = ('Back at the Pressery, sitting in its long run at %s units and %s with nothing left over. '
      'It takes out a campaign in the local paper. The campaign works: its demand curve becomes '
      'P = 12 \u2212 2Q. Costs are unchanged apart from whatever the advertising itself costs. '
      % (n(Q2), d(P2))) + COSTS

prob('M6', 'Whether the advertising is worth it', AD,
     'D = 12 \u2212 2Q after the campaign \u00b7 was %s at %s, zero profit \u00b7 ' % (n(Q2), d(P2)) + COST_SET,
     steps=[
    step('6.1',
         'With demand now P = 12 \u2212 2Q, MR = 12 \u2212 4Q against MC = 2 + Q. Where does the '
         'Pressery sell?',
         'State the quantity and price after the campaign.',
         qp(Q6, P6),
         '12 \u2212 4Q = 2 + Q gives 10 = 5Q, so Q = %s, and the price is 12 \u2212 2(%s) = %s. The '
         'quantity has not moved from the %s it was selling before, which is an accident of these '
         'particular numbers and not a rule \u2014 what the campaign actually bought was the extra %s '
         'a bottle.' % (n(Q6), n(Q6), d(P6), n(Q2), d(P6 - P2)),
         [(qp(Q6, mc(Q6)), 'price-off-mr',
           '%s is marginal cost at %s units. The price comes off the demand curve, at %s.'
           % (d(mc(Q6)), n(Q6), d(P6))),
          (qp(flat_mc(A6, S6)[0], flat_mc(A6, S6)[1]), 'figure-swap',
           'That treats MC as a flat %s rather than 2 + Q, which at %s units has reached %s.'
           % (d(2), n(Q6), d(mc(Q6)))),
          (qp(mr_zero(A6, S6)[0], mr_zero(A6, S6)[1]), 'price-off-mr',
           'That is the revenue-maximizing quantity, where MR reaches zero. Profit peaks at %s.'
           % n(Q6))],
         reveal='point'),

    step('6.2',
         'Revenue is %s \u00d7 %s and total cost at %s units is 8 + 4 + 2. What is the profit before '
         'the campaign is paid for?' % (d(P6), n(Q6), n(Q6)),
         'Calculate profit before the cost of the campaign.',
         d(PR6),
         '%s \u2212 %s = %s. Set that against the %s it was earning before: the campaign has created '
         '%s of profit out of nothing but a shifted demand curve. Whether it was worth having is '
         'now a straight comparison between %s and what the advertising cost.'
         % (d(P6 * Q6), d(tc(Q6)), d(PR6), d(PR2), d(PR6), d(PR6)),
         [(d(P6 * Q6), 'figure-swap',
           'That is revenue on its own, %s \u00d7 %s, with the %s it cost to make those units still '
           'to come off.' % (d(P6), n(Q6), d(tc(Q6)))),
          (d(tc(Q6)), 'figure-swap',
           'That is total cost on its own. Revenue of %s has to be set against it, which leaves '
           '%s.' % (d(P6 * Q6), d(PR6))),
          (d(P6 - atc(Q6)), 'figure-swap',
           'That is the margin on one bottle, %s \u2212 %s. Profit is that margin over all %s units.'
           % (d(P6), d(atc(Q6)), n(Q6)))],
         reveal='profit'),

    step('6.3',
         'The campaign cost %s. Was it worth running?' % d(AD_SMALL),
         'State whether an advertising cost of that size is worth paying.',
         'Yes \u2014 %s \u2212 %s leaves %s, against the %s it had before' % (d(PR6), d(AD_SMALL),
                                                                     d(PR6 - AD_SMALL), d(PR2)),
         'Advertising is a pure addition to cost: it makes nothing and sells nothing by itself. '
         'The test is only whether it raises profit by more than it costs. Here it raised profit '
         'from %s to %s, a gain of %s, and cost %s \u2014 so the firm is %s better off than if it '
         'had never advertised.' % (d(PR2), d(PR6), d(PR6), d(AD_SMALL), d(PR6 - AD_SMALL)),
         [('No, because advertising is a pure cost and adds nothing to output', 'figure-swap',
           'It is a pure cost, and that is not the test. It shifted the demand curve, which is '
           'worth %s here \u2014 more than the %s it cost.' % (d(PR6), d(AD_SMALL))),
          ('Yes, but only because it pushed the price up to %s' % d(P6), 'figure-swap',
           'The higher price is how the gain arrives, not the reason it counts. What decides it '
           'is profit after the cost: %s against the %s before.'
           % (d(PR6 - AD_SMALL), d(PR2))),
          ('No, because profit falls from %s to %s once it is paid for' % (d(PR6), d(PR6 - AD_SMALL)),
           'figure-swap',
           'The comparison is not with the %s the campaign produced; it is with the %s the firm '
           'had WITHOUT advertising at all.' % (d(PR6), d(PR2)))],
         reveal=None),

    step('6.4',
         'Suppose the campaign had cost %s instead. Worth running then?' % d(AD_BIG),
         'State whether an advertising cost of that size is worth paying.',
         'No \u2014 %s \u2212 %s leaves %s, worse than not advertising at all'
         % (d(PR6), d(AD_BIG), d(PR6 - AD_BIG)),
         'Same campaign, same %s of extra profit, and now it costs %s to get. The firm ends on '
         '%s where doing nothing would have left it on %s. Nothing about advertising is special: '
         'it is worth buying when it brings in more than it costs and not when it does not.'
         % (d(PR6), d(AD_BIG), d(PR6 - AD_BIG), d(PR2)),
         [('Yes, because advertising always pays for a differentiated product', 'figure-swap',
           'Nothing always pays. This same campaign was worth %s and is not worth %s, and only '
           'the arithmetic says which.' % (d(AD_SMALL), d(AD_BIG))),
          ('Yes, because it still lifts revenue to %s' % d(P6 * Q6), 'figure-swap',
           'Revenue is not the test, and neither is profit before the cost. What matters is what '
           'is left afterwards, which here is %s.' % d(PR6 - AD_BIG)),
          ('It makes no difference, since %s is still below the %s price' % (d(AD_BIG), d(P6)),
           'figure-swap',
           'The campaign is not compared with the price of a bottle. It is compared with the %s '
           'of extra profit it generates.' % d(PR6))],
         reveal=None)])

# ===================================================================== M7
prob('M7', 'What the campaign did to the demand curve',
     'The campaign moved the Pressery from P = 10 \u2212 1.5Q, where it sold %s at %s, to '
     'P = 12 \u2212 2Q, where it sells %s at %s. The question is what that did to how sensitive its '
     'buyers are to price. ' % (n(Q2), d(P2), n(Q6), d(P6)) + COSTS,
     'Before: D = 10 \u2212 1.5Q at %s, %s \u00b7 after: D = 12 \u2212 2Q at %s, %s'
     % (n(Q2), d(P2), n(Q6), d(P6)), steps=[
    step('7.1',
         'After the campaign, demand P = 12 \u2212 2Q is Q = 6 \u2212 P/2 the other way round, so a %s '
         'rise costs half a unit. At %s units and %s, what is the absolute value of elasticity?'
         % (d(1), n(Q6), d(P6)),
         'Calculate the absolute value of elasticity after the campaign.',
         el(E_AFTER),
         'Elasticity is the percentage change in quantity over the percentage change in price, '
         'which comes to (\u00bd)(%s/%s) = %s. Quantity goes on top; the slope supplies the \u00bd and the '
         'ratio of price to quantity does the rest.' % (n(P6), n(Q6), el(E_AFTER)),
         [(el(P6 / Q6), 'figure-swap',
           'That is %s over %s with the slope left out. A %s rise costs this firm half a unit, '
           'not a whole one.' % (n(P6), n(Q6), d(1))),
          (el(F(1) / E_AFTER), 'figure-swap',
           'That is the ratio upside down. Elasticity puts the quantity change on top and the '
           'price change underneath, which is what makes a flatter curve give a larger figure.'),
          (el(E_BEFORE), 'figure-swap',
           'That is the figure for the demand curve the firm had BEFORE the campaign. Comparing '
           'the two is the point of this problem.')],
         reveal='elasAfter'),

    step('7.2',
         'Before the campaign the Pressery sat on P = 10 \u2212 1.5Q, selling %s at %s. What was the '
         'absolute value of elasticity then?' % (n(Q2), d(P2)),
         'Calculate the absolute value of elasticity before the campaign.',
         el(E_BEFORE),
         'That curve is Q = (10 \u2212 P)/1.5, so a %s rise costs 1 \u00f7 1.5 = two-thirds of a unit, and '
           'the elasticity is (2/3)(%s/%s) = %s. Flatter curve, larger figure: before the campaign '
         'this firm\u2019s buyers were quicker to walk away.' % (d(1), n(P2), n(Q2), el(E_BEFORE)),
         [(el(P2 / Q2), 'figure-swap',
           'That is %s over %s with the slope left out. This curve loses two-thirds of a unit per '
           'dollar, not one.' % (n(P2), n(Q2))),
          (el(F(1) / E_BEFORE), 'figure-swap',
           'That inverts the ratio, putting the price change on top. Elasticity always measures '
           'how far QUANTITY moves for a given move in price, never the reverse.'),
          (el(E_AFTER), 'figure-swap',
           'That is the AFTER figure. The whole question is whether the campaign moved it, so '
           'using the same number twice answers nothing.')],
         reveal='elasBefore'),

    step('7.3',
         'Elasticity went from %s to %s. What has the campaign done, and why would a firm want '
         'that?' % (el(E_BEFORE), el(E_AFTER)),
         'State what the change in elasticity means for the firm.',
         'Made demand LESS elastic \u2014 buyers are now slower to leave when the price rises',
         '%s is the smaller figure, so demand is less elastic after the campaign than before. '
         'That is advertising\u2019s deeper purpose: not just to sell more at today\u2019s price, but to '
         'build enough attachment that the firm can raise its price without losing as many '
         'buyers. It is the same market power a monopolist has, bought a little at a time.'
         % el(E_AFTER),
         [('Made demand MORE elastic, since %s is the smaller number' % el(E_AFTER), 'figure-swap',
           'Smaller elasticity means LESS elastic. The figure measures how fast buyers run; a '
           'lower number means they run slower.'),
          ('Left elasticity alone and simply moved the curve outward', 'figure-swap',
           'The curve moved out AND changed slope, from 1.5 to 2. The elasticity figures differ, '
           '%s against %s, which is how you can tell.' % (el(E_BEFORE), el(E_AFTER))),
          ('Made demand less elastic, which is why the firm now has to charge less',
           'figure-swap',
           'The first half is right and the conclusion is backwards. Less elastic buyers let the '
           'firm charge MORE, which is exactly what happened: %s against %s.'
           % (d(P6), d(P2)))],
         reveal=None)])

# ===================================================================== M8
prob('M8', 'The verdict on the long run',
     'The Pressery\u2019s long run, once more: demand P = 10 \u2212 1.5Q, %s units a week at %s, '
     'economic profit of exactly %s, and demand tangent to ATC at that point. The question is '
     'whether that outcome is a good one. ' % (n(Q2), d(P2), d(PR2)) + COSTS,
     'Long run %s at %s, zero profit \u00b7 ' % (n(Q2), d(P2)) + COST_SET, steps=[
    step('8.1',
         'At %s units marginal cost is 2 + %s = %s, and the price is %s. What does that gap tell '
         'you?' % (n(Q2), n(Q2), d(mc(Q2)), d(P2)),
         'State what the relationship between price and marginal cost shows.',
         'P is above MC, so the outcome is allocatively inefficient',
         'The last bottle cost %s to make and sold for %s. There are buyers who would happily pay '
         '%s or %s for another one, more than it would cost to produce, and they do not get it \u2014 '
         'because selling to them would mean dropping the price on every bottle. That gap of %s '
         'is the same restriction a monopolist imposes, and it survives entry untouched.'
         % (d(mc(Q2)), d(P2), d(5), d(6), d(P2 - mc(Q2))),
         [('P equals MC, so allocation is efficient', 'p-equals-mc',
           'P = MC is the perfectly competitive benchmark. Here P is %s and MC is %s \u2014 they are '
           'not equal, and the whole point is that this firm never makes them so.'
           % (d(P2), d(mc(Q2)))),
          ('P is above MC, but zero profit makes the outcome efficient anyway',
           'calls-it-efficient',
           'Zero profit and efficiency are different questions. Profit is about whether revenue '
           'covers cost; allocative efficiency is about whether the last unit was worth its '
           'marginal cost to somebody. Here it was, and it was not made.'),
          ('P is above MC only in the short run; entry closes the gap', 'p-equals-mc',
           'Entry closed the PROFIT, not the gap. The demand curve still slopes down after '
           'entry, so MR still sits below price, so P still exceeds MC at the chosen quantity.')],
         reveal='mcgap'),

    step('8.2',
         'Average total cost at %s units is %s, and the lowest this firm can reach is %s. What '
         'does that tell you?' % (n(Q2), d(atc(Q2)), d(ATCMIN)),
         'State what the relationship between ATC and its minimum shows.',
         'It is producing above least cost, so the outcome is productively inefficient',
         'Each bottle costs %s to make when the same firm could make them for %s at %s units. '
         'That is %s of avoidable cost on every bottle, and it is the excess capacity from '
         'earlier wearing a different label. A perfectly competitive firm is pushed to the bottom '
         'of its ATC curve; this one is held %s above it by its own downward sloping demand.'
         % (d(atc(Q2)), d(ATCMIN), n(QMIN), d(atc(Q2) - ATCMIN), d(atc(Q2) - ATCMIN)),
         [('It is at least cost already, since economic profit is zero', 'at-min-atc',
           'Zero profit means price equals ATC, not that ATC is as low as it goes. Here both are '
           '%s, while the least ATC available is %s.' % (d(P2), d(ATCMIN))),
          ('It is productively efficient, since %s is the best it can do at %s units'
           % (d(atc(Q2)), n(Q2)), 'calls-it-efficient',
           'It is the best it can do AT that quantity, and the quantity is the problem. '
           'Productive efficiency asks whether the firm is at the bottom of its ATC curve, and '
           'this one is %s short of it.' % n(XCAP)),
          ('Productive efficiency does not apply to a firm earning zero profit',
           'calls-it-efficient',
           'It applies to any firm with a cost curve. Zero profit is about the relationship '
           'between price and ATC; productive efficiency is about where ATC sits.')],
         reveal='atcgap'),

    step('8.3',
         'The Pressery earns exactly %s in economic profit. How can an outcome with no profit in '
         'it be inefficient at the same time?' % d(PR2),
         'Explain how zero profit and inefficiency sit together.',
         'Zero profit only says revenue covers cost \u2014 not that cost is least, nor that price '
         'equals MC',
         'They answer different questions. Zero economic profit says the owner is earning exactly '
         'what the next best use of their money would pay, no more. Efficiency asks something '
         'else entirely: whether the last unit was worth making (P against MC) and whether it was '
         'made as cheaply as possible (ATC against its minimum). This firm fails both while '
         'passing the profit test, and nothing about that is contradictory.',
         [('It cannot \u2014 zero economic profit is what long-run efficiency means',
           'calls-it-efficient',
           'Zero profit is a condition on entry, not on efficiency. A perfectly competitive firm '
           'happens to satisfy both at once, which is where the confusion comes from.'),
          ('It is efficient; the inefficiency belongs to the buyers, not the firm',
           'calls-it-efficient',
           'Efficiency is a property of the outcome, not of anybody\u2019s intentions. The %s of '
           'avoidable cost per bottle is real whoever is held responsible for it.'
           % d(atc(Q2) - ATCMIN)),
          ('The profit is only zero on paper; economically the firm is doing well',
           'profit-persists',
           'Economic profit of %s is the economically meaningful measure, and it is the one at '
           'zero. Accounting profit would be positive, because it does not charge the owner for '
           'their own capital.' % d(PR2))],
         reveal=None),

    step('8.4',
         'Both failures trace back to a single feature of this firm. Which one?',
         'Name the feature responsible for both inefficiencies.',
         'Its demand curve still slopes down \u2014 it keeps a sliver of market power',
         'A downward sloping demand curve does two things at once. It puts MR below price, which '
         'is why the firm stops where P exceeds MC. And it can only be tangent to ATC on the '
         'falling part of the curve, which is why the firm sits above least cost. Entry removes '
         'the profit and leaves the slope, and the slope is what differentiation buys. Both '
         'inefficiencies are the price of having a product of one\u2019s own.',
         [('The %s of fixed cost, which can never be spread thinly enough' % d(FC), 'figure-swap',
           'The same %s is in the perfectly competitive firm\u2019s costs, and it reaches least cost '
           'anyway, at %s units. The fixed cost is not what differs between them.'
           % (d(FC), n(QMIN))),
          ('Free entry, which pushed economic profit down to zero', 'profit-persists',
           'Free entry is what this firm has IN COMMON with perfect competition, and it is the '
           'reason profit is zero. It cannot be what makes the two outcomes differ.'),
          ('The advertising, which raised costs without raising output', 'figure-swap',
           'The long-run outcome here involves no advertising at all. Both inefficiencies are '
           'present at %s and %s with no campaign anywhere near it.' % (n(Q2), d(P2)))],
         reveal=None)])

# ====================================================================== guards
AP_BANNED = re.compile(r'\b(Draw|Shade|Label|Sketch|Plot|Mark|Show your work|'
                       r'draw|shade|label|sketch)\b')
CROSS = re.compile(r'\b(the (first|second|third|last|previous|preceding|earlier|next) '
                   r'(problem|question|card|step|one))\b', re.I)
POS = re.compile(r'\b(?:the\s+)?(?:first|second|third|fourth|last)\s+(?:option|choice|answer)\b'
                 r'|\boption\s+[A-D]\b|\bchoice\s+[A-D]\b'
                 r'|\b(?:answer|option|choice)\s+(?:above|below)\b', re.I)
# British forms, spelled from pieces so a repo-wide replace cannot quietly
# rewrite the guard's own list into its opposite
BRIT = ['behavi' + 'our', 'colo' + 'ur', 'favo' + 'ur', 'labo' + 'ur', 'cent' + 're',
        'anal' + 'yse', 'organi' + 'se', 'reali' + 'se', 'recogni' + 'se', 'maximi' + 'se',
        'minimi' + 'se', 'defen' + 'ce', 'trave' + 'lled', 'cance' + 'lled',
        'mode' + 'lling', 'judge' + 'ment', 'whilst', 'amongst', 'dearer', 'programme',
        'counci' + 'llor', 'theat' + 're', 'practi' + 'se']
DRAWABLE = {'point', 'atc', 'profit', 'shift', 'tangency', 'minatc', 'gap', 'pc',
            'compare', 'avc', 'elasAfter', 'elasBefore', 'mcgap', 'atcgap'}


def figure_pool():
    """Every value a named error in this module can produce."""
    out = set()
    for a, sl in ((A1, S1), (A2, S2), (A5, S5), (A6, S6)):
        q, p, pr = solve(a, sl)
        qz, pz = mr_zero(a, sl)
        qf, pf = flat_mc(a, sl)
        out |= {q, p, pr, -pr, 2 * pr, qz, pz, qf, pf, a,
                mc(q), atc(q), avc(q), tc(q), -tc(q), p * q,
                p - atc(q), atc(q) - p, F(1, 2) * (p - atc(q)) * q,
                (p - mc(q)) * q, (p - ATCMIN) * q, FC / q, p - ATCMIN,
                a - sl * QMIN}
    out |= {F(0), F(1), F(2), F(3), F(5), F(6), F(8), FC, QMIN, ATCMIN, XCAP,
            QMIN + Q2, QMIN - Q2, 2 * QMIN, atc(Q2) - ATCMIN, atc(QMIN),
            AD_SMALL, AD_BIG, PR6 - AD_SMALL, PR6 - AD_BIG, PR6 - PR2,
            FC / F(8), FC + PR5, P5 - avc(Q5), avc(Q5), P2 - mc(Q2), P6 - P2,
            mc(QMIN), tc(QMIN)}
    return out


POOL = figure_pool()
seen_traps, nsteps, nums = set(), 0, 0
ids = set()
for pr in PROBLEMS:
    assert pr['id'] not in ids, 'duplicate problem id %s' % pr['id']
    ids.add(pr['id'])
    assert 3 <= len(pr['steps']) <= 5, (pr['id'], len(pr['steps']))
    assert len(pr['scenario']) > 150, '%s: no real scenario' % pr['id']
    assert not CROSS.search(pr['scenario']), (
        '%s: the scenario points at another problem by position' % pr['id'])
    assert 'TC = 8 + 2Q' in pr['scenario'], '%s: the scenario never states the costs' % pr['id']
    for st in pr['steps']:
        nsteps += 1
        tag = '%s %s' % (pr['id'], st['id'])
        assert st['reveal'] is None or st['reveal'] in DRAWABLE, (
            '%s reveals %r, which nothing draws' % (tag, st['reveal']))
        opts = [st['key']] + [w['text'] for w in st['wrong']]
        assert len(opts) == 4, '%s: %d options' % (tag, len(opts))
        assert len(set(opts)) == 4, '%s: a repeated option' % tag
        assert st['review'] != st['ap'], '%s: both modes ask identically' % tag
        assert '?' in st['review'], '%s: the review prompt asks nothing' % tag
        assert not AP_BANNED.search(st['ap']), '%s: an instruction no button can follow' % tag
        assert len(st['keyWhy']) > 110, '%s: a thin line for a right answer' % tag
        for w in st['wrong']:
            assert w['trap'] in TRAPS, '%s: unknown trap %s' % (tag, w['trap'])
            seen_traps.add(w['trap'])
            assert len(w['why']) > 70, '%s: a thin explanation for %r' % (tag, w['text'])
            assert not re.match(r'^(incorrect|wrong|no[.,])', w['why'], re.I), (
                '%s: an explanation that only says no' % tag)
        for t in [st['review'], st['ap'], st['keyWhy']] + opts + [w['why'] for w in st['wrong']]:
            assert not POS.search(t), '%s: points at an option by position' % tag
            assert not CROSS.search(t), '%s: points at another problem by position' % tag
            low = t.lower()
            for b in BRIT:
                assert b not in low, '%s: British usage "%s"' % (tag, b)
            assert '  ' not in t, '%s: a double space' % tag
        lens = [len(w['text']) for w in st['wrong']]
        if max(lens) >= 14:
            assert len(st['key']) <= 1.45 * max(lens), (
                '%s: the key is %d characters against %s' % (tag, len(st['key']), lens))
            assert len(st['key']) >= 0.50 * min(lens), (
                '%s: the key is far shorter than its rivals' % tag)
        for text in opts:
            for m in re.finditer(r'-?\$([\d,]+(?:\.\d+)?)', text):
                v = F(m.group(1).replace(',', ''))
                if m.group(0).startswith('-'):
                    v = -v
                nums += 1
                assert v in POOL, '%s: %s is a figure no named error produces' % (tag, m.group(0))

for pr in PROBLEMS:
    blob = (pr['title'] + ' ' + pr['scenario'] + ' ' + pr['setup']).lower()
    for b in BRIT:
        assert b not in blob, '%s: British usage "%s"' % (pr['id'], b)

assert len(PROBLEMS) == 8, '%d problems' % len(PROBLEMS)
missing = set(TRAPS) - seen_traps
assert not missing, 'traps never used: %s' % sorted(missing)

mid = []
for pr in PROBLEMS:
    for st in pr['steps']:
        k = len(st['key'])
        others = [len(w['text']) for w in st['wrong']]
        mid.append(1 + sum(1 for x in others if x > k) + sum(1 for x in others if x == k) / 2.0)
mean = sum(mid) / len(mid)
assert abs(mean - 2.5) <= 0.45, 'the key length is a tell: mean midrank %.2f' % mean

if __name__ == '__main__':
    json.dump(dict(traps=TRAPS, problems=PROBLEMS),
              io.open('mc_bank.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('%d problems, %d steps, %d options' % (len(PROBLEMS), nsteps, nsteps * 4))
    print('%d traps, all reachable; %d dollar figures traced to a named error'
          % (len(seen_traps), nums))
    print('key-length midrank %.2f (2.50 = length says nothing)' % mean)
    print('wrote mc_bank.json')
