# -*- coding: utf-8 -*-
"""Every number in the monopolistic-competition module, derived not typed.
TC = 8 + 2Q + Q^2/2 for every problem, so MC = 2 + Q and ATC = 8/Q + 2 + Q/2."""
from __future__ import print_function
from fractions import Fraction as F

FC, b1, b2 = F(8), F(2), F(1, 2)
def tc(q):  return FC + b1 * F(q) + b2 * F(q) ** 2
def mc(q):  return b1 + 2 * b2 * F(q)              # 2 + Q
def atc(q): return tc(q) / F(q)
def avc(q): return (b1 * F(q) + b2 * F(q) ** 2) / F(q)
def atc_slope(q):                                   # d/dQ (8/Q + 2 + Q/2)
    return -FC / F(q) ** 2 + b2
def d(x):
    x = F(x); s = '-' if x < 0 else ''; x = abs(x)
    return '%s$%s' % (s, x.numerator if x.denominator == 1 else '%.2f' % float(x))
def n(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else ('%.2f' % float(x)).rstrip('0').rstrip('.')

print('=' * 74); print('THE COST FUNCTION'); print('=' * 74)
# ATC is minimised where MC = ATC
QMIN = None
for q100 in range(1, 1200):
    q = F(q100, 100)
    if mc(q) == atc(q):
        QMIN = q
assert QMIN == 4, QMIN
assert atc(QMIN) == 6 and mc(QMIN) == 6
assert atc_slope(QMIN) == 0, 'ATC is flat at its own minimum'
print('  MC = 2 + Q;  ATC = 8/Q + 2 + Q/2')
print('  ATC is least at Q = %s, where ATC = MC = %s, and the ATC slope there is 0'
      % (n(QMIN), d(atc(QMIN))))

def solve(a, slope, label, show=True):
    """P = a - slope*Q against MC. MR = a - 2*slope*Q."""
    q = (a - b1) / (2 * slope + 2 * b2)
    p = a - slope * q
    prof = p * q - tc(q)
    assert prof == (p - atc(q)) * q, 'the two routes to profit disagree'
    if show:
        print('  %-26s Q = %-4s P = %-7s ATC = %-7s profit = %s'
              % (label, n(q), d(p), d(atc(q)), d(prof)))
    return q, p, prof

print(); print('=' * 74); print('THE EIGHT PROBLEMS'); print('=' * 74)
Q1, P1, PR1 = solve(F(22), F(2), 'M1 short run  D=22-2Q')
assert (Q1, P1, PR1) == (4, 14, 32), (Q1, P1, PR1)

Q2, P2, PR2 = solve(F(10), F(3, 2), 'M2 long run   D=10-1.5Q')
assert (Q2, P2, PR2) == (2, 7, 0), (Q2, P2, PR2)
# the tangency, both ways: same height AND same slope
assert atc(Q2) == P2, 'demand must meet ATC at the long-run quantity'
assert atc_slope(Q2) == -F(3, 2), 'the ATC slope must equal the demand slope'
print('       tangency: ATC(%s) = %s = P, and the ATC slope there is %s, the demand slope'
      % (n(Q2), d(atc(Q2)), n(atc_slope(Q2))))

XCAP = QMIN - Q2
assert XCAP == 2
print('  M3 excess capacity         %s - %s = %s units below the least-cost scale'
      % (n(QMIN), n(Q2), n(XCAP)))

QPC, PPC = QMIN, atc(QMIN)
assert PPC == 6 and mc(QPC) == PPC
print('  M4 perfect competition     Q = %s at %s, where P = MC = least ATC'
      % (n(QPC), d(PPC)))
print('       against monopolistic competition at Q = %s and %s: %s dearer, %s fewer'
      % (n(Q2), d(P2), d(P2 - PPC), n(QPC - Q2)))

Q5, P5, PR5 = solve(F(7), F(2), 'M5 loss       D=7-2Q')
assert (Q5, P5, PR5) == (1, 5, F(-11, 2)), (Q5, P5, PR5)
assert avc(Q5) == F(5, 2) and P5 > avc(Q5), 'the firm should still operate in the short run'
print('       AVC(%s) = %s, and P = %s is above it, so it operates and absorbs the loss'
      % (n(Q5), d(avc(Q5)), d(P5)))

Q6, P6, PR6 = solve(F(12), F(2), 'M6 after the ad D=12-2Q')
assert (Q6, P6, PR6) == (2, 8, 2), (Q6, P6, PR6)
assert P6 * Q6 == 16 and tc(Q6) == 14
print('       TR = %s, TC = %s, so %s before the ad is paid for' % (d(P6 * Q6), d(tc(Q6)), d(PR6)))
for cost in (F(1), F(3)):
    print('       a %s ad leaves %s -> %s' % (d(cost), d(PR6 - cost),
                                              'worth buying' if PR6 - cost > 0 else 'not worth buying'))
assert PR6 - 1 > 0 and PR6 - 3 < 0

print(); print('=' * 74); print('M7  THE FLAGGED ELASTICITY'); print('=' * 74)
def ped(slope, p, q): return (F(1) / slope) * p / q
after = ped(F(2), P6, Q6)
assert after == 2, after
print('  after the ad   D = 12 - 2Q at Q = %s, P = %s  ->  |PED| = %.4f' % (n(Q6), d(P6), float(after)))
# the only curve in this module that yields 2.33 is problem 2's own long-run demand
before = ped(F(3, 2), P2, Q2)
print('  before the ad  D = 10 - 1.5Q at Q = %s, P = %s  ->  |PED| = %.4f'
      % (n(Q2), d(P2), float(before)))
assert before == F(7, 3), before
assert abs(float(before) - 2.3333) < 1e-3, 'this is the 2.33 the brief could not place'
assert after < before, 'the ad has to make demand LESS elastic'
print('  so 2.33 is problem 2\'s long-run demand curve, read at its own equilibrium.')
print('  the ad moves the firm from %s at zero profit to %s at %s, and from %.2f to %.2f'
      % (d(P2), d(P6), d(PR6), float(before), float(after)))

print(); print('=' * 74); print('M8  THE EFFICIENCY VERDICT, AT PROBLEM 2\'S NUMBERS'); print('=' * 74)
print('  P = %s against MC(%s) = %s  ->  P exceeds MC by %s: allocatively inefficient'
      % (d(P2), n(Q2), d(mc(Q2)), d(P2 - mc(Q2))))
print('  ATC(%s) = %s against least ATC %s  ->  %s above it: productively inefficient'
      % (n(Q2), d(atc(Q2)), d(atc(QMIN)), d(atc(Q2) - atc(QMIN))))
assert mc(Q2) == 4 and P2 > mc(Q2)
assert atc(Q2) == 7 and atc(Q2) > atc(QMIN)
assert PR2 == 0, 'and all of this while economic profit is exactly zero'

print(); print('=' * 74); print('all verified'); print('=' * 74)
