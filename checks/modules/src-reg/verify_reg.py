# -*- coding: utf-8 -*-
"""Unit 4 Module 5 -- regulating a monopoly. Every figure derived and asserted.

Only the primitives are typed: demand's intercept and slope, marginal cost,
the natural monopolist's fixed cost, and the size of each policy. Everything
else is derived with exact Fractions and cross-checked wherever two routes
exist -- profit as TR - TC and as (P - ATC) x Q, deadweight loss as a triangle
and as the shortfall in total surplus.
"""
from __future__ import print_function
import io, json
from fractions import Fraction as F


def n(x):
    x = F(x)
    return ('%d' % x) if x.denominator == 1 else ('%g' % float(x))


def d(x):
    return '$' + n(x)


A, B = F(24), F(2)                 # demand P = 24 - 2Q
MC0 = F(4)                         # marginal cost, flat
FC = F(32)                         # the natural monopolist's fixed cost


def p(q):      return A - B * F(q)
def mr(q):     return A - 2 * B * F(q)
def atc(q, fc=FC, mc=MC0): return mc + F(fc) / F(q)
def tc(q, fc=FC, mc=MC0):  return mc * F(q) + F(fc)
def tr(q):     return p(q) * F(q)


def profit(q, fc=FC, mc=MC0):
    by_totals = tr(q) - tc(q, fc, mc)
    by_rect = (p(q) - atc(q, fc, mc)) * F(q)
    assert by_totals == by_rect, (q, by_totals, by_rect)
    return by_totals


def cs(q):     return F(1, 2) * F(q) * (A - p(q))


def q_mr_equals(m):
    """MR = m."""
    return (A - F(m)) / (2 * B)


def q_demand_equals(v):
    """demand = v."""
    return (A - F(v)) / B


# ======================================================== natural monopoly
# ---- 1. unregulated
Q1 = q_mr_equals(MC0)
assert Q1 == 5 and p(Q1) == 14
assert atc(Q1) == F(52, 5) and float(atc(Q1)) == 10.4
assert profit(Q1) == 18 and cs(Q1) == 25
assert mr(Q1) == MC0, 'the unregulated quantity is where MR meets MC'

# ---- 2. fair return, P = ATC: 24 - 2Q = 4 + 32/Q  ->  Q^2 - 10Q + 16 = 0
#        solved by factoring, then each root checked against the curves
ROOTS = (F(2), F(8))
for r in ROOTS:
    assert r * r - 10 * r + 16 == 0, r
    assert p(r) == atc(r), 'root %s must put demand exactly on ATC' % r
Q2 = max(ROOTS)
assert Q2 == 8 and p(Q2) == 8 and atc(Q2) == 8 and profit(Q2) == 0
assert cs(Q2) == 64
assert min(ROOTS) < Q1 < Q2, (
    'the unregulated quantity has to sit BETWEEN the two roots -- that is the '
    'profitable stretch, and why the larger root is the one with meaning')
for q in (F(3), F(5), F(7)):
    assert p(q) > atc(q), 'demand is above ATC between the roots: %s' % q

# ---- 3. socially optimal, P = MC
Q3 = q_demand_equals(MC0)
assert Q3 == 10 and p(Q3) == 4
assert profit(Q3) == -FC, 'at P = MC the loss is exactly the fixed cost'
assert tr(Q3) == MC0 * Q3, 'revenue covers variable cost and not a cent more'
assert cs(Q3) == 100

# ---- 4. welfare: CS + profit at each benchmark
TS = {1: cs(Q1) + profit(Q1), 2: cs(Q2) + profit(Q2), 3: cs(Q3) + profit(Q3)}
assert (TS[1], TS[2], TS[3]) == (43, 64, 68)
assert TS[3] > TS[2] > TS[1], 'more output, more total surplus'
# and each shortfall IS that outcome's deadweight-loss triangle
for k, q in ((1, Q1), (2, Q2)):
    tri = F(1, 2) * (Q3 - q) * (p(q) - MC0)
    assert TS[3] - TS[k] == tri, (k, TS[3] - TS[k], tri)
DWL2 = F(1, 2) * (Q3 - Q2) * (p(Q2) - MC0)
DWL1 = F(1, 2) * (Q3 - Q1) * (p(Q1) - MC0)
assert DWL2 == 4 and DWL1 == 25

# ---- 5. one firm or two, with the SAME total output
assert atc(4) == 12 and atc(8) == 8
TWO = 2 * tc(4)                       # each firm carries its own fixed cost
ONE = tc(8)
assert TWO == 96 and ONE == 64 and TWO / 8 == 12 and ONE / 8 == 8
assert TWO - ONE == FC, 'the whole saving is the fixed cost that is not duplicated'
for q, v in ((2, 20), (4, 12), (8, 8), (16, 6)):
    assert atc(q) == v, (q, atc(q))
assert all(atc(q) > atc(q + 1) for q in range(1, 20)), 'ATC must fall throughout'

# ======================================================= ordinary monopoly
# no fixed cost, so ATC = MC
# ---- 6. unregulated
Q6 = q_mr_equals(MC0)
assert Q6 == 5 and p(Q6) == 14 and atc(Q6, 0) == MC0
assert profit(Q6, 0) == 50 and profit(Q6, 0) == (p(Q6) - MC0) * Q6

# ---- 7. a price ceiling, on a firm whose marginal cost RISES
SLOPE = F(2)                       # MC = 2Q
CEIL = F(14)


def mcr(q):    return SLOPE * F(q)
def vcr(q):    return F(1, 2) * SLOPE * F(q) ** 2      # the area under a rising MC
def profr(q, price): return F(price) * F(q) - vcr(q)


Q7u = A / (2 * B + SLOPE)                     # unregulated: MR = MC
assert Q7u == 4 and p(Q7u) == 16 and mcr(Q7u) == 8
assert mr(Q7u) == mcr(Q7u)
assert profr(Q7u, p(Q7u)) == 48

Q7e = A / (B + SLOPE)                         # efficient: demand = MC
assert Q7e == 6 and p(Q7e) == 12 and mcr(Q7e) == 12

assert CEIL < p(Q7u), 'a ceiling only binds below the unregulated price'
Q7 = q_demand_equals(CEIL)                    # where DEMAND meets the ceiling
Q7mc = CEIL / SLOPE                           # where MARGINAL COST meets it
assert Q7 == 5 and p(Q7) == CEIL
assert Q7mc == 7 and mcr(Q7mc) == CEIL
# the whole point of the rework: the two are different numbers, and the
# DEMAND crossing comes first, which is what makes the other one wrong
assert Q7mc != Q7, 'the trap must produce a figure of its own'
assert Q7 < Q7mc, (
    'demand has to reach the ceiling before MC does; the other way round the '
    'firm really would stop where MC = ceiling, and the trap would be the answer')
assert mcr(Q7) < CEIL, 'so every load up to %s still earns more than it costs' % Q7
# past Q7 the effective MR drops back to the old MR, which is already below MC
assert mr(Q7) == 4 and mr(Q7) < mcr(Q7), 'that drop is the kink, and why the firm stops'

DWL7 = F(1, 2) * (Q7e - Q7) * (CEIL - mcr(Q7))
assert DWL7 == 2
# checked the other way: the surplus the ceiling outcome fails to create
def tsr(q, price):
    return F(1, 2) * F(q) * (A - F(price)) + profr(q, price)
assert tsr(Q7e, p(Q7e)) - tsr(Q7, CEIL) == DWL7, 'DWL as a triangle and as lost total surplus'
DWL7u = F(1, 2) * (Q7e - Q7u) * (p(Q7u) - mcr(Q7u))
assert DWL7u == 8 and DWL7u > DWL7, 'the cap cuts the loss but does not close it'
assert tsr(Q7e, p(Q7e)) - tsr(Q7u, p(Q7u)) == DWL7u
assert profr(Q7, CEIL) == 45
assert profr(Q7, CEIL) < profr(Q7u, p(Q7u)), 'the cap costs the firm'
assert Q7 > Q7u, 'and gets more salt mined'

# ---- 8. a per-unit subsidy, then a per-unit tax, of $2
SUB, TAX = F(2), F(2)
Q8s = q_mr_equals(MC0 - SUB)
Q8t = q_mr_equals(MC0 + TAX)
assert Q8s == F(11, 2) and p(Q8s) == 13
assert Q8t == F(9, 2) and p(Q8t) == 15
assert Q8s > Q6 > Q8t and p(Q8s) < p(Q6) < p(Q8t)

# ---- 9. a lump-sum tax
LUMP = F(20)
Q9 = q_mr_equals(MC0)
assert (Q9, p(Q9)) == (Q6, p(Q6)), 'a lump sum moves neither Q nor P'
assert profit(Q9, LUMP) == profit(Q6, 0) - LUMP == 30

NUM = dict(
    nat=dict(a=float(A), b=float(B), mc=float(MC0), fc=float(FC)),
    p1=dict(q=float(Q1), p=float(p(Q1)), atc=float(atc(Q1)), profit=float(profit(Q1)),
            cs=float(cs(Q1)), ts=float(TS[1]), dwl=float(DWL1)),
    p2=dict(q=float(Q2), p=float(p(Q2)), atc=float(atc(Q2)), profit=0.0,
            cs=float(cs(Q2)), ts=float(TS[2]), dwl=float(DWL2),
            roots=[float(r) for r in sorted(ROOTS)]),
    p3=dict(q=float(Q3), p=float(p(Q3)), atc=float(atc(Q3)), profit=float(profit(Q3)),
            cs=float(cs(Q3)), ts=float(TS[3])),
    p5=dict(two=float(TWO), one=float(ONE), atc4=float(atc(4)), atc8=float(atc(8)),
            saving=float(TWO - ONE)),
    ord=dict(a=float(A), b=float(B), mc=float(MC0), fc=0.0),
    p6=dict(q=float(Q6), p=float(p(Q6)), profit=float(profit(Q6, 0))),
    p7=dict(ceil=float(CEIL), q=float(Q7), profit=float(profr(Q7, CEIL)), dwl=float(DWL7),
            qEff=float(Q7e), pEff=float(p(Q7e)), qu=float(Q7u), pu=float(p(Q7u)),
            profitU=float(profr(Q7u, p(Q7u))), qMc=float(Q7mc), mcSlope=float(SLOPE),
            mcAtQ=float(mcr(Q7)), mrAtQ=float(mr(Q7)), dwlU=float(DWL7u),
            atcAtQ=float(vcr(Q7) / Q7), qMr=float((A - CEIL) / (2 * B))),
    p8=dict(sub=float(SUB), qs=float(Q8s), ps=float(p(Q8s)),
            tax=float(TAX), qt=float(Q8t), pt=float(p(Q8t))),
    p9=dict(lump=float(LUMP), q=float(Q9), p=float(p(Q9)), profit=float(profit(Q9, LUMP))),
)

if __name__ == '__main__':
    io.open('reg_geom.json', 'w', encoding='utf-8').write(json.dumps(NUM, indent=1))
    print('NATURAL MONOPOLY   D = 24 - 2Q,  MC = 4,  FC = 32,  ATC = 4 + 32/Q')
    print('=' * 74)
    print('  %-22s %5s %6s %7s %8s %6s %6s' % ('', 'Q', 'P', 'ATC', 'profit', 'CS', 'CS+pi'))
    for lbl, q in (('1 unregulated', Q1), ('2 fair return P=ATC', Q2),
                   ('3 optimal    P=MC', Q3)):
        k = {5: 1, 8: 2, 10: 3}[int(q)]
        print('  %-22s %5s %6s %7s %8s %6s %6s'
              % (lbl, n(q), d(p(q)), d(atc(q)), d(profit(q)), d(cs(q)), d(TS[k])))
    print('=' * 74)
    print('  4  ranking %s < %s < %s, and each shortfall IS that outcome\'s DWL triangle'
          % (d(TS[1]), d(TS[2]), d(TS[3])))
    print('     unregulated gives up %s, fair return gives up %s' % (d(DWL1), d(DWL2)))
    print('  5  two firms at 4 each: %s total, %s a unit; one firm at 8: %s total, %s a unit'
          % (d(TWO), d(TWO / 8), d(ONE), d(ONE / 8)))
    print('     the %s saved is exactly the fixed cost that is not paid twice' % d(TWO - ONE))
    print()
    print('ORDINARY MONOPOLY  D = 24 - 2Q,  MC = 4,  no fixed cost')
    print('=' * 74)
    print('  6  unregulated      Q = %s at %s, profit %s' % (n(Q6), d(p(Q6)), d(profit(Q6, 0))))
    print('  7  RISING MC = 2Q, its own firm: unregulated Q = %s at %s, profit %s'
          % (n(Q7u), d(p(Q7u)), d(profr(Q7u, p(Q7u)))))
    print('     ceiling of %s   ->  Q = %s where DEMAND meets it; profit %s; DWL %s'
          % (d(CEIL), n(Q7), d(profr(Q7, CEIL)), d(DWL7)))
    print('     MC meets the ceiling at Q = %s, which is the trap and comes LATER'
          % n(Q7mc))
    print('     efficient Q = %s at %s; the old MR at %s is %s, below MC %s -- the kink'
          % (n(Q7e), d(p(Q7e)), n(Q7), d(mr(Q7)), d(mcr(Q7))))
    print('  8  subsidy of %s     Q = %s at %s   |   tax of %s   Q = %s at %s'
          % (d(SUB), n(Q8s), d(p(Q8s)), d(TAX), n(Q8t), d(p(Q8t))))
    print('  9  lump sum of %s   Q = %s at %s, unchanged; profit %s to %s'
          % (d(LUMP), n(Q9), d(p(Q9)), d(profit(Q6, 0)), d(profit(Q9, LUMP))))
    print('=' * 74)
    print('  every profit agrees as TR - TC and as (P - ATC) x Q')
    print('  wrote reg_geom.json')
