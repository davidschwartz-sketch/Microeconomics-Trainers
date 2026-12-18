# -*- coding: utf-8 -*-
"""Every number in the price-discrimination module, derived rather than typed.
Only the primitives below are written by hand; everything else is computed,
and every claim is asserted both ways where two routes exist."""
from __future__ import print_function
from fractions import Fraction as F

def d(x):
    x = F(x)
    return '$%d' % x if x.denominator == 1 else '$%.2f' % float(x)
def n(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else ('%.2f' % float(x)).rstrip('0').rstrip('.')

print('=' * 74)
print('P1  SEGMENTED MOVIE THEATER')
print('=' * 74)
# adults: P = 12 - Q ; students: P = 8 - 0.5Q ; MC = 2 for both
MC = F(2)
def seg(a, b, label):
    """P = a - bQ against a flat MC. MR = a - 2bQ."""
    q = (a - MC) / (2 * b)
    p = a - b * q
    prof = (p - MC) * q
    # the same profit the long way: TR - TC
    assert prof == p * q - MC * q
    print('  %-9s MR = %s - %sQ = MC -> Q = %s, P = %s, profit = %s'
          % (label, n(a), n(2 * b), n(q), d(p), d(prof)))
    return q, p, prof
qa, pa, proa = seg(F(12), F(1), 'adults')
qs, ps, pros = seg(F(8), F(1, 2), 'students')
TOTAL = proa + pros
print('  combined profit = %s + %s = %s' % (d(proa), d(pros), d(TOTAL)))
assert (qa, pa, proa) == (5, 7, 25), (qa, pa, proa)
assert (qs, ps, pros) == (6, 5, 18), (qs, ps, pros)
assert TOTAL == 43

print()
print('=' * 74)
print('P2  ELASTICITY AT EACH CHOSEN PRICE')
print('=' * 74)
# |PED| = (dQ/dP)(P/Q); for P = a - bQ, Q = (a-P)/b so dQ/dP = -1/b
def ped(b, p, q):
    return (F(1) / b) * p / q
ea, es = ped(F(1), pa, qa), ped(F(1, 2), ps, qs)
print('  adults    |PED| = (1/%s)(%s/%s) = %.4f' % (n(F(1)), n(pa), n(qa), float(ea)))
print('  students  |PED| = (1/%s)(%s/%s) = %.4f' % (n(F(1, 2)), n(ps), n(qs), float(es)))
assert ea == F(7, 5), ea
assert es == F(5, 3), es
print('  adults 1.40, students 1.67 -> students are MORE elastic')
print('  and students are charged the LOWER price: %s < %s' % (d(ps), d(pa)))
assert es > ea and ps < pa, 'the elasticity rule has to come out the right way round'

print()
print('=' * 74)
print('P3  ONE PRICE INSTEAD, ON COMBINED DEMAND')
print('=' * 74)
# adults Qa = 12 - P (P <= 12); students Qs = 16 - 2P (P <= 8)
def qa_of(p): return max(F(0), F(12) - p)
def qs_of(p): return max(F(0), F(16) - 2 * p)
def combined(p): return qa_of(p) + qs_of(p)
rows = []
for price in range(3, 13):
    p = F(price)
    q = combined(p)
    rows.append((p, qa_of(p), qs_of(p), q, (p - MC) * q))
best = max(rows, key=lambda r: r[4])
for p, a, s, q, pr in rows:
    star = '  <- best whole-dollar single price' if (p, pr) == (best[0], best[4]) else ''
    print('  P = %-4s adults %-3s + students %-3s = %-3s   profit %s%s'
          % (d(p), n(a), n(s), n(q), d(pr), star))
for p, want_q, want_pr in ((F(5), 13, 39), (F(6), 10, 40), (F(7), 7, 35)):
    got = [r for r in rows if r[0] == p][0]
    assert got[3] == want_q and got[4] == want_pr, (p, got)
assert best[0] == 6 and best[4] == 40
print('  best single price %s earns %s; segmenting earns %s -> segmenting wins by %s'
      % (d(best[0]), d(best[4]), d(TOTAL), d(TOTAL - best[4])))
assert best[4] < TOTAL
# and the UNRESTRICTED single-price optimum, so the whole-dollar limit is not
# doing the work of the argument
# for P <= 8 combined Q = 28 - 3P, so P = (28 - Q)/3 and MR = (28 - 2Q)/3
q_star = (F(28) - 3 * MC) / 2
p_star = (F(28) - q_star) / 3
pr_star = (p_star - MC) * q_star
print('  even unrestricted, the best single price is %s at Q = %s for %s -- still under %s'
      % (d(p_star), n(q_star), d(pr_star), d(TOTAL)))
assert pr_star < TOTAL, 'segmenting must win even without the whole-dollar restriction'

print()
print('=' * 74)
print('P4-P6  PERFECT PRICE DISCRIMINATION')
print('=' * 74)
def perfect(a, b, mc, fc, label):
    """Charge every buyer their own willingness to pay, for every unit.
       Output runs out to where demand meets MC; profit is the whole triangle
       between them, less any fixed cost."""
    q = (a - mc) / b
    surplus = F(1, 2) * q * (a - mc)
    prof = surplus - fc
    print('  %-28s Q = %-4s profit = %s - %s = %s   CS = $0   DWL = $0'
          % (label, n(q), d(surplus), d(fc), d(prof)))
    return q, prof

q4, pr4 = perfect(F(20), F(1), F(4), F(0), 'P4  D = 20 - Q, MC = 4')
assert (q4, pr4) == (16, 128), (q4, pr4)

q5, pr5 = perfect(F(24), F(2), F(4), F(32), 'P5  D = 24 - 2Q, FC = 32')
assert (q5, pr5) == (10, 68), (q5, pr5)
# against Module 5's own unregulated figure for that same firm
q5u = (F(24) - F(4)) / (2 * F(2))
p5u = F(24) - 2 * q5u
single5 = (p5u - F(4)) * q5u - F(32)
print('       single-price, same firm:  Q = %s at %s, profit = %s  (Module 5 R1)'
      % (n(q5u), d(p5u), d(single5)))
assert (q5u, p5u, single5) == (5, 14, 18), (q5u, p5u, single5)

q6, pr6 = perfect(F(24), F(2), F(4), F(0), 'P6  D = 24 - 2Q, FC = 0')
assert (q6, pr6) == (10, 100), (q6, pr6)
q6u = F(5); p6u = F(14)
single6 = (p6u - F(4)) * q6u
cs6 = F(1, 2) * q6u * (F(24) - p6u)
dwl6 = F(1, 2) * (q6 - q6u) * (p6u - F(4))
print('       single-price, same firm:  Q = %s at %s, profit = %s, CS = %s, DWL = %s  (Module 5 R6)'
      % (n(q6u), d(p6u), d(single6), d(cs6), d(dwl6)))
assert (single6, cs6, dwl6) == (50, 25, 25), (single6, cs6, dwl6)
# total surplus is the same under perfect PD as under competition
assert pr6 == single6 + cs6 + dwl6, 'perfect PD should capture profit + the old CS + the old DWL'
print('       %s = %s profit + %s CS + %s DWL: every piece ends up with the firm'
      % (d(pr6), d(single6), d(cs6), d(dwl6)))

print()
print('=' * 74)
print('all verified')
print('=' * 74)
