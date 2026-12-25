# -*- coding: utf-8 -*-
"""The twelve cards of Unit 4 Module 9, payoff matrices.

Every matrix, every dominant strategy and every equilibrium comes from
verify_pay.py, which finds them by exhaustive search. Nothing in this file
states a game-theory result of its own: where a card names a cell or a figure,
it reads it off the solved game, so a card and its panel cannot disagree.

The guards at the bottom refuse to emit a bank that mentions anything the
course description excludes, that repeats an option, that points at an option
by position, or whose key can be picked out by its length.
"""
from __future__ import print_function
import io, json, re
import verify_pay as V
from verify_pay import G, ROW, COL, FIVE, five_dominant, five_minimum, RAIL_RISE

# ----------------------------------------------------------------- helpers
def d(x):
    x = int(x)
    return '-$%s' % '{:,}'.format(-x) if x < 0 else '$%s' % '{:,}'.format(x)

def yrs(x):
    return '%d years' % x

def pair(g, i, j, fmt=d):
    return '%s and %s' % (fmt(g.pay(i, j, ROW)), fmt(g.pay(i, j, COL)))

def cell(g, i, j):
    return '(%s, %s)' % (g.rows[i], g.cols[j])

def nash_cells(g):
    return g.nash()

CARDS = []

def card(cid, area, biz, intro, prompt, key, keyWhy, wrong, panel):
    CARDS.append(dict(id=cid, area=area, biz=biz, intro=intro, prompt=prompt,
                      key=key, keyWhy=keyWhy, panel=panel,
                      wrong=[dict(text=t, trap=tr, why=w) for t, tr, w in wrong]))

def grid(g, title, reveal_nash=True, reveal_dom=True, fmt='money'):
    """A game, as the panel will draw it. The equilibrium and the dominant
    strategies travel with it but are marked only after the answer.

    `showNash` and `showDom` are the difference between a game that HAS no
    equilibrium and a card that is not about equilibria. Without them an empty
    list would mean both, and the reading card would tell a student its game
    has no equilibrium when it has one."""
    return dict(title=title, rows=g.rows, cols=g.cols, fmt=fmt,
                minimize=g.minimize,
                cells=[[[g.pay(i, j, ROW), g.pay(i, j, COL)] for j in range(2)]
                       for i in range(2)],
                showNash=bool(reveal_nash), showDom=bool(reveal_dom),
                nash=[[i, j] for i, j in nash_cells(g)] if reveal_nash else [],
                domRow=g.dominant(ROW) if reveal_dom else None,
                domCol=g.dominant(COL) if reveal_dom else None,
                single=False)

def single_grid(title, rows, cols, values, note, dom=None):
    """One player's payoffs only, for the question that asks about one player."""
    return dict(title=title, rows=rows, cols=cols, fmt='money', minimize=False,
                cells=[[[values[(r, c)], None] for c in cols] for r in rows],
                showNash=False, showDom=dom is not None,
                nash=[], domRow=dom, domCol=None, single=True, note=note)

TRAPS = {
    'cell-misread':       'Read the wrong player\u2019s payoff, or read the wrong cell',
    'minimize-flip':      'Treated a bigger number as better where the aim is to minimize',
    'joint-best-is-nash': 'Called the jointly better outcome the equilibrium',
    'no-dominant-no-nash': 'Took \u201cno dominant strategy\u201d to mean \u201cno equilibrium\u201d',
    'one-of-two':         'Stopped at one equilibrium where the game has two',
    'merger-sum':         'Added up cells, or reused the competitive answer, for a merged firm',
    'tie-is-dominance':   'Took an exact tie for strict dominance',
    'one-column-only':    'Tested one of the rival\u2019s moves instead of every one',
    'nash-must-exist':    'Assumed every game must have an equilibrium',
    'stale-after-change': 'Did not look for a NEW dominant strategy after a payoff changed',
}

CONVENTION = ('Every cell holds two payoffs: the row player\u2019s first, the column '
              'player\u2019s second. The row player picks a row, the column player picks '
              'a column, and the cell where those two choices meet is what each of '
              'them gets.')

# ===================================================================== C1
g = G['read']
card('P1', 'Reading a matrix', 'Castle Foods and Dunmore Dairy',
     'Castle Foods picks a row and Dunmore Dairy picks a column, each choosing a high or a low '
     'price without knowing what the other will do. The cell where their two choices meet holds '
     'both profits in millions of dollars, Castle\u2019s first and Dunmore\u2019s second.',
     'Castle prices low and Dunmore prices high. What is DUNMORE\u2019S profit?',
     d(g.pay(1, 0, COL)),
     'Castle\u2019s choice picks the row, so look along the Low price row. Dunmore\u2019s choice picks '
     'the column, so stop at the High price column. That cell reads %s, and the second number '
     'is always the column player\u2019s, so Dunmore takes %s while Castle takes %s. Reading a cell '
     'is two steps: find the cell from the two choices, then take the number belonging to the '
     'player you were asked about.'
     % ('%s, %s' % (d(g.pay(1, 0, ROW)), d(g.pay(1, 0, COL))),
        d(g.pay(1, 0, COL)), d(g.pay(1, 0, ROW))),
     [(d(g.pay(1, 0, ROW)), 'cell-misread',
       'That is the right cell and the wrong firm. %s is the FIRST number there, which belongs '
       'to the row player, Castle. Dunmore\u2019s is the second, %s.'
       % (d(g.pay(1, 0, ROW)), d(g.pay(1, 0, COL)))),
      (d(g.pay(0, 1, COL)), 'cell-misread',
       'That is the cell where Castle prices HIGH and Dunmore prices low \u2014 the row and the '
       'column have been swapped. Castle picks the row, so Castle pricing low sends you to the '
       'second row.'),
      (d(g.pay(0, 1, ROW)), 'cell-misread',
       'That number is in the wrong cell and belongs to the wrong firm: it is Castle\u2019s payoff '
       'from the row and column swapped round. Dunmore\u2019s profit in the cell asked about is %s.'
       % d(g.pay(1, 0, COL)))],
     dict(show=[grid(g, 'Castle Foods (rows) against Dunmore Dairy (columns)',
                     reveal_nash=False, reveal_dom=False)]))

# ===================================================================== C2
g = G['jail']
dr, dc = g.dominant(ROW), g.dominant(COL)
ns = nash_cells(g)[0]
card('P2', 'Dominant strategies', 'Two suspects, questioned apart',
     'Two suspects are questioned in separate rooms, and each can stay silent or confess. The '
     'cells hold the years each of them would serve, the row suspect\u2019s first. Everything else '
     'in this module is money, where more is better. This one is not: each suspect wants to '
     'MINIMIZE the years, so here a SMALLER number is the better outcome.',
     'Which strategy is dominant, and where does this game settle?',
     'Confessing is dominant for both of them; it settles at %s, %s each'
     % (cell(g, *ns), yrs(15)),
     'Take it a column at a time, remembering that fewer years is better. If the other stays '
     'silent, confessing gives %s against %s. If the other confesses, confessing gives %s '
     'against %s. Confessing wins in both columns, so it is dominant for each of them, and the '
     'game lands where both confess: %s each. Both staying silent would give them %s each, which '
     'is better for the pair \u2014 but it is not where the game settles, because from there either '
     'one of them can cut their own sentence by confessing.'
     % (yrs(2), yrs(5), yrs(15), yrs(20), yrs(15), yrs(5)),
     [('Staying silent is dominant for both; it settles at %s, %s each'
       % (cell(g, 0, 0), yrs(5)), 'joint-best-is-nash',
       'That is the outcome they would both prefer, and it is not where the game settles. From '
       'there either suspect cuts their own sentence from %s to %s by confessing, so neither '
       'can be relied on to stay silent.' % (yrs(5), yrs(2))),
      ('Staying silent is dominant, since the largest numbers in the table sit in the Stay '
       'silent row and the Stay silent column', 'minimize-flip',
       'The largest number in this table is the WORST outcome: %s in jail. Where the aim is to '
       'minimize, the dominant strategy is the one with the smaller number in every column, and '
       'that is confessing.' % yrs(20)),
      ('Confessing is dominant only if the other suspect confesses; otherwise silence is better',
       'one-column-only',
       'Check the other column too. If the other suspect stays silent, confessing gives %s '
       'against %s \u2014 still better. It wins in BOTH columns, which is what makes it dominant.'
       % (yrs(2), yrs(5)))],
     dict(show=[grid(g, 'Years in jail \u2014 fewer is better')]))

# ===================================================================== C3
g = G['duo']
ns = nash_cells(g)[0]
card('P3', 'Dominant strategies', 'Harrow and Kelso',
     'Harrow and Kelso supply the same bulk chemical and each picks a low or a high output '
     'without knowing the other\u2019s choice. The cells hold each firm\u2019s profit, Harrow\u2019s first. '
     'These are the same four payoffs as the duopoly matrix in the oligopoly module: the '
     'equilibrium of a quantity-setting duopoly and the equilibrium of a payoff matrix are the '
     'same idea seen two ways.',
     'Which strategy is dominant, and where does this game settle?',
     'High output is dominant for both; it settles at %s, %s each' % (cell(g, *ns), d(32)),
     'A column at a time. If the other firm goes low, high output pays %s against %s. If the '
     'other goes high, high output pays %s against %s. High wins in both columns for each firm, '
     'so it is dominant, and the game lands on %s each. The pair would do better at %s each, but '
     'nothing holds them there: from that cell either firm raises its own profit to %s by going '
     'high.' % (d(40), d(36), d(32), d(30), d(32), d(36), d(40)),
     [('%s, %s each \u2014 the pair do better there, so that is where it settles' % (cell(g, 0, 0), d(36)),
       'joint-best-is-nash',
       'Better for the pair is a different question from where the game settles. From that cell '
       'either firm can raise its OWN profit from %s to %s by going high, so neither stays.'
       % (d(36), d(40))),
      ('Neither firm has a dominant strategy here, so the game has no equilibrium',
       'no-dominant-no-nash',
       'Both halves are wrong, and they are separate claims. High output does win in both '
       'columns, so it is dominant. And even where no dominant strategy exists a game can still '
       'have an equilibrium \u2014 the two ideas are not the same thing.'),
      ('Low output is dominant for both; it settles at %s, %s each' % (cell(g, 0, 0), d(36)),
       'one-column-only',
       'Low wins no column at all. Against a low rival, high pays %s against %s; against a high '
       'rival, high pays %s against %s. Comparing the two rows WITHIN each column is the whole '
       'test.' % (d(40), d(36), d(32), d(30)))],
     dict(show=[grid(g, 'Profit, the same four payoffs as the oligopoly module')]))

# ===================================================================== C4
g = G['air']
ns = nash_cells(g)[0]
best, tot = g.best_joint()
bi, bj = best[0]
one_firm = sum(g.pay(i, j, ROW) for i in range(2) for j in range(2))
card('P4', 'The group against the equilibrium', 'Two airlines on one route',
     'Two airlines fly the same route and each sets a high or a low fare, neither knowing what '
     'the other will do. A high fare earns more from every passenger carried; a low one takes '
     'passengers from the other airline. The cells hold each airline\u2019s profit in millions, the '
     'row airline\u2019s first.',
     'Where does this game settle, and which cell would the two of them pick if they merged into '
     'a single airline maximizing their combined profit?',
     'It settles at %s, %s each; merged, they would pick %s, worth %s between them'
     % (cell(g, *ns), d(6), cell(g, bi, bj), d(tot)),
     'Low fares are dominant for each airline on its own: %s against %s if the rival goes high, '
     '%s against %s if it goes low. So competing they land on %s each. A merged airline faces a '
     'different question \u2014 not what is best for one of them, but which single cell gives the '
     'largest COMBINED profit. Add each cell up: %s at %s, %s at %s either way round, and %s at '
     'only %s. The merged firm picks %s, worth %s. Competition drives them to the cell the pair '
     'likes least.'
     % (d(14), d(10), d(6), d(2), d(6), cell(g, 0, 0), d(20), cell(g, 0, 1), d(16),
        cell(g, 1, 1), d(12), cell(g, bi, bj), d(tot)),
     [('It settles at %s, %s each; merged, they would pick %s as well, worth %s between them'
       % (cell(g, *ns), d(6), cell(g, *ns), d(12)), 'merger-sum',
       'The competitive answer is right and it does not carry over. A merged airline is not '
       'choosing a best reply to anybody \u2014 it picks the cell with the largest combined total, '
       'and %s is worth only %s against %s at %s.'
       % (cell(g, *ns), d(12), cell(g, bi, bj), d(tot))),
      ('It settles at %s, %s each; merged, they would earn %s, every payoff in the row airline\u2019s '
       'four cells added up' % (cell(g, *ns), d(6), d(one_firm)), 'merger-sum',
       'A merged airline does not collect every cell of the table. It picks ONE cell \u2014 one fare '
       'for each route \u2014 and earns what that cell holds. The best of them is %s at %s.'
       % (cell(g, bi, bj), d(tot))),
      ('It settles at %s, %s each, which is also the cell a merged airline would pick'
       % (cell(g, 0, 0), d(10)), 'joint-best-is-nash',
       'The merged half is right and the competitive half is not. %s is where the two of them '
       'would be best off together, but low fares are dominant, so competing airlines end at %s '
       'instead.' % (cell(g, bi, bj), cell(g, *ns)))],
     dict(show=[grid(g, 'Profit in millions')]))

# ===================================================================== C5
HI = {('High', c): FIVE[('High', c)] for c in ('col-High', 'col-Low')}
LO = {('Low', c): FIVE[('Low', c)] for c in ('col-High', 'col-Low')}
MIN = five_minimum()
gap_big = max(FIVE[('Low', c)] - FIVE[('High', c)] for c in ('col-High', 'col-Low'))
gap_small = min(FIVE[('Low', c)] - FIVE[('High', c)] for c in ('col-High', 'col-Low'))
five_rows, five_cols = ['High', 'Low'], ['Rival high', 'Rival low']
five_vals = {('High', 'Rival high'): FIVE[('High', 'col-High')],
             ('High', 'Rival low'): FIVE[('High', 'col-Low')],
             ('Low', 'Rival high'): FIVE[('Low', 'col-High')],
             ('Low', 'Rival low'): FIVE[('Low', 'col-Low')]}
raised = {k: (v + MIN if k[0] == 'High' else v) for k, v in five_vals.items()}
card('P5', 'Dominant strategies', 'Marbury Press',
     'Marbury Press chooses High or Low, and its rival chooses too. Only Marbury\u2019s own payoffs '
     'decide whether Marbury has a dominant strategy, so only those are shown: %s against a high '
     'rival and %s against a low one if it goes High, %s and %s if it goes Low. As the table '
     'stands Low is dominant for Marbury, winning in both columns.'
     % (d(9), d(3), d(14), d(5)),
     'Marbury\u2019s payoffs from High are about to rise by the same amount in BOTH columns. What is '
     'the smallest whole number of dollars that rise has to be before High becomes Marbury\u2019s '
     'dominant strategy?',
     d(MIN),
     'High has to beat Low in BOTH columns, so look at both gaps: %s behind against a high rival '
     '(%s against %s) and %s behind against a low one (%s against %s). The larger gap is what '
     'binds. A rise of %s only draws High level against a high rival, %s against %s, and level is '
     'not ahead \u2014 dominance has to be strict. %s clears it: High becomes %s and %s against Low\u2019s '
     '%s and %s, ahead in both.'
     % (d(gap_big), d(9), d(14), d(gap_small), d(3), d(5), d(gap_big), d(14), d(14),
        d(MIN), d(9 + MIN), d(3 + MIN), d(14), d(5)),
     [(d(gap_big), 'tie-is-dominance',
       'Against a high rival that is an exact tie, %s against %s. A tie is not dominance: a '
       'dominant strategy has to be strictly better in every column, so one more dollar is '
       'needed.' % (d(14), d(14))),
      (d(gap_small), 'one-column-only',
       'That clears the smaller gap and leaves the bigger one untouched: High would be %s '
       'against Low\u2019s %s in the other column, so Low still wins there. The binding gap is the '
       'larger of the two.' % (d(9 + gap_small), d(14))),
      (d(gap_small + 1), 'one-column-only',
       'That clears the smaller gap with a dollar to spare, but the test is both columns at '
       'once. Against a high rival High would still be %s against %s.'
       % (d(9 + gap_small + 1), d(14)))],
     dict(show=[single_grid('Marbury\u2019s own payoffs', five_rows, five_cols, five_vals,
                            'Only Marbury\u2019s payoffs are shown. The rival\u2019s do not bear on '
                            'whether MARBURY has a dominant strategy.')],
          after=[single_grid('With High raised by %s' % d(MIN), five_rows, five_cols, raised,
                             'High now beats Low in both columns, so High is dominant.',
                             dom=0)]))

# ===================================================================== C6
g = G['one']
ns = nash_cells(g)[0]
card('P6', 'Dominant strategies', 'Northgate and Pellow',
     'Northgate picks a row, Up or Down. Pellow picks a column, Left or Right, neither knowing '
     'what the other has chosen. The cells hold each firm\u2019s payoff, Northgate\u2019s first. Only '
     'one of the two firms has a strategy that wins whatever the other does, which is what makes '
     'this game worth working through a step at a time.',
     'Which firm has a dominant strategy, and where does this game settle?',
     'Northgate does, Up; Pellow has none. It settles at %s, %s' % (cell(g, *ns), pair(g, *ns)),
     'Northgate first: Up pays %s against Down\u2019s %s if Pellow goes Left, and %s against %s if '
     'Pellow goes Right. Up wins both columns, so it is dominant. Pellow has no such strategy: '
     'Left pays %s against Right\u2019s %s when Northgate plays Up, but only %s against %s when '
     'Northgate plays Down, so Pellow\u2019s best move depends on Northgate\u2019s. That is not a dead '
     'end. Northgate will play Up because it is dominant, and Pellow\u2019s best reply to Up is '
     'Left, so the game settles at %s.'
     % (d(6), d(3), d(4), d(2), d(3), d(2), d(1), d(4), cell(g, *ns)),
     [('Both do: Up for Northgate and Left for Pellow', 'one-column-only',
       'Left is what Pellow ends up playing, and that is a different claim. Pellow compares its '
       'two columns inside each row, and Left wins only one of them: it pays %s against Right\u2019s '
       '%s when Northgate plays Up, but only %s against %s when Northgate plays Down. Being the '
       'best reply to what the other firm actually does is not dominance.'
       % (d(3), d(2), d(1), d(4))),
      ('Northgate does, Up; Pellow has none, so this game has no equilibrium',
       'no-dominant-no-nash',
       'A player without a dominant strategy still has a best reply to whatever the other does. '
       'Northgate plays Up, Pellow\u2019s best reply to Up is Left, and %s is an equilibrium: '
       'neither one gains by moving alone.' % cell(g, *ns)),
      ('Northgate does, Up; it settles at %s, %s' % (cell(g, 0, 1), pair(g, 0, 1)),
       'one-column-only',
       'Pellow\u2019s %s in that other cell is its largest payoff anywhere in the table, but Pellow '
       'only gets it if Northgate plays Down, and Northgate will not. Against Up, Pellow takes '
       '%s by playing Left and %s by playing Right.' % (d(4), d(3), d(2)))],
     dict(show=[grid(g, 'Northgate (rows) against Pellow (columns)')]))

# ===================================================================== C7
g = G['chain']
ns = sorted(nash_cells(g))
card('P7', 'Finding the equilibria', 'Two chains choosing a town',
     'Two retail chains each decide whether to open in Albany or in Binghamton, and each picks '
     'without knowing the other\u2019s choice. The cells hold each chain\u2019s payoff, the row chain\u2019s '
     'first. Neither of them has a strategy that wins whatever the other does.',
     'Which cells are the equilibria of this game?',
     'Two of them: %s at %s, and %s at %s'
     % (cell(g, *ns[0]), pair(g, *ns[0]), cell(g, *ns[1]), pair(g, *ns[1])),
     'Test each cell by asking whether either chain would move on its own. At %s the row chain '
     'takes %s and would get only %s by switching, and the column chain takes %s and would get '
     'only %s by switching \u2014 so neither moves, and that is an equilibrium. The same test passes '
     'at %s. It fails at the two cells where both chains pick the same town. Having no dominant '
     'strategy did not leave this game without an equilibrium; it left it with two, and which '
     'one they reach is not something the table can tell you.'
     % (cell(g, *ns[0]), d(g.pay(*ns[0], who=ROW)), d(g.pay(1 - ns[0][0], ns[0][1], ROW)),
        d(g.pay(*ns[0], who=COL)), d(g.pay(ns[0][0], 1 - ns[0][1], COL)), cell(g, *ns[1])),
     [('None \u2014 neither chain has a dominant strategy, so there is nothing to settle on',
       'no-dominant-no-nash',
       'Those are two different tests. A dominant strategy wins whatever the other does; an '
       'equilibrium only needs each chain to be content GIVEN what the other has chosen. This '
       'game has no dominant strategy and two equilibria.'),
      ('One: %s at %s, which is the best cell in the table for each of them'
       % (cell(g, *ns[1]), pair(g, *ns[1])), 'one-of-two',
       'That one does pass the test, and it is the best cell in the table for both chains. It is '
       'not the only cell that passes: %s does too, and a game can have more than one '
       'equilibrium.' % cell(g, *ns[0])),
      ('Two, but they are %s and %s \u2014 the cells where the chains pick the same town'
       % (cell(g, 0, 0), cell(g, 1, 1)), 'one-column-only',
       'Neither survives. From %s the row chain moves to Binghamton and takes %s instead of %s; '
       'from %s it moves to Albany and takes %s instead of %s.'
       % (cell(g, 0, 0), d(5), d(2), cell(g, 1, 1), d(4), d(3)))],
     dict(show=[grid(g, 'Each chain\u2019s payoff, the row chain\u2019s first')]))

# ===================================================================== C8
g = G['none']
assert not nash_cells(g)
card('P8', 'Finding the equilibria', 'Redfern and Shaw',
     'Redfern picks a row and Shaw picks a column, each without knowing the other\u2019s choice. '
     'The cells hold each firm\u2019s payoff, Redfern\u2019s first. Neither firm has a strategy that '
     'wins whatever the other does, so an equilibrium here \u2014 if there is one \u2014 has to be found '
     'by testing the cells one at a time.',
     'Which cell is the equilibrium of this game?',
     'There is none \u2014 from every cell, one of the two would move',
     'Walk all four. At %s Shaw moves to Right, %s against %s. At %s Redfern moves to Down, %s '
     'against %s. At %s Shaw moves to Left, %s against %s. At %s Redfern moves to Up, %s against '
     '%s. No cell survives, so no cell is an equilibrium. That is a real answer rather than a '
     'failure to find one: nothing guarantees a game has an equilibrium, and this one does not.'
     % (cell(g, 0, 0), d(3), d(1), cell(g, 0, 1), d(3), d(1),
        cell(g, 1, 1), d(3), d(1), cell(g, 1, 0), d(4), d(2)),
     [('%s at %s, where Redfern does best' % (cell(g, 0, 0), pair(g, 0, 0)), 'one-column-only',
       'Redfern is content there, and the test needs BOTH of them to be. Shaw takes %s and would '
       'take %s by moving to Right, so Shaw moves and the cell comes apart.' % (d(1), d(3))),
      ('%s at %s, the steadiest-looking cell in the table' % (cell(g, 1, 1), pair(g, 1, 1)),
       'one-column-only',
       'How a cell looks is not the test. Shaw takes %s there and would take %s by moving to '
       'Left, so Shaw moves.' % (d(1), d(3))),
      ('A game this small must have one, so it is %s at %s' % (cell(g, 1, 0), pair(g, 1, 0)),
       'nash-must-exist',
       'Nothing says a game must have one. That cell fails like the rest: Redfern takes %s and '
       'would take %s by moving to Up.' % (d(2), d(4)))],
     dict(show=[grid(g, 'Redfern (rows) against Shaw (columns)')]))

# ===================================================================== C9
g0, g1 = G['rail0'], G['rail1']
n0 = sorted(nash_cells(g0))
n1 = nash_cells(g1)[0]
card('P9', 'When a payoff changes', 'Two freight firms',
     'Two freight firms each choose Rail or Truck. The cells hold each firm\u2019s payoff, the row '
     'firm\u2019s first. In the table marked Before, neither firm has a dominant strategy. Rail then '
     'becomes %s more expensive FOR THE ROW FIRM ONLY, so the row firm\u2019s payoffs fall by %s in '
     'its Rail row and nowhere else; the column firm\u2019s payoffs are untouched. The table marked '
     'After is the result.' % (d(RAIL_RISE), d(RAIL_RISE)),
     'What are the equilibria before the cost rise, and what are they after it?',
     'Two before, %s and %s; one after, %s at %s'
     % (cell(g0, *n0[0]), cell(g0, *n0[1]), cell(g1, *n1), pair(g1, *n1)),
     'With no dominant strategy on either side, two cells survive the test before the rise: %s '
     'at %s and %s at %s. The rise then changes the row firm\u2019s arithmetic. Truck now pays it %s against Rail\u2019s '
     '%s if the column firm goes Rail, and %s against %s if the column firm goes Truck \u2014 Truck '
     'wins both columns, so the row firm now HAS a dominant strategy where it had none. That '
     'leaves one equilibrium, %s. The lesson is the habit: after a payoff moves, test for '
     'dominance again rather than carrying the old answer forward.'
     % (cell(g0, *n0[0]), pair(g0, *n0[0]), cell(g0, *n0[1]), pair(g0, *n0[1]),
        d(45), d(30), d(70), d(40), cell(g1, *n1)),
     [('Two before and the same two after \u2014 taking %s off the row firm everywhere leaves every '
       'comparison where it was' % d(RAIL_RISE), 'stale-after-change',
       'The rise does not fall everywhere. It lands in the Rail row only, so it changes how the '
       'row firm ranks Rail against Truck. Truck now wins both columns, which leaves a single '
       'equilibrium.'),
      ('Two before; one after, %s at %s' % (cell(g1, 0, 0), pair(g1, 0, 0)),
       'stale-after-change',
       'The rise made Rail WORSE for the row firm, so it cannot be what survives. Truck now pays '
       'the row firm %s against Rail\u2019s %s in that column.' % (d(45), d(30))),
      ('One before, %s; one after, the same cell' % cell(g0, *n0[1]), 'one-of-two',
       'The after half is right. Before the rise there were two: %s also survives, because the '
       'row firm takes %s there and would take only %s by switching, and the column firm takes '
       '%s and would take only %s.'
       % (cell(g0, *n0[0]), d(50), d(45), d(40), d(30)))],
     dict(show=[grid(g0, 'Before: rail at its old cost', reveal_nash=True),
                grid(g1, 'After: rail costs the row firm %s more' % d(RAIL_RISE))]))

# ==================================================================== C10
g = G['just']
card('P10', 'Reading a matrix', 'Orrin Tools',
     'Orrin Tools picks a row, Expand or Hold, and its rival picks a column. The cells hold each '
     'firm\u2019s payoff, Orrin\u2019s first. Expanding IS a dominant strategy for Orrin \u2014 that much is '
     'settled. The question is what makes it one.',
     'Which reasoning establishes that Expand is dominant for Orrin?',
     'Expand beats Hold in every one of Orrin\u2019s columns: %s against %s, and %s against %s'
     % (d(8), d(5), d(11), d(9)),
     'A dominant strategy is a comparison of Orrin\u2019s own two rows, made separately inside each '
     'column. If the rival expands, Orrin takes %s by expanding and %s by holding. If the rival '
     'holds, Orrin takes %s by expanding and %s by holding. Expand is ahead in both, so it is '
     'the better choice whatever the rival does \u2014 which is what dominance means. The rival\u2019s own '
     'payoffs play no part in the test at all.'
     % (d(8), d(5), d(11), d(9)),
     [('In both Expand cells Orrin earns more than the rival does: %s against %s, and %s against '
       '%s' % (d(8), d(4), d(11), d(2)), 'cell-misread',
       'Both figures are right and they answer a different question \u2014 who does better in that '
       'outcome. Dominance compares Orrin with ITSELF, expanding against holding. A strategy can '
       'be dominant while the rival out-earns you in every cell.'),
      ('%s is the largest payoff anywhere in the table, and it sits in the Expand row' % d(11),
       'one-column-only',
       'The largest number in a table says nothing about dominance. Orrin only reaches that cell '
       'if the rival holds, and the test asks what is better in EACH column separately, not '
       'where the biggest number happens to be.'),
      ('Expand is Orrin\u2019s best answer to the rival\u2019s own best move, which is Expand',
       'one-column-only',
       'That checks one of the rival\u2019s two moves. It would make Expand a best reply, not a '
       'dominant strategy: dominance has to hold against the rival\u2019s other move as well.')],
     dict(show=[grid(g, 'Orrin Tools (rows) against its rival (columns)',
                     reveal_nash=False)]))

# ==================================================================== C11
g = G['assure']
ns = sorted(nash_cells(g))
card('P11', 'Finding the equilibria', 'Two suppliers choosing a standard',
     'Two suppliers each adopt one of two standards, choosing without knowing what the other '
     'will adopt. The cells hold each supplier\u2019s payoff, the row supplier\u2019s first. Neither of '
     'them has a strategy that wins whatever the other does, so the equilibria here have to be '
     'found by testing the cells one at a time.',
     'Which cells are the equilibria of this game?',
     'Two: %s at %s, and %s at %s'
     % (cell(g, *ns[0]), pair(g, *ns[0]), cell(g, *ns[1]), pair(g, *ns[1])),
     'Both pass the test. At %s neither supplier gains by moving alone, %s against %s for the '
     'row supplier and the same for the column supplier. At %s the same holds, %s against %s. '
     'Note what is different about this game: %s pays BOTH of them more than %s does, and it is '
     'still an equilibrium \u2014 so here the jointly better outcome is one they can hold. That is '
     'the opposite of the jail and advertising games, where the cell both players prefer is '
     'exactly the one neither will stay in. Both cells here are equilibria, and the table alone '
     'does not say which they reach.'
     % (cell(g, *ns[0]), d(6), d(5), cell(g, *ns[1]), d(4), d(3),
        cell(g, *ns[0]), cell(g, *ns[1])),
     [('One: %s at %s, the safer of the two' % (cell(g, *ns[1]), pair(g, *ns[1])), 'one-of-two',
       'That one passes, and so does %s. Being the cautious choice is not what the test asks: '
       'a cell is an equilibrium when neither player gains by moving alone, and both of these '
       'qualify.' % cell(g, *ns[0])),
      ('One: %s at %s \u2014 the other pays both of them less, so it cannot be an equilibrium'
       % (cell(g, *ns[0]), pair(g, *ns[0])), 'one-of-two',
       'Paying less does not disqualify a cell. At %s the row supplier would drop from %s to %s '
       'by moving and the column supplier from %s to %s, so neither moves: it is an equilibrium '
       'even though both would rather be in the other one.'
       % (cell(g, *ns[1]), d(4), d(3), d(4), d(3))),
      ('None \u2014 neither supplier has a dominant strategy', 'no-dominant-no-nash',
       'No dominant strategy and no equilibrium are separate findings. Each supplier only has to '
       'be content with what it chose GIVEN the other\u2019s choice, and at both %s and %s they are.'
       % (cell(g, *ns[0]), cell(g, *ns[1])))],
     dict(show=[grid(g, 'Each supplier\u2019s payoff, the row supplier\u2019s first')]))

# ==================================================================== C12
g = G['ads']
ns = nash_cells(g)[0]
card('P12', 'The group against the equilibrium', 'Two firms and an advertising budget',
     'Two firms sell much the same thing and each decides whether to advertise. Advertising wins '
     'custom from the other firm, and costs money. The cells hold each firm\u2019s profit, the row '
     'firm\u2019s first.',
     'Which strategy is dominant, and where does this game settle?',
     'Advertising is dominant for both; it settles at %s, %s each' % (cell(g, *ns), d(20)),
     'A column at a time. If the other firm advertises, advertising pays %s against %s. If it '
     'does not, advertising pays %s against %s. Advertising wins both columns for each firm, so '
     'both advertise and both take %s. Neither advertising would pay them %s each \u2014 more for '
     'both \u2014 and it is not where the game goes, because from there either firm raises its own '
     'profit to %s by advertising while the other holds off. That is the cartel problem from the '
     'oligopoly module in two by two form: what the pair would choose together is not what each '
     'of them chooses alone.'
     % (d(20), d(10), d(40), d(30), d(20), d(30), d(40)),
     [('It settles where neither advertises, %s each, which is better for both of them' % d(30),
       'joint-best-is-nash',
       'Better for both is not the test. From that cell either firm takes %s by advertising '
       'while the other does not, so neither can be relied on to hold off.' % d(40)),
      ('Neither firm has a dominant strategy, since holding off pays more when both hold off',
       'one-column-only',
       'That compares across two different cells. The test holds the OTHER firm\u2019s choice fixed '
       'and compares this firm\u2019s two rows: %s against %s in one column, %s against %s in the '
       'other. Advertising wins both.' % (d(20), d(10), d(40), d(30))),
      ('Advertising is dominant for both, but it settles where neither advertises, %s each'
       % d(30), 'joint-best-is-nash',
       'Those two halves contradict each other. If advertising is the better move whatever the '
       'other firm does \u2014 and it is \u2014 then both firms advertise, and the game settles at %s each.'
       % d(20))],
     dict(show=[grid(g, 'Profit, in millions')]))

# ====================================================================== guards
AP_BANNED = re.compile(r'\b(Draw|Shade|Sketch|Plot|Show your work|draw|shade|sketch)\b')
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
# What the course description leaves out. None of it may appear anywhere in the
# module -- not in a prompt, not in a distractor, not in an explanation.
OFF_COURSE = ['mixed strateg', 'mixed-strateg', 'randomi', 'randomly', 'probabilit',
              'game tree', 'extensive form', 'extensive-form', 'subgame', 'sequential game',
              'backward induction', 'three players', 'third player', 'three firms',
              'coin flip', 'coin-flip', 'at random']
AREAS = ['Reading a matrix', 'Dominant strategies', 'Finding the equilibria',
         'The group against the equilibrium', 'When a payoff changes']
# The deck is shuffled, except for the two cards that open it, in this order:
# the reading card first, so nobody is asked anything strategic before they
# have parsed a cell, and then the classic dilemma, which is the example every
# other card in the module is set against. Neither should be able to turn up
# tenth. Everything after them varies.
PINNED = ['P1', 'P2']


def solve_panel(m):
    """Find the dominant strategies and the equilibria of a matrix as the PAGE
    will receive it -- from the serialized cells, not from the Python game it
    was built from. A panel that disagrees with its own numbers is caught here."""
    better = (lambda a, b: a < b) if m['minimize'] else (lambda a, b: a > b)
    pay = lambda i, j, who: m['cells'][i][j][who]
    dom_row = [i for i in range(2)
               if all(better(pay(i, j, 0), pay(1 - i, j, 0)) for j in range(2))]
    dom_col = [j for j in range(2)
               if all(better(pay(i, j, 1), pay(i, 1 - j, 1)) for i in range(2))]
    nash = []
    for i in range(2):
        for j in range(2):
            row_ok = not better(pay(1 - i, j, 0), pay(i, j, 0))
            col_ok = not better(pay(i, 1 - j, 1), pay(i, j, 1))
            if row_ok and col_ok:
                nash.append([i, j])
    return (dom_row[0] if dom_row else None, dom_col[0] if dom_col else None, nash)


def figure_pool(card):
    """Every dollar figure this card's own table can produce."""
    base = set()
    for m in card['panel']['show'] + card['panel'].get('after', []):
        for rowcells in m['cells']:
            for c in rowcells:
                for v in c:
                    if v is not None:
                        base.add(int(v))
    out = set(base)
    for m in card['panel']['show'] + card['panel'].get('after', []):
        rows_total = 0
        all_total = 0
        for rowcells in m['cells']:
            for c in rowcells:
                if c[0] is not None:
                    rows_total += c[0]
                    all_total += c[0]
                if c[1] is not None:
                    all_total += c[1]
                    out.add(c[0] + c[1])
        out.add(rows_total)
        out.add(all_total)
    for a in base:
        for b in base:
            if a > b:
                out.add(a - b)
    return out


seen_traps, nums = set(), 0
ids = set()
for cd in CARDS:
    tag = cd['id']
    assert tag not in ids, 'duplicate card id %s' % tag
    ids.add(tag)
    assert cd['area'] in AREAS, '%s: unknown area %r' % (tag, cd['area'])
    assert len(cd['intro']) > 180, '%s: no real scenario' % tag
    # the convention lives on the panel, in view in both modes; each scenario
    # still has to name whose payoff comes first in its own cells
    assert cd['panel']['show'][0].get('single') or re.search(r'\bfirst\b', cd['intro']), (
        '%s: the scenario never says whose payoff comes first' % tag)
    assert cd['panel']['show'], '%s: no matrix on the panel' % tag

    opts = [cd['key']] + [w['text'] for w in cd['wrong']]
    assert len(opts) == 4, '%s: %d options' % (tag, len(opts))
    assert len(set(opts)) == 4, '%s: a repeated option' % tag
    assert len(cd['keyWhy']) > 200, '%s: a thin line for a right answer' % tag
    assert '?' in cd['prompt'], '%s: the prompt asks nothing' % tag
    assert not AP_BANNED.search(cd['prompt']), '%s: an instruction no button can follow' % tag

    for w in cd['wrong']:
        assert w['trap'] in TRAPS, '%s: unknown trap %s' % (tag, w['trap'])
        seen_traps.add(w['trap'])
        assert len(w['why']) > 90, '%s: a thin explanation for %r' % (tag, w['text'])
        assert not re.match(r'^(incorrect|wrong|no[.,])', w['why'], re.I), (
            '%s: an explanation that only says no' % tag)

    texts = ([cd['intro'], cd['prompt'], cd['keyWhy'], cd['biz'], cd['area']] + opts
             + [w['why'] for w in cd['wrong']]
             + [m['title'] for m in cd['panel']['show'] + cd['panel'].get('after', [])]
             + [m.get('note', '') for m in cd['panel']['show'] + cd['panel'].get('after', [])])
    for t in texts:
        low = t.lower()
        assert not POS.search(t), '%s: points at an option by position' % tag
        assert not CROSS.search(t), '%s: points at another card by position' % tag
        assert '  ' not in t, '%s: a double space' % tag
        assert t == t.strip(), '%s: a stray space at the start or end of a line' % tag
        assert '%%' not in t and not re.search(r'%[sdfr]\b', t), (
            '%s: an unformatted placeholder in the text' % tag)
        for b in BRIT:
            assert b not in low, '%s: British usage "%s"' % (tag, b)
        for b in OFF_COURSE:
            assert b not in low, '%s: "%s" is not on the course description' % (tag, b)

    # the key must not be findable by its length
    lens = [len(w['text']) for w in cd['wrong']]
    if max(lens) >= 14:
        assert len(cd['key']) <= 1.45 * max(lens), (
            '%s: the key is %d characters against %s' % (tag, len(cd['key']), lens))
        assert len(cd['key']) >= 0.50 * min(lens), (
            '%s: the key is far shorter than its rivals' % tag)

    # every dollar figure an option names has to be one this card's table gives
    pool = figure_pool(cd)
    for text in opts:
        for m in re.finditer(r'-?\$([\d,]+)', text):
            v = int(m.group(1).replace(',', ''))
            nums += 1
            assert v in pool, '%s: %s is a figure this card\u2019s table cannot produce' % (
                tag, m.group(0))

    # the panel has to agree with itself: solve what the page will be handed
    for m in cd['panel']['show'] + cd['panel'].get('after', []):
        if m.get('single'):
            for rowcells in m['cells']:
                for c in rowcells:
                    assert c[1] is None, '%s: a one-player table carries a second payoff' % tag
            assert m.get('note'), '%s: a one-player table has to say it is one player' % tag
            continue
        dr, dc, ns = solve_panel(m)
        if m['showDom']:
            assert (m['domRow'], m['domCol']) == (dr, dc), (
                '%s: the panel claims a dominant strategy its own numbers do not give' % tag)
        else:
            assert m['domRow'] is None and m['domCol'] is None, (
                '%s: the panel marks dominance on a card that is not showing it' % tag)
        if m['showNash']:
            assert sorted(m['nash']) == sorted(ns), (
                '%s: the panel marks %s where its numbers give %s' % (tag, m['nash'], ns))
        else:
            assert m['nash'] == [], (
                '%s: the panel marks an equilibrium on a card that is not showing one' % tag)

for cd in CARDS:
    for m in cd['panel']['show'] + cd['panel'].get('after', []):
        assert m['minimize'] == (cd['id'] == 'P2'), (
            '%s: only the jail card is a game of minimizing' % cd['id'])

assert len(CARDS) == 12, '%d cards' % len(CARDS)
# Both pinned cards have to be real, distinct, and the cards they claim to be,
# so that renaming or reordering cannot quietly pin the wrong one.
assert len(set(PINNED)) == len(PINNED), 'a card is pinned twice: %s' % PINNED
_by = {c['id']: c for c in CARDS}
for _pid in PINNED:
    assert _pid in _by, 'the deck opens with %s, which is not a card here' % _pid

# first: the reading card. It is the one whose panel marks NOTHING even after
# the answer, because the card is about parsing a cell rather than solving it.
_read = _by[PINNED[0]]
_rm = _read['panel']['show'][0]
assert not _rm['showDom'] and not _rm['showNash'], (
    '%s opens the deck as the reading card, but its panel marks a dominant strategy or an '
    'equilibrium, so it is asking something strategic' % PINNED[0])
assert _read['area'] == 'Reading a matrix', (
    '%s opens the deck as the reading card but is filed under %s' % (PINNED[0], _read['area']))
assert len({v for row in _rm['cells'] for c in row for v in c}) == 8, (
    '%s opens the deck as the reading card, so each of its eight payoffs has to be different '
    '\u2014 otherwise a number could have come from more than one place' % PINNED[0])
assert sum(1 for c in CARDS
           if not c['panel']['show'][0].get('single')
           and not c['panel']['show'][0]['showDom']
           and not c['panel']['show'][0]['showNash']) == 1, (
    'more than one card marks nothing, so the reading card is no longer identifiable')

# second: the classic dilemma. The only game here where a smaller number is
# better, both sides hold a dominant strategy, and some cell beats the one the
# game settles on for BOTH players.
_dil = _by[PINNED[1]]
_m = _dil['panel']['show'][0]
assert _m['minimize'], (
    '%s is pinned as the classic dilemma but is not the minimizing game' % PINNED[1])
_dr, _dc, _ns = solve_panel(_m)
assert _dr is not None and _dc is not None, (
    '%s is pinned as the classic dilemma but one side has no dominant strategy' % PINNED[1])
assert len(_ns) == 1, '%s should settle on exactly one cell' % PINNED[1]
_i, _j = _ns[0]
_better = [(a, b) for a in range(2) for b in range(2)
           if _m['cells'][a][b][0] < _m['cells'][_i][_j][0]
           and _m['cells'][a][b][1] < _m['cells'][_i][_j][1]]
assert _better, (
    '%s is pinned as the classic dilemma, but no cell is better for BOTH players '
    'than the one the game settles on' % PINNED[1])
missing = set(TRAPS) - seen_traps
assert not missing, 'traps never used: %s' % sorted(missing)
used_areas = set(c['area'] for c in CARDS)
assert used_areas == set(AREAS), 'areas never used: %s' % sorted(set(AREAS) - used_areas)
# the card that asks about a game with no equilibrium must really have none
p8 = [c for c in CARDS if c['id'] == 'P8'][0]
assert solve_panel(p8['panel']['show'][0])[2] == [], 'P8 is supposed to have no equilibrium'
# and the two cards that teach "two equilibria" must really have two
for cid in ('P7', 'P11'):
    c = [x for x in CARDS if x['id'] == cid][0]
    assert len(solve_panel(c['panel']['show'][0])[2]) == 2, '%s should have two equilibria' % cid

mid = []
for cd in CARDS:
    k = len(cd['key'])
    others = [len(w['text']) for w in cd['wrong']]
    # a card whose options are all bare figures carries no length tell to find
    if max([k] + others) < 14:
        continue
    mid.append(1 + sum(1 for x in others if x > k) + sum(1 for x in others if x == k) / 2.0)
assert len(mid) >= 8, 'too few cards carry prose options for the length test to mean anything'
mean = sum(mid) / len(mid)
assert abs(mean - 2.5) <= 0.45, 'the key length is a tell: mean midrank %.2f' % mean

if __name__ == '__main__':
    json.dump(dict(traps=TRAPS, cards=CARDS, areas=AREAS, convention=CONVENTION,
                   pinned=PINNED),
              io.open('pay_bank.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('%d cards, %d options' % (len(CARDS), len(CARDS) * 4))
    print('%d traps, all reachable; %d dollar figures traced to the card\u2019s own table'
          % (len(seen_traps), nums))
    print('key-length midrank %.2f (2.50 = length says nothing)' % mean)
    print('wrote pay_bank.json')
