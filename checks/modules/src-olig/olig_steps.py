# -*- coding: utf-8 -*-
"""The question bank for Unit 4 Module 9, oligopoly and collusion.

Two halves. Problems 1-3 measure concentration (CR4 and HHI) off a share
table; problems 4-9 take a duopoly and a three-firm cartel through collusion,
a price war, the Cournot-Nash outcome and its payoff matrix, cheating, and a
clearly-labeled repeated game that is NOT on the AP exam.

Nothing below is typed: the helpers are the only arithmetic, and the guards at
the bottom refuse to emit a bank where a figure in an option cannot be traced
to a named error.
"""
from __future__ import print_function
import io, json, re
from fractions import Fraction as F
import verify_olig as V          # importing it runs its assertions

# ----------------------------------------------------------------- helpers
def n(x):
    x = F(x)
    if x.denominator == 1:
        return '{:,}'.format(x.numerator)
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

PROBLEMS = []

def prob(pid, title, scenario, setup, steps, extension=False):
    PROBLEMS.append(dict(id=pid, title=title, scenario=scenario, setup=setup,
                         extension=extension, steps=steps))

def step(sid, review, ap, key, keyWhy, wrong, reveal=None, before=None):
    """`reveal` is drawn once the step has been answered. `before` is drawn as
    the step OPENS, for a question that asks about something the student has to
    be looking at while they answer it."""
    return dict(id=sid, review=review, ap=ap, key=key, keyWhy=keyWhy, reveal=reveal,
                before=list(before or []),
                wrong=[dict(text=t, trap=tr, why=w) for t, tr, w in wrong])

TRAPS = {
    'cr4-vs-hhi':           'Used one concentration measure where the other applies',
    'square-error':         'Squared the shares wrongly, or not at all',
    'merger-factor-2':      'Dropped the 2 in the merger formula',
    'profitable-means-stable': 'Took a profitable cartel to be a stable one',
    'which-outcome':        'Mixed up collusion, Nash and competition',
    'price-off-mr':         'Read the price off MR or MC, not off demand',
    'figure-swap':          'Right method, wrong figure',
}

# ------------------------------------------------------------- the numbers
SHARES = [30, 20, 20, 15, 10, 5]
CR4 = sum(sorted(SHARES, reverse=True)[:4])
HHI = sum(s * s for s in SHARES)
TOP4SQ = sum(s * s for s in sorted(SHARES, reverse=True)[:4])

MKT_A = [25, 25, 25, 25]
MKT_B = [70, 10, 10, 10]
HHI_A = sum(s * s for s in MKT_A)
HHI_B = sum(s * s for s in MKT_B)

MA, MB = 20, 15
DELTA = 2 * MA * MB
HHI_NEW = HHI + DELTA

A0, SL, MC = F(24), F(2), F(0)
def price(q): return A0 - SL * F(q)
def prof(qi, qtot): return (price(qtot) - MC) * F(qi)

QC = (A0 - MC) / (2 * SL)                 # collusion, total
PCOL = price(QC)
JOINT = prof(QC, QC)
EACH_C = JOINT / 2
QW = (A0 - MC) / SL                       # price war
qn = (A0 - MC) / (3 * SL)                 # Cournot, each
QN = 2 * qn
PNASH = price(QN)
PROF_N = prof(qn, QN)

CELLS = {}
for q1 in (3, 4):
    for q2 in (3, 4):
        CELLS[(q1, q2)] = (prof(q1, q1 + q2), prof(q2, q1 + q2))
COOP, DEFECT, NASHPAY = CELLS[(3, 3)][0], CELLS[(4, 3)][0], CELLS[(4, 4)][0]

EACH3 = QC / 3                            # three-firm cartel
PROF3 = prof(EACH3, QC)
QCHEAT = EACH3 + 1 + 2 * EACH3
PCHEAT = price(QCHEAT)
CHEATER = prof(EACH3 + 1, QCHEAT)
HONEST = prof(EACH3, QCHEAT)

ROUNDS = 5
ALWAYS = COOP * ROUNDS
EARLY = DEFECT + NASHPAY * (ROUNDS - 1)
LATE = COOP * (ROUNDS - 1) + DEFECT

assert (CR4, HHI) == (85, 2050) and TOP4SQ == 1925
assert (HHI_A, HHI_B) == (2500, 5200)
assert (DELTA, HHI_NEW) == (600, 2650)
assert (QC, PCOL, JOINT) == (6, 12, 72) and (QW, price(QW)) == (12, 0)
assert (qn, QN, PNASH, PROF_N) == (4, 8, 8, 32)
assert (COOP, DEFECT, NASHPAY) == (36, 40, 32)
assert (EACH3, PROF3) == (2, 24)
assert (QCHEAT, PCHEAT, CHEATER, HONEST) == (7, 10, 30, 20)
assert (ALWAYS, EARLY, LATE) == (180, 168, 184) and LATE > ALWAYS > EARLY

FIRMS = ['A', 'B', 'C', 'D', 'E', 'F']
assert len(FIRMS) == len(SHARES)
SHARE_TXT = ', '.join('%s%%' % s for s in SHARES)
NAMED_TXT = ', '.join('%s %s%%' % (f, s) for f, s in zip(FIRMS, SHARES))
# the two firms that merge, named so that two 20% firms cannot be confused
BUYER, TARGET = 'C', 'D'
assert SHARES[FIRMS.index(BUYER)] == MA and SHARES[FIRMS.index(TARGET)] == MB
MERGED_SHARES = sorted([MA + MB] + [s for i, s in enumerate(SHARES)
                                    if FIRMS[i] not in (BUYER, TARGET)], reverse=True)
assert MERGED_SHARES == [35, 30, 20, 10, 5]
assert sum(s * s for s in MERGED_SHARES) == HHI_NEW

# ===================================================================== O1
prob('O1', 'Measuring how concentrated a market is',
     'Six firms, A through F, supply the regional parcel-delivery market, and between them they '
     'hold all of it: %s. Two standard measures are used on a market like this one: the '
     'four-firm concentration ratio, which adds the shares of the four largest firms, and the '
     'Herfindahl-Hirschman Index, which squares EVERY firm\u2019s share and adds the squares.'
     % NAMED_TXT,
     'Shares %s \u00b7 CR4 adds the top four \u00b7 HHI squares all six and adds' % NAMED_TXT, steps=[
    step('1.1',
         'The four largest firms hold %s%%, %s%%, %s%% and %s%%. What is the four-firm '
         'concentration ratio?' % tuple(sorted(SHARES, reverse=True)[:4]),
         'Calculate the four-firm concentration ratio.',
         n(CR4),
         '%s = %s. CR4 is nothing more than that sum: it asks what share of the market the four '
         'biggest firms hold between them, and stops there. The remaining %s%% is spread across '
         'the two smallest firms, which CR4 never looks at.'
         % (' + '.join(n(s) for s in sorted(SHARES, reverse=True)[:4]), n(CR4),
            n(100 - CR4)),
         [(n(100), 'cr4-vs-hhi',
           'That is every firm added together, which always comes to %s%% in a market where the '
           'shares are complete. CR4 stops at the four largest.' % n(100)),
          (n(HHI), 'cr4-vs-hhi',
           'That is the HHI, which squares the shares before adding them. CR4 adds the shares '
           'themselves, and only the top four of them.'),
          (n(F(CR4, 4)), 'figure-swap',
           'That averages the four largest shares. CR4 adds them; the average would not tell you '
           'what fraction of the market they hold between them.')],
         reveal='cr4'),

    step('1.2',
         'HHI squares every firm\u2019s share and adds the squares, with shares as whole numbers: '
         '30 contributes 30\u00b2 = 900. What is the HHI here?',
         'Calculate the Herfindahl-Hirschman Index.',
         n(HHI),
         '%s = %s. Every one of the six firms is in that sum, including the %s%% firm that '
         'contributes only %s. Squaring is what makes the index sensitive to a large firm: the '
         '%s%% firm alone supplies %s of the total, more than the bottom three together.'
         % (' + '.join(n(s * s) for s in SHARES), n(HHI), n(5), n(25), n(30), n(900)),
         [(n(100), 'square-error',
           'That adds the shares without squaring them, which always gives %s%% for a complete '
           'market and so tells you nothing. The squares are the whole point of the index.'
           % n(100)),
          (n(CR4 * CR4), 'square-error',
           'That squares the CR4 figure, %s, instead of squaring each firm\u2019s share '
           'separately. The index squares the shares one at a time and then adds.' % n(CR4)),
          (n(TOP4SQ), 'cr4-vs-hhi',
           'That squares only the four largest shares. HHI uses EVERY firm in the market, which '
           'adds another %s here.' % n(HHI - TOP4SQ))],
         reveal='hhi'),

    step('1.3',
         'CR4 stops at four firms and adds their shares; HHI squares all six and adds the '
         'squares. What does the squaring buy?',
         'State what squaring the shares achieves.',
         'It weighs a large firm far more heavily than a small one',
         'A %s%% firm contributes %s to the index; a %s%% firm contributes %s. One is thirty-six '
         'times the other, though the shares differ only sixfold. That is exactly the asymmetry '
         'CR4 cannot see, because adding treats a point of share the same wherever it sits. The '
         'squares are why HHI notices a dominant firm and CR4 does not.'
         % (n(30), n(900), n(5), n(25)),
         [('Nothing beyond convenience \u2014 the two measures rank markets the same way',
           'cr4-vs-hhi',
           'They can disagree sharply. Two markets can share an identical CR4 and still differ '
           'by thousands on HHI, which is what the squares are there to pick up.'),
          ('It keeps the index on a 0 to 100 scale, as CR4 is', 'square-error',
           'It does the opposite: squaring pushes the range up to 10,000, which is what a single '
           'firm holding the whole market would score.'),
          ('It removes the need to know the smaller firms\u2019 shares', 'cr4-vs-hhi',
           'HHI needs every share in the market. It is CR4 that lets you ignore the small firms, '
           'and that is its weakness rather than its strength.')],
         reveal=None)])

# ===================================================================== O2
prob('O2', 'Two markets, one CR4',
     'Two other regions are worth setting side by side. In the first, four firms split the '
     'market evenly at %s%% each. In the second, one firm holds %s%% and three small rivals hold '
     '%s%% each. Both have exactly four firms, and in both those four firms hold the whole '
     'market between them.' % (n(25), n(70), n(10)),
     'Market A: %s \u00b7 Market B: %s'
     % (', '.join('%s%%' % s for s in MKT_A), ', '.join('%s%%' % s for s in MKT_B)), steps=[
    step('2.1',
         'What is the four-firm concentration ratio in each market?',
         'State the four-firm concentration ratio in each market.',
         'Market A is %s and Market B is %s' % (n(100), n(100)),
         'In each market the four firms hold everything, so CR4 adds to %s%% both times: '
         '25 + 25 + 25 + 25 and 70 + 10 + 10 + 10. By this measure the two markets are '
         'indistinguishable, which is the trap the rest of this problem springs.' % n(100),
         [('Market A is %s and Market B is %s' % (n(100), n(70)),
           'cr4-vs-hhi',
           'CR4 adds the four largest shares; it does not report the largest one. In Market B '
           'that sum is 70 + 10 + 10 + 10 = %s.' % n(100)),
          ('Market A is %s and Market B is %s' % (n(25), n(70)), 'figure-swap',
           'Those are the biggest single firms in each market, not the four-firm totals. Adding '
           'all four gives %s in both.' % n(100)),
          ('Market A is %s and Market B is %s' % (n(HHI_A), n(HHI_B)), 'cr4-vs-hhi',
           'Those are the two HHI figures, which are about to be the point. CR4 is the plain sum '
           'of shares, and it comes to %s in each.' % n(100))],
         reveal='cr4both'),

    step('2.2',
         'Market A is four firms at %s%% each. What is its HHI?' % n(25),
         'Calculate the HHI of the evenly split market.',
         n(HHI_A),
         '25\u00b2 four times over: %s. An evenly split market is the least concentrated arrangement '
         'four firms can produce, and %s is as low as a four-firm HHI goes.'
         % (' + '.join(n(s * s) for s in MKT_A) + ' = ' + n(HHI_A), n(HHI_A)),
         [(n(100), 'square-error',
           'That adds the shares themselves. Squaring each one first is what distinguishes HHI '
           'from CR4, and without it every complete market scores %s.' % n(100)),
          (n(100 * 100), 'square-error',
           'That squares the CR4 total of %s rather than squaring each share. Done share by '
           'share it comes to %s.' % (n(100), n(HHI_A))),
          (n(625), 'figure-swap',
           'That is one firm\u2019s square, 25\u00b2. There are four such firms, so the index adds %s of '
           'them.' % n(4))],
         reveal='hhiA'),

    step('2.3',
         'Market B is one firm at %s%% and three at %s%%. What is its HHI?' % (n(70), n(10)),
         'Calculate the HHI of the market with a dominant firm.',
         n(HHI_B),
         '%s = %s. The dominant firm alone contributes %s of that, and the three small firms '
         'together add only %s. Squaring has turned a difference in structure into a difference '
         'of %s index points.'
         % (' + '.join(n(s * s) for s in MKT_B), n(HHI_B), n(4900), n(300), n(HHI_B - HHI_A)),
         [(n(4900), 'square-error',
           'That is the dominant firm\u2019s square on its own. The three %s%% firms are still in '
           'the market and add another %s between them.' % (n(10), n(300))),
          (n(100), 'square-error',
           'That adds the shares unsquared. Both of these markets score %s that way, which is '
           'precisely why the measure would be useless.' % n(100)),
          (n(HHI_A), 'figure-swap',
           'That is Market A\u2019s figure. The whole exercise is that these two markets differ, '
           'and they differ by %s.' % n(HHI_B - HHI_A))],
         reveal='hhiB'),

    step('2.4',
         'The two markets share a CR4 of %s, and their HHI figures are %s and %s. What does that '
         'show about the two measures?' % (n(100), n(HHI_A), n(HHI_B)),
         'State what the comparison shows about the two measures.',
         'CR4 cannot see a dominant firm; HHI can',
         'Identical on one measure and more than twice apart on the other. CR4 asks how much the '
         'top four hold and gets the same answer both times. HHI asks how that share is '
         'distributed among them, and a single firm at %s%% is a different market from four at '
         '%s%% however the totals come out. This is why antitrust authorities work in HHI.'
         % (n(70), n(25)),
         [('The two markets are equally concentrated, since CR4 is the standard measure',
           'cr4-vs-hhi',
           'A market with a %s%% firm is not the same as four equal rivals, whatever CR4 says. '
           'The agreement of one measure does not settle it when the other disagrees by %s.'
           % (n(70), n(HHI_B - HHI_A))),
          ('Market B is the less concentrated of the two, since it contains %s%% firms'
           % n(10), 'cr4-vs-hhi',
           'The small firms are what is left over after the dominant one has taken %s%%. Market '
           'B is far MORE concentrated, which is what its HHI of %s reports.'
           % (n(70), n(HHI_B))),
          ('One of the two HHI figures must be wrong, since the CR4 figures agree',
           'cr4-vs-hhi',
           'Both are right. The measures answer different questions, and the disagreement is '
           'information rather than an error.')],
         reveal='contrast')])

# ===================================================================== O3
prob('O3', 'What a merger does to the index',
     'Back to the parcel market, A through F, with its shares of %s. Two of the middle firms '
     'propose to merge: Firm %s, which holds %s%%, buys Firm %s, which holds %s%%. Nothing else '
     'about the market changes, and the merged firm simply holds both shares.'
     % (NAMED_TXT, BUYER, n(MA), TARGET, n(MB)),
     'Shares %s \u00b7 Firm %s (%s%%) buys Firm %s (%s%%) \u00b7 HHI was %s before'
     % (NAMED_TXT, BUYER, n(MA), TARGET, n(MB), n(HHI)), steps=[
    step('3.1',
         'Two firms holding a% and b% merge. The change in HHI is 2ab. By how much does this '
         'merger change it?',
         'Calculate the change in HHI.',
         n(DELTA),
         '2 \u00d7 %s \u00d7 %s = %s. The formula is not arbitrary: before the merger the two firms '
         'contribute a\u00b2 + b\u00b2 to the index, and afterwards the single firm contributes (a + b)\u00b2. '
         'The change is the difference between those two: %s \u2212 %s = %s, which is 2ab.'
         % (n(MA), n(MB), n(DELTA), n((MA + MB) ** 2), n(MA * MA + MB * MB), n(DELTA)),
         [(n(MA * MA + MB * MB), 'merger-factor-2',
           'That is a\u00b2 + b\u00b2, which is what the two firms contributed BEFORE merging. The change '
           'is what they contribute afterwards minus that, which comes to %s.' % n(DELTA)),
          (n(MA * MB), 'merger-factor-2',
           'That is ab with the doubling dropped, the single most common slip in this formula. '
           'The cross term appears twice when (a + b)\u00b2 is expanded, so it is 2ab.'),
          (n((MA + MB) ** 2), 'merger-factor-2',
           'That is the merged firm\u2019s whole contribution, (a + b)\u00b2. The CHANGE subtracts what '
           'the two firms were already contributing, %s.' % n(MA * MA + MB * MB))],
         reveal='delta'),

    step('3.2',
         'The index stood at %s. What is it after the merger?' % n(HHI),
         'Calculate the HHI after the merger.',
         n(HHI_NEW),
         '%s + %s = %s. Check it the long way if you like: the shares are now %s, and squaring '
         'and adding those gives the same %s. The market has one fewer firm and a new second '
         'place at %s%%.'
         % (n(HHI), n(DELTA), n(HHI_NEW),
            ', '.join('%s%%' % s for s in sorted([30, MA + MB, 20, 10, 5], reverse=True)),
            n(HHI_NEW), n(MA + MB)),
         [(n(HHI + MA * MA + MB * MB), 'merger-factor-2',
           'That adds a\u00b2 + b\u00b2 rather than 2ab. Those shares were already counted in the %s; '
           'what the merger adds on top is %s.' % (n(HHI), n(DELTA))),
          (n(HHI + MA * MB), 'merger-factor-2',
           'That adds ab without doubling it. The change is 2ab = %s, so the index lands on %s.'
           % (n(DELTA), n(HHI_NEW))),
          (n(HHI + (MA + MB) ** 2), 'merger-factor-2',
           'That adds the merged firm\u2019s full square on top of an index that already counted '
           'both firms separately, so those shares get counted twice over.')],
         reveal='newhhi'),

    step('3.3',
         'Where does the 2 in 2ab come from?',
         'Explain the doubling in the merger formula.',
         'Expanding (a + b)\u00b2 produces a\u00b2 + 2ab + b\u00b2, and the a\u00b2 + b\u00b2 was already there',
         'Before the merger the index carries a\u00b2 and b\u00b2 separately. Afterwards it carries '
         '(a + b)\u00b2, which is a\u00b2 + 2ab + b\u00b2. Subtract what was already there and the cross term '
         '2ab is exactly what remains. It appears twice because multiplying out (a + b)(a + b) '
         'produces ab from two different pairings.',
         [('Because two firms merged, so whatever changes is doubled', 'merger-factor-2',
           'The 2 has nothing to do with there being two firms. Merging three firms does not '
           'triple anything \u2014 it produces a cross term for each PAIR.'),
          ('Because the index counts each firm twice over', 'square-error',
           'Each firm appears once in the index, as its own square. The doubling is a fact about '
           'expanding a bracket, not about counting firms.'),
          ('It is a convention, and the exact figure is not what matters', 'merger-factor-2',
           'The figure is what regulators act on: a change above 200 in a concentrated market is '
           'the usual threshold for scrutiny, and %s against %s is the difference between '
           'clearing and not.' % (n(DELTA), n(MA * MB)))],
         reveal=None)])

DUO = ('Two identical firms, Harrow and Kelso, are the only suppliers of a bulk chemical. '
       'Market demand is P = 24 \u2212 2Q, where Q is the two firms\u2019 output ADDED TOGETHER, and '
       'each can produce at a marginal cost of %s.' % d(MC))
DUO_SET = 'P = 24 \u2212 2Q on combined output \u00b7 MC = %s \u00b7 two identical firms' % d(MC)

# ===================================================================== O4
prob('O4', 'If the two of them agree', DUO +
     ' Suppose they meet quietly and agree to act as though they were a single company, picking '
     'the total output that earns the pair the most and splitting it evenly.',
     DUO_SET + ' \u00b7 acting as one', steps=[
    step('4.1',
         'Treated as one monopolist, marginal revenue is MR = 24 \u2212 4Q against MC = %s. What '
         'total output do they agree on, and at what price?' % d(MC),
         'State the combined output and price under the agreement.',
         qp(QC, PCOL),
         '24 \u2212 4Q = 0 gives Q = %s, and demand puts the price at 24 \u2212 2(%s) = %s. This is the '
         'smallest output of the three arrangements in this module and the highest price: a '
         'cartel that holds together behaves exactly as one monopolist would.'
         % (n(QC), n(QC), d(PCOL)),
         [(qp(QW, price(QW)), 'which-outcome',
           'That is where price is driven down to marginal cost, which is what happens if they '
           'compete rather than agree. An agreement is worth making precisely because it avoids '
           'that outcome.'),
          (qp(QN, PNASH), 'which-outcome',
           'That is the outcome when each firm chooses for itself without an agreement. '
           'Colluding takes the total lower still, to %s.' % n(QC)),
          (qp(QC, MC), 'price-off-mr',
           'The quantity is right and the price is not. %s is marginal cost; what buyers pay is '
           'read up to the demand curve, which gives %s.' % (d(MC), d(PCOL)))],
         reveal='collude'),

    step('4.2',
         'At %s units the price is %s, and marginal cost is %s. What do the two of them earn '
         'between them, and what does each take?' % (n(QC), d(PCOL), d(MC)),
         'Calculate the joint profit and each firm\u2019s share.',
         '%s between them, %s each' % (d(JOINT), d(EACH_C)),
         'With marginal cost at %s every dollar of revenue is profit: %s \u00d7 %s = %s, split evenly '
         'into %s apiece. No arrangement in this module earns the pair more than %s, which is '
         'what makes the agreement worth having \u2014 and, as the later problems show, worth '
         'breaking.' % (d(MC), d(PCOL), n(QC), d(JOINT), d(EACH_C), d(JOINT)),
         [(d(A0 * QC), 'figure-swap',
           'That multiplies the quantity by the demand curve\u2019s intercept, %s, rather than by '
           'the price they actually charge, %s.' % (d(A0), d(PCOL))),
          ('%s between them, %s each' % (d(EACH_C), d(EACH_C / 2)), 'figure-swap',
           '%s is one firm\u2019s share of the profit, not the pair\u2019s total, and halving it '
           'again leaves each firm with %s. Together the two of them take %s.'
           % (d(EACH_C), d(EACH_C / 2), d(JOINT))),
          ('%s each, %s between them' % (d(JOINT), d(2 * JOINT)), 'figure-swap',
           'That gives each firm the whole joint profit and then doubles it. The %s is what the '
           'two of them earn ALTOGETHER.' % d(JOINT))],
         reveal='colludeProfit'),

    step('4.3',
         'Two other things these firms could do instead: fight a price war, undercutting each '
         'other until price has fallen to marginal cost, or make no agreement at all and each '
         'pick its own output. Set the agreement against those two. Where does it sit?',
         'State where the collusive outcome sits against a price war and against each firm '
         'picking its own output.',
         'The smallest output and the highest price of the three',
         'An agreement makes the two firms behave as one, and a single seller holds output back '
         'in order to lift the price. That is what the %s units and the %s are: the smallest '
         'total and the highest price available to this pair. Two firms picking separately would '
         'put more on the market than that, and undercutting each other on price would put more '
         'still, so the prices run the other way round. Restricting output is the whole mechanism '
         'by which a cartel raises the price, and it is why collusion is the least competitive '
         'of the three.' % (n(QC), d(PCOL)),
         [('The largest output, since two firms together produce more than one would',
           'which-outcome',
           'They do not behave as two firms here \u2014 the point of the agreement is to behave as '
           'one. Two firms competing would produce more, not less.'),
          ('Between a price war and each firm picking its own output', 'which-outcome',
           'That describes the outcome when each firm picks for itself, which lands between the '
           'other two. Collusion sits at the restrictive end, the smallest output of the '
           'three.'),
          ('The same as each firm picking its own output, since both avoid a price war',
           'which-outcome',
           'Avoiding a price war is all they have in common. An agreement holds the total down '
           'further than two firms picking separately ever would, which is the gap each of them '
           'is later tempted by.')],
         reveal=None)])

# ===================================================================== O5
prob('O5', 'If they fight instead', DUO +
     ' Suppose now that no agreement is reached and the two of them undercut each other on price '
     'until neither can profitably go any lower.',
     DUO_SET + ' \u00b7 undercutting to the floor', steps=[
    step('5.1',
         'Undercutting stops only when price has reached marginal cost. What is the total output '
         'and the price?',
         'State the total output and price when price reaches marginal cost.',
         qp(QW, price(QW)),
         '24 \u2212 2Q = %s gives Q = %s. Whenever price sits above marginal cost either firm can '
         'take the whole market by shaving a penny off, so the only place the undercutting stops '
         'is at cost itself. This is the most competitive of the three outcomes, and the largest '
         'output.' % (d(MC), n(QW)),
         [(qp(QC, PCOL), 'which-outcome',
           'That is the agreement they would have reached by colluding. Price war is what '
           'happens when they do not.'),
          (qp(QN, PNASH), 'which-outcome',
           'That is each firm choosing its own output without an agreement, which stops short of '
           'a full price war. Undercutting on PRICE goes all the way to %s.' % d(price(QW))),
          (qp(QW, PCOL), 'figure-swap',
           'The quantity is right and the price is the collusive one. At %s units demand will '
           'only bear %s.' % (n(QW), d(price(QW))))],
         reveal='war'),

    step('5.2',
         'What do the two firms earn once the undercutting has run its course?',
         'State the profit under the price war.',
         d(0),
         'Price has been driven to marginal cost, so there is no margin left on any unit: %s. '
         'They sell twice what they would have sold under the agreement and earn nothing for it. '
         'That is the outcome each firm is trying to avoid, and the reason an agreement is '
         'tempting in the first place.' % d(0),
         [(d(A0 * QW), 'which-outcome',
           'That would be the revenue if every one of the %s units fetched %s. The whole point '
           'of the price war is that the price has collapsed to %s.'
           % (n(QW), d(A0), d(price(QW)))),
          (d(JOINT), 'which-outcome',
           'That is what they earn by colluding, at %s units. Competing away the price leaves '
           'them with nothing.' % n(QC)),
          ('A loss, since they are now selling below cost', 'figure-swap',
           'They are selling AT cost, not below it. Price equals marginal cost exactly, so each '
           'unit covers what it costs to make and adds nothing.')],
         reveal='warProfit')])

# ===================================================================== O6
prob('O6', 'What each firm does when it chooses alone', DUO +
     ' No agreement holds, and neither is willing to start a price war. Each simply picks the '
     'output that earns it the most, given what it expects the other to pick. Both are weighing '
     'the same two choices: produce 3 units, which is the cartel share, or produce 4.',
     DUO_SET + ' \u00b7 each firm choosing 3 or 4', steps=[
    step('6.1',
         'Each firm works out that 4 is its own best output whatever the other does, so both '
         'produce 4. What is the combined output and the price?',
         'State the combined output and price when each firm chooses for itself.',
         qp(QN, PNASH),
         '%s + %s = %s, and demand puts the price at 24 \u2212 2(%s) = %s. This sits between the two '
         'extremes: more than the %s they would agree to, less than the %s a price war would '
         'force. Nobody planned it \u2014 it is simply where two self-interested choices land.'
         % (n(qn), n(qn), n(QN), n(QN), d(PNASH), n(QC), n(QW)),
         [(qp(QC, PCOL), 'which-outcome',
           'That is the outcome they would reach by agreeing. Choosing separately, each has a '
           'reason to produce more than its share of it.'),
          (qp(QW, price(QW)), 'which-outcome',
           'That is a full price war, where undercutting drives price to marginal cost. Each '
           'firm choosing its own OUTPUT stops well short of that.'),
          (qp(qn, price(qn)), 'figure-swap',
           'That is one firm\u2019s output taken as the market total. The demand curve works on the '
           'two of them combined, which is %s.' % n(QN))],
         reveal='nash'),

    step('6.2',
         'At a price of %s, with each firm selling %s units and marginal cost at %s, what does '
         'each firm earn?' % (d(PNASH), n(qn), d(MC)),
         'Calculate each firm\u2019s profit at that outcome.',
         d(PROF_N),
         '%s \u00d7 %s = %s each, %s between them. Compare that with the %s each they would have had '
         'by agreeing: both firms are worse off than under the cartel, and neither can fix it '
         'alone. That is the whole difficulty this module is about.'
         % (d(PNASH), n(qn), d(PROF_N), d(2 * PROF_N), d(EACH_C)),
         [(d(2 * PROF_N), 'figure-swap',
           'That is what the pair earns between them. Each firm takes half of it, %s.'
           % d(PROF_N)),
          (d(EACH_C), 'which-outcome',
           'That is each firm\u2019s share under the agreement, at %s units apiece. Producing %s '
           'each pushes the price down to %s and the profit to %s.'
           % (n(QC / 2), n(qn), d(PNASH), d(PROF_N))),
          (d(DEFECT), 'figure-swap',
           'That is what a firm earns by producing %s while the OTHER one sticks at %s. Here '
           'both are producing %s.' % (n(4), n(3), n(4)))],
         reveal='nashProfit'),

    step('6.3',
         'The matrix is now on the panel. It gives both firms\u2019 profits in every cell, '
         'Harrow\u2019s first and Kelso\u2019s second. The cell where Harrow makes 3 and Kelso makes 4 reads '
         '\u201c%s, %s\u201d. What does that mean?' % (n(CELLS[(3, 4)][0]), n(CELLS[(3, 4)][1])),
         'State what that cell of the matrix reports.',
         'Harrow earns %s and Kelso earns %s' % (d(CELLS[(3, 4)][0]), d(CELLS[(3, 4)][1])),
         'Each cell is one pair of choices and the two profits that follow from it. Here the '
         'combined output is 3 + 4 = %s, so the price is %s, and each firm earns that price on '
         'its own units: %s \u00d7 3 = %s for Harrow and %s \u00d7 4 = %s for Kelso. The order never '
         'changes \u2014 row player first, column player second.'
         % (n(7), d(price(7)), d(price(7)), d(CELLS[(3, 4)][0]), d(price(7)),
            d(CELLS[(3, 4)][1])),
         [('Both firms earn somewhere between %s and %s'
           % (d(CELLS[(3, 4)][0]), d(CELLS[(3, 4)][1])), 'figure-swap',
           'A cell is not a range. It holds two separate figures, one for each firm, and here '
           'they are %s and %s exactly.' % (d(CELLS[(3, 4)][0]), d(CELLS[(3, 4)][1]))),
          ('Harrow earns %s and Kelso earns %s, since the larger output earns more'
           % (d(CELLS[(3, 4)][1]), d(CELLS[(3, 4)][0])), 'figure-swap',
           'The larger output does earn more here, and that is Kelso with 4 units. The reading '
           'order is fixed by position, not by size: row firm first.'),
          ('The market earns %s and the two firms split %s'
           % (d(CELLS[(3, 4)][0]), d(CELLS[(3, 4)][1])), 'figure-swap',
           'Neither figure is a market total. They are the two firms\u2019 own profits, which here '
           'come to %s between them.' % d(sum(CELLS[(3, 4)])))],
         before=['matrix']),

    step('6.4',
         'Which cell is the equilibrium \u2014 the one where neither firm can do better by changing '
         'its own output alone?',
         'Identify the equilibrium cell and the test that finds it.',
         'Both produce 4: neither gains by dropping to 3 alone',
         'Test it by deviation, one firm at a time. If Kelso stays at 4, Harrow earns %s by '
         'staying at 4 and %s by dropping to 3 \u2014 so it stays. The same holds for Kelso, since '
         'the two are identical. No other cell survives that test: from (3, 3) either firm gains '
         'by moving to 4, taking %s instead of %s.'
         % (d(CELLS[(4, 4)][0]), d(CELLS[(3, 4)][0]), d(DEFECT), d(COOP)),
         [('Both produce 3, because %s each is the best the pair can do' % d(COOP),
           'which-outcome',
           'It is the best for the PAIR, and that is a different question. Equilibrium asks '
           'whether either firm can gain by moving alone, and from (3, 3) both can: %s beats %s.'
           % (d(DEFECT), d(COOP))),
          ('Harrow produces 4 and Kelso produces 3, because %s is the largest single figure in '
           'the matrix' % d(DEFECT), 'figure-swap',
           'The largest payoff is not the test. Kelso would move from 3 to 4 at once, taking %s '
           'instead of %s, so that cell does not hold.'
           % (d(CELLS[(4, 4)][1]), d(CELLS[(4, 3)][1]))),
          ('There is none \u2014 both cells on the diagonal are stable', 'which-outcome',
           '(3, 3) is not stable: either firm can leave it alone and gain %s. Only (4, 4) '
           'survives, because leaving it alone LOSES %s.'
           % (d(DEFECT - COOP), d(CELLS[(4, 4)][0] - CELLS[(3, 4)][0])))],
         reveal='nashCell'),

    step('6.5',
         'Both firms earn %s at (3, 3) and only %s at (4, 4). Why does the worse cell turn out '
         'to be the equilibrium?' % (d(COOP), d(NASHPAY)),
         'Explain why the more profitable cell is not the equilibrium.',
         'Either firm would improve its outcome by changing to produce 4',
         'Because the test is individual, not collective. At (3, 3) a firm that moves to 4 while '
         'the other holds at 3 earns %s rather than %s \u2014 a gain of %s. Both firms see it, both '
         'take it, and the pair ends at (4, 4) with %s each instead of %s. Producing 4 is in '
         'fact better for each firm WHATEVER the other does, which is what makes the outcome so '
         'hard to escape.'
         % (d(DEFECT), d(COOP), d(DEFECT - COOP), d(NASHPAY), d(COOP)),
         [('It is NOT the equilibrium \u2014 %s beats %s, so both firms will stay there'
           % (d(COOP), d(NASHPAY)), 'profitable-means-stable',
           'Paying more does not make a cell stable, and (4, 4) is the equilibrium however '
           'little it pays. Neither firm can hold the other to 3, and each gains %s by moving '
           'to 4, so (3, 3) comes apart the moment either one acts.' % d(DEFECT - COOP)),
          ('Because an agreement to produce 3 each would be illegal', 'profitable-means-stable',
           'Legality is a separate matter. Even a perfectly lawful understanding falls apart '
           'here, because each firm gains by breaking it whatever the law says.'),
          ('Because (4, 4) earns the pair more in total', 'figure-swap',
           'It earns them less: %s between them against %s at (3, 3). The equilibrium is worse '
           'for both and still the place they end up.'
           % (d(2 * NASHPAY), d(2 * COOP)))],
         reveal='deviate')])

# ===================================================================== O7
CARTEL = ('A third supplier, Marlow, has entered the same bulk-chemical market. Demand is still '
          'P = 24 \u2212 2Q on the three firms\u2019 combined output, and all three produce at a '
          'marginal cost of %s. The three of them agree to act as one, pick the total output '
          'that earns the group the most, and split it into equal thirds.' % d(MC))

prob('O7', 'Three in the agreement instead of two', CARTEL,
     'P = 24 \u2212 2Q on combined output \u00b7 MC = %s \u00b7 three firms, equal thirds' % d(MC), steps=[
    step('7.1',
         'The group picks the total that earns it the most, then splits it three ways. How much '
         'does each firm produce, and what is the price?',
         'State each firm\u2019s output and the market price.',
         '%s each, %s in total, at %s' % (n(EACH3), n(QC), d(PCOL)),
         'The group\u2019s problem is the same one a single monopolist faces, so the answer is the '
         'same total: MR = 24 \u2212 4Q against MC = %s gives Q = %s, and the price is %s. Split '
         'three ways that is %s apiece. How many firms share the cartel does not change what the '
         'cartel as a whole should produce.' % (d(MC), n(QC), d(PCOL), n(EACH3)),
         [('%s each, %s in total, at %s' % (n(3), n(9), d(price(9))), 'which-outcome',
           'That gives each firm the duopoly\u2019s cartel share. Three firms producing 3 apiece '
           'would put %s units on the market and drop the price to %s.' % (n(9), d(price(9)))),
          ('%s each, %s in total, at %s' % (n(4), n(12), d(price(12))), 'which-outcome',
           'That is the total a price war produces, where price falls to marginal cost. A cartel '
           'exists to avoid exactly that.'),
          ('%s each, %s in total, at %s' % (n(EACH3), n(QC), d(A0 - SL * EACH3)), 'figure-swap',
           'The quantities are right and the price is read off each firm\u2019s OWN output. The '
           'demand curve works on the combined %s, which gives %s.' % (n(QC), d(PCOL)))],
         reveal='cartel3'),

    step('7.2',
         'Each of the three sells %s units at %s, with marginal cost %s. What does each earn?'
         % (n(EACH3), d(PCOL), d(MC)),
         'Calculate each cartel member\u2019s profit.',
         d(PROF3),
         '%s \u00d7 %s = %s each. The group still takes %s between them \u2014 the same total the two '
           'firms earned \u2014 but it is now divided three ways rather than two, so each member '
         'takes %s where a duopolist took %s.'
         % (d(PCOL), n(EACH3), d(PROF3), d(JOINT), d(PROF3), d(EACH_C)),
         [(d(JOINT), 'figure-swap',
           'That is what the group earns altogether. One member\u2019s third of it is %s.'
           % d(PROF3)),
          (d(EACH_C), 'which-outcome',
           'That is a member\u2019s share when the cartel has only two firms. Splitting the same %s '
           'three ways gives %s each.' % (d(JOINT), d(PROF3))),
          (d(PCOL), 'figure-swap',
           'That is the price per unit. Profit multiplies it by the %s units the firm actually '
           'sells.' % n(EACH3))],
         reveal='cartel3Profit'),

    step('7.3',
         'The three-firm cartel produces %s in total \u2014 exactly what the two-firm cartel '
         'produced. Why does the number of members not change the total?' % n(QC),
         'Explain why the cartel total does not depend on the number of members.',
         'The cartel is solving the monopolist\u2019s problem, which has one answer',
         'A cartel picks the total that maximizes the GROUP\u2019s profit, and that calculation uses '
         'only demand and marginal cost: MR = MC gives Q = %s whether one firm, two or ten are '
         'standing behind it. The membership decides how the %s is sliced, not how big it is. '
         'What more members do change is the temptation to cheat, since each slice is thinner.'
         % (n(QC), d(JOINT)),
         [('A coincidence of these particular numbers', 'which-outcome',
           'It holds for any demand curve and any cost. The group\u2019s profit-maximizing total is '
           'wherever MR meets MC, and neither curve knows how many firms there are.'),
          ('Three firms must produce more in total than two firms can', 'which-outcome',
           'Three firms COMPETING would produce more, which is why an agreement is worth having '
           'at all. Three firms acting as one produce exactly what one firm would.'),
          ('Each firm produces less, so the total has to come down as well', 'figure-swap',
           'Each produces less precisely BECAUSE the same total is being divided more ways: '
           '%s instead of %s apiece, holding the total at %s.'
           % (n(EACH3), n(QC / 2), n(QC)))],
         reveal=None)])

# ===================================================================== O8
prob('O8', 'One of them quietly produces more', CARTEL +
     ' Marlow now breaks the understanding: it raises its own output to %s while Harrow and '
     'Kelso each hold to the agreed %s.' % (n(EACH3 + 1), n(EACH3)),
     'Agreed %s each \u00b7 one firm makes %s instead \u00b7 P = 24 \u2212 2Q'
     % (n(EACH3), n(EACH3 + 1)), steps=[
    step('8.1',
         'One firm makes %s and the other two make %s each. What is the combined output, and '
         'what does that do to the price?' % (n(EACH3 + 1), n(EACH3)),
         'State the combined output and the resulting price.',
         qp(QCHEAT, PCHEAT),
         '%s + %s + %s = %s, and demand puts the price at 24 \u2212 2(%s) = %s. One extra unit on '
         'the market has cost every firm %s a unit, which is why cheating hurts the others: the '
         'price is common to all of them.'
         % (n(EACH3 + 1), n(EACH3), n(EACH3), n(QCHEAT), n(QCHEAT), d(PCHEAT),
            d(PCOL - PCHEAT)),
         [(qp(QC, PCOL), 'figure-swap',
           'That is the agreement holding. The point of this problem is that it does not: one '
           'firm has added a unit, taking the total to %s.' % n(QCHEAT)),
          (qp(QC + 3, price(QC + 3)), 'which-outcome',
           'That is what happens if ALL THREE cheat by a unit each. Here only one does, so the '
           'total rises by one, to %s.' % n(QCHEAT)),
          (qp(QCHEAT, PCOL), 'figure-swap',
           'The quantity is right and the price is the one the cartel was holding. At %s units '
           'demand will only bear %s.' % (n(QCHEAT), d(PCHEAT)))],
         reveal='cheat'),

    step('8.2',
         'The cheating firm sells %s units at the new price of %s. What does it earn, and how '
         'does that compare with keeping to the agreement?' % (n(EACH3 + 1), d(PCHEAT)),
         'Calculate the cheating firm\u2019s profit and compare it with cooperating.',
         '%s, against the %s it would have had' % (d(CHEATER), d(PROF3)),
         '%s \u00d7 %s = %s. Keeping to the agreement would have earned it %s, so breaking it is '
         'worth %s. The extra unit does drag the price down, but only by %s \u2014 and that fall is '
         'borne by all three firms while the extra unit is sold by one. That asymmetry is the '
         'entire reason cartels come apart.'
         % (d(PCHEAT), n(EACH3 + 1), d(CHEATER), d(PROF3), d(CHEATER - PROF3),
            d(PCOL - PCHEAT)),
         [('%s, the same as before' % d(PROF3), 'figure-swap',
           'That is the agreed share, earned at %s units and %s. Having produced %s at %s, the '
           'firm takes %s.' % (n(EACH3), d(PCOL), n(EACH3 + 1), d(PCHEAT), d(CHEATER))),
          ('%s, the duopoly share' % d(EACH_C), 'which-outcome',
           'That is a member\u2019s share when only two firms are in the agreement. This market has '
           'three.'),
          ('%s, the same as the firms that kept to it' % d(HONEST), 'figure-swap',
           'The honest firms take %s because they each sell only %s units. The cheat sells %s, '
           'which at the same price is %s.'
           % (d(HONEST), n(EACH3), n(EACH3 + 1), d(CHEATER)))],
         reveal='cheatProfit'),

    step('8.3',
         'Harrow and Kelso each kept to %s units, and the price has fallen to %s. What does each '
         'of them earn now?' % (n(EACH3), d(PCHEAT)),
         'Calculate the profit of each firm that kept to the agreement.',
         '%s each, %s less than before' % (d(HONEST), d(PROF3 - HONEST)),
         '%s \u00d7 %s = %s. They did nothing differently and are %s worse off, because the price '
         'they sell at is the price the market sets and somebody else put an extra unit on it. '
         'The group as a whole now takes %s rather than %s: cheating shrinks the pie as well as '
         'reslicing it.'
         % (d(PCHEAT), n(EACH3), d(HONEST), d(PROF3 - HONEST),
            d(CHEATER + 2 * HONEST), d(JOINT)),
         [('%s each, unchanged' % d(PROF3), 'figure-swap',
           'Their output is unchanged; their price is not. The %s they sell now fetch %s each '
           'rather than %s.' % (n(EACH3), d(PCHEAT), d(PCOL))),
          ('%s each, the same as the firm that cheated' % d(CHEATER), 'figure-swap',
           'All three face the same price, but not the same quantity. The cheat sells %s units '
           'and they sell %s.' % (n(EACH3 + 1), n(EACH3))),
          ('%s each, down from %s' % (d(PCHEAT), d(PROF3)), 'figure-swap',
           'That is the price a unit fetches, not what a firm earns on its whole output. Each '
           'honest firm sells %s units at that price, which comes to %s.'
           % (n(EACH3), d(HONEST)))],
         reveal='cheatOthers'),

    step('8.4',
         'The agreement earns the group more than competing would. Does that make it stable?',
         'State whether the cartel is stable, and why.',
         'No \u2014 good for the group and unstable for each member',
         'Those are separate questions, and the numbers answer them differently. The group does '
         'best at %s between them. But each member does best by cheating while the others hold: '
         '%s against %s. Every member faces that arithmetic, so every member has a reason to '
         'break it, and a cartel nobody has a reason to keep is not stable however profitable it '
         'would be if kept.' % (d(JOINT), d(CHEATER), d(PROF3)),
         [('Yes \u2014 every member earns more than a price war would leave them',
           'profitable-means-stable',
           'True and beside the point. The comparison each member actually faces is not cartel '
           'against price war, but keeping to the agreement against breaking it: %s against %s.'
           % (d(PROF3), d(CHEATER))),
          ('Yes \u2014 the group\u2019s total profit is as high as it can be', 'profitable-means-stable',
           'The group\u2019s total is maximized and no member is choosing for the group. Stability '
           'depends on what each firm can gain by acting alone, which here is %s.'
           % d(CHEATER - PROF3)),
          ('No \u2014 because the group\u2019s total falls from %s to %s when one cheats'
           % (d(JOINT), d(CHEATER + 2 * HONEST)), 'profitable-means-stable',
           'The total does fall, and that is a consequence of the instability rather than its '
           'cause. What makes the cartel unstable is that the CHEAT gains, %s against %s, even '
           'as the group loses.' % (d(CHEATER), d(PROF3)))],
         reveal=None)])

# ===================================================================== O9
prob('O9', 'Playing the same game five times over',
     'NOT ON THE AP EXAM. The College Board\u2019s course description excludes repeated and '
     'sequential games, so nothing in this problem can be tested \u2014 it is here because it is '
     'where the subject goes next, and because it explains something the single-round matrix '
     'cannot. Harrow and Kelso face the matrix from the duopoly problem five times in a row, '
     'with the same choices each round: produce 3, or produce 4. Cooperating pays %s a round; '
     'producing 4 while the other produces 3 pays %s; both at 4 pays %s.'
     % (d(COOP), d(DEFECT), d(NASHPAY)),
     'Beyond the AP exam \u00b7 %s rounds of the same matrix \u00b7 %s cooperate, %s defect alone, '
     '%s both defect' % (n(ROUNDS), d(COOP), d(DEFECT), d(NASHPAY)), extension=True, steps=[
    step('9.1',
         'Suppose both firms cooperate at 3 units in every one of the %s rounds. What does each '
         'take away in total?' % n(ROUNDS),
         'Calculate each firm\u2019s total over five rounds of cooperation.',
         d(ALWAYS),
         '%s \u00d7 %s = %s. This is the best the pair can do together over the five rounds, and in '
         'a single round it is not available to them \u2014 the matrix sends them to %s each '
         'instead. What repetition adds is the possibility of sustaining it, because a firm that '
         'cheats now can be answered in every round that follows.'
         % (d(COOP), n(ROUNDS), d(ALWAYS), d(NASHPAY)),
         [(d(NASHPAY * ROUNDS), 'which-outcome',
           'That is %s a round, which is what they earn when BOTH produce 4. Cooperating pays %s '
           'a round.' % (d(NASHPAY), d(COOP))),
          (d(DEFECT * ROUNDS), 'figure-swap',
           'That is %s a round, which a firm earns only while the other cooperates. Both '
           'cooperating pays each of them %s.' % (d(DEFECT), d(COOP))),
          (d(COOP), 'figure-swap',
           'That is what cooperating pays in a SINGLE round. The question asks what a firm takes '
           'away across all %s of them, which is %s × %s.' % (n(ROUNDS), d(COOP), n(ROUNDS)))],
         reveal='rounds'),

    step('9.2',
         'Suppose instead a firm produces 4 in round 1. The other stops cooperating, and both '
         'produce 4 for the remaining %s rounds. What is the defector\u2019s total?' % n(ROUNDS - 1),
         'Calculate the total for a firm that defects in the first round.',
         d(EARLY),
         '%s in round 1, then %s in each of the remaining %s: %s + %s = %s. The single round of '
         '%s is bought at the cost of four rounds at %s instead of %s, and that trade is a bad '
         'one \u2014 %s against the %s cooperating would have paid.'
         % (d(DEFECT), d(NASHPAY), n(ROUNDS - 1), d(DEFECT), d(NASHPAY * (ROUNDS - 1)),
            d(EARLY), d(DEFECT), d(NASHPAY), d(COOP), d(EARLY), d(ALWAYS)),
         [(d(DEFECT * ROUNDS), 'figure-swap',
           'That assumes %s in every round, which would need the other firm to keep cooperating '
           'after being cheated. It does not.' % d(DEFECT)),
          (d(ALWAYS), 'which-outcome',
           'That is the total from cooperating throughout. Defecting early earns more in round 1 '
           'and less in the four that follow, which nets out to %s.' % d(EARLY)),
          (d(NASHPAY * ROUNDS), 'which-outcome',
           'That is %s in all five rounds. The defector does better than that, taking %s in '
           'round 1 before the cooperation collapses.' % (d(NASHPAY), d(DEFECT)))],
         reveal='early'),

    step('9.3',
         'Now suppose a firm cooperates for the first %s rounds and produces 4 only in the %sth, '
         'when no round is left. What is its total?' % (n(ROUNDS - 1), n(ROUNDS)),
         'Calculate the total for a firm that defects only in the final round.',
         d(LATE),
         '%s \u00d7 %s = %s from the first four rounds, plus %s in the last: %s. It beats '
         'cooperating throughout, %s, and comfortably beats defecting early, %s. The reason is '
         'structural rather than clever: there is no round after the fifth in which the other '
         'firm can answer it.'
         % (d(COOP), n(ROUNDS - 1), d(COOP * (ROUNDS - 1)), d(DEFECT), d(LATE),
            d(ALWAYS), d(EARLY)),
         [(d(ALWAYS), 'which-outcome',
           'That is cooperating in all five. Swapping the last round\u2019s %s for %s adds %s to '
           'it.' % (d(COOP), d(DEFECT), d(DEFECT - COOP))),
          (d(EARLY), 'figure-swap',
           'That is defecting in the FIRST round, which costs four rounds of cooperation. '
           'Defecting in the last costs nothing, because nothing follows it.'),
          (d(COOP * ROUNDS + DEFECT), 'figure-swap',
           'That takes %s for five rounds AND %s for the final round, counting that round '
           'twice. There are %s rounds in all, not six.' % (d(COOP), d(DEFECT), n(ROUNDS)))],
         reveal='late'),

    step('9.4',
         'The three totals come to %s, %s and %s. What does that ranking show?'
         % (d(ALWAYS), d(EARLY), d(LATE)),
         'State what the ranking of the three totals shows.',
         'Defecting in the final round wins, because no round is left in which to answer it',
         'Cooperation is worth sustaining, %s against the %s that defecting early collapses it '
         'to \u2014 the threat of future rounds is what holds it together. But that threat needs a '
         'future, and in the last round there is none, so %s beats %s. Work that logic backwards '
         'and it unravels the whole thing, which is a famous result and firmly outside what the '
         'AP exam asks of you.' % (d(ALWAYS), d(EARLY), d(LATE), d(ALWAYS)),
         [('Cooperating throughout always wins, since %s is the safest total' % d(ALWAYS),
           'profitable-means-stable',
           'It is neither the largest nor safe. %s beats it, and it is available to a firm that '
           'cooperates right up until nothing can be done about it.' % d(LATE)),
          ('Defecting early wins, since %s is the largest single-round payoff' % d(DEFECT),
           'figure-swap',
           'The largest single round is not the largest total. Taking %s in round 1 costs four '
           'rounds at %s instead of %s, which leaves %s \u2014 the WORST of the three.'
           % (d(DEFECT), d(NASHPAY), d(COOP), d(EARLY))),
          ('Over enough rounds the three totals converge', 'which-outcome',
           'They diverge. Each extra round adds %s to the cooperative path and %s to the '
           'collapsed one, so the gap between %s and %s widens.'
           % (d(COOP), d(NASHPAY), d(ALWAYS), d(EARLY)))],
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
# every key the panel knows how to draw, by panel mode
SHARE_KEYS = {'cr4', 'hhi', 'cr4both', 'hhiA', 'hhiB', 'contrast', 'delta', 'newhhi'}
MARKET_KEYS = {'collude', 'colludeProfit', 'war', 'warProfit', 'nash', 'nashProfit',
               'cartel3', 'cartel3Profit', 'cheat', 'cheatProfit', 'cheatOthers'}
MATRIX_KEYS = {'matrix', 'nashCell', 'deviate', 'rounds', 'early', 'late'}
DRAWABLE = SHARE_KEYS | MARKET_KEYS | MATRIX_KEYS
# which panel each problem puts on screen. O6 opens on the diagram and turns
# into the matrix once the matrix itself is revealed; O9 is the matrix from
# the start, because the game it repeats is that matrix.
PANEL = {'O1': 'shares', 'O2': 'shares', 'O3': 'shares', 'O4': 'market', 'O5': 'market',
         'O6': 'matrix', 'O7': 'market', 'O8': 'market', 'O9': 'matrix'}
PANEL_KEYS = {'shares': SHARE_KEYS, 'market': MARKET_KEYS, 'matrix': MATRIX_KEYS | MARKET_KEYS}
# the matrix is on screen before the first question of the repeated game
GIVEN = {'O9': ['matrix']}
# the payoff matrix, built from the model rather than typed
MATRIX = dict(choices=[3, 4],
              rows=[[[str(CELLS[(a, b)][0]), str(CELLS[(a, b)][1])] for b in (3, 4)]
                    for a in (3, 4)],
              nash=[1, 1])
assert CELLS[(4, 4)] == (NASHPAY, NASHPAY)


def figure_pool():
    """Every dollar figure a named error in this module can produce."""
    out = set()
    QS = [F(0), F(1), F(2), F(3), F(4), EACH3, EACH3 + 1, F(6), QC, QCHEAT, F(8), QN, QW]
    for qt in QS:
        out.add(price(qt))
        out.add(A0 * qt)                          # revenue priced off the intercept
        out.add(prof(qt, qt))                     # one firm supplying the lot
        for qi in QS:
            if qi <= qt:
                out.add(prof(qi, qt))             # a share of it at that price
    out |= {A0, MC, SL, JOINT, EACH_C, PROF_N, PROF3, CHEATER, HONEST,
            COOP, DEFECT, NASHPAY, JOINT - PROF3, CHEATER - HONEST,
            CHEATER - PROF3, PROF3 * 3, PROF_N * 2, EACH_C - PROF_N,
            PCOL, PNASH, PCHEAT, PCOL - PNASH, PCOL - PCHEAT}
    for pay in (COOP, DEFECT, NASHPAY, PROF3, CHEATER, HONEST):
        for k in range(1, ROUNDS + 1):
            out.add(pay * k)                      # a payoff taken k rounds running
    out |= {ALWAYS, EARLY, LATE, COOP * ROUNDS + DEFECT, DEFECT - COOP,
            DEFECT - NASHPAY, COOP - NASHPAY, LATE - ALWAYS, ALWAYS - EARLY,
            LATE - EARLY}
    return out | {-v for v in out}


POOL = figure_pool()
seen_traps, nsteps, nums = set(), 0, 0
ids = set()
for pr in PROBLEMS:
    assert pr['id'] not in ids, 'duplicate problem id %s' % pr['id']
    ids.add(pr['id'])
    assert pr['id'] in PANEL, '%s: no panel assigned' % pr['id']
    assert 2 <= len(pr['steps']) <= 5, (pr['id'], len(pr['steps']))
    assert len(pr['scenario']) > 150, '%s: no real scenario' % pr['id']
    assert not CROSS.search(pr['scenario']), (
        '%s: the scenario points at another problem by position' % pr['id'])
    if PANEL[pr['id']] == 'shares':
        assert '%' in pr['scenario'], '%s: the scenario never states the shares' % pr['id']
    else:
        assert ('P = 24' in pr['scenario'] or 'matrix' in pr['scenario']), (
            '%s: the scenario never states the market it is about' % pr['id'])
    sids = [st['id'] for st in pr['steps']]
    assert len(set(sids)) == len(sids), '%s: a repeated step id' % pr['id']
    for st in pr['steps']:
        nsteps += 1
        tag = '%s %s' % (pr['id'], st['id'])
        assert st['id'].startswith(pr['id'][1:] + '.'), '%s: step id out of its problem' % tag
        for k in ([st['reveal']] if st['reveal'] else []) + st['before']:
            assert k in DRAWABLE, '%s draws %r, which nothing knows how to draw' % (tag, k)
            assert k in PANEL_KEYS[PANEL[pr['id']]], (
                '%s draws %r, which its own panel does not draw' % (tag, k))
        # a key cannot be both put up as the step opens and revealed by answering it
        assert st['reveal'] not in st['before'], (
            '%s both opens with %r and reveals it' % (tag, st['reveal']))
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
            # a literal %% or a %s that no formatting ever consumed
            assert '%%' not in t and not re.search(r'%[sdfr]\b', t), (
                '%s: an unformatted placeholder in the text' % tag)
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

assert len(PROBLEMS) == 9, '%d problems' % len(PROBLEMS)
assert nsteps == 31, '%d steps' % nsteps
missing = set(TRAPS) - seen_traps
assert not missing, 'traps never used: %s' % sorted(missing)
# the extension problem is the last one, and the only one so marked
ext = [pr['id'] for pr in PROBLEMS if pr['extension']]
assert ext == ['O9'] and PROBLEMS[-1]['id'] == 'O9', 'the extension problem moved: %s' % ext
assert 'NOT ON THE AP EXAM' in PROBLEMS[-1]['scenario'], 'the extension is not labeled'
assert 'Beyond the AP exam' in PROBLEMS[-1]['setup'], 'the setup strip does not label it'
# every reveal the panels know how to draw is actually used by some step
used = set(st['reveal'] for pr in PROBLEMS for st in pr['steps']) - set([None])
used |= set(k for pr in PROBLEMS for st in pr['steps'] for k in st['before'])
used |= set(k for ks in GIVEN.values() for k in ks)
assert used == DRAWABLE, 'reveals declared but never asked for: %s' % sorted(DRAWABLE - used)
# a question that asks about something on the panel must actually have it up
assert any(st['before'] == ['matrix'] for pr in PROBLEMS if pr['id'] == 'O6'
           for st in pr['steps']), 'the matrix question does not open with the matrix on screen'

for pid, keys in GIVEN.items():
    assert pid in PANEL, 'a given panel for %s, which is not a problem here' % pid
    for k in keys:
        assert k in PANEL_KEYS[PANEL[pid]], (
            '%s is given %r, which its panel does not draw' % (pid, k))

mid = []
for pr in PROBLEMS:
    for st in pr['steps']:
        k = len(st['key'])
        others = [len(w['text']) for w in st['wrong']]
        mid.append(1 + sum(1 for x in others if x > k) + sum(1 for x in others if x == k) / 2.0)
mean = sum(mid) / len(mid)
assert abs(mean - 2.5) <= 0.45, 'the key length is a tell: mean midrank %.2f' % mean

if __name__ == '__main__':
    json.dump(dict(traps=TRAPS, problems=PROBLEMS, matrix=MATRIX, panels=PANEL, given=GIVEN),
              io.open('olig_bank.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('%d problems, %d steps, %d options' % (len(PROBLEMS), nsteps, nsteps * 4))
    print('%d traps, all reachable; %d dollar figures traced to a named error'
          % (len(seen_traps), nums))
    print('key-length midrank %.2f (2.50 = length says nothing)' % mean)
    print('wrote olig_bank.json')
