# -*- coding: utf-8 -*-
"""Every number in the oligopoly module, derived rather than typed."""
from __future__ import print_function
from fractions import Fraction as F

def d(x):
    x = F(x); s = '-' if x < 0 else ''; x = abs(x)
    return '%s$%s' % (s, '{:,}'.format(x.numerator) if x.denominator == 1
                      else '{:,.2f}'.format(float(x)))
def n(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else ('%.2f' % float(x)).rstrip('0').rstrip('.')

print('=' * 74); print('CONCENTRATION'); print('=' * 74)
SHARES = [30, 20, 20, 15, 10, 5]
assert sum(SHARES) == 100, 'the shares have to be a whole market'
CR4 = sum(sorted(SHARES, reverse=True)[:4])
HHI = sum(s * s for s in SHARES)
print('  P1 shares %s' % SHARES)
print('     CR4 = %s   HHI = %s  (= %s)'
      % (CR4, '{:,}'.format(HHI), ' + '.join(str(s * s) for s in SHARES)))
assert CR4 == 85 and HHI == 2050

A = [25, 25, 25, 25]
B = [70, 10, 10, 10]
for name, m in (('A  four at 25', A), ('B  one at 70', B)):
    assert sum(m) == 100
    print('  P2 %-14s CR4 = %-5s HHI = %s'
          % (name, sum(sorted(m, reverse=True)[:4]), '{:,}'.format(sum(s * s for s in m))))
assert sum(sorted(A, reverse=True)[:4]) == sum(sorted(B, reverse=True)[:4]) == 100
HHI_A, HHI_B = sum(s * s for s in A), sum(s * s for s in B)
assert (HHI_A, HHI_B) == (2500, 5200)
print('     identical CR4, and HHI %s against %s \u2014 %.2f times as large'
      % ('{:,}'.format(HHI_A), '{:,}'.format(HHI_B), HHI_B / float(HHI_A)))

a, b = 20, 15
DELTA = 2 * a * b
NEW = HHI + DELTA
merged = sorted([s for s in SHARES], reverse=True)
merged.remove(a); merged.remove(b); merged.append(a + b)
direct = sum(s * s for s in merged)
print('  P3 merge %s%% with %s%%: delta = 2ab = %s, new HHI = %s'
      % (a, b, DELTA, '{:,}'.format(NEW)))
print('     recomputed from the merged shares %s: %s'
      % (sorted(merged, reverse=True), '{:,}'.format(direct)))
assert DELTA == 600 and NEW == 2650 and direct == NEW, (DELTA, NEW, direct)
assert (a + b) ** 2 - (a * a + b * b) == DELTA, 'the algebra behind 2ab'

print(); print('=' * 74); print('THE DUOPOLY'); print('=' * 74)
A0, SL, MC = F(24), F(2), F(0)
def price(q): return A0 - SL * F(q)
def profit(qi, qtot): return (price(qtot) - MC) * F(qi)

QC = (A0 - MC) / (2 * SL)                       # joint monopoly: MR = 24 - 4Q = MC
PC_ = price(QC)
JOINT = profit(QC, QC)
print('  P4 collusion    total Q = %s, P = %s, joint profit = %s (%s each)'
      % (n(QC), d(PC_), d(JOINT), d(JOINT / 2)))
assert (QC, PC_, JOINT) == (6, 12, 72)

QW = (A0 - MC) / SL                             # price war: P = MC
print('  P5 price war    total Q = %s, P = %s, profit = %s'
      % (n(QW), d(price(QW)), d(profit(QW, QW))))
assert (QW, price(QW)) == (12, 0)

# Cournot: each firm's best reply is q = (A0 - MC - SL*other)/(2*SL)
qn = (A0 - MC) / (3 * SL)
QN = 2 * qn
print('  P6 Cournot-Nash %s each, total Q = %s, P = %s, profit = %s each'
      % (n(qn), n(QN), d(price(QN)), d(profit(qn, QN))))
assert (qn, QN, price(QN), profit(qn, QN)) == (4, 8, 8, 32)
assert QC < QN < QW, 'collusion < Nash < competition, by quantity'
assert price(QC) > price(QN) > price(QW), 'and the prices run the other way'

print(); print('  the payoff matrix, both firms choosing 3 or 4:')
CELLS = {}
for q1 in (3, 4):
    for q2 in (3, 4):
        CELLS[(q1, q2)] = (profit(q1, q1 + q2), profit(q2, q1 + q2))
print('                    firm 2: 3        firm 2: 4')
for q1 in (3, 4):
    row = '    firm 1: %s   ' % q1
    for q2 in (3, 4):
        p1, p2 = CELLS[(q1, q2)]
        row += '   %6s' % ('%s, %s' % (n(p1), n(p2)))
    print(row)
assert CELLS[(3, 3)] == (36, 36) and CELLS[(3, 4)] == (30, 40)
assert CELLS[(4, 3)] == (40, 30) and CELLS[(4, 4)] == (32, 32)
# (4,4) is Nash: neither gains by moving alone
assert CELLS[(3, 4)][0] < CELLS[(4, 4)][0], 'firm 1 must not gain by dropping to 3'
assert CELLS[(4, 3)][1] < CELLS[(4, 4)][1], 'firm 2 must not gain by dropping to 3'
# and 4 is in fact dominant for both
assert CELLS[(4, 3)][0] > CELLS[(3, 3)][0] and CELLS[(4, 4)][0] > CELLS[(3, 4)][0]
# (3,3) is the collusive split from P4
assert CELLS[(3, 3)][0] == JOINT / 2 and 3 + 3 == QC
print('     (4,4) is Nash; 4 is dominant for both; (3,3) is problem 4\'s own collusive split')

print(); print('=' * 74); print('THE THREE-FIRM CARTEL'); print('=' * 74)
each = QC / 3
P7 = price(QC)
print('  P7 each %s, total Q = %s, P = %s, profit %s each'
      % (n(each), n(QC), d(P7), d(profit(each, QC))))
assert (each, profit(each, QC)) == (2, 24)

QCH = each + 1 + 2 * each
cheat = profit(each + 1, QCH)
honest = profit(each, QCH)
print('  P8 one makes %s, two hold at %s: total Q = %s, P = %s'
      % (n(each + 1), n(each), n(QCH), d(price(QCH))))
print('     cheater %s against the %s it would have had; each honest firm %s'
      % (d(cheat), d(profit(each, QC)), d(honest)))
assert (QCH, price(QCH), cheat, honest) == (7, 10, 30, 20)
assert cheat > profit(each, QC), 'cheating has to pay, or the lesson is empty'
assert honest < profit(each, QC), 'and honesty has to cost'

print(); print('=' * 74); print('P9  REPEATED GAME (NOT ON THE AP EXAM)'); print('=' * 74)
R = 5
COOP = CELLS[(3, 3)][0]        # 36
DEFECT = CELLS[(4, 3)][0]      # 40, defecting while the other cooperates
NASH = CELLS[(4, 4)][0]        # 32
always = COOP * R
early = DEFECT + NASH * (R - 1)
late = COOP * (R - 1) + DEFECT
print('  every total is built from problem 6\'s own cells: %s, %s, %s'
      % (n(COOP), n(DEFECT), n(NASH)))
print('     cooperate all %s rounds      %s \u00d7 %s           = %s' % (R, n(COOP), R, d(always)))
print('     defect in round 1           %s + %s \u00d7 %s      = %s'
      % (n(DEFECT), n(NASH), R - 1, d(early)))
print('     defect only in round %s      %s \u00d7 %s + %s     = %s'
      % (R, n(COOP), R - 1, n(DEFECT), d(late)))
assert (always, early, late) == (180, 168, 184)
assert late > always > early, 'defecting at the very end has to win'

print(); print('=' * 74); print('all verified'); print('=' * 74)
