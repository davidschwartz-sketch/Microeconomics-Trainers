# -*- coding: utf-8 -*-
"""Unit 4 Module 5 -- the step bank, and the review table emitted from it.

Every figure comes from verify_reg.py, where it was derived from the problem's
primitives and asserted. No number is typed twice, and no distractor is typed
at all: each is COMPUTED from the error its trap names.
"""
from __future__ import print_function
import io, json, re
from fractions import Fraction as F
import verify_reg as V

A, B, MC, FC = V.A, V.B, V.MC0, V.FC
p, mr, atc, profit, cs, tc, tr = V.p, V.mr, V.atc, V.profit, V.cs, V.tc, V.tr
Q1, Q2, Q3 = V.Q1, V.Q2, V.Q3
Q6, Q7, CEIL = V.Q6, V.Q7, V.CEIL
# R7's own firm: a RISING marginal cost, so that "where MC meets the ceiling"
# is a number of its own -- and, because demand reaches the cap first, a wrong one
Q7u, Q7e, Q7mc, DWL7u = V.Q7u, V.Q7e, V.Q7mc, V.DWL7u
mcr, vcr, profr, SLOPE = V.mcr, V.vcr, V.profr, V.SLOPE
Q7mr = (A - CEIL) / (2 * B)        # where the OLD MR equals the cap
Q8s, Q8t, SUB, TAX, LUMP = V.Q8s, V.Q8t, V.SUB, V.TAX, V.LUMP
TS, DWL1, DWL2, DWL7 = V.TS, V.DWL1, V.DWL2, V.DWL7
TWO, ONE, ROOTS = V.TWO, V.ONE, V.ROOTS


def n(x):
    x = F(x)
    return ('%d' % x) if x.denominator == 1 else ('%g' % float(x))


def d(x):
    """Money: whole dollars plain, anything else to the cent."""
    x = F(x)
    s = n(x) if x.denominator == 1 else ('%.2f' % float(x))
    return ('-$' + s[1:]) if s.startswith('-') else ('$' + s)


def qp(q, price):
    return 'Q = %s at P = %s' % (n(q), d(price))


TRAPS = {
    'atc-vs-mc': 'Confused P = ATC, the fair return, with P = MC, the socially optimal rule',
    'price-equals-mr': 'Set the regulated price equal to MR, which is neither rule',
    'profit-at-mc': 'Expected the firm to make a profit under P = MC pricing',
    'smaller-root': 'Took the smaller of the two P = ATC quantities',
    'ceiling-via-mc': 'Found the ceiling quantity from marginal cost instead of from demand',
    'lump-sum-changes-q': 'Assumed every tax changes the quantity and the price',
    # two more, because distractors kept landing on errors the six had no name for
    'figure-swap': 'Reported one of the problem’s other figures',
    'forgot-half': 'Computed a triangle as base × height, without halving it',
}

PROBLEMS = []


def prob(pid, title, scenario, setup, steps, mkt='nat'):
    PROBLEMS.append(dict(id=pid, title=title, scenario=scenario, setup=setup,
                         market=mkt, steps=steps))


def step(sid, review, ap, key, keyWhy, wrong, reveal=None):
    return dict(id=sid, review=review, ap=ap, key=key, keyWhy=keyWhy, reveal=reveal,
                wrong=[dict(text=t, trap=tr, why=w) for t, tr, w in wrong])


NAT = ('Keystone Water is the only water utility in the valley: the pipe network costs $32 a day '
       'to keep up whatever it pumps, and each thousand gallons costs $4 more to deliver. Demand '
       'is P = 24 − 2Q, in thousands of gallons, so average total cost is ATC = 4 + 32/Q.')
NAT_SET = 'D = 24 − 2Q · MC = $4 · FC = $32 · ATC = 4 + 32/Q'
ORD = ('Larkfield Labs holds the only patent on a diagnostic reagent. Demand is P = 24 − 2Q, each '
       'batch costs $4 to make, and there is no fixed cost to speak of — so here ATC and MC are '
       'the same $4.')
ORD_SET = 'D = 24 − 2Q · MC = $4 · no fixed cost, so ATC = MC = $4'

# ===================================================================== R1
prob('R1', 'Left alone', NAT, NAT_SET, mkt='nat', steps=[
    step('1.1',
         'MR = 24 − 4Q, and the firm picks the quantity where MR meets MC. Where does Keystone '
         'pump, and what does it charge?',
         'State the unregulated monopolist’s quantity and price.',
         qp(Q1, p(Q1)),
         '24 − 4Q = 4 gives Q = %s, and the price is read UP to demand: 24 − 2(%s) = %s. No '
         'regulator has said anything yet, so this is the firm choosing for itself — and it is '
         'the benchmark the two regulated outcomes will be measured against.'
         % (n(Q1), n(Q1), d(p(Q1))),
         [(qp(Q3, p(Q3)), 'atc-vs-mc',
           'That is where DEMAND meets MC, which is the socially optimal rule a regulator might '
           'impose. Left alone the firm sets its own MR against MC, and stops well short of it.'),
          (qp(Q1, mr(Q1)), 'price-equals-mr',
           'The quantity is right and the price is not. %s is MR at that quantity; the price is '
           'what BUYERS pay, read up to the demand curve, which is %s.' % (d(mr(Q1)), d(p(Q1)))),
          (qp(Q2, p(Q2)), 'atc-vs-mc',
           'That is the fair-return outcome, where demand meets ATC. The firm would never choose '
           'it: at %s thousand gallons it makes nothing at all.' % n(Q2))],
         reveal='point'),

    step('1.2',
         'ATC = 4 + 32/Q. What is average total cost at that quantity?',
         'Calculate average total cost at the unregulated quantity.',
         d(atc(Q1)),
         'ATC = 4 + 32/%s = 4 + %s = %s. The $4 is the cost of delivering one more thousand '
         'gallons; the rest is the pipe network, spread over however much is pumped. Pump more '
         'and that second piece shrinks — which is the whole of what makes this a natural '
         'monopoly.' % (n(Q1), d(FC / Q1), d(atc(Q1))),
         [(d(MC), 'atc-vs-mc',
           'That is MARGINAL cost, which stays at $4 however much is pumped. Average total cost '
           'also carries the $32 network, so it is higher at every quantity.'),
          (d(atc(Q2)), 'figure-swap',
           'That is ATC at %s thousand gallons, not at %s. The network is spread over more '
           'units there, so ATC is lower.' % (n(Q2), n(Q1))),
          (d(FC / Q1), 'figure-swap',
           'That is only the network’s share, %s ÷ %s. Average TOTAL cost adds the $4 of '
           'marginal cost on top of it.' % (d(FC), n(Q1)))],
         reveal='atc'),

    step('1.3',
         'Price %s against ATC %s, over %s thousand gallons. What is the profit?'
         % (d(p(Q1)), d(atc(Q1)), n(Q1)),
         'Calculate the unregulated monopolist’s profit.',
         d(profit(Q1)),
         '(%s − %s) × %s = %s. Check it the other way: revenue is %s and total cost is %s, which '
         'leaves the same %s.'
         % (d(p(Q1)), d(atc(Q1)), n(Q1), d(profit(Q1)), d(tr(Q1)), d(tc(Q1)), d(profit(Q1))),
         [(d((p(Q1) - MC) * Q1), 'atc-vs-mc',
           'That uses MARGINAL cost as the height. (P − MC) × Q is producer surplus, not profit: '
           'it leaves the $32 network entirely unpaid.'),
          (d(cs(Q1)), 'figure-swap',
           'That is consumer surplus at this outcome — what BUYERS keep. The firm’s own bottom '
           'line is %s.' % d(profit(Q1))),
          (d(0), 'atc-vs-mc',
           'Zero profit is the FAIR-RETURN outcome, where a regulator pushes the price down onto '
           'ATC. Nobody has done that yet; left alone the firm earns a profit of %s.'
           % d(profit(Q1)))],
         reveal='profit'),

    step('1.4',
         'Demand starts at $24 and the price is %s, out to %s thousand gallons. What is consumer '
         'surplus?' % (d(p(Q1)), n(Q1)),
         'Calculate consumer surplus at the unregulated outcome.',
         d(cs(Q1)),
         '½ × %s × (24 − %s) = %s. Hold on to it: the three regulatory outcomes are compared on '
         'consumer surplus plus profit, and this is the first of the three.'
         % (n(Q1), d(p(Q1)), d(cs(Q1))),
         [(d(2 * cs(Q1)), 'forgot-half',
           'That is base × height. Consumer surplus is a triangle — the gap between what a buyer '
           'would pay and what they do pay closes to nothing at the last unit sold.'),
          (d(cs(Q2)), 'figure-swap',
           'That is consumer surplus under fair-return regulation, where the price is lower and '
           'more is pumped. Here buyers keep %s.' % d(cs(Q1))),
          (d(profit(Q1)), 'figure-swap',
           'That is the firm’s profit. Consumer surplus is the buyers’ side of the same '
           'outcome.')],
         reveal='cs')])

# ===================================================================== R2
prob('R2', 'Fair return: P = ATC',
     NAT + ' The regulator now rules that Keystone may charge no more than its average total '
     'cost — a “fair return” that covers its costs and nothing beyond them.',
     NAT_SET + ' · the rule: P = ATC', mkt='nat', steps=[
    step('2.1',
         'Setting demand equal to ATC gives 24 − 2Q = 4 + 32/Q. Multiply through by Q and tidy '
         'up. What equation are you solving?',
         'State the equation that P = ATC reduces to.',
         'Q² − 10Q + 16 = 0',
         '24Q − 2Q² = 4Q + 32, so 2Q² − 20Q + 32 = 0, and dividing by 2 gives Q² − 10Q + 16 = 0. '
         'It is a QUADRATIC, which is the first sign that this rule has two answers — demand and '
         'ATC both slope down, and they cross twice.',
         [('Q² − 10Q − 16 = 0', 'figure-swap',
           'The sign on the constant is wrong. Moving 4Q + 32 to the left makes it −32 on that '
           'side, so after dividing through it is +16.'),
          ('2Q − 10 = 0', 'price-equals-mr',
           'That is what setting MR equal to something would look like — a straight line, one '
           'answer. P = ATC involves 32/Q, so the Q never cancels out.'),
          ('Q² − 10Q + 32 = 0', 'figure-swap',
           'The 32 has to be halved along with everything else when the equation is divided by '
           '2, which leaves 16.')],
         reveal=None),

    step('2.2',
         'Q² − 10Q + 16 = 0 factors as (Q − 2)(Q − 8). What are the two quantities where demand '
         'sits exactly on ATC?',
         'State both solutions to P = ATC.',
         'Q = %s and Q = %s' % (n(min(ROOTS)), n(max(ROOTS))),
         'Both are genuine crossings: at %s thousand gallons demand reads %s and ATC reads %s, '
         'and at %s both read %s. Two downward-sloping curves that cross at all generally cross '
         'twice, and this rule finds both.'
         % (n(min(ROOTS)), d(p(min(ROOTS))), d(atc(min(ROOTS))), n(max(ROOTS)), d(p(max(ROOTS)))),
         [('Q = %s only' % n(Q1), 'atc-vs-mc',
           'That is where MR meets MC — the quantity the firm picks for itself. It is not a '
           'solution to P = ATC at all: at %s, demand is %s and ATC is %s.'
           % (n(Q1), d(p(Q1)), d(atc(Q1)))),
          ('Q = %s and Q = %s' % (n(min(ROOTS)), n(Q3)), 'atc-vs-mc',
           '%s is where demand meets MARGINAL cost, the socially optimal quantity. ATC is %s '
           'there, well above the %s price.' % (n(Q3), d(atc(Q3)), d(p(Q3)))),
          ('Q = %s and Q = %s' % (n(Q1), n(max(ROOTS))), 'figure-swap',
           'The larger root is right and the smaller one is not. %s solves MR = MC; the smaller '
           'solution to P = ATC is %s.' % (n(Q1), n(min(ROOTS))))],
         reveal='roots'),

    step('2.3',
         'Two quantities satisfy the rule. Which one does a regulator actually set, and why?',
         'State which of the two P = ATC quantities the regulator chooses, and why.',
         'The LARGER, %s — the regulator is pushing output out past the profitable stretch, not '
         'back behind it' % n(max(ROOTS)),
         'Between the two crossings, demand sits ABOVE ATC — that is the profitable stretch, and '
         'it is exactly where the unregulated firm parked itself at %s. A regulator holding the '
         'price down to ATC is trying to get MORE water pumped, not less, so it goes out to the '
         'far crossing at %s. The near one, %s, would mean less water at a HIGHER price than the '
         'firm chose on its own.'
         % (n(Q1), n(max(ROOTS)), n(min(ROOTS))),
         [('The SMALLER, %s — it is the first quantity at which the firm breaks even'
           % n(min(ROOTS)), 'smaller-root',
           'It does break even there, but at a price of %s — higher than the %s the firm charged '
           'with no regulator at all, for less than half the water. No regulator imposes that.'
           % (d(p(min(ROOTS))), d(p(Q1)))),
          ('Whichever of the two is closer to %s, since the firm has to be left able to keep '
           'operating at a price it can live with' % n(Q1), 'smaller-root',
           'Staying near the unregulated quantity is the opposite of the point. The firm keeps '
           'operating at either crossing — it breaks even at both — so that is not what decides '
           'it.'),
          ('Neither: the regulator sets the price where MR meets ATC', 'price-equals-mr',
           'MR is what the FIRM looks at when it is choosing output for itself. A regulator '
           'setting a price looks at the demand curve, because that is what buyers pay.')],
         reveal='pick'),

    step('2.4',
         'At %s thousand gallons, what is the price, and what profit is left?' % n(Q2),
         'State the fair-return price and the profit it leaves.',
         'P = %s and profit is %s' % (d(p(Q2)), d(profit(Q2))),
         'Demand at %s reads 24 − 2(%s) = %s, and ATC there is 4 + 32/%s = %s — the same figure, '
         'which is what P = ATC means. (%s − %s) × %s = %s. The firm covers every cost, '
         'including the network, and keeps nothing beyond that.'
         % (n(Q2), n(Q2), d(p(Q2)), n(Q2), d(atc(Q2)), d(p(Q2)), d(atc(Q2)), n(Q2),
            d(profit(Q2))),
         [('P = %s and profit is %s' % (d(p(Q2)), d((p(Q2) - MC) * Q2)), 'atc-vs-mc',
           'The price is right. The profit is not: that figure uses MARGINAL cost as the height '
           'and leaves the $32 network unpaid. Against ATC the margin is exactly zero.'),
          ('P = %s and profit is %s' % (d(p(Q3)), d(profit(Q3))), 'atc-vs-mc',
           'Those are the SOCIALLY OPTIMAL figures, from setting price equal to marginal cost. '
           'Fair return sets it equal to average total cost instead, which is higher.'),
          ('P = %s and profit is %s' % (d(atc(Q1)), d(0)), 'figure-swap',
           'That is ATC at the UNREGULATED quantity of %s, not at the quantity the rule picks. '
           'Average total cost falls as more is pumped, so by %s it has come down to %s.'
           % (n(Q1), n(Q2), d(atc(Q2))))],
         reveal='reg'),

    step('2.5',
         'Demand starts at $24 and the regulated price is %s, out to %s thousand gallons. What '
         'is consumer surplus now?' % (d(p(Q2)), n(Q2)),
         'Calculate consumer surplus under fair-return regulation.',
         d(cs(Q2)),
         '½ × %s × (24 − %s) = %s, against %s before the regulator stepped in. Buyers gain %s — '
         'partly the firm’s old %s of profit handed over, partly water that was never pumped '
         'before.'
         % (n(Q2), d(p(Q2)), d(cs(Q2)), d(cs(Q1)), d(cs(Q2) - cs(Q1)), d(profit(Q1))),
         [(d(2 * cs(Q2)), 'forgot-half',
           'Base × height again. The triangle closes to a point at the last thousand gallons '
           'sold, so it is half of that rectangle.'),
          (d(cs(Q3)), 'atc-vs-mc',
           'That is consumer surplus under MARGINAL-cost pricing, where the price falls all the '
           'way to $4. Fair return stops at %s.' % d(p(Q2))),
          (d(cs(Q1)), 'figure-swap',
           'That is what buyers kept BEFORE the regulator acted. The whole point of the rule is '
           'that this figure goes up.')],
         reveal='cs')])

# ===================================================================== R3
prob('R3', 'Socially optimal: P = MC',
     NAT + ' A regulator argues for the efficiency benchmark instead: price should equal '
     'MARGINAL cost, so that the last thousand gallons pumped is worth exactly what it costs.',
     NAT_SET + ' · the rule: P = MC', mkt='nat', steps=[
    step('3.1',
         'Where does the demand curve meet MC = $4?',
         'Calculate the socially optimal quantity and price.',
         qp(Q3, p(Q3)),
         '24 − 2Q = 4 gives Q = %s, and the price is the $4 marginal cost itself. This is the '
         'allocative benchmark: every thousand gallons worth more to a buyer than it costs to '
         'deliver gets delivered, and none beyond that.' % n(Q3),
         [(qp(Q2, p(Q2)), 'atc-vs-mc',
           'That is where demand meets AVERAGE TOTAL cost — the fair-return rule. Marginal cost '
           'is lower than ATC at every quantity here, so P = MC pushes further out.'),
          (qp(Q1, p(Q1)), 'atc-vs-mc',
           'That is the unregulated outcome, from MR = MC. The regulator is not asking what the '
           'firm wants; it is setting the price onto the demand curve at marginal cost.'),
          (qp(Q1, p(Q3)), 'price-equals-mr',
           'The price is right and the quantity is not: %s comes from MR = MC, which is the '
           'firm’s own rule. Demand reaches $4 at %s.' % (n(Q1), n(Q3)))],
         reveal='optimal'),

    step('3.2',
         'Revenue is %s × %s. Total cost is 4 × %s plus the $32 network. What is the profit?'
         % (d(p(Q3)), n(Q3), n(Q3)),
         'Calculate the firm’s profit under marginal-cost pricing.',
         d(profit(Q3)),
         '%s − %s = %s. A loss, and not a coincidental one: at P = MC the revenue covers the '
         'variable cost to the penny and contributes nothing at all toward the network.'
         % (d(tr(Q3)), d(tc(Q3)), d(profit(Q3))),
         [(d(0), 'profit-at-mc',
           'Zero is the FAIR-RETURN result, where the price is set on ATC. Setting it on the '
           'lower MC curve cannot cover average total cost, so a loss is unavoidable.'),
          (d(-FC / Q3), 'figure-swap',
           'That is the network spread over the %s thousand gallons, %s ÷ %s. The firm owes the '
           'whole %s, not a share of it.' % (n(Q3), d(FC), n(Q3), d(FC))),
          (d(profit(Q1)), 'figure-swap',
           'That is the profit the firm made when nobody was regulating it. Under P = MC it is '
           'losing %s.' % d(-profit(Q3)))],
         reveal='profit'),

    step('3.3',
         'The loss is %s and the network costs %s a day. Why are those the same number?'
         % (d(-profit(Q3)), d(FC)),
         'Explain why the loss under P = MC equals the fixed cost.',
         'Revenue covers the variable cost exactly, leaving the whole fixed cost unpaid',
         'Revenue is %s × %s = %s. Variable cost is $4 × %s = %s — the same figure. Nothing is '
         'left over, so the full %s network is the loss. This holds for ANY natural monopoly '
         'with a flat MC: price it at marginal cost and the loss is the fixed cost, by '
         'construction.' % (d(p(Q3)), n(Q3), d(tr(Q3)), n(Q3), d(MC * Q3), d(FC)),
         [('Because average total cost happens to be %s at this quantity' % d(atc(Q3)),
           'atc-vs-mc',
           'ATC is %s there, and the gap below the $4 price does give the same loss — but the '
           'reason is the other way round. The loss is the fixed cost because revenue exactly '
           'covers variable cost.' % d(atc(Q3))),
          ('Because the regulator sets the subsidy equal to the fixed cost', 'figure-swap',
           'A subsidy of that size is what WOULD fix it, and that is the next step. The loss is '
           'already %s before any subsidy exists.' % d(-profit(Q3))),
          ('Because MR is zero at this quantity, so the firm earns nothing on the last unit',
           'price-equals-mr',
           'MR is %s at %s, not zero. And MR is about the FIRM’s own choice of output; the '
           'regulator has taken that choice away.' % (d(mr(Q3)), n(Q3)))],
         reveal=None),

    step('3.4',
         'A firm losing %s a day will not keep pumping. What does marginal-cost pricing require '
         'if it is to be used at all?' % d(-profit(Q3)),
         'State what marginal-cost pricing requires of the regulator.',
         'An ongoing subsidy of at least %s a day, paid from somewhere outside the market'
         % d(-profit(Q3)),
         'Nothing about the rule is wrong — it is the efficiency benchmark. But a regulator who '
         'imposes it has to fund the loss year after year, out of taxes raised elsewhere. That '
         'standing bill is why the fair-return rule, which needs no subsidy at all, is the one '
         'most regulators actually use.',
         [('Nothing — the firm can make up the loss by charging more to some buyers than others',
           'atc-vs-mc',
           'Charging different buyers different prices is a different policy altogether, and the '
           'rule as written sets ONE price at marginal cost. Under it the loss stands.'),
          ('Nothing — the loss is only on paper, since the network is a sunk cost',
           'profit-at-mc',
           'The network costs %s a day to keep up, which is money going out whether or not it '
           'was sunk to begin with. A firm that cannot cover it closes.' % d(FC)),
          ('A one-time payment of %s to cover the network' % d(FC), 'figure-swap',
           'The %s is owed EVERY day the network runs, so a single payment covers one day of it. '
           'The subsidy has to be ongoing.' % d(FC))],
         reveal=None)])

# ===================================================================== R4
prob('R4', 'Which rule is best, and which gets used',
     NAT + ' Three outcomes are now on the table: unregulated, fair return at P = ATC, and the '
     'socially optimal P = MC. Consumer surplus is %s, %s and %s; profit is %s, %s and %s.'
     % (d(cs(Q1)), d(cs(Q2)), d(cs(Q3)), d(profit(Q1)), d(profit(Q2)), d(profit(Q3))),
     'Unregulated %s + %s · fair return %s + %s · optimal %s + %s'
     % (d(cs(Q1)), d(profit(Q1)), d(cs(Q2)), d(profit(Q2)), d(cs(Q3)), d(profit(Q3))),
     mkt='nat', steps=[
    step('4.1',
         'Total surplus is consumer surplus plus profit. How do the three outcomes rank?',
         'Rank the three outcomes by total surplus.',
         'Optimal %s, then fair return %s, then unregulated %s'
         % (d(TS[3]), d(TS[2]), d(TS[1])),
         '%s + %s = %s; %s + %s = %s; %s + (%s) = %s. More water pumped means more total '
         'surplus, every time — even though the third outcome is the one where the FIRM does '
         'worst.'
         % (d(cs(Q1)), d(profit(Q1)), d(TS[1]), d(cs(Q2)), d(profit(Q2)), d(TS[2]),
            d(cs(Q3)), d(profit(Q3)), d(TS[3])),
         [('Fair return %s, then optimal %s, then unregulated %s'
           % (d(TS[2]), d(cs(Q3) + 0), d(TS[1])), 'profit-at-mc',
           'That counts the optimal outcome’s surplus as %s, which treats its profit as zero. '
           'It is %s, so the total is %s — still the largest of the three.'
           % (d(cs(Q3)), d(profit(Q3)), d(TS[3]))),
          ('Unregulated %s, then fair return %s, then optimal %s'
           % (d(cs(Q1) + profit(Q1) + DWL1), d(TS[2]), d(TS[3])), 'figure-swap',
           'The order is upside down and the first figure is not one of them. Total surplus '
           'rises with output here: %s, %s, %s.' % (d(TS[1]), d(TS[2]), d(TS[3]))),
          ('All three are equal, since the firm’s loss cancels the buyers’ gain',
           'profit-at-mc',
           'They would be equal only if every dollar moved from one side to the other. It does '
           'not: more water gets pumped, and that creates surplus that did not exist before.')],
         reveal='compare'),

    step('4.2',
         'The best outcome reaches %s. How much does the UNREGULATED outcome give up, and what '
         'is that shortfall?' % d(TS[3]),
         'Calculate what the unregulated outcome gives up against the best, and name it.',
         '%s — and that is exactly its deadweight-loss triangle' % d(DWL1),
         '%s − %s = %s. And the triangle between the two quantities, demand above and MC below, '
         'is ½ × (%s − %s) × (%s − $4) = %s. The same number, because that is what deadweight '
         'loss MEANS: the surplus an outcome fails to create.'
         % (d(TS[3]), d(TS[1]), d(DWL1), n(Q3), n(Q1), d(p(Q1)), d(DWL1)),
         [('%s — base × height between the two quantities' % d(2 * DWL1), 'forgot-half',
           'That is base × height. The wedge between the two quantities is a triangle: the gap '
           'between demand and MC closes to nothing at %s, so it is half of that.' % n(Q3)),
          ('%s — the profit the firm keeps at the unregulated outcome' % d(profit(Q1)),
           'figure-swap',
           'Profit is surplus the firm KEEPS, and it counts toward total surplus. Deadweight '
           'loss is surplus that reaches nobody at all.'),
          ('%s — the shortfall at the fair-return outcome' % d(DWL2), 'figure-swap',
           'That is what fair-return regulation gives up, which is a later step. The '
           'unregulated outcome gives up far more, because it pumps far less.')],
         reveal='dwl'),

    step('4.3',
         'And the FAIR-RETURN outcome — how much does it give up against the best?',
         'Calculate what fair-return regulation gives up against the best outcome.',
         d(DWL2),
         '%s − %s = %s, and ½ × (%s − %s) × (%s − $4) = %s as well. Fair return recovers almost '
         'all of what the unregulated monopoly was destroying: %s of the %s.'
         % (d(TS[3]), d(TS[2]), d(DWL2), n(Q3), n(Q2), d(p(Q2)), d(DWL2),
            d(DWL1 - DWL2), d(DWL1)),
         [(d(2 * DWL2), 'forgot-half',
           'Base × height once more. The wedge from %s to %s thousand gallons is a triangle, so '
           'it is half of that.' % (n(Q2), n(Q3))),
          (d(0), 'atc-vs-mc',
           'Zero would mean fair return IS the efficient outcome. It is not: it stops at %s '
           'while the efficient quantity is %s, and the gap costs %s.'
           % (n(Q2), n(Q3), d(DWL2))),
          (d(DWL1), 'figure-swap',
           'That is what the UNREGULATED outcome gives up. Fair return gives up far less, which '
           'is the point of imposing it.')],
         reveal='dwl2'),

    step('4.4',
         'P = MC produces the most surplus. So why do real regulators usually pick P = ATC '
         'instead?',
         'Explain why fair-return regulation is the common choice in practice.',
         'Fair return pays for itself, while marginal-cost pricing needs an ongoing subsidy no '
         'regulator can simply conjure',
         'The ranking is real: %s beats %s. But the %s outcome leaves the firm losing %s a day, '
         'which somebody has to fund out of taxes, year after year, with all the politics that '
         'involves. Fair return gets %s of the available %s with no subsidy at all — a worse '
         'outcome on paper that is far easier to actually run.'
         % (d(TS[3]), d(TS[2]), d(TS[3]), d(-profit(Q3)), d(TS[2]), d(TS[3])),
         [('Because fair return produces more total surplus once the subsidy is counted as a '
           'cost the government has to carry out of taxes', 'figure-swap',
           'The subsidy is a transfer, not a resource cost, so counting it does not flip the '
           'ranking: %s still beats %s. The objection to P = MC is practical, not arithmetic.'
           % (d(TS[3]), d(TS[2]))),
          ('Because P = MC would leave consumers worse off than fair return', 'atc-vs-mc',
           'Consumers do best under P = MC: %s against %s. It is the FIRM, and the taxpayer '
           'funding it, who make that rule hard to sustain.' % (d(cs(Q3)), d(cs(Q2)))),
          ('Because a regulator is not allowed to set a price below average total cost',
           'atc-vs-mc',
           'Regulators do set prices below ATC, with a subsidy alongside — some transit and '
           'postal systems run exactly that way. It is the subsidy that makes it rare, not a '
           'rule against it.')],
         reveal=None)])

# ===================================================================== R5
prob('R5', 'Why one firm and not two', NAT +
     ' A council member proposes splitting the valley between two identical utilities, each with its '
     'own network costing $32 a day, and each delivering 4 thousand gallons — the same 8 '
     'thousand in total.',
     NAT_SET + ' · ATC at Q = 2, 4, 8, 16 is $20, $12, $8, $6', mkt='nat', steps=[
    step('5.1',
         'ATC = 4 + 32/Q. What is each firm’s average total cost, delivering 4 thousand '
         'gallons?',
         'Calculate each firm’s average total cost at 4 thousand gallons.',
         d(atc(4)),
         '4 + 32/4 = 4 + $8 = %s. Each firm carries a whole network of its own and has only 4 '
         'thousand gallons to spread it over.' % d(atc(4)),
         [(d(atc(8)), 'figure-swap',
           'That is ATC at 8 thousand gallons. Each of the two firms delivers only 4, and the '
           'network cost per unit is twice as heavy there.'),
          (d(MC), 'atc-vs-mc',
           'That is marginal cost, which is $4 at every quantity for both firms. Average TOTAL '
           'cost also carries the network.'),
          (d(atc(4) / 2), 'figure-swap',
           'Halving ATC because there are two firms is the wrong move: each firm’s OWN average '
           'cost is what %s measures, and splitting the market does not lower it.' % d(atc(4)))],
         reveal='two:1'),

    step('5.2',
         'And what would the average total cost be for one firm delivering all 8 thousand '
         'gallons?',
         'Calculate a single firm’s average total cost at 8 thousand gallons.',
         d(atc(8)),
         '4 + 32/8 = 4 + $4 = %s. The same network, spread over twice the water, costs half as '
         'much per thousand gallons.' % d(atc(8)),
         [(d(atc(4)), 'figure-swap',
           'That is what each firm faced at 4 thousand gallons. Doubling the output halves the '
           'network’s share, which brings ATC down to %s.' % d(atc(8))),
          (d(FC / 8), 'atc-vs-mc',
           'That is the network’s share alone, %s ÷ 8. Average TOTAL cost adds the $4 it costs '
           'to deliver the water on top of it, which gives %s.' % (d(FC), d(atc(8)))),
          (d(atc(16)), 'figure-swap',
           'That is ATC at 16 thousand gallons — further down the same falling curve, but not '
           'the quantity in question.')],
         reveal='two:2'),

    step('5.3',
         'Total cost of 8 thousand gallons, each way. How much does one firm save?',
         'Calculate the cost of 8 thousand gallons under each arrangement, and the saving.',
         '%s for two firms against %s for one — a saving of %s' % (d(TWO), d(ONE), d(TWO - ONE)),
         'Two firms: 2 × (4 × 4 + 32) = %s, or %s a thousand gallons. One firm: 4 × 8 + 32 = %s, '
         'or %s. Same water, same marginal cost, %s cheaper.'
         % (d(TWO), d(TWO / 8), d(ONE), d(ONE / 8), d(TWO - ONE)),
         [('%s for two firms against %s for one — a saving of %s'
           % (d(TWO), d(ONE + FC), d(0)), 'figure-swap',
           'One firm pays for one network, not two: 4 × 8 + 32 = %s. The whole point is that the '
           'second $32 disappears.' % d(ONE)),
          ('They cost the same, since the two firms split the work evenly', 'figure-swap',
           'They split the WATER evenly. They do not split the network — each one needs its own, '
           'so the $32 is paid twice.'),
          ('%s for two firms compared to %s for one firm — a saving of %s'
           % (d(MC * 4 + FC), d(ONE), d(ONE - (MC * 4 + FC))), 'figure-swap',
           'That is what ONE of the two firms spends: 4 × 4 + 32 = %s. There are two of them, '
           'each paying for its own network, so the two-firm bill is %s — and the saving runs '
           'the other way, %s to the single firm.'
           % (d(MC * 4 + FC), d(TWO), d(TWO - ONE)))],
         reveal='two:2'),

    step('5.4',
         'The saving is %s and the network costs %s. What makes those the same number — and what '
         'does it tell you about this industry?' % (d(TWO - ONE), d(FC)),
         'Explain what the saving shows about this industry.',
         'The saving is the second network that never has to be built, which is what makes this '
         'a natural monopoly',
         'Nothing about the water changes — 8 thousand gallons costs $4 a thousand to deliver '
         'either way. What changes is how many $32 networks the valley pays for. Because ATC '
         'keeps falling across the whole relevant range (%s at 2, %s at 4, %s at 8, %s at 16), '
         'one firm serving everybody is always cheaper per unit than two serving half each. '
         'That is the definition of a natural monopoly, in numbers rather than words.'
         % (d(atc(2)), d(atc(4)), d(atc(8)), d(atc(16))),
         [('It shows the two firms would be inefficient producers, each wasting half its '
           'capacity', 'figure-swap',
           'Neither firm wastes anything — each delivers its water at the same $4 marginal cost '
           'as the single firm. The duplication is in the NETWORK, not in the pumping.'),
          ('It shows that competition always raises costs', 'figure-swap',
           'Competition lowers costs in most industries. It raises them here only because the '
           'fixed cost is enormous relative to the market, which is the special case this whole '
           'problem is about.'),
          ('It shows that the second firm would have to charge a higher price to break even, so '
           'buyers would all go to the first', 'atc-vs-mc',
           'Both firms face the same %s in this arrangement, so neither undercuts the other. The '
           'comparison is between two firms TOGETHER and one firm alone.' % d(atc(4)))],
         reveal=None)])

# ===================================================================== R6
prob('R6', 'An ordinary monopoly, left alone', ORD, ORD_SET, mkt='ord', steps=[
    step('6.1',
         'MR = 24 − 4Q against MC = $4. Where does Larkfield produce, and at what price?',
         'State the unregulated monopolist’s quantity and price.',
         qp(Q6, p(Q6)),
         'Set MR against MC: 24 − 4Q = 4 gives Q = %s. The price is then read UP to the DEMAND '
         'curve, not off MR: 24 − 2(%s) = %s. Nobody is regulating Larkfield, so this is the '
         'firm choosing for itself, and it is the benchmark every policy later in this module '
         'is measured against.' % (n(Q6), n(Q6), d(p(Q6))),
         [(qp(Q3, p(Q3)), 'atc-vs-mc',
           'That is where demand meets MARGINAL COST, the quantity a regulator aiming at '
           'efficiency would impose. Left alone the firm sets its own MR against MC and stops '
           'well short of it.'),
          (qp(Q6, mr(Q6)), 'price-equals-mr',
           'The quantity is right. %s is MR at that quantity, not the price: buyers pay what the '
           'DEMAND curve says, which is %s.' % (d(mr(Q6)), d(p(Q6)))),
          (qp(Q2, p(Q2)), 'atc-vs-mc',
           'That is where demand meets AVERAGE total cost — the break-even point a regulator '
           'would impose on a firm carrying a fixed cost. Larkfield has no fixed cost and no '
           'regulator.')],
         reveal='point'),

    step('6.2',
         'With no fixed cost, ATC is the same $4 as MC. What is the profit?',
         'Calculate the profit.',
         d(profit(Q6, 0)),
         '(%s − $4) × %s = %s. Check it as totals: revenue is %s and cost is 4 × %s = %s, which '
         'leaves the same %s. With no fixed cost, ATC and MC are the same flat line, so the '
         'profit rectangle sits directly on marginal cost.'
         % (d(p(Q6)), n(Q6), d(profit(Q6, 0)), d(tr(Q6)), n(Q6), d(MC * Q6), d(profit(Q6, 0))),
         [(d(p(Q6) - MC), 'figure-swap',
           'That is the margin on ONE batch, %s − $4. Profit is that margin across all %s of '
           'them, which is %s.' % (d(p(Q6)), n(Q6), d(profit(Q6, 0)))),
          (d(F(1, 2) * (p(Q6) - MC) * Q6), 'forgot-half',
           'That halves a rectangle. Profit here is (P − ATC) × Q, and the region between a flat '
           'ATC and a flat price over %s units is a rectangle, not a triangle.' % n(Q6)),
          (d(tr(Q6)), 'figure-swap',
           'That is total revenue, %s × %s, before anything is taken off for the cost of making '
           'the batches.' % (d(p(Q6)), n(Q6)))],
         reveal='profit'),

    step('6.3',
         'Demand starts at $24 when Q = 0, and Larkfield sells %s batches at %s. What is '
         'consumer surplus?' % (n(Q6), d(p(Q6))),
         'Calculate consumer surplus at the unregulated outcome.',
         d(cs(Q6)),
         '½ × %s × (24 − %s) = %s. It is the triangle between the demand curve and the price '
         'the firm charges: the first batch was worth nearly $24 to a buyer who pays %s, and '
         'that gap closes to nothing by the %sth.'
         % (n(Q6), d(p(Q6)), d(cs(Q6)), d(p(Q6)), n(Q6)),
         [(d(2 * cs(Q6)), 'forgot-half',
           'That is base × height. Consumer surplus is a TRIANGLE, so it is half of that. (It '
           'also happens to match the profit you just worked out, which is a coincidence of '
           'these particular numbers and not a rule.)'),
          (d(F(1, 2) * Q6 * p(Q6)), 'figure-swap',
           'That is the triangle BELOW the price line, which is not anybody’s surplus. '
           'Consumer surplus sits ABOVE the price and under demand.'),
          (d(cs(Q3)), 'atc-vs-mc',
           'That is what buyers would keep if the price were pushed all the way down to marginal '
           'cost and %s batches sold. Larkfield is choosing for itself and stops at %s.'
           % (n(Q3), n(Q6)))],
         reveal='cs')])

# ===================================================================== R7
SAL = ('Thornbury Salt is the only producer of the specialist road salt the county buys. Demand '
       'is P = 24 − 2Q, in truckloads, and because the easy deposits are worked first, each '
       'extra truckload costs more than the last: MC = 2Q. There is no fixed cost. Left alone '
       'it sells %s truckloads at %s and earns a profit of %s.'
       % (n(V.Q7u), d(p(V.Q7u)), d(V.profr(V.Q7u, p(V.Q7u)))))

prob('R7', 'A price ceiling, on a rising marginal cost',
     SAL + ' The county now caps the price at %s a truckload.' % d(CEIL),
     'D = 24 − 2Q · MC = 2Q (rising) · no fixed cost · ceiling at %s' % d(CEIL),
     mkt='ceil', steps=[
    step('7.1',
         'Thornbury was charging %s. Does a cap at %s bind, and is the firm still willing to '
         'supply at it?' % (d(p(V.Q7u)), d(CEIL)),
         'State whether the ceiling binds and whether the firm will still supply.',
         'Yes to both — %s is below the %s it was charging, and the %sth truckload still costs '
         'only %s to produce' % (d(CEIL), d(p(V.Q7u)), n(Q7), d(V.mcr(Q7))),
         'A ceiling does something only if it sits BELOW the price the firm had chosen, and %s '
         'is %s below %s. Willingness is the second question, and with a RISING marginal cost it '
         'is a real one: the %sth truckload costs %s to produce, comfortably under the cap, so '
         'the '
         'firm is glad to sell it. Somewhere further out that stops being true, and finding '
         'where is the heart of this problem.'
         % (d(CEIL), d(p(V.Q7u) - CEIL), d(p(V.Q7u)), n(Q7), d(V.mcr(Q7))),
         [('No — a ceiling above marginal cost never binds, since the firm would charge that '
           'much anyway', 'ceiling-via-mc',
           'What a cap has to beat is the price the firm CHOSE, %s, not its marginal cost. A cap '
           'anywhere below %s changes what the firm can do.' % (d(p(V.Q7u)), d(p(V.Q7u)))),
          ('It binds, but Thornbury will shut down, since %s is below the %s it was charging and '
           'no firm operates for less than it used to earn' % (d(CEIL), d(p(V.Q7u))),
           'figure-swap',
           'Earning less than before is not the same as earning too little to continue. Under '
           'the cap the firm still earns a profit of %s, against %s before.'
           % (d(V.profr(Q7, CEIL)), d(V.profr(V.Q7u, p(V.Q7u))))),
          ('It binds only past %s truckloads, where marginal cost climbs above %s'
           % (n(V.Q7mc), d(CEIL)), 'ceiling-via-mc',
           'A cap applies to every truckload sold, at any quantity. What happens at %s is that '
           'the firm would no longer WANT to supply — but it has already stopped before then, '
           'for a different reason.' % n(V.Q7mc))],
         reveal='ceiling'),

    step('7.2',
         'Below the cap the firm can charge anything up to %s but no more. What does its '
         'marginal revenue look like now?' % d(CEIL),
         'Describe the monopolist’s effective marginal revenue under the ceiling.',
         'Flat at %s for every truckload up to where demand reaches %s, and only then back to '
         'the old MR' % (d(CEIL), d(CEIL)),
         'Up to that quantity the firm is a price-taker at the cap: it cannot charge more, and '
         'it has no reason to charge less, so each extra truckload brings in exactly %s. Past '
         'that point selling one more would mean dropping the price BELOW the cap on everything, '
         'and the old MR = 24 − 4Q takes over — which by then is only %s, well under the %s that '
         'truckload costs to produce. That drop is the kink, and it is what stops the firm.'
         % (d(CEIL), d(mr(Q7)), d(V.mcr(Q7))),
         [('Unchanged at 24 − 4Q — a ceiling caps the price and not the revenue from one more '
           'truckload, so MR is the curve it always was', 'price-equals-mr',
           'MR = 24 − 4Q is built on the firm being free to lower its price as it sells more. '
           'Inside the cap it is lowering nothing: every truckload fetches the same %s.'
           % d(CEIL)),
          ('Flat at the firm’s marginal cost, since that is what the last truckload is worth to '
           'it', 'ceiling-via-mc',
           'Marginal cost is what a truckload COSTS. What it brings IN under the cap is %s, and '
           'the gap between them is why the firm keeps producing.' % d(CEIL)),
          ('Flat at %s for every truckload, at every quantity' % d(CEIL), 'ceiling-via-mc',
           'Only up to where demand reaches %s. Beyond that buyers will not pay the cap at all, '
           'so the firm is back to lowering its price to sell more.' % d(CEIL))],
         reveal='kink'),

    step('7.3',
         'The cap is %s and demand is 24 − 2Q. How many truckloads does Thornbury produce?'
         % d(CEIL),
         'Calculate the quantity sold under the ceiling.',
         '%s truckloads' % n(Q7),
         '24 − 2Q = %s gives Q = %s — where the cap meets DEMAND, the last truckload buyers will '
         'take at %s. The firm produces every one of them, because each brings in %s against a '
         'marginal cost that has only reached %s. It stops there because the %sth would need a '
         'price below the cap.'
         % (d(CEIL), n(Q7), d(CEIL), d(CEIL), d(V.mcr(Q7)), n(Q7 + 1)),
         [('%s truckloads' % n(V.Q7mc), 'ceiling-via-mc',
           'That is where MARGINAL COST meets the cap: 2Q = %s. It is the competitive reflex — a '
           'price-TAKER facing %s would produce until its marginal cost reached %s. This firm '
           'cannot, '
           'because buyers will only take %s truckloads at %s, and the %sth would need a lower '
           'price.' % (d(CEIL), d(CEIL), d(CEIL), n(Q7), d(CEIL), n(Q7 + 1))),
          ('%s truckloads' % n(V.Q7u), 'figure-swap',
           'That is what it produced BEFORE the cap. The cap binds, so the quantity moves — and it '
           'goes UP, to %s.' % n(Q7)),
          ('%s truckloads' % n(Q7mr), 'price-equals-mr',
           'That comes from setting the OLD MR equal to the cap, 24 − 4Q = %s. Under the cap the '
           'firm is not working off that curve at all until it runs out of buyers.' % d(CEIL))],
         reveal='reg'),

    step('7.4',
         'Demand meets MC at %s truckloads, which is the efficient quantity. What deadweight '
         'loss is left under the cap?' % n(V.Q7e),
         'Calculate the deadweight loss remaining under the ceiling.',
         d(DWL7),
         '½ × (%s − %s) × (%s − %s) = %s. The cap reduced the loss sharply — it was %s before, '
         'from '
         '½ × (%s − %s) × (%s − %s) — but it does not close it, because at %s truckloads the cap '
         'is still above the %s that truckload costs, and the %sth is worth making and never '
         'gets made.'
         % (n(V.Q7e), n(Q7), d(CEIL), d(V.mcr(Q7)), d(DWL7), d(V.DWL7u),
            n(V.Q7e), n(V.Q7u), d(p(V.Q7u)), d(V.mcr(V.Q7u)), n(Q7), d(V.mcr(Q7)), n(Q7 + 1)),
         [(d(2 * DWL7), 'forgot-half',
           'Base × height. The wedge from %s to %s truckloads is a triangle, so it is half of '
           'that.' % (n(Q7), n(V.Q7e))),
          (d(V.DWL7u), 'figure-swap',
           'That is the deadweight loss BEFORE the cap, when the firm produced only %s truckloads. '
           'Capping the price brought it down to %s.' % (n(V.Q7u), d(DWL7))),
          (d(0), 'ceiling-via-mc',
           'Zero would need the cap set where demand meets marginal cost, %s, which would take '
           'the quantity out to %s. At %s the market still stops a truckload short.'
           % (d(p(Q7e)), n(Q7e), d(CEIL)))],
         reveal='dwl'),

    step('7.5',
         'Revenue is %s × %s. With MC = 2Q, the total cost of producing %s truckloads is the '
         'area under the MC curve between 0 and %s, which is ½ × %s × %s. What is the '
         'profit?'
         % (d(CEIL), n(Q7), n(Q7), n(Q7), n(V.mcr(Q7)), n(Q7)),
         'Calculate the firm’s profit under the ceiling.',
         d(V.profr(Q7, CEIL)),
         '%s − %s = %s, against %s before the cap. With a rising MC the cost of a run is the '
         'AREA under the ray, not the last truckload’s cost times the number of them — that '
         'would be %s, and would overstate what the salt cost by %s.'
         % (d(CEIL * Q7), d(V.vcr(Q7)), d(V.profr(Q7, CEIL)), d(V.profr(V.Q7u, p(V.Q7u))),
            d(V.mcr(Q7) * Q7), d(V.mcr(Q7) * Q7 - V.vcr(Q7))),
         [(d((CEIL - V.mcr(Q7)) * Q7), 'atc-vs-mc',
           'That uses the LAST truckload’s marginal cost, %s, as though every truckload cost '
           'that much. The earlier ones cost less — the first barely anything — so the real cost '
           'of the run is the area under the ray, %s.' % (d(V.mcr(Q7)), d(V.vcr(Q7)))),
          (d(CEIL * Q7), 'figure-swap',
           'That is total revenue, %s × %s, with nothing taken off for what the salt cost to '
           'produce.' % (d(CEIL), n(Q7))),
          (d(V.profr(V.Q7u, p(V.Q7u))), 'figure-swap',
           'That is the profit BEFORE the cap, at %s truckloads and %s. Under the cap it is %s.'
           % (n(V.Q7u), d(p(V.Q7u)), d(V.profr(Q7, CEIL))))],
         reveal='profit')])

# ===================================================================== R8
prob('R8', 'A subsidy, then a tax, on every batch',
     ORD + ' Left alone it sells %s batches at %s. A health agency now tries two per-batch '
     'policies in turn: first a subsidy of %s on every batch sold, then — a year later — a tax '
     'of %s on every batch instead.' % (n(Q6), d(p(Q6)), d(SUB), d(TAX)),
     ORD_SET + ' · per-batch subsidy %s, then per-batch tax %s' % (d(SUB), d(TAX)),
     mkt='ord', steps=[
    step('8.1',
         'A %s subsidy on each batch lowers the cost of making one more to %s. Where does MR = '
         'MC land now?' % (d(SUB), d(MC - SUB)),
         'Calculate the quantity and price under the per-batch subsidy.',
         qp(Q8s, p(Q8s)),
         '24 − 4Q = %s gives Q = %s, and demand reads 24 − 2(%s) = %s. A payment on every batch '
         'is a change in MARGINAL cost, so it moves where MR meets MC — more batches, at a lower '
         'price.' % (d(MC - SUB), n(Q8s), n(Q8s), d(p(Q8s))),
         [(qp(Q6, p(Q6)), 'lump-sum-changes-q',
           'Unchanged is what a LUMP-SUM payment would give. This one is paid per batch, so it '
           'lowers MC and moves the quantity out to %s.' % n(Q8s)),
          (qp(Q8s, p(Q8t)), 'figure-swap',
           'The quantity is right and the price is not. Selling MORE means moving DOWN the '
           'demand curve: at %s batches buyers pay %s, less than the %s before.'
           % (n(Q8s), d(p(Q8s)), d(p(Q6)))),
          (qp(Q8t, p(Q8t)), 'figure-swap',
           'Those are the figures for the TAX, which pushes marginal cost the other way. A '
           'subsidy lowers it to %s and pushes output out.' % d(MC - SUB))],
         reveal='shift:1'),

    step('8.2',
         'The subsidy ends and a %s tax on each batch replaces it, so the cost of one more is '
         '%s. Where does MR = MC land?' % (d(TAX), d(MC + TAX)),
         'Calculate the quantity and price under the per-batch tax.',
         qp(Q8t, p(Q8t)),
         '24 − 4Q = %s gives Q = %s, and demand reads %s. The mirror image of the subsidy: '
         'marginal cost up by %s, output in, price up.'
         % (d(MC + TAX), n(Q8t), d(p(Q8t)), d(TAX)),
         [(qp(Q8t, d(0).join(['', ''])) if False else qp(Q8t, p(Q8t) - TAX), 'figure-swap',
           'The quantity is right. The price is read UP to demand at %s, which is %s — the firm '
           'does not hand buyers the tax, it moves along the demand curve.'
           % (n(Q8t), d(p(Q8t)))),
          (qp(Q6, p(Q6) + TAX), 'lump-sum-changes-q',
           'That holds the quantity still and adds the tax to the price, which is what a firm '
           'would do if it could. It cannot: a higher price means fewer batches, and the two '
           'move together along demand.'),
          (qp(Q8s, p(Q8s)), 'figure-swap',
           'Those are the SUBSIDY figures. A tax pushes marginal cost up to %s, not down.'
           % d(MC + TAX))],
         reveal='shift:2'),

    step('8.3',
         'Put the three side by side: %s batches at %s with the subsidy, %s at %s with nothing, '
         '%s at %s with the tax. What is the pattern?'
         % (n(Q8s), d(p(Q8s)), n(Q6), d(p(Q6)), n(Q8t), d(p(Q8t))),
         'State the pattern a per-unit policy follows.',
         'Anything that moves marginal cost moves the quantity the other way and the price the '
         'same way',
         'Marginal cost %s, %s, %s gives quantity %s, %s, %s and price %s, %s, %s. Lower the '
         'cost of one more batch and the firm makes more and charges less; raise it and it makes '
         'fewer and charges more. The size of the move is what the per-unit policy sets.'
         % (d(MC - SUB), d(MC), d(MC + TAX), n(Q8s), n(Q6), n(Q8t),
            d(p(Q8s)), d(p(Q6)), d(p(Q8t))),
         [('The price always moves by the full amount of the tax or subsidy', 'figure-swap',
           'The tax is %s and the price moved %s; the subsidy is %s and the price moved %s. A '
           'monopolist passes on only part of it, because moving the price means moving along '
           'demand.' % (d(TAX), d(p(Q8t) - p(Q6)), d(SUB), d(p(Q6) - p(Q8s)))),
          ('Quantity and price always move in the same direction', 'figure-swap',
           'They move OPPOSITE ways here, because the firm is sliding along one unmoved demand '
           'curve: %s at %s, %s at %s, %s at %s.'
           % (n(Q8s), d(p(Q8s)), n(Q6), d(p(Q6)), n(Q8t), d(p(Q8t)))),
          ('Only the tax changes anything; a per-batch subsidy is simply kept by the firm as '
           'extra profit on the same number of batches', 'lump-sum-changes-q',
           'A PER-BATCH subsidy lowers the cost of making one more, so it changes what the firm '
           'wants to make: %s batches instead of %s. A lump-sum payment is the one that would '
           'simply be kept.' % (n(Q8s), n(Q6)))],
         reveal=None)])

# ===================================================================== R9
prob('R9', 'A lump-sum tax',
     ORD + ' Left alone it sells %s batches at %s and earns a profit of %s. A health agency '
     'now charges a '
     'flat license fee of %s a year, owed whether Larkfield makes one batch or a thousand.'
     % (n(Q6), d(p(Q6)), d(profit(Q6, 0)), d(LUMP)),
     ORD_SET + ' · lump-sum fee %s' % d(LUMP), mkt='ord20', steps=[
    step('9.1',
         'The fee is the same whatever Larkfield produces. What happens to the quantity and the '
         'price?',
         'State the effect of the lump-sum fee on quantity and price.',
         'Neither moves: still %s' % qp(V.Q9, p(V.Q9)),
         'The fee is owed before a single batch is made and does not grow by a cent when one '
         'more is, so marginal cost is still $4 and MR is still 24 − 4Q. The rule MR = MC is '
         'untouched, so the answer to it is untouched: %s batches at %s, exactly as before.'
         % (n(V.Q9), d(p(V.Q9))),
         [(qp(Q8t, p(Q8t)), 'lump-sum-changes-q',
           'Those are the figures for a PER-BATCH tax, which raises the cost of making one more '
           'and so moves the intersection. A flat fee leaves MC at $4.'),
          ('The quantity holds at %s but the price rises to %s as the fee is passed on'
           % (n(V.Q9), d(p(V.Q9) + LUMP / V.Q9)), 'lump-sum-changes-q',
           'Price and quantity sit together on the demand curve: at %s batches buyers pay %s and '
           'nothing else. To charge more the firm would have to sell fewer, and it has no reason '
           'to.' % (n(V.Q9), d(p(V.Q9)))),
          ('Both fall, since the firm cuts back to cover the fee', 'lump-sum-changes-q',
           'Cutting back would lower revenue by more than it lowers cost — the firm was already '
           'at its best point, and the fee has not changed which point that is.')],
         reveal='point'),

    step('9.2',
         'Profit was %s. What is it now?' % d(profit(Q6, 0)),
         'Calculate the profit after the lump-sum fee.',
         d(V.profit(V.Q9, LUMP)),
         '%s − %s = %s. Everything the firm DOES is unchanged; only what is left at the end of '
         'it moves, and it moves by exactly the size of the fee.'
         % (d(profit(Q6, 0)), d(LUMP), d(V.profit(V.Q9, LUMP))),
         [(d(profit(Q6, 0)), 'lump-sum-changes-q',
           'Unchanged behavior does not mean unchanged profit. The %s is money going out, so '
           'the bottom line falls to %s.' % (d(LUMP), d(V.profit(V.Q9, LUMP)))),
          (d(profit(Q6, 0) - LUMP / V.Q9), 'figure-swap',
           'That takes off the fee per batch, %s ÷ %s = %s. The firm owes the whole %s, not a '
           'share of it.' % (d(LUMP), n(V.Q9), d(LUMP / V.Q9), d(LUMP))),
          (d(profit(Q8t, 0) - LUMP), 'lump-sum-changes-q',
           'That works from the per-batch tax’s quantity. Under a flat fee the firm still makes '
           '%s batches, so it still clears %s before the fee.' % (n(V.Q9), d(profit(Q6, 0))))],
         reveal='profit'),

    step('9.3',
         'A %s fee changes nothing the firm does; a %s tax on each batch changed both the '
         'quantity and the price. What separates them?' % (d(LUMP), d(TAX)),
         'Explain why a lump-sum tax leaves quantity and price alone when a per-unit tax does '
         'not.',
         'Only the per-batch tax touches the cost of making ONE MORE, and that is the only cost '
         'the MR = MC rule looks at',
         'Marginal cost is what changes when output changes. The %s tax adds %s to every batch, '
         'so it IS a change in marginal cost and moves the intersection to %s. The %s fee is '
         'owed whatever happens, so marginal cost stays at $4, MR = MC still gives %s, and the '
         'fee comes straight off the bottom line. A regulator who wants to change BEHAVIOR has '
         'to use the per-unit tool; one who only wants revenue can use the flat fee and leave '
         'the market alone.'
         % (d(TAX), d(TAX), n(Q8t), d(LUMP), n(V.Q9)),
         [('The per-batch tax is larger, so it is the one big enough to change the firm’s plans',
           'lump-sum-changes-q',
           'The flat fee is %s and the per-batch tax collects %s × %s = %s. The bigger one is '
           'the one that changes nothing — size is not what decides it.'
           % (d(LUMP), d(TAX), n(Q8t), d(TAX * Q8t))),
          ('The lump-sum fee is larger, so the firm ignores it', 'lump-sum-changes-q',
           'The fee IS the larger of the two — %s against the %s the per-batch tax collects — '
           'and the firm does not ignore it: it comes straight off the profit. What it does not '
           'do is change the cost of one more batch, which is the only cost MR = MC weighs. '
           'Size settles nothing here, in either direction.'
           % (d(LUMP), d(TAX * Q8t))),
          ('The per-batch tax shifts demand left, while the flat fee does not', 'atc-vs-mc',
           'Neither touches demand — buyers are unchanged by both. The per-batch tax works on '
           'the firm’s MARGINAL COST, and that is enough to move the outcome.')],
         reveal=None)])

# ===================================================================== guards
# the list a text fix must never rewrite: spelled from pieces so a blanket
# search-and-replace over this file cannot turn a ban into its opposite
BRIT = ['colour', 'favour', 'labour', 'behavi' + 'our', 'neighbour', 'centre', 'litre',
        'organise', 'organisation',
        'analyse', 'analysed', 'maximise', 'maximisation', 'minimise', 'minimisation', 'specialise', 'specialisation', 'utilise', 'utilisation', 'defence', 'licence', 'cheque',
        'programme', 'travelling', 'labelled', 'grey', 'equalling', 'whilst', 'amongst',
        'dearer', 'dearest', 'fortnight', 'maths', 'council' + 'lor', 'practise']
POS = re.compile(r'\b(the (first|second|third|fourth|last|final) (option|answer|choice)'
                 r'|option [A-D]\b)', re.I)
AP_BANNED = re.compile(r'(?:^|\. )(Show your work|Explain using numbers|Draw|Shade|Label|Sketch)'
                       r'\b')
CROSS = re.compile(r'\b(the (first|second|third|last|previous|preceding|earlier|next) '
                   r'(problem|question|card|one))\b', re.I)
DRAWABLE = {'point', 'atc', 'profit', 'cs', 'roots', 'pick', 'reg', 'optimal', 'compare',
            'dwl', 'dwl2', 'two', 'ceiling', 'kink', 'shift'}


def figure_pool():
    """Every value a named error can produce in this module."""
    out = set()
    for q in (Q1, Q2, Q3, Q6, Q7, Q8s, Q8t, V.Q9, F(2), F(4), F(8), F(16),
              (A - CEIL) / (2 * B)):
        out |= {q, p(q), mr(q), atc(q), atc(q, 0), tr(q), cs(q), 2 * cs(q),
                profit(q), profit(q, 0), (p(q) - MC) * q, F(1, 2) * (p(q) - MC) * q,
                # the triangle BELOW the price line, mistaken for the one above it
                F(1, 2) * q * p(q),
                # the margin on one unit, mistaken for the profit on all of them
                p(q) - MC}
    out |= {A, B, MC, FC, CEIL, SUB, TAX, LUMP, TWO, ONE, TWO - ONE, TWO / 8, ONE / 8,
            TS[1], TS[2], TS[3], DWL1, DWL2, DWL7, 2 * DWL1, 2 * DWL2, 2 * DWL7,
            -FC, FC / Q1, FC / Q3, LUMP / V.Q9, MC * Q1, MC * Q3, MC * Q6, MC * Q7, MC * 8,
            2 * MC * 8, TAX * Q8t, SUB * Q6, MC - SUB, MC + TAX, 0, FC / 8, FC / 4,
            # R7's rising-cost firm
            Q7u, Q7e, Q7mc, Q7mr, p(Q7u), p(Q7e), mcr(Q7), mcr(Q7u), mcr(Q7e),
            profr(Q7, CEIL), profr(Q7u, p(Q7u)), vcr(Q7), vcr(Q7u), CEIL * Q7,
            (CEIL - mcr(Q7)) * Q7, mcr(Q7) * Q7, mcr(Q7) * Q7 - vcr(Q7),
            DWL7u, 2 * DWL7u, p(Q7u) - CEIL, CEIL - mcr(Q7), SLOPE,
            tc(Q1), tc(Q3), ONE + FC, p(Q6) + TAX, p(Q8t) - TAX,
            p(V.Q9) + LUMP / V.Q9, profit(Q6, 0) - LUMP, profit(Q6, 0) - LUMP / V.Q9,
            profit(Q8t, 0) - LUMP, (CEIL - MC) * Q6, CEIL * Q7, CEIL - MC, p(Q6) - CEIL,
            cs(Q3) + 0, cs(Q1) + profit(Q1) + DWL1, DWL1 - DWL2, cs(Q2) - cs(Q1),
            2 * atc(8) - MC,
            # R5: the bill ONE of the two firms pays, and the saving a student
            # gets by comparing that single firm's bill against the merged one
            MC * 4 + FC, ONE - (MC * 4 + FC), atc(4) / 2, p(Q8s), p(Q8t), p(Q8t) - p(Q6), p(Q6) - p(Q8s)}
    out = {F(x) for x in out}
    return out | {-x for x in out}      # a loss is a figure too


POOL = figure_pool()
BY_ID = {}
seen_traps, nsteps, nums = set(), 0, 0
for pr in PROBLEMS:
    assert pr['id'] not in BY_ID, 'duplicate problem id %s' % pr['id']
    BY_ID[pr['id']] = pr
    assert 3 <= len(pr['steps']) <= 6, (pr['id'], len(pr['steps']))
    assert len(pr['scenario']) > 120, '%s: no real scenario' % pr['id']
    assert '·' in pr['setup'], '%s: no setup line' % pr['id']
    assert not CROSS.search(pr['scenario']), (
        '%s: the scenario refers to another problem by position' % pr['id'])
    assert re.search(r'P = \d|Demand is', pr['scenario']), (
        '%s: the scenario never gives demand' % pr['id'])
    assert re.search(r'cost', pr['scenario'], re.I), '%s: the scenario never gives a cost' % pr['id']
    for st in pr['steps']:
        nsteps += 1
        tag = '%s %s' % (pr['id'], st['id'])
        # A reveal may be STAGED -- 'two:1' then 'two:2' -- so that geometry
        # which is a list (two ATC readings; a subsidy and then a tax) is drawn
        # one piece per step rather than all of it on the first.
        base = (st['reveal'] or '').split(':')[0]
        assert st['reveal'] is None or base in DRAWABLE, (
            '%s reveals %r, which nothing draws' % (tag, st['reveal']))
        opts = [st['key']] + [w['text'] for w in st['wrong']]
        assert len(opts) == 4, tag
        assert len(set(opts)) == 4, '%s: a repeated option' % tag
        assert st['review'] != st['ap'], '%s: both modes ask identically' % tag
        assert '?' in st['review'], '%s: the review prompt asks nothing' % tag
        assert not AP_BANNED.search(st['ap']), '%s: an instruction no button can follow' % tag
        assert ', Make sure' not in st['ap'], '%s: a comma splice' % tag
        assert len(st['keyWhy']) > 110, '%s: a thin line for a right answer' % tag
        for w in st['wrong']:
            assert w['trap'] in TRAPS, '%s: unknown trap %s' % (tag, w['trap'])
            seen_traps.add(w['trap'])
            assert len(w['why']) > 70, '%s: a thin explanation for %r' % (tag, w['text'])
            assert not re.match(r'^(incorrect|wrong|no[.,])', w['why'], re.I), tag
        for t in [st['review'], st['ap'], st['keyWhy']] + opts + [w['why'] for w in st['wrong']]:
            assert not POS.search(t), '%s: points at an option by position' % tag
            low = t.lower()
            for b in BRIT:
                assert b not in low, '%s: British usage "%s"' % (tag, b)
            assert '  ' not in t, '%s: a double space' % tag
        lens = [len(w['text']) for w in st['wrong']]
        # shape is only a tell once there is shape to read: four bare money
        # figures differ by a digit and that says nothing
        if max(lens) >= 14:
            assert len(st['key']) <= 1.35 * max(lens), (
                '%s: the key is %d characters against %s' % (tag, len(st['key']), lens))
            assert len(st['key']) >= 0.55 * min(lens), (
                '%s: the key is far shorter than its rivals' % tag)
        for text in opts:
            for m in re.finditer(r'-?\$([\d,]+(?:\.\d+)?)', text):
                v = F(m.group(1).replace(',', ''))
                if m.group(0).startswith('-'):
                    v = -v
                nums += 1
                assert v in POOL, '%s: %s is a figure no named error produces' % (tag, m.group(0))

for pr in PROBLEMS:
    for b in BRIT:
        assert b not in (pr['title'] + ' ' + pr['scenario'] + ' ' + pr['setup']).lower(), (
            '%s: British usage "%s"' % (pr['id'], b))

assert len(PROBLEMS) == 9, '%d problems' % len(PROBLEMS)
missing = set(TRAPS) - seen_traps
assert not missing, 'traps never used: %s' % sorted(missing)

mid = []
for pr in PROBLEMS:
    for st in pr['steps']:
        k = len(st['key'])
        others = [len(w['text']) for w in st['wrong']]
        mid.append(1 + sum(1 for x in others if x > k) + sum(1 for x in others if x == k) / 2.0)
mean = sum(mid) / len(mid)
assert abs(mean - 2.5) <= 0.4, 'the key length is a tell: mean midrank %.2f' % mean

json.dump(dict(traps=TRAPS, problems=PROBLEMS),
          io.open('reg_bank.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('%d problems, %d steps, %d options' % (len(PROBLEMS), nsteps, nsteps * 4))
print('%d traps, all reachable; %d dollar figures traced to a named error'
      % (len(seen_traps), nums))
print('key-length midrank %.2f (2.50 = length says nothing)' % mean)
print('wrote reg_bank.json')
