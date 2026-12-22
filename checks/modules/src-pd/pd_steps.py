# -*- coding: utf-8 -*-
"""The question bank for Unit 4 Module 6, price discrimination.

Every figure here is computed from the primitives, never typed: the helpers at
the top are the only arithmetic, and the guards at the bottom refuse to emit a
bank where a dollar figure in an option cannot be traced to a named error.

Order is concept-first: the three conditions and the elasticity rule before any
numbers, then the segmented market, then perfect discrimination.
"""
from __future__ import print_function
import io, json, re
from fractions import Fraction as F
import verify_pd as V          # importing it runs its assertions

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

# The Roxy's demand curves count tickets in HUNDREDS, so a quantity of 5 is 500
# tickets and the money that goes with it has to be scaled to match. Prices and
# per-ticket margins are already in dollars and are NOT scaled; totals are.
TPH = F(100)
def dm(x):
    """A total (profit, revenue, cost) where Q counts hundreds of tickets."""
    return d(F(x) * TPH)


def tix(q):
    """A quantity written out as actual tickets, so the arithmetic on screen
    multiplies by the number it really multiplies by."""
    return '{:,}'.format(int(F(q) * TPH))


def qp(q, price):
    return 'Q = %s at P = %s' % (n(q), d(price))

def el(x):
    return '%.2f' % float(x)

PROBLEMS = []

def prob(pid, title, scenario, setup, steps, geo='none'):
    PROBLEMS.append(dict(id=pid, title=title, scenario=scenario, setup=setup,
                         geo=geo, steps=steps))

def step(sid, review, ap, key, keyWhy, wrong, reveal=None):
    return dict(id=sid, review=review, ap=ap, key=key, keyWhy=keyWhy, reveal=reveal,
                wrong=[dict(text=t, trap=tr, why=w) for t, tr, w in wrong])

TRAPS = {
    'elasticity-backwards': 'Charged the more elastic group the higher price',
    'profit-join':          'Joined the two markets\u2019 profits wrongly',
    'cs-survives':          'Left consumer surplus alive under perfect discrimination',
    'wrong-condition':      'Named the wrong condition for discrimination',
    'single-price-safer':   'Took one price to be as good as segmenting',
    'only-harms':           'Took discrimination to harm every buyer',
    'price-off-mr':         'Read the price off MR or MC, not off demand',
    'figure-swap':          'Right method, wrong figure',
}

# ------------------------------------------------------------- the numbers
MC = F(2)
A_AD, B_AD = F(12), F(1)            # adults   P = 12 - Q
A_ST, B_ST = F(8), F(1, 2)          # students P = 8 - 0.5Q

def mono(a, b, mc):
    q = (a - mc) / (2 * b)
    return q, a - b * q, (a - b * q - mc) * q

QA, PA, PRA = mono(A_AD, B_AD, MC)          # 5, 7, 25
QS, PS, PRS = mono(A_ST, B_ST, MC)          # 6, 5, 18
BOTH = PRA + PRS                             # 43
MR_AD = A_AD - 2 * B_AD * QA                 # 2
MR_ST = A_ST - 2 * B_ST * QS                 # 2
QA_C = (A_AD - MC) / B_AD                    # 10, demand = MC for adults
QS_C = (A_ST - MC) / B_ST                    # 12
ELA = (F(1) / B_AD) * PA / QA                # 1.4
ELS = (F(1) / B_ST) * PS / QS                # 5/3

def qa_of(p): return max(F(0), (A_AD - F(p)) / B_AD)
def qs_of(p): return max(F(0), (A_ST - F(p)) / B_ST)
def comb(p):  return qa_of(p) + qs_of(p)
def sprof(p): return (F(p) - MC) * comb(p)

Q5, Q6, Q7 = comb(5), comb(6), comb(7)       # 13, 10, 7
S5, S6, S7 = sprof(5), sprof(6), sprof(7)    # 39, 40, 35
BEST_P, BEST_PR = F(6), S6
# the unrestricted single-price optimum, so the whole-dollar limit is seen not
# to be carrying the argument
QU = (F(28) - 3 * MC) / 2
PU = (F(28) - QU) / 3
PRU = (PU - MC) * QU                          # 40.33

# perfect discrimination
def perfect(a, b, mc, fc):
    q = (a - mc) / b
    tri = F(1, 2) * q * (a - mc)
    return q, tri, tri - fc

A4, B4, MC4 = F(20), F(1), F(4)
Q4, TRI4, PR4 = perfect(A4, B4, MC4, F(0))             # 16, 128, 128
Q4M, P4M, PR4M = mono(A4, B4, MC4)                     # 8, 12, 64
CS4M = F(1, 2) * Q4M * (A4 - P4M)                      # 32
DWL4M = F(1, 2) * (Q4 - Q4M) * (P4M - MC4)             # 32

A5, B5, MC5, FC5 = F(24), F(2), F(4), F(32)
Q5P, TRI5, PR5 = perfect(A5, B5, MC5, FC5)             # 10, 100, 68
Q5M, P5M, _ = mono(A5, B5, MC5)                        # 5, 14
PR5M = (P5M - MC5) * Q5M - FC5                         # 18
ATC_ROOT = F(8)                                        # demand meets ATC at Q = 8
Q5Z = (A5 - MC5) / B5                                  # 10 again, demand = MC
Q5CHOKE = A5 / B5                                      # 12

Q6P, TRI6, PR6 = perfect(A5, B5, MC5, F(0))            # 10, 100, 100
PR6M = (P5M - MC5) * Q5M                               # 50
CS6M = F(1, 2) * Q5M * (A5 - P5M)                      # 25
DWL6M = F(1, 2) * (Q6P - Q5M) * (P5M - MC5)            # 25

assert (QA, PA, PRA) == (5, 7, 25) and (QS, PS, PRS) == (6, 5, 18) and BOTH == 43
assert (Q5, Q6, Q7) == (13, 10, 7) and (S5, S6, S7) == (39, 40, 35)
assert PRU < BOTH and BEST_PR < BOTH
assert (Q4, PR4, CS4M, DWL4M) == (16, 128, 32, 32)
assert (Q5P, PR5, PR5M) == (10, 68, 18)
assert (PR6, PR6M, CS6M, DWL6M) == (100, 50, 25, 25)
assert PR6 == PR6M + CS6M + DWL6M

# ===================================================================== D1
COND = ('Price discrimination means charging different prices for the same good: '
        'different prices to different groups of buyers, or different prices for '
        'different units sold to the same buyer. Three conditions have to hold at '
        'once for it to work at all, and each scenario below breaks exactly one of '
        'them.')

prob('D1', 'Three conditions, and the rule', COND,
     'Market power \u00b7 buyers can be separated \u00b7 no resale between groups', steps=[
    step('1.1',
         'A paper wholesaler charges small offices %s a box and large offices %s. Within a '
         'month the large buyers are reselling boxes to the small ones at %s. Which condition '
         'has broken down?' % (d(40), d(25), d(30)),
         'Name the condition this scenario violates.',
         'No resale between groups, because the cheap boxes come back as competition',
         'The cheaper group has become a supplier to the expensive one. Every box resold at %s is '
         'a box the wholesaler does not sell at %s, and the two prices are squeezed together '
         'until the gap is worth nobody\u2019s trouble. This is why discrimination is rare for '
         'goods that travel easily and common for services that cannot be handed on.'
         % (d(30), d(40)),
         [('Market power, because the wholesaler has to be a price-taker', 'wrong-condition',
           'It posted two different prices and made them stick for a month, which is exactly '
           'what a price-taker cannot do. Market power is the one condition clearly satisfied.'),
          ('Separating buyers, because it cannot tell the two groups apart', 'wrong-condition',
           'It separated them perfectly well, by size of order. The sorting worked; what failed '
           'was keeping the two groups from trading with each other afterwards.'),
          ('None of them, because this is still price discrimination working as intended',
           'wrong-condition',
           'A scheme that collapses into a single middling price is not working. The resale '
           'traffic is the mechanism destroying it, which is why no-resale is a condition.')],
         reveal=None),

    step('1.2',
         'An online retailer knows some shoppers would pay far more than others, but every '
         'visitor arrives anonymously and looks identical to the site. Which condition fails?',
         'Name the condition this scenario violates.',
         'Separating buyers into groups, because nothing tells one shopper from another',
         'There is willingness to pay to exploit and nothing to sort it by. Discrimination needs '
         'an observable trait that travels with the willingness to pay \u2014 age, student status, '
         'where the buyer is, when they book. Without one the firm knows the groups exist and '
         'still cannot tell who is in front of it.',
         [('No resale, because anything bought online can be resold', 'wrong-condition',
           'Resale only becomes a problem once two prices exist. This firm never gets that far, '
           'because it cannot decide who to quote which price to.'),
          ('Market power, because an online retailer is a price-taker', 'wrong-condition',
           'Nothing here says the retailer cannot set its price. The obstacle is that it has one '
           'undifferentiated queue of buyers, not that it is powerless over price.'),
          ('The elasticity rule, because it cannot tell which group is more elastic',
           'wrong-condition',
           'The elasticity rule says which group to charge more once they are separated. It is a '
           'pricing rule, not one of the three conditions.')],
         reveal=None),

    step('1.3',
         'One of forty interchangeable lawn-mowing crews in town, all working at the same going '
         'rate, tries to charge one customer $50 and another $35 for the same size lawn. Which '
         'condition fails?',
         'Name the condition this scenario violates.',
         'Market power, because a price-taker cannot make any price of its own stick',
         'A price-taker faces one going rate and can sell all it wants at it, or nothing at all '
         'above it. The customer quoted $50 simply calls one of the other thirty-nine crews. The '
         'other two conditions hold perfectly well here: a mowed lawn cannot be passed on to '
         'anybody, and the crew knows exactly whose lawn it is standing on. That is what leaves '
         'market power as the one that fails.',
         [('No resale, because the cheap customer could pass the service on to a neighbor',
           'wrong-condition',
           'A mowed lawn is consumed where it is delivered and cannot be handed to anyone else. '
           'This is one of the two conditions that DOES hold here, which is exactly why market '
           'power is the one left failing.'),
          ('Separating buyers, because the crew cannot tell its customers apart',
           'wrong-condition',
           'The crew knows precisely whose lawn it is standing on. Identifying the customers is '
           'not the difficulty; having any power over the price they pay is.'),
          ('None of them, because any seller may quote different customers different prices',
           'wrong-condition',
           'Quoting a price is not the same as getting it. With thirty-nine identical crews a '
           'quote above the going rate is simply refused.')],
         reveal=None),

    step('1.4',
         'A cinema can separate adults from students, and student demand is the more '
         'price-sensitive of the two. Which group should it charge more, and why?',
         'State which group a price discriminator charges more, and why.',
         'Adults, because their demand is LESS elastic',
         'The less elastic group barely changes what it buys when the price rises, so the firm '
         'keeps nearly all of the sales and collects more on each. Push the price up on the more '
         'elastic group and the lost sales outrun the extra margin. Less elastic buyers pay '
         'more: that is the whole rule, and it is the one students most often invert.',
         [('Students, because more elastic demand means there is more to extract from them',
           'elasticity-backwards',
           'This is the rule exactly backwards. More elastic means more sensitive: those buyers '
           'walk away fastest when the price rises, so they are the ones charged less.'),
          ('Students, because raising the price on the larger group lifts revenue fastest',
           'elasticity-backwards',
           'Group size is not what the rule turns on. What matters is how sharply each group '
           'cuts back when the price rises, which is elasticity, not headcount.'),
          ('Neither, because the firm charges one price in both markets and lets quantity adjust',
           'single-price-safer',
           'That is the no-discrimination case. The point of separating the groups is to set a '
           'different price in each, which earns more than any single price can.')],
         reveal=None)])

# ===================================================================== D2
ROXY = ('The Roxy is the only cinema in town. A student card at the door sorts the queue into '
        'adults and students, and a torn ticket cannot be passed on, so neither group can buy '
        'for the other. Adult demand is P = 12 \u2212 Q and student demand is P = 8 \u2212 0.5Q, both in '
        'hundreds of tickets a week. Showing the film costs %s a ticket either way, with no '
        'fixed cost.' % d(MC))
ROXY_SET = ('Adults P = 12 \u2212 Q \u00b7 students P = 8 \u2212 0.5Q \u00b7 MC = %s \u00b7 no fixed cost' % d(MC))

prob('D2', 'The Roxy, one film and two queues', ROXY, ROXY_SET, geo='two', steps=[
    step('2.1',
         'Adult demand is P = 12 \u2212 Q, so MR = 12 \u2212 2Q, against MC = %s. How many adult '
         'tickets does the Roxy sell, and at what price?' % d(MC),
         'State the quantity and price in the adult market.',
         qp(QA, PA),
         'Treat the adult queue as its own little monopoly: 12 \u2212 2Q = 2 gives Q = %s, and the '
         'price is read UP to the DEMAND curve, 12 \u2212 %s = %s. That is the same MR = MC rule as '
         'an ordinary monopoly, applied to one group at a time.' % (n(QA), n(QA), d(PA)),
         [(qp(QA, MR_AD), 'price-off-mr',
           '%s is marginal revenue at that quantity, not the price. Buyers pay what the demand '
           'curve says at %s tickets, which is %s.' % (d(MR_AD), n(QA), d(PA))),
          (qp(QA_C, MC), 'price-off-mr',
           'That is where DEMAND meets marginal cost, the quantity a competitive market would '
           'reach. A monopolist stops where MR meets MC, well short of it.'),
          (qp(QS, PS), 'figure-swap',
           'That is the answer in the STUDENT market. Student demand is flatter and starts '
           'lower, so it gives a different quantity and a different price.')],
         reveal='adult'),

    step('2.2',
         'Adults pay %s against a marginal cost of %s, over %s tickets. What is the '
         'profit from the adult queue?' % (d(PA), d(MC), tix(QA)),
         'Calculate the profit from the adult market.',
         dm(PRA),
         'A margin of %s a ticket across %s tickets: (%s \u2212 %s) \u00d7 %s = %s. Check it as '
         'totals: revenue %s \u00d7 %s = %s, cost %s \u00d7 %s = %s, and the difference is the same %s. '
         'With no fixed cost the whole margin is profit.'
         % (d(PA - MC), tix(QA), d(PA), d(MC), tix(QA), dm(PRA), d(PA), tix(QA),
            dm(PA * QA), d(MC), tix(QA), dm(MC * QA), dm(PRA)),
         [(dm(PA * QA), 'figure-swap',
           'That is total revenue, %s \u00d7 %s tickets, with nothing taken off for what the '
           'showings cost.' % (d(PA), tix(QA))),
          (dm(F(1, 2) * (PA - MC) * QA), 'figure-swap',
           'That halves a rectangle. The region between a flat marginal cost and a flat price '
           'over %s tickets is a rectangle, not a triangle.' % tix(QA)),
          (dm(PRS), 'figure-swap',
           'That is the profit from the STUDENT queue. The adult queue is smaller but pays more, '
           'and comes to %s.' % dm(PRA))],
         reveal='adultProfit'),

    step('2.3',
         'Student demand is P = 8 \u2212 0.5Q, so MR = 8 \u2212 Q. Where does the Roxy land in the '
         'student market?',
         'State the quantity and price in the student market.',
         qp(QS, PS),
         '8 \u2212 Q = 2 gives Q = %s, and demand puts the price at 8 \u2212 0.5(%s) = %s. Note what has '
         'happened: the same film, the same marginal cost, and a lower price \u2014 because this '
         'group walks away faster when the price rises.' % (n(QS), n(QS), d(PS)),
         [(qp(QS, MR_ST), 'price-off-mr',
           'The quantity is right and the price is not. %s is MR there; the price comes off the '
           'demand curve, at %s.' % (d(MR_ST), d(PS))),
          (qp(QS_C, MC), 'price-off-mr',
           'That is where student DEMAND meets marginal cost. The Roxy is not pricing at cost in '
           'either queue; it is setting MR against MC in each.'),
          (qp(QA, PA), 'figure-swap',
           'That is the ADULT market\u2019s answer. Running the adult numbers twice misses the '
           'whole point of separating the queues.')],
         reveal='student'),

    step('2.4',
         'The adult queue brings in %s and the student queue %s. What does the Roxy make in '
         'total?' % (dm(PRA), dm(PRS)),
         'Calculate the combined profit across both markets.',
         dm(BOTH),
         '%s + %s = %s. Each market is solved on its own and the profits are then ADDED: the two '
         'queues are separate sales, not two estimates of the same thing. That total is the '
         'figure any single price has to beat.' % (dm(PRA), dm(PRS), dm(BOTH)),
         [(dm((PRA + PRS) / 2), 'profit-join',
           'That averages the two markets. Averaging would be right if they were two guesses at '
           'one number; they are two separate streams of tickets, so they add.'),
          (dm(PRA), 'profit-join',
           'That is the adult queue alone. The student queue is sold at the same time and brings '
           'in another %s.' % dm(PRS)),
          (dm((PA - MC) * QS + (PS - MC) * QA), 'profit-join',
           'Each group\u2019s margin has been put against the other group\u2019s quantity. Adults buy %s '
           'tickets at a margin of %s; students buy %s at a margin of %s.'
           % (tix(QA), d(PA - MC), tix(QS), d(PS - MC)))],
         reveal='both')])

# ===================================================================== D3
prob('D3', 'Which queue is more elastic', ROXY +
     ' It has settled on %s for adults and %s for students, selling %s and %s tickets.'
     % (d(PA), d(PS), tix(QA), tix(QS)),
     ROXY_SET + ' \u00b7 adults %s at %s \u00b7 students %s at %s'
     % (n(QA), d(PA), n(QS), d(PS)), geo='two', steps=[
    step('3.1',
         'Adult demand written the other way round is Q = 12 \u2212 P, so a %s rise costs 100 '
         'tickets. At %s and %s tickets, what is the absolute value of elasticity?'
         % (d(1), d(PA), tix(QA)),
         'Calculate the absolute value of price elasticity of demand in the adult market.',
         el(ELA),
         'Elasticity is the percentage change in quantity over the percentage change in price, '
         'which here is (1)(%s/%s) = %s. Quantity goes on top. The slope contributes the 1, and '
         'the ratio of price to quantity does the rest.' % (n(PA), n(QA), el(ELA)),
         [(el((F(1) / B_AD) * QA / PA), 'figure-swap',
           'That is the ratio upside down, %s over %s. Elasticity puts the quantity change on '
           'top, never the price change.' % (n(QA), n(PA))),
          (el((F(1) / B_ST) * PA / QA), 'figure-swap',
           'That uses the STUDENT curve\u2019s slope against the adult price and quantity. Adult '
           'demand loses 100 tickets per dollar, not 200.'),
          (el(ELS), 'figure-swap',
           'That is the student figure. The two groups come out close but not equal, and which '
           'is larger is what the elasticity rule turns on.')],
         reveal='adult'),

    step('3.2',
         'Student demand the other way round is Q = 16 \u2212 2P, so a %s rise costs 200 '
         'tickets. At %s and %s tickets, what is the absolute value of elasticity?'
         % (d(1), d(PS), tix(QS)),
         'Calculate the absolute value of price elasticity of demand in the student market.',
         el(ELS),
         '(2)(%s/%s) = %s. The slope matters: students shed twice as many tickets per dollar as '
         'adults do, and that is what makes them the more sensitive group even though their '
         'price is lower.' % (n(PS), n(QS), el(ELS)),
         [(el(PS / QS), 'figure-swap',
           'That is %s over %s with the slope left out. Student demand loses 200 tickets per '
           'dollar, so the ratio has to be doubled.' % (n(PS), n(QS))),
          (el((F(1) / F(2)) * QS / PS), 'figure-swap',
           'That inverts the ratio and uses the wrong slope with it. Quantity on top, and 200 '
           'tickets per dollar.'),
          (el(ELA), 'figure-swap',
           'That is the adult figure. Running one group\u2019s numbers in both markets hides the '
           'difference the whole module turns on.')],
         reveal='student'),

    step('3.3',
         'Adults come out at %s and students at %s. Which group is more elastic, and does the '
         'Roxy\u2019s pricing follow the rule?' % (el(ELA), el(ELS)),
         'State which group is more elastic and whether the pricing follows the elasticity rule.',
         'Students are more elastic, and they pay the lower price \u2014 the rule holds',
         '%s is above %s, so students are the more sensitive group, and they are charged %s '
         'against the adults\u2019 %s. Less elastic buyers pay more. The firm did not choose this '
         'out of kindness: it set MR = MC in each market and the elasticity rule fell out of the '
         'arithmetic.' % (el(ELS), el(ELA), d(PS), d(PA)),
         [('Adults are more elastic, since %s belongs to the group paying more' % el(ELA),
           'elasticity-backwards',
           'Paying more does not make a group more elastic; it is the consequence of being LESS '
           'elastic. %s is the smaller of the two figures.' % el(ELA)),
          ('Students are more elastic, so they should pay MORE \u2014 the Roxy has it backwards',
           'elasticity-backwards',
           'This inverts the rule. Charging the sensitive group more drives them away faster '
           'than the extra margin can make up, which is why the firm does the opposite.'),
          ('Both are above 1, so both are elastic and the rule does not pick between them',
           'elasticity-backwards',
           'The rule compares the two groups with each other, not each against 1. What matters '
           'is which figure is larger, and %s beats %s.' % (el(ELS), el(ELA)))],
         reveal='both')])

# ===================================================================== D4
ONE = ('The town council rules that the Roxy must post one price to everybody. Adult demand is '
       'Q = 12 \u2212 P and student demand is Q = 16 \u2212 2P, in hundreds of tickets, and a showing '
       'still costs %s a ticket. Only whole-dollar prices are allowed.' % d(MC))

prob('D4', 'One price for everybody', ONE,
     'Adults Q = 12 \u2212 P \u00b7 students Q = 16 \u2212 2P \u00b7 MC = %s \u00b7 whole dollars only' % d(MC),
     geo='combined', steps=[
    step('4.1',
         'At a price of %s, how many tickets does the Roxy sell in total?' % d(5),
         'Calculate the combined quantity demanded at that price.',
         tix(Q5),
         'Add the two demand curves ACROSS at that price: adults 12 \u2212 5 = 7 hundred and '
         'students 16 \u2212 2(5) = 6 hundred, so %s tickets in all. Combining demand means adding '
         'quantities at a price, never averaging them.' % tix(Q5),
         [(tix(qa_of(5)), 'figure-swap',
           'That is the adult queue alone. Under one price the students are in the same queue, '
           'and at %s they want another %s tickets.' % (d(5), tix(qs_of(5)))),
          (tix(qs_of(5)), 'figure-swap',
           'That is the student queue alone, %s of them. The adults are in the same queue under '
           'one price and want another %s at %s.'
           % (tix(qs_of(5)), tix(qa_of(5)), d(5))),
          (tix((qa_of(5) + qs_of(5)) / 2), 'profit-join',
           'That averages the two groups. Averaging answers a different question: how many each '
           'buys on average, not how many are sold altogether.')],
         reveal='q5'),

    step('4.2',
         'At %s the combined quantity is %s tickets. What is the profit at that price?'
         % (d(6), tix(Q6)),
         'Calculate the profit at that single price.',
         dm(S6),
         '(%s \u2212 %s) \u00d7 %s = %s. One price means one margin, applied to everyone who turns '
         'up: %s adults and %s students, all paying the same %s. In the segmented case each '
         'group carried a margin of its own.'
         % (d(6), d(MC), tix(Q6), dm(S6), tix(qa_of(6)), tix(qs_of(6)), d(6)),
         [(dm(F(6) * Q6), 'figure-swap',
           'That is revenue, %s \u00d7 %s tickets, before the cost of the showings is taken off.'
           % (d(6), tix(Q6))),
          (dm((F(6) - MC) * Q5), 'figure-swap',
           'That uses the quantity from %s with the margin from %s. At %s only %s tickets '
           'sell.' % (d(5), d(6), d(6), tix(Q6))),
          (dm(F(1, 2) * (F(6) - MC) * Q6), 'figure-swap',
           'That halves a rectangle again. With a flat marginal cost and one posted price the '
           'profit region has square corners.')],
         reveal='q6'),

    step('4.3',
         '%s sells %s tickets for %s, %s sells %s for %s, and %s sells %s for %s. Which '
         'single price does best?'
         % (d(5), tix(Q5), dm(S5), d(6), tix(Q6), dm(S6), d(7), tix(Q7), dm(S7)),
         'State which single price earns the most, and how much.',
         '%s, earning %s' % (d(BEST_P), dm(BEST_PR)),
         'At %s the margin is thin and the crowd is large; at %s the crowd has thinned faster '
         'than the margin grew. %s sits at the top of that trade-off with %s. Going further out '
         'in either direction only makes it worse.' % (d(5), d(7), d(BEST_P), dm(BEST_PR)),
         [('%s, earning %s' % (d(5), dm(S5)), 'figure-swap',
           'The biggest crowd is not the biggest profit. %s sells %s tickets but on a margin '
           'of only %s.' % (d(5), tix(Q5), d(F(5) - MC))),
          ('%s, earning %s' % (d(7), dm(S7)), 'figure-swap',
           'The fattest margin is not the biggest profit either. At %s the student queue has '
           'nearly emptied, down to %s.' % (d(7), tix(qs_of(7)))),
          ('They are close enough that any of the three does about as well', 'single-price-safer',
           'They are not interchangeable: %s against %s is a real gap, and the point of the '
           'exercise is that even the best of them loses to segmenting.' % (dm(S6), dm(S7)))],
         reveal='best'),

    step('4.4',
         'Segmenting the two queues earned %s. The best single price earns %s. What does that '
         'tell you?' % (dm(BOTH), dm(BEST_PR)),
         'State what the comparison shows about segmenting against a single price.',
         'Segmenting beats the best single price, by %s here' % dm(BOTH - BEST_PR),
         'A single price has to be a compromise: too high for the students, too low for the '
         'adults, and it leaves money on both sides. Segmenting takes %s from adults and %s from '
         'students for %s against %s. The whole-dollar rule is not doing the work either \u2014 let '
         'the price be anything at all and the best single price is %s at %s, still short.'
         % (dm(PRA), dm(PRS), dm(BOTH), dm(BEST_PR), d(PU), dm(PRU)),
         [('A single price is safer and earns at least as much, so one price is the better policy',
           'single-price-safer',
           'The numbers say otherwise: %s against %s, and segmenting wins at every whole-dollar '
           'price you try.' % (dm(BOTH), dm(BEST_PR))),
          ('They come out equal once the students priced out at %s are counted' % dm(BEST_PR),
           'single-price-safer',
           'The students priced out are already counted: at %s only %s of them buy. '
           'Segmenting serves more of them AND earns more.' % (d(BEST_P), tix(qs_of(6)))),
          ('The single price wins, because %s is collected from everyone while %s is split '
           'between two groups' % (dm(BEST_PR), dm(BOTH)), 'single-price-safer',
           'Splitting a total between groups does not shrink it. %s is the sum of the two '
           'queues, and it is larger than %s.' % (dm(BOTH), dm(BEST_PR)))],
         reveal='compare')])

# ===================================================================== D5
prob('D5', 'Who gains and who loses', ROXY +
     ' Under the council\u2019s single price everybody paid %s and %s tickets sold. '
     'Segmented, adults pay %s and students %s, and %s sell in all.'
     % (d(BEST_P), tix(Q6), d(PA), d(PS), tix(QA + QS)),
     'One price %s, %s sold \u00b7 segmented %s and %s, %s sold'
     % (d(BEST_P), tix(Q6), d(PA), d(PS), tix(QA + QS)), geo='none', steps=[
    step('5.1',
         'Which group \u2014 adults or students \u2014 is worse off under segmentation, and why?',
         'State which group is worse off under segmentation.',
         'Adults, who now pay %s where they paid %s' % (d(PA), d(BEST_P)),
         'The group the firm identifies as less willing to walk away is the group it charges '
         'more. Adults lose %s a ticket, and the surplus that gap represents moves to the Roxy. '
         'This is the real cost of discrimination, and it falls on the buyers who valued the '
         'film most.' % (d(PA - BEST_P)),
         [('Students, because being sorted into a cheaper queue marks them as the low-value group',
           'only-harms',
           'Students pay %s against %s and are plainly better off in money terms. Being '
           'identified as price-sensitive is what wins them the discount.' % (d(PS), d(BEST_P))),
          ('Both groups, because price discrimination leaves every buyer worse off',
           'only-harms',
           'Not every buyer: students pay less than they did, and some who could not afford %s '
           'at all can afford %s. The losses are real but they are not universal.'
           % (d(BEST_P), d(PS))),
          ('Neither, because the Roxy\u2019s profit rose and profit does not come out of buyers',
           'only-harms',
           'Profit rose from %s to %s, and a good part of that came from adults paying %s more a '
           'ticket. It has to come from somewhere.'
           % (dm(BEST_PR), dm(BOTH), d(PA - BEST_P)))],
         reveal=None),

    step('5.2',
         'Which buyers are better off under segmentation than under the single %s?' % d(BEST_P),
         'State which buyers are better off under segmentation.',
         'Students, at %s \u2014 including some who would not buy at %s at all' % (d(PS), d(BEST_P)),
         'Two gains at once. Students who were buying anyway now pay %s less a ticket. And '
         'students who valued a ticket between %s and %s were priced out before and are served '
         'now: the Roxy can afford to reach them because cutting their price no longer means '
         'cutting the adults\u2019 price too.' % (d(BEST_P - PS), d(PS), d(BEST_P)),
         [('Nobody, because discrimination only moves surplus from buyers to the firm',
           'only-harms',
           'Some surplus does move. But the student price FELL, from %s to %s, so that group is '
           'better off in the plainest sense.' % (d(BEST_P), d(PS))),
          ('Adults, because a higher price buys them a better screening', 'only-harms',
           'Nothing about the film changes. Adults pay more for exactly what they were getting '
           'before, which is the definition of being worse off.'),
          ('Only the Roxy, since no buyer can gain when the firm earns more', 'only-harms',
           'Both can gain at once. The firm earns %s more and students pay %s less, because the '
           'extra tickets sold did not exist under one price.'
           % (dm(BOTH - BEST_PR), d(BEST_P - PS)))],
         reveal=None),

    step('5.3',
         'At %s the Roxy sold %s tickets. Segmented it sells %s plus %s. What does the '
         'difference tell you about the segmented outcome?'
         % (d(BEST_P), tix(Q6), tix(QA), tix(QS)),
         'State what the change in total tickets sold shows.',
         'More tickets sell in all \u2014 buyers priced out at %s are served at %s'
         % (d(BEST_P), d(PS)),
         '%s against %s. Output RISES. That is why the welfare story is not simply bad '
         'for buyers: discrimination lets the firm serve people a single price could not reach '
         'profitably, because serving them no longer requires giving the same discount to '
         'everybody else.' % (tix(QA + QS), tix(Q6)),
         [('Fewer buyers are served, because the adult price went up', 'only-harms',
           'Adults do buy fewer: %s against %s. But students buy %s against %s, and the total '
           'rises.' % (tix(QA), tix(qa_of(6)), tix(QS), tix(qs_of(6)))),
          ('The same buyers are served, just sorted into two prices', 'only-harms',
           'A hundred more tickets sell than before. Those are buyers who were not in the '
           'room under a single price.'),
          ('Output does not bear on welfare here, since the firm captures all the surplus',
           'cs-survives',
           'The firm does not capture all of it under segmentation \u2014 each group still keeps '
           'surplus above its own price. That is first-degree discrimination, which is later.')],
         reveal=None)])

# ===================================================================== D6
CONS = ('A consultant is the only person in the region qualified to sign off a particular '
        'safety audit. Every job is negotiated privately, and she can judge almost exactly what '
        'each client would pay rather than go without. Demand for her hours is P = 20 \u2212 Q, each '
        'hour costs %s to deliver, and there is no fixed cost.' % d(MC4))

prob('D6', 'Charging every buyer their own price', CONS,
     'P = 20 \u2212 Q \u00b7 MC = ATC = %s \u00b7 no fixed cost \u00b7 each unit priced separately' % d(MC4),
     geo='perfect', steps=[
    step('6.1',
         'Pricing every hour at exactly what that client will pay, how many hours does she sell?',
         'State the quantity sold under perfect price discrimination.',
         n(Q4),
         'Out to where demand meets marginal cost: 20 \u2212 Q = %s gives Q = %s. A single-price '
         'monopolist holds back because selling one more means cutting the price on every hour '
         'before it. Pricing each hour separately removes that cost entirely, so every hour '
         'worth more than %s to somebody is worth selling.' % (d(MC4), n(Q4), d(MC4)),
         [(n(Q4M), 'price-off-mr',
           'That is MR = MC, the rule for a firm posting ONE price. It is exactly the restraint '
           'perfect discrimination gets rid of.'),
          (n(A4 / B4), 'price-off-mr',
           'That is where demand runs out altogether, at a price of zero. She stops where the '
           'price a client will pay drops to %s, not to nothing.' % d(MC4)),
          (n((Q4 + Q4M) / 2), 'figure-swap',
           'Splitting the difference between the monopoly and competitive quantities is not a '
           'rule. The firm goes all the way out to where demand meets MC.')],
         reveal='quantity'),

    step('6.2',
         'She sells %s hours, the first at nearly %s and the last at %s. What is her profit?'
         % (n(Q4), d(A4), d(MC4)),
         'Calculate the profit under perfect price discrimination.',
         d(PR4),
         'Every hour is sold at its own buyer\u2019s valuation, so the firm keeps the whole area '
         'between demand and marginal cost: \u00bd \u00d7 %s \u00d7 (%s \u2212 %s) = %s. With one posted price she '
         'would have made %s, so pricing hour by hour is worth %s more.'
         % (n(Q4), d(A4), d(MC4), d(PR4), d(PR4M), d(PR4 - PR4M)),
         [(d(PR4M), 'figure-swap',
           'That is what she earns posting a single price: %s hours at %s. The triangle is '
           'bigger than that rectangle.' % (n(Q4M), d(P4M))),
          (d(2 * PR4), 'figure-swap',
           'That is base \u00d7 height with the half left off. The region between a straight demand '
           'curve and a flat marginal cost is a triangle.'),
          (d(A4 * Q4), 'figure-swap',
           'That charges every hour the choke price of %s. Only the first client pays near that; '
           'the last pays %s.' % (d(A4), d(MC4)))],
         reveal='profit'),

    step('6.3',
         'Every client has paid the most they were willing to pay. What is consumer surplus?',
         'State consumer surplus under perfect price discrimination.',
         d(0),
         'Consumer surplus is the gap between what a buyer would have paid and what they did '
         'pay. Here that gap is closed on every single hour by construction, so it is %s. The '
         'entire triangle that would have been buyers\u2019 surplus is now the firm\u2019s profit \u2014 the '
         'same %s worked out a moment ago.' % (d(0), d(PR4)),
         [(d(PR4), 'cs-survives',
           'That is the whole triangle, and it belongs to the firm now. Buyers keep none of it, '
           'which is what pricing each unit at its own valuation means.'),
          (d(CS4M), 'cs-survives',
           'That is the surplus buyers would keep if she posted the single price %s. Perfect '
           'discrimination takes exactly that and adds it to profit.' % d(P4M)),
          (d(CS4M / 2), 'cs-survives',
           'There is no partial version. Either a buyer pays less than their valuation, which '
           'leaves surplus, or they pay all of it, which leaves none.')],
         reveal='cs'),

    step('6.4',
         'The efficient quantity here is %s hours, and she sells %s. What is deadweight loss, '
         'and what does that make total surplus?' % (n(Q4), n(Q4)),
         'State the deadweight loss and the size of total surplus.',
         '%s, and total surplus is as large as a competitive market would make it' % d(0),
         'Deadweight loss is the value of trades that should happen and do not. Every hour worth '
         'more than %s gets made here, so there are none: %s. Total surplus reaches the '
         'competitive maximum of %s. What changes is not its size but who holds it \u2014 all of it '
         'is profit, and none of it is buyers\u2019.' % (d(MC4), d(0), d(PR4)),
         [('%s, but total surplus is smaller because buyers keep nothing' % d(0), 'cs-survives',
           'Total surplus counts everybody\u2019s gains together, the firm\u2019s included. Moving '
           'surplus from buyers to the firm changes who holds it, not how much there is.'),
          (d(DWL4M), 'cs-survives',
           'That is the deadweight loss she would create posting the single price %s, holding '
           'output down to %s. Pricing hour by hour removes it.' % (d(P4M), n(Q4M))),
          (d(2 * DWL4M), 'cs-survives',
           'Deadweight loss would need output held BELOW %s. She is selling every hour worth '
           'making, so the wedge is gone entirely.' % n(Q4))],
         reveal='dwl')])

# ===================================================================== D7
WATER = ('Keystone Water is the only water utility in the valley. The pipe network costs %s a '
         'day whatever it pumps, and each thousand gallons costs %s more to deliver. Demand is '
         'P = 24 \u2212 2Q, in thousands of gallons. Suppose it could meter every customer '
         'separately and bill each one exactly what that water is worth to them.'
         % (d(FC5), d(MC5)))

prob('D7', 'Perfect discrimination, with a fixed cost to cover', WATER,
     'P = 24 \u2212 2Q \u00b7 MC = %s \u00b7 FC = %s \u00b7 every unit billed at its own valuation'
     % (d(MC5), d(FC5)), geo='perfectFc', steps=[
    step('7.1',
         'Billing every thousand gallons at what that water is worth to its buyer, how much does '
         'Keystone pump?',
         'State the quantity pumped under perfect price discrimination.',
         n(Q5P),
         '24 \u2212 2Q = %s gives Q = %s, where demand meets marginal cost. The fixed cost does not '
         'enter: it is the same %s whether Keystone pumps nothing or floods the valley, so it '
         'cannot change which gallon is worth pumping.' % (d(MC5), n(Q5P), d(FC5)),
         [(n(Q5M), 'price-off-mr',
           'That is MR = MC, which is where this firm stops when it has to post ONE price. '
           'Billing each customer separately takes that restraint away.'),
          (n(ATC_ROOT), 'figure-swap',
           'That is where demand meets AVERAGE total cost, the break-even point a regulator '
           'might impose. Marginal cost is what decides the last gallon.'),
          (n(Q5CHOKE), 'price-off-mr',
           'That is where demand reaches zero. Keystone stops where the price a customer will '
           'pay falls to %s, not to nothing.' % d(MC5))],
         reveal='quantity'),

    step('7.2',
         'The area between demand and marginal cost out to %s comes to %s, and the network still '
         'costs %s a day. What is the profit?' % (n(Q5P), d(TRI5), d(FC5)),
         'Calculate the profit under perfect price discrimination.',
         d(PR5),
         '%s \u2212 %s = %s. The triangle is what the metering collects; the network is a fixed cost '
         'and comes off the bottom line afterwards. It never touched the quantity, only what is '
         'left at the end of it.' % (d(TRI5), d(FC5), d(PR5)),
         [(d(TRI5), 'figure-swap',
           'That is the water revenue over and above delivery cost, before the %s network is '
           'paid for. Keystone still has to cover it.' % d(FC5)),
          (d(TRI5 + FC5), 'figure-swap',
           'The network has been added instead of subtracted. It is a cost, so it comes off.'),
          (d(PR5M), 'figure-swap',
           'That is what this same firm earns posting a single price: %s at %s, less the '
           'network. Metering each customer is worth far more.' % (n(Q5M), d(P5M)))],
         reveal='profit'),

    step('7.3',
         'Posting one price this firm earned %s. Metering every customer it earns %s. Where did '
         'the extra %s come from?' % (d(PR5M), d(PR5), d(PR5 - PR5M)),
         'Explain where the additional profit comes from.',
         'From the old consumer surplus and the old deadweight loss',
         'Under one price buyers kept %s of surplus and another %s of value was destroyed '
         'outright, because gallons worth more than %s were never pumped. Metering collects the '
         'first and creates the second: %s + %s = %s, exactly the gap. Nothing was invented; it '
         'was moved and recovered.'
         % (d(CS6M), d(DWL6M), d(MC5), d(CS6M), d(DWL6M), d(PR5 - PR5M)),
         [('From charging every customer a higher price than before', 'cs-survives',
           'Most customers pay LESS than the old %s: everyone past the fifth thousand gallons '
           'is billed below it. The gain comes from volume and from the surplus on the early '
           'units, not from one higher price.' % d(P5M)),
          ('From the network cost falling once more water is pumped', 'figure-swap',
           'The network costs %s a day at any output. Average fixed cost falls, but the fixed '
           'cost itself does not, and profit is measured against the whole %s.'
           % (d(FC5), d(FC5))),
          ('From buyers, who still keep some surplus but less of it', 'cs-survives',
           'Buyers keep none of it. Every gallon is billed at exactly what it is worth to its '
           'buyer, which leaves consumer surplus at %s.' % d(0))],
         reveal='compare')])

# ===================================================================== D8
LARK = ('Larkfield Labs holds the only patent on a diagnostic reagent. Demand is P = 24 \u2212 2Q, '
        'each batch costs %s to make, and there is no fixed cost. Posting one price it sells %s '
        'batches at %s. Suppose instead it could negotiate every batch separately and charge '
        'each buyer exactly what that batch is worth to them.'
        % (d(MC5), n(Q5M), d(P5M)))

prob('D8', 'Where all the surplus goes', LARK,
     'P = 24 \u2212 2Q \u00b7 MC = ATC = %s \u00b7 no fixed cost \u00b7 single price %s at %s'
     % (d(MC5), n(Q5M), d(P5M)), geo='perfect0', steps=[
    step('8.1',
         'Negotiating every batch at its own buyer\u2019s valuation, what does Larkfield earn?',
         'Calculate the profit under perfect price discrimination.',
         d(PR6),
         'Output runs out to where demand meets marginal cost, Q = %s, and the firm keeps the '
         'whole area between them: \u00bd \u00d7 %s \u00d7 (%s \u2212 %s) = %s. With no fixed cost to cover, every '
         'penny of that triangle is profit.'
         % (n(Q6P), n(Q6P), d(A5), d(MC5), d(PR6)),
         [(d(PR6M), 'figure-swap',
           'That is the single-price profit, %s batches at %s. Negotiating batch by batch '
           'doubles it here.' % (n(Q5M), d(P5M))),
          (d(2 * PR6), 'figure-swap',
           'That is base \u00d7 height without the half. The area between a straight demand curve '
           'and a flat marginal cost is a triangle.'),
          (d(PR5), 'figure-swap',
           'That is the figure for a version of this firm carrying a %s fixed cost. Larkfield '
           'has none, so nothing comes off.' % d(FC5))],
         reveal='profit'),

    step('8.2',
         'Posting one price Larkfield earned %s, buyers kept %s, and %s of value was lost to '
         'deadweight loss. Negotiating each batch it earns %s. How do those figures line up?'
         % (d(PR6M), d(CS6M), d(DWL6M), d(PR6)),
         'Explain how the single-price figures account for the discriminating profit.',
         '%s + %s + %s = %s \u2014 the firm now takes the old profit, the old consumer surplus '
         'and the old deadweight loss' % (d(PR6M), d(CS6M), d(DWL6M), d(PR6)),
         'Three separate pieces end up in the same pocket. The %s it already made; the %s buyers '
         'used to keep, now billed away; and the %s that used to be destroyed because batches '
         'worth making went unmade, now recovered by making them. That is the whole of the '
         'surplus, and it is the clearest statement of what first-degree discrimination does.'
         % (d(PR6M), d(CS6M), d(DWL6M)),
         [('%s is simply double %s, because the firm now sells twice as many batches as it '
           'did before' % (d(PR6), d(PR6M)), 'figure-swap',
           'Output does double, from %s to %s, and the profit does double \u2014 but that is an '
           'accident of these particular numbers, not a rule. Change the demand curve and the '
           'two stop matching; the three pieces adding up never does.' % (n(Q5M), n(Q6P))),
          ('%s + %s = %s, because the old deadweight loss is destroyed value and cannot be '
           'collected' % (d(PR6M), d(CS6M), d(PR6M + CS6M)), 'cs-survives',
           'It cannot be collected while output is held at %s. Raising output to %s is exactly '
           'how it gets recovered: those batches now get made.' % (n(Q5M), n(Q6P))),
          ('%s \u2212 %s = %s, because buyers still keep the consumer surplus they had before'
           % (d(PR6), d(CS6M), d(PR6 - CS6M)), 'cs-survives',
           'They keep none of it. Every batch is priced at what it is worth to its buyer, so '
           'consumer surplus is %s.' % d(0))],
         reveal='decompose'),

    step('8.3',
         'A competitive market facing this same demand and these same costs would reach Q = 10 '
         'as well. How does total surplus here compare with that?',
         'Compare total surplus under perfect price discrimination with the competitive outcome.',
         'The same total, but all of it goes to the firm',
         'Both reach Q = %s, the quantity where demand meets marginal cost, so both create the '
         'same %s of total surplus and neither wastes anything. The difference is entirely in '
         'who holds it: competition leaves it with buyers, perfect discrimination hands every '
         'penny to the seller.' % (n(Q6P), d(PR6)),
         [('Lower, because a monopolist always restricts output below the competitive level',
           'cs-survives',
           'Usually true, and not here: this is the one case in the unit where a monopolist '
           'produces the competitive quantity, %s.' % n(Q6P)),
          ('Higher, because the firm captures surplus that would otherwise be lost',
           'cs-survives',
           'Captured surplus is not created surplus. The %s was already there under '
           'competition; discrimination moves it rather than adding to it.' % d(PR6)),
          ('Lower, because consumer surplus is %s and total surplus counts buyers only' % d(0),
           'cs-survives',
           'Total surplus counts the firm\u2019s gains alongside buyers\u2019. A dollar of profit weighs '
           'the same in the total as a dollar of consumer surplus.')],
         reveal='compare'),

    step('8.4',
         'This is the only case in the unit where a monopolist produces the quantity a '
         'competitive market would. Why does pricing each unit separately do that?',
         'Explain why perfect price discrimination reaches the competitive quantity.',
         'Selling one more no longer forces the price down on the units before it',
         'A single-price monopolist loses something on every batch it had already sold whenever '
         'it cuts the price to sell one more, which is why its MR falls below the demand curve '
         'and why it stops at %s. Price each batch on its own and that loss disappears: MR on '
         'each batch IS its own price. Every batch worth more than %s to somebody is now worth '
         'making, which carries output out to %s.' % (n(Q5M), d(MC5), n(Q6P)),
         [('Because negotiating with each buyer separately costs the firm its market power',
           'wrong-condition',
           'Market power is what makes the whole scheme possible \u2014 without it the firm could '
           'not set any price. Perfect discrimination is market power used to the fullest.'),
          ('Because marginal revenue is zero on every batch once prices are individual',
           'price-off-mr',
           'Marginal revenue is not zero; it equals that batch\u2019s own price. That is precisely '
           'why the firm keeps going until the price falls to marginal cost.'),
          ('Because a regulator has forced the price down to marginal cost', 'wrong-condition',
           'Nobody has regulated Larkfield. It reaches the efficient quantity by chasing profit, '
           'which is what makes the result surprising.')],
         reveal='efficient')])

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
        'minimi' + 'se', 'defen' + 'ce', 'licen' + 'ce', 'trave' + 'lled', 'cance' + 'lled',
        'mode' + 'lling', 'judge' + 'ment', 'whilst', 'amongst', 'dearer', 'programme',
        'counci' + 'llor', 'theat' + 're', 'practi' + 'se']
DRAWABLE = {'adult', 'student', 'adultProfit', 'both', 'q5', 'q6', 'best', 'compare',
            'quantity', 'profit', 'cs', 'dwl', 'decompose', 'efficient'}
CONCEPT = {'D1', 'D5'}          # no curves to state; they are about the ideas


def figure_pool():
    """Every value a named error in this module can produce."""
    out = set()
    for q, p in ((QA, PA), (QS, PS), (QA_C, MC), (QS_C, MC), (Q4, A4), (Q4M, P4M),
                 (Q5P, A5), (Q5M, P5M), (Q6P, A5)):
        out |= {q, p, p * q, (p - MC) * q, F(1, 2) * (p - MC) * q}
    out |= {MC, MC4, MC5, FC5, A4, A5, A_AD, A_ST,
            PRA, PRS, BOTH, (PRA + PRS) / 2,
            (PA - MC) * QS + (PS - MC) * QA,
            Q5, Q6, Q7, S5, S6, S7, BEST_P, BEST_PR, PU, PRU,
            F(5), F(6), F(7), F(1), F(8), F(25), F(30), F(40), F(0),
            qa_of(5), qs_of(5), qa_of(6), qs_of(6), qa_of(7), qs_of(7),
            (qa_of(5) + qs_of(5)) / 2, F(6) * Q6, (F(6) - MC) * Q5,
            F(1, 2) * (F(6) - MC) * Q6, F(5) - MC, BOTH - BEST_PR, PA - BEST_P,
            BEST_P - PS, BOTH - BEST_PR,
            PR4, PR4M, 2 * PR4, A4 * Q4, CS4M, CS4M / 2, DWL4M, 2 * DWL4M, PR4 - PR4M,
            TRI5, PR5, TRI5 + FC5, PR5M, PR5 - PR5M,
            PR6, PR6M, 2 * PR6, CS6M, DWL6M, PR6M + CS6M, PR6 - CS6M}
    return out


def scaled_pool(base):
    """The Roxy's totals again, in actual dollars. Its demand counts hundreds of
    tickets, so every total that appears on screen there is a hundred times the
    figure the algebra produces, and the pool has to know both."""
    roxy = {PRA, PRS, BOTH, BOTH - BEST_PR, S5, S6, S7, BEST_PR, PRU,
            PA * QA, MC * QA, F(1, 2) * (PA - MC) * QA,
            (PA - MC) * QS + (PS - MC) * QA, (PRA + PRS) / 2,
            F(6) * Q6, (F(6) - MC) * Q5, F(1, 2) * (F(6) - MC) * Q6}
    return base | {v * TPH for v in roxy}


POOL = scaled_pool(figure_pool())
seen_traps, nsteps, nums = set(), 0, 0
ids = set()
for pr in PROBLEMS:
    assert pr['id'] not in ids, 'duplicate problem id %s' % pr['id']
    ids.add(pr['id'])
    assert 3 <= len(pr['steps']) <= 5, (pr['id'], len(pr['steps']))
    assert len(pr['scenario']) > 120, '%s: no real scenario' % pr['id']
    assert not CROSS.search(pr['scenario']), (
        '%s: the scenario points at another problem by position' % pr['id'])
    if pr['id'] not in CONCEPT:
        # demand may be written either way round, P = a - bQ or Q = a - bP
        assert re.search(r'[PQ] = \d|demand (is|for)', pr['scenario'], re.I), (
            '%s: a numeric problem whose scenario never gives demand' % pr['id'])
        assert re.search(r'cost', pr['scenario'], re.I), (
            '%s: a numeric problem whose scenario never gives a cost' % pr['id'])
    for st in pr['steps']:
        nsteps += 1
        tag = '%s %s' % (pr['id'], st['id'])
        base = (st['reveal'] or '').split(':')[0]
        assert st['reveal'] is None or base in DRAWABLE, (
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
              io.open('pd_bank.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('%d problems, %d steps, %d options' % (len(PROBLEMS), nsteps, nsteps * 4))
    print('%d traps, all reachable; %d dollar figures traced to a named error'
          % (len(seen_traps), nums))
    print('key-length midrank %.2f (2.50 = length says nothing)' % mean)
    print('wrote pd_bank.json')
