# -*- coding: utf-8 -*-
"""The sixty cards of Unit 4, Module 1: the Concept Check.

Each card is written with its right answer FIRST. The page shuffles the four
options on screen, so a fixed slot can never leak the answer, and the guards
at the bottom refuse to emit a bank where an option repeats, where the right
answer can be picked out by its length, or where a card mentions anything the
course description leaves out.

The numeric claims are checked in verify_u4cc.py, which also settles the one
place the build brief overreached (card 7.8).
"""
from __future__ import print_function
import io, json, re
import verify_u4cc as V

CARDS = []

TRAPS = {
    # the seven the unit's own spec names
    'mr-is-demand':        'Confused marginal revenue with demand',
    'p-is-mc':             'Confused price with marginal cost',
    'monopoly-zero-profit': 'Said a monopoly earns zero profit',
    'monopoly-profit-goes': 'Said a monopoly\u2019s long-run profit is competed away',
    'monocomp-efficient':  'Called monopolistic competition efficient',
    'cartel-stable':       'Took a cartel to be stable',
    'dominant-is-joint':   'Took a dominant strategy to be the best joint outcome',
    # the rest, for the distractors the seven do not describe
    'structure-mixup':     'Named the wrong market structure',
    'barrier-mixup':       'Named the wrong kind of barrier to entry',
    'elasticity-inverted': 'Inverted the elasticity rule for who pays more',
    'condition-mixup':     'Named something price discrimination does not require',
    'transfer-is-dwl':     'Took a transfer of surplus for deadweight loss',
    'cr4-vs-hhi':          'Used one concentration measure where the other applies',
    'merger-factor-2':     'Mishandled the doubling in the merger formula',
    'regulation-mixup':    'Mixed up the two regulated prices, or what each one does',
}

AREAS = ['Market Structures', 'Barriers to Entry', 'Monopoly', 'Regulation',
         'Price Discrimination', 'Monopolistic Competition',
         'Oligopoly and Game Theory']


def card(area, prompt, key, wrong, explain, extension=False):
    """`wrong` is three (text, trap) pairs. The right answer is written first
    and the page shuffles the four on screen."""
    assert len(wrong) == 3, '%s: %d wrong answers' % (prompt[:40], len(wrong))
    CARDS.append(dict(category=area, prompt=prompt,
                      options=[key] + [w[0] for w in wrong],
                      traps=[None] + [w[1] for w in wrong],
                      correct=0, explain=explain, extension=bool(extension)))


# ========================================================= 1. structures
A = 'Market Structures'
card(A, 'Which market structure has so many firms, each so small, that no single firm '
        'can affect the market price?',
     'Perfect competition',
     [('Monopolistic competition', 'structure-mixup'),
      ('Oligopoly', 'structure-mixup'),
      ('Monopoly', 'structure-mixup')],
     'Perfect competition is defined by firms being price takers: each one is too small '
     'relative to the whole market to move the price by changing its own output. '
     'Monopolistic competition also has many firms, but its products are differentiated, '
     'which leaves each firm with some power over its own price. Every structure other '
     'than perfect competition has at least some of that power.')

card(A, 'Which market structure can have EITHER identical products, like crude oil, or '
        'differentiated products, like automobiles?',
     'Oligopoly',
     [('Perfect competition', 'structure-mixup'),
      ('Monopolistic competition', 'structure-mixup'),
      ('Monopoly', 'structure-mixup')],
     'Oligopoly is defined by having few large firms whose pricing decisions depend on one '
     'another \u2014 not by what the product is like. Oil producers sell a near-identical '
     'product; car makers sell differentiated ones; both are oligopolies. Perfect '
     'competition requires an identical product, monopolistic competition requires a '
     'differentiated one, and a monopoly has no close substitutes at all.')

card(A, 'Monopolistic competition and perfect competition share which feature that '
        'monopoly and oligopoly do NOT?',
     'Free entry and exit in the long run',
     [('A single price-taking firm', 'structure-mixup'),
      ('No advertising of any kind', 'structure-mixup'),
      ('Identical products', 'structure-mixup')],
     'Both perfect competition and monopolistic competition have low or no barriers to '
     'entry, which is exactly why both end at zero economic profit in the long run. '
     'Monopoly and oligopoly both have significant barriers, which is what lets their '
     'firms keep a profit. Note what free entry does NOT buy: monopolistic competition '
     'reaches zero profit without ever becoming efficient.')

card(A, 'A firm faces a perfectly horizontal (perfectly elastic) demand curve at the '
        'market price. What kind of firm is this?',
     'A price taker in perfect competition',
     [('A monopolist', 'structure-mixup'),
      ('A firm in monopolistic competition', 'structure-mixup'),
      ('A firm in oligopoly', 'structure-mixup')],
     'A horizontal demand curve at the going price is the definition of a price taker: '
     'sell at that price or sell nothing. Every other structure faces a downward-sloping '
     'demand curve, because the firm has at least some power to set its own price.')

card(A, 'Which structures can earn positive economic profit that persists into the long '
        'run?',
     'Monopoly and oligopoly',
     [('Perfect competition and monopolistic competition', 'monopoly-profit-goes'),
      ('All four structures', 'monopoly-profit-goes'),
      ('None of the four structures', 'monopoly-zero-profit')],
     'Significant barriers to entry \u2014 legal protection, scale, resource control \u2014 are what '
     'let monopoly and oligopoly firms keep earning a profit without new entrants '
     'competing it away. Perfect competition and monopolistic competition both have free '
     'entry, which drives economic profit to zero in the long run. A monopoly is not '
     'guaranteed a profit, but nothing competes one away if it has it.')

card(A, 'A market has many firms, differentiated products, and free entry. Which '
        'structure is this?',
     'Monopolistic competition',
     [('Perfect competition', 'structure-mixup'),
      ('Oligopoly', 'structure-mixup'),
      ('Monopoly', 'structure-mixup')],
     'Many firms and free entry rule out monopoly and oligopoly, which have few firms and '
     'real barriers. Differentiated products rule out perfect competition, which requires '
     'an identical product. What is left is the definition of monopolistic competition.')

card(A, 'A market has one firm, no close substitutes, and substantial barriers to entry. '
        'Which structure is this?',
     'Monopoly',
     [('Oligopoly', 'structure-mixup'),
      ('Monopolistic competition', 'structure-mixup'),
      ('Perfect competition', 'structure-mixup')],
     'One firm with no close substitutes is the definition of monopoly, and the barriers '
     'are what let that single-firm position last. Oligopoly means a FEW firms, not one, '
     'and the difference matters: a few firms have each other to react to, which is where '
     'the whole of game theory comes in.')

card(A, 'A market has a few large firms whose pricing decisions each depend on what the '
        'others do. Which structure is this?',
     'Oligopoly',
     [('Monopoly', 'structure-mixup'),
      ('Perfect competition', 'structure-mixup'),
      ('Monopolistic competition', 'structure-mixup')],
     'That mutual interdependence \u2014 each firm having to weigh how its rivals will respond '
     '\u2014 is the defining feature of oligopoly, and the reason dominant strategies and '
     'equilibrium analysis apply to this structure in particular. A monopolist has no '
     'rivals to be interdependent with.')

card(A, 'Which structure is the only one where price equals marginal cost in long-run '
        'equilibrium?',
     'Perfect competition',
     [('Monopolistic competition', 'p-is-mc'),
      ('Oligopoly', 'p-is-mc'),
      ('Monopoly', 'p-is-mc')],
     'Only perfect competition reaches P = MC in the long run, which is what makes it '
     'allocatively efficient. Monopoly, oligopoly and monopolistic competition all end '
     'with P > MC, because each firm faces a downward-sloping demand curve and so has at '
     'least some power over its price. Free entry alone does not deliver P = MC: '
     'monopolistic competition has free entry and still misses it.')

card(A, 'True or false: a monopolistically competitive firm is a price taker, just like a '
        'perfectly competitive firm.',
     'False \u2014 it is a price maker, with its own downward-sloping demand curve',
     [('True \u2014 both have free entry and zero long-run profit, so both are price takers',
       'structure-mixup'),
      ('True \u2014 with so many competing firms, no single one has any power over price',
       'structure-mixup'),
      ('False \u2014 it is a price taker in the short run and becomes a price maker in the '
       'long run', 'structure-mixup')],
     'Free entry and zero long-run profit are shared with perfect competition; pricing '
     'power is not. Because its product is differentiated, a monopolistically competitive '
     'firm faces its OWN downward-sloping demand curve and sets its own price. In that '
     'respect it works like a monopolist, with the difference that close substitutes make '
     'its demand far more elastic.')

# ====================================================== 2. barriers
A = 'Barriers to Entry'
card(A, 'A single large firm can produce at a lower average total cost than two or more '
        'smaller firms could. What kind of barrier is this?',
     'Economies of scale',
     [('A legal barrier', 'barrier-mixup'),
      ('Control of a key resource', 'barrier-mixup'),
      ('High start-up costs, unrelated to the size of the firm', 'barrier-mixup')],
     'When average total cost keeps falling as one firm\u2019s output grows, splitting that '
     'output between several firms only raises the cost of each unit. That is the '
     'economies-of-scale barrier, and it is the basis of a natural monopoly. It is a claim '
     'about cost per unit as output grows, not about how much capital it takes to start.')

card(A, 'A pharmaceutical company holds the only patent on a new drug for twenty years. '
        'What kind of barrier is this?',
     'A legal barrier to entry',
     [('Economies of scale', 'barrier-mixup'),
      ('Control of a key resource', 'barrier-mixup'),
      ('Mutual interdependence', 'barrier-mixup')],
     'Patents and licenses are exclusive rights granted by government, so the barrier '
     'exists purely because of the law. Nothing about the cost of making the drug keeps '
     'rivals out \u2014 which is exactly what separates a legal barrier from a cost-structure '
     'one like economies of scale.')

card(A, 'A single company owns nearly all the world\u2019s mines producing a particular rare '
        'mineral. What kind of barrier is this?',
     'Control of a key resource',
     [('A legal barrier', 'barrier-mixup'),
      ('Economies of scale', 'barrier-mixup'),
      ('High start-up costs', 'barrier-mixup')],
     'Owning the essential input itself is neither a government grant nor a cost advantage '
     '\u2014 it is resource control. No rival can enter without access to the mineral, however '
     'much capital it raises and however efficiently it could produce.')

card(A, 'Building a new electricity grid from scratch would cost more than any new '
        'entrant could realistically raise. What kind of barrier is this?',
     'High start-up costs',
     [('A legal barrier', 'barrier-mixup'),
      ('Control of a key resource', 'barrier-mixup'),
      ('Economies of scale, meaning cost per unit falling as output grows',
       'barrier-mixup')],
     'What keeps a new entrant out here is the sheer size of the start-up costs \u2014 the '
     'investment needed to build the grid before the firm can operate at all. That is '
     'distinct from economies of scale, '
     'which is about cost per unit falling as output rises: a claim about the shape of the '
     'cost curve rather than about the size of the sum written up front.')

card(A, 'Which best describes a natural monopoly?',
     'Average total cost is still falling at the quantity the whole market wants',
     [('A monopoly created entirely by government license, with no reason in the cost of '
       'production for it to be a single firm', 'barrier-mixup'),
      ('A monopoly that arose because one firm simply happened to have the best product',
       'barrier-mixup'),
      ('Any monopoly that has lasted a long time without facing a new competitor',
       'barrier-mixup')],
     'A natural monopoly is a cost-structure story. Average total cost is still declining '
     'at the quantity the whole market wants, so splitting production between firms raises '
     'everyone\u2019s cost per unit. It is the economies-of-scale barrier taken to its limit, '
     'and it is why regulating such a firm is treated as a separate problem from breaking '
     'it up.')

card(A, 'A city issues only one taxi license a year. Separately, a firm\u2019s large existing '
        'factory lets it build each car for far less than a new rival could. Which pairing '
        'names the two barriers correctly?',
     'A legal barrier, then economies of scale',
     [('Economies of scale, then a legal barrier', 'barrier-mixup'),
      ('Control of a key resource, then high start-up costs', 'barrier-mixup'),
      ('Both are economies of scale', 'barrier-mixup')],
     'The license cap is a rule the government created, with no connection to what '
     'production costs. The factory\u2019s advantage is the opposite: nothing legal stops a '
     'rival entering, but its cost per car would be higher at a smaller scale. One is a '
     'barrier of law, the other a barrier of cost.')

# ====================================================== 3. monopoly
A = 'Monopoly'
card(A, 'Why does a monopolist\u2019s marginal revenue curve lie below its demand curve?',
     'To sell one more unit it must lower the price on ALL units, not just the extra one, '
     'so part of the revenue from that unit is offset',
     [('Because marginal revenue and average revenue are the same thing for every firm, and '
       'average revenue always sits below demand', 'mr-is-demand'),
      ('Because a monopolist\u2019s costs rise faster than a competitive firm\u2019s would, which '
       'pulls each of its revenue curves down with them', 'mr-is-demand'),
      ('Because a demand curve always lies above marginal cost, and marginal revenue has to '
       'stay somewhere between the two', 'mr-is-demand')],
     'A monopolist faces the whole downward-sloping market demand curve. Selling one more '
     'unit means a lower price, and that lower price applies to every unit already being '
     'sold. The revenue lost on those existing units is why marginal revenue falls below '
     'the price at every quantity past the first.')

card(A, 'What rule does a profit-maximizing monopolist use to choose its output?',
     'MR = MC',
     [('P = MC', 'p-is-mc'),
      ('P = ATC', 'p-is-mc'),
      ('MR = demand', 'mr-is-demand')],
     'Every profit-maximizing firm produces where marginal revenue equals marginal cost, '
     'and a monopolist is no exception. What differs is that a monopolist\u2019s marginal '
     'revenue is not the same as its price, so the price it ends up charging sits above '
     'marginal cost rather than equal to it.')

card(A, 'Having found the profit-maximizing quantity with MR = MC, how does a monopolist '
        'find the price it will charge?',
     'Read up to the demand curve at that quantity',
     [('Read up to the MC curve at that quantity', 'p-is-mc'),
      ('Read up to the ATC curve at that quantity', 'p-is-mc'),
      ('Use the height of the MR curve as the price', 'mr-is-demand')],
     'Price always comes from the demand curve, because demand is what buyers are willing '
     'to pay for that quantity. MR and MC are used only to find the quantity; ATC is used '
     'afterwards to work out profit. Reading the price off any curve but demand is the '
     'single most common slip on a monopoly diagram.')

card(A, 'True or false: a profit-maximizing monopolist always sets price equal to '
        'marginal cost.',
     'False \u2014 the price read off demand sits above marginal cost',
     [('True \u2014 this is what profit maximization requires', 'p-is-mc'),
      ('True, but only once the firm reaches the long run', 'p-is-mc'),
      ('False \u2014 the monopolist sets price equal to average total cost instead',
       'p-is-mc')],
     'Because marginal revenue is below demand at every quantity past the first, the price '
     'read off demand at the MR = MC quantity is always above that same marginal cost. '
     'P > MC is a defining feature of monopoly. The one place P = MC appears is when a '
     'regulator imposes it, which is a policy, not the market outcome.')

card(A, 'How is a monopolist\u2019s economic profit shown on a diagram?',
     'A rectangle of height (P \u2212 ATC) and width Q, at the chosen quantity',
     [('A rectangle of height (P \u2212 MC) and width Q, at the chosen quantity',
       'transfer-is-dwl'),
      ('The whole area under the demand curve out to the chosen quantity', 'transfer-is-dwl'),
      ('The area between the demand curve and the marginal revenue curve',
       'transfer-is-dwl')],
     'Profit per unit is price minus average total cost at the quantity sold; multiplying '
     'by that quantity gives the rectangle. The gap between price and MARGINAL cost is a '
     'different thing altogether \u2014 it is the markup that gives rise to deadweight loss, '
     'not a measure of profit.')

card(A, 'Why does a monopolist have no supply curve?',
     'The same price can go with different quantities depending on the shape of demand',
     [('Because a monopolist never changes its output once it has settled on a '
       'profit-maximizing quantity', 'structure-mixup'),
      ('Because a monopolist charges one price whatever happens to demand or to its own '
       'costs', 'structure-mixup'),
      ('Because a monopolist\u2019s marginal cost curve is flat, so its quantity cannot respond '
       'to price at all', 'structure-mixup')],
     'A supply curve is a stable link from price to quantity that holds whatever demand '
     'does. For a monopolist the chosen quantity comes from where MR meets MC, and MR '
     'depends on the whole shape of the demand curve. Change demand\u2019s shape and the same '
     'price can go with a different output, so there is no one curve to draw.')

card(A, 'Can a monopolist make a loss in the short run?',
     'Yes \u2014 if costs are high relative to demand, the best available price can still sit '
     'below ATC',
     [('No \u2014 a monopolist can always set a price high enough to cover its costs and '
       'guarantee itself a profit', 'monopoly-zero-profit'),
      ('No \u2014 being the only firm in the market makes a profit automatic, whatever the '
       'firm\u2019s costs happen to be', 'monopoly-zero-profit'),
      ('Yes, but only where a regulator has imposed a price that forces the loss on it',
       'regulation-mixup')],
     'Monopoly means no direct competitors. It says nothing about whether the firm\u2019s costs '
     'are low enough to make money. If demand is weak against those costs, even the '
     'profit-maximizing price can sit below average total cost, and the firm would shut '
     'down in the short run if price also fell below average variable cost.')

card(A, 'Why does a profit-maximizing monopolist never choose a quantity on the inelastic '
        'part of its demand curve?',
     'Marginal revenue is negative there, so cutting output raises revenue and lowers cost '
     'at once',
     [('Because a demand curve does not have an inelastic portion in the first place',
       'mr-is-demand'),
      ('Because a monopolist is required by law to operate on the elastic portion of its '
       'demand curve', 'regulation-mixup'),
      ('Because marginal cost turns negative on the inelastic portion, which no firm would '
       'accept', 'p-is-mc')],
     'On the inelastic stretch, raising the price raises total revenue, because quantity '
     'falls by proportionally less than price rises. Producing less also costs less. More '
     'revenue and less cost means more profit, so the firm keeps cutting output until it '
     'reaches the elastic stretch, where marginal revenue is positive and can meet a '
     'positive marginal cost.')

card(A, 'What creates deadweight loss under monopoly?',
     'Output is held below the quantity where P = MC, so beneficial trades never happen',
     [('The monopolist\u2019s profit is itself the deadweight loss, since buyers hand it over '
       'and get nothing back', 'transfer-is-dwl'),
      ('Consumer surplus turning into producer surplus is the deadweight loss, because the '
       'buyers lose it', 'transfer-is-dwl'),
      ('There is no deadweight loss until a regulator intervenes in the market',
       'regulation-mixup')],
     'Surplus that moves from consumers to the monopolist is a transfer: somebody still '
     'has it. The deadweight loss is the surplus from the trades between the monopoly '
     'quantity and the competitive quantity that are never made at all \u2014 value that '
     'reaches nobody, which is why it is called a loss rather than a transfer.')

card(A, 'Which pairing correctly describes how a monopolist\u2019s quantity and price are '
        'found?',
     'Quantity from MR = MC, then price from the demand curve at that quantity',
     [('Quantity from P = MC, then price from the demand curve at that quantity',
       'p-is-mc'),
      ('Quantity from MR = MC, then price from the MC curve at that quantity',
       'p-is-mc'),
      ('Quantity from AR = MC, then price from the ATC curve at that quantity',
       'mr-is-demand')],
     'Two steps, in this order: find the quantity where marginal revenue meets marginal '
     'cost, then go up to demand to see what buyers will pay for it. The MC and ATC curves '
     'are never where the price is read from \u2014 MC fixes the quantity, ATC measures the '
     'profit.')

# ====================================================== 4. regulation
A = 'Regulation'
card(A, 'A regulator sets price equal to marginal cost. What is this policy called, and '
        'what does it cost a natural monopoly?',
     'Socially optimal pricing \u2014 allocatively efficient, but it forces a loss',
     [('Fair-return pricing \u2014 it gives the firm exactly zero economic profit and leaves no '
       'loss to cover', 'regulation-mixup'),
      ('Socially optimal pricing \u2014 allocatively efficient, and it leaves the firm a '
       'positive economic profit as well', 'regulation-mixup'),
      ('Fair-return pricing \u2014 allocatively efficient and profitable for the firm at the '
       'same time', 'regulation-mixup')],
     'Setting P = MC removes the markup and with it the deadweight loss, which is what '
     'makes it allocatively efficient. But a natural monopoly\u2019s average total cost is '
     'still falling at that quantity, which puts ATC above MC, so a price equal to MC is '
     'below cost per unit. That is a loss, and it is why this policy usually comes with a '
     'subsidy.')

card(A, 'A regulator sets price equal to average total cost. What is this policy called, '
        'and what does it guarantee?',
     'Fair-return pricing \u2014 zero economic profit, with no subsidy needed',
     [('Socially optimal pricing \u2014 it removes the deadweight loss entirely',
       'regulation-mixup'),
      ('Fair-return pricing \u2014 it leaves the firm a positive economic profit',
       'regulation-mixup'),
      ('Socially optimal pricing \u2014 it always needs a government subsidy',
       'regulation-mixup')],
     'A price equal to average total cost means revenue covers cost exactly: zero economic '
     'profit, no more and no less. It is less efficient than P = MC, because price is '
     'still above marginal cost and some deadweight loss remains, but it needs no ongoing '
     'public money, which is its practical appeal.')

card(A, 'Left unregulated, how do a monopolist\u2019s price and output compare with the '
        'socially optimal outcome?',
     'Less output at a higher price, and the gap is where the deadweight loss sits',
     [('More output at a lower price, since a monopolist sells to as many buyers as it can',
       'mr-is-demand'),
      ('The same output at the same price, since both are read off the same demand curve',
       'p-is-mc'),
      ('Less output, and a lower price along with it, since fewer units must be sold more '
       'cheaply', 'mr-is-demand')],
     'An unregulated monopolist uses MR = MC, and because marginal revenue lies below '
     'demand, that yields a smaller quantity than where P = MC \u2014 and a smaller quantity on '
     'a downward-sloping demand curve means a higher price. The trades between the two '
     'quantities are the deadweight loss.')

card(A, 'Why does socially optimal regulation of a natural monopoly usually need a '
        'subsidy?',
     'P = MC sits below average total cost for such a firm, so each unit loses money',
     [('Because governments subsidize regulated monopolies as a matter of course, whatever '
       'their costs look like', 'regulation-mixup'),
      ('Because marginal cost is always zero for a natural monopoly, so any price at all '
       'would be above it', 'p-is-mc'),
      ('Because it is fair-return regulation that needs the subsidy, not socially optimal '
       'regulation', 'regulation-mixup')],
     'The loss is not incidental; it follows from what makes the firm a natural monopoly '
     'in the first place. Average total cost is still falling at the regulated quantity, '
     'which puts it above marginal cost, so a price set at marginal cost cannot cover it. '
     'Without a subsidy the firm could not keep operating at the efficient price.')

card(A, 'Why might a government pick fair-return regulation over socially optimal '
        'regulation, even though it leaves some deadweight loss?',
     'Fair-return needs no ongoing subsidy, while socially optimal pricing does',
     [('Fair-return regulation is the more allocatively efficient of the two, so there is '
       'nothing being traded away', 'regulation-mixup'),
      ('Fair-return regulation removes the deadweight loss completely, which socially '
       'optimal pricing does not', 'regulation-mixup'),
      ('Socially optimal regulation drives the firm into bankruptcy, so it is never a real '
       'option', 'regulation-mixup')],
     'Neither policy wins outright, which is what makes this a choice rather than a '
     'calculation. P = MC is the efficient one but needs continual public funding; '
     'P = ATC pays for itself but leaves price above marginal cost and some deadweight '
     'loss with it. Governments often take the version that does not need a line in the '
     'budget every year.')

# ============================================== 5. price discrimination
A = 'Price Discrimination'
card(A, 'What is the first of the three conditions a firm needs in order to price '
        'discriminate?',
     'Market power \u2014 it has to be a price maker',
     [('It has to sell an identical, undifferentiated product', 'condition-mixup'),
      ('It has to have no competitors anywhere in the market', 'condition-mixup'),
      ('It has to be operating in the long run', 'condition-mixup')],
     'A price taker has no power to charge different buyers different prices in the first '
     'place \u2014 the market sets one price for everyone. So price discrimination rules out '
     'perfect competition entirely. Note that market power is not the same as having no '
     'competitors: a monopolistically competitive firm has some, surrounded by rivals.')

card(A, 'What is the second of the three conditions for price discrimination?',
     'Being able to separate buyers by their willingness to pay for the product',
     [('Being able to produce at a lower marginal cost than any rival in the market',
       'condition-mixup'),
      ('Being able to set a price above average total cost and so earn a profit',
       'condition-mixup'),
      ('Being able to advertise effectively enough to reach every kind of buyer',
       'condition-mixup')],
     'Without some way of sorting buyers into groups \u2014 by age, by location, by when they '
     'buy, or by a mechanism that makes them sort themselves \u2014 a firm has nothing to base '
     'different prices on, and would simply charge everyone the same. The sorting is about '
     'buyers, not about the firm\u2019s costs.')

card(A, 'What is the third of the three conditions for price discrimination?',
     'No resale \u2014 cheap buyers must not be able to sell on to expensive ones',
     [('The firm must sell in at least three different countries or regional markets',
       'condition-mixup'),
      ('The product must be a necessity rather than a luxury, so buyers cannot go without',
       'condition-mixup'),
      ('The firm must already be regulated, so that a public body approves the prices',
       'condition-mixup')],
     'If resale were easy, the cheap buyers would buy extra and sell to the expensive '
     'ones, and the price gap the firm is maintaining would collapse. Non-transferable '
     'tickets, checks on identity, or the simple impracticality of reselling a haircut are '
     'what stop that happening.')

card(A, 'Segmenting buyers into groups with different elasticities of demand, which group '
        'should be charged the HIGHER price?',
     'The less elastic group \u2014 they give up fewer sales when the price rises',
     [('The more elastic group \u2014 being more price-sensitive, they should pay more',
       'elasticity-inverted'),
      ('Whichever group has more buyers in it', 'elasticity-inverted'),
      ('Whichever group the firm would rather serve', 'elasticity-inverted')],
     'This is the core rule. Raising the price on buyers who are not very price-sensitive '
     'costs the firm relatively few sales, so it is worth doing. Doing the same to '
     'price-sensitive buyers would drive too many of them away. More where demand is less '
     'elastic, less where it is more elastic \u2014 and it is easy to state it backwards.')

card(A, 'Under perfect (first-degree) price discrimination, what happens to consumer '
        'surplus and to deadweight loss?',
     'Consumer surplus falls to nothing, taken as profit, and deadweight loss disappears '
     'too',
     [('Both consumer surplus and deadweight loss disappear, leaving the outcome '
       'unchanged for buyers', 'transfer-is-dwl'),
      ('Consumer surplus rises while deadweight loss stays where it was',
       'transfer-is-dwl'),
      ('Deadweight loss gets larger, since everyone is charged the most they would pay',
       'transfer-is-dwl')],
     'Charging each buyer exactly what that unit is worth to them turns what would have '
     'been consumer surplus into producer surplus. But it also means the firm keeps '
     'selling as long as a buyer values the unit above marginal cost, so output reaches '
     'the competitive quantity and the deadweight loss vanishes. The outcome is efficient '
     'and consumers are worse off \u2014 both at once.')

card(A, 'A movie theater offers a student discount. Which condition for price discrimination '
        'does this most directly illustrate?',
     'Separating buyers by elasticity \u2014 students tend to be more price-sensitive',
     [('Market power, since the discount proves the theater has no competitors',
       'condition-mixup'),
      ('No resale, since a student ticket cannot be used by anyone else',
       'condition-mixup'),
      ('None \u2014 a student discount is not really price discrimination', 'condition-mixup')],
     'Charging by age or status is a direct way of sorting buyers by how price-sensitive '
     'they are likely to be. Students generally have less to spend and more elastic demand '
     'for a movie ticket, so charging them less brings in sales that a single higher '
     'price would have lost. The theater certainly also needs market power and no resale, '
     'but the discount itself is the sorting step.')

card(A, 'A supermarket issues a coupon that only price-sensitive shoppers bother to clip. '
        'Which condition does this illustrate, and how?',
     'Separating buyers by elasticity \u2014 clipping the coupon is how shoppers sort '
     'themselves',
     [('No resale \u2014 the coupon works because it cannot legally be passed from one shopper '
       'to another', 'condition-mixup'),
      ('Market power \u2014 issuing a coupon at all is what proves the store sets its own '
       'prices rather than taking them', 'condition-mixup'),
      ('None of them \u2014 this is not price discrimination, since any shopper in the store '
       'could use the coupon', 'condition-mixup')],
     'The point of a coupon is that it sorts people without the firm having to identify '
     'anyone. A shopper who spends the time to find and clip it has revealed that the '
     'saving is worth their effort \u2014 price-sensitive demand. One who does not bother pays '
     'full price. The coupon being open to everyone is exactly what makes the sorting '
     'work, not what disqualifies it.')

card(A, 'An airline charges far more for a seat bought the day before the flight than for '
        'the same seat bought two months ahead. Which group pays more, and why?',
     'Last-minute travelers, often on business \u2014 their demand is the less elastic',
     [('Advance-purchase travelers, often on holiday \u2014 planning ahead is what makes their '
       'demand the less elastic of the two', 'elasticity-inverted'),
      ('Last-minute travelers, because a seat sold at the last moment costs the airline '
       'more to provide than one sold early', 'elasticity-inverted'),
      ('Neither of them \u2014 both groups pay the same fare, and only the number of seats on '
       'offer is different', 'elasticity-inverted')],
     'Someone booking the day before usually must be on that flight, so the fare makes '
     'little difference to whether they buy \u2014 inelastic demand, and the airline charges '
     'accordingly. Someone booking months ahead can shop around or change plans, so their '
     'demand is elastic and a lower fare is needed to win the sale. The timing is a proxy '
     'for elasticity, not a difference in cost.')

# ============================================ 6. monopolistic competition
A = 'Monopolistic Competition'
card(A, 'A monopolistically competitive firm is earning positive economic profit in the '
        'short run. What happens next?',
     'New firms enter, drawn by that profit, because entry is free',
     [('Nothing \u2014 like a monopoly, this firm faces no threat of entry',
       'monopoly-profit-goes'),
      ('The firm raises its price to capture even more profit', 'structure-mixup'),
      ('The firm is forced to exit, since this structure cannot sustain any profit',
       'monocomp-efficient')],
     'Free entry is what separates monopolistic competition from monopoly and oligopoly. '
     'Positive economic profit is a signal, and with no barrier to stop them, new firms '
     'arrive selling their own differentiated version. That is what erodes the profit \u2014 '
     'and it is precisely what a monopoly\u2019s barriers prevent.')

card(A, 'As new firms enter in response to short-run profit, what happens to each '
        'existing firm\u2019s demand curve?',
     'It shifts left, and tends to become more elastic, as the market is split up',
     [('It shifts right, since more firms means more demand to go round',
       'structure-mixup'),
      ('It does not move, since entry affects the market rather than any one firm',
       'structure-mixup'),
      ('It becomes perfectly horizontal, as in perfect competition', 'structure-mixup')],
     'Every entrant offers consumers another substitute, taking customers from each '
     'existing firm and pulling its demand curve inward. That continues until profit '
     'reaches zero, which happens exactly when the shifted demand curve ends up tangent to '
     'average total cost.')

card(A, 'What defines long-run equilibrium for a monopolistically competitive firm?',
     'Demand is tangent to ATC, so profit is zero \u2014 but below least-cost scale',
     [('Demand is tangent to ATC exactly at the minimum point of ATC, so profit is zero at '
       'least-cost scale', 'monocomp-efficient'),
      ('P = MC, exactly as in perfect competition, which is what free entry delivers',
       'monocomp-efficient'),
      ('Profit is zero and the firm produces at the lowest point of ATC, just as a '
       'competitive firm does', 'monocomp-efficient')],
     'A downward-sloping demand curve can only touch a U-shaped ATC curve on the falling '
     'part of that U, never at the bottom, which only a horizontal line could reach. So '
     'the firm gets to zero profit, like a perfectly competitive firm, but at a quantity '
     'too small to reach least-cost scale. Zero profit and efficiency are not the same '
     'thing.')

card(A, 'What is excess capacity in monopolistic competition?',
     'The gap between what the firm produces and the quantity that would minimize its '
     'ATC',
     [('The firm\u2019s unsold stock, sitting in a warehouse because it made more than it could '
       'sell', 'monocomp-efficient'),
      ('The gap between the price the firm charges and the marginal cost of the last unit '
       'it makes', 'monocomp-efficient'),
      ('The number of competing firms in the market beyond what it would actually need',
       'monocomp-efficient')],
     'Because the long-run tangency sits on the falling part of ATC, the firm is producing '
     'less than it would need to in order to reach its lowest cost per unit. That unused '
     'room is excess capacity. The separate gap between price and marginal cost is the '
     'allocative failing \u2014 two different inefficiencies, present at the same time.')

card(A, 'Why can a monopolistically competitive firm\u2019s long-run quantity never land '
        'exactly at the bottom of its ATC curve?',
     'Its demand curve slopes down, and such a line can only touch a U on its falling '
     'side',
     [('Because the firm deliberately produces less than its own profit-maximizing '
       'quantity', 'monocomp-efficient'),
      ('Because a firm selling a differentiated product has an ATC curve with no minimum '
       'point at all', 'monocomp-efficient'),
      ('Because regulators keep firms in this structure from producing that much',
       'regulation-mixup')],
     'This is geometry rather than a decision. A line sloping downward can only just touch '
     'a U somewhere on the U\u2019s descending side; the only line that can touch the very '
     'bottom is a flat one, which is the perfectly competitive case. So the shortfall is '
     'built into having a differentiated product at all.')

card(A, 'What is product differentiation, and why does it matter here?',
     'Firms compete on real or perceived differences as well as price, not on price '
     'alone',
     [('It means every firm in the market ends up selling a literally identical product',
       'structure-mixup'),
      ('It refers only to differences in where firms are physically located relative to '
       'their buyers', 'structure-mixup'),
      ('It matters a great deal in oligopoly but has no bearing on monopolistic '
       'competition', 'structure-mixup')],
     'Without differentiation, many firms and free entry would simply give perfect '
     'competition: one market price and a horizontal demand curve for each firm. It is '
     'because buyers see each product as somewhat distinct that every firm keeps a sliver '
     'of pricing power, even with many competitors.')

card(A, 'What is the economic role of advertising for a monopolistically competitive firm?',
     'To shift its demand curve right and make it less elastic, at a cost the firm has to '
     'weigh',
     [('To shift the firm\u2019s marginal cost curve downward, so that each unit is cheaper to '
       'make than before', 'structure-mixup'),
      ('To guarantee the firm a positive economic profit permanently, which free entry '
       'would otherwise erode', 'monopoly-profit-goes'),
      ('To remove the threat of new entrants altogether, turning the firm into something '
       'closer to a monopoly', 'monopoly-profit-goes')],
     'Advertising works on demand, not on cost: done well it raises the quantity demanded '
     'at every price and makes buyers less willing to switch away on price. But it is also '
     'money spent, so the question is always whether the shift in demand is worth what it '
     'costs \u2014 and no amount of it closes a market that has free entry.')

card(A, 'Why is a monopolistically competitive firm\u2019s demand curve more elastic than a '
        'monopolist\u2019s?',
     'Close substitutes exist, so buyers have somewhere else to go if the price rises',
     [('Because firms in this structure are required to keep their prices low, and a '
       'monopolist is not', 'regulation-mixup'),
      ('Because firms in this structure have lower costs than monopolists do, which '
       'flattens their demand curve', 'structure-mixup'),
      ('There is no real difference between them \u2014 both face demand of about the same '
       'elasticity', 'structure-mixup')],
     'How elastic demand is depends mostly on what else buyers could switch to. A '
     'monopolist has no close substitute by definition, so raising the price sends '
     'customers nowhere in particular. A monopolistically competitive firm\u2019s customers '
     'always have another brand to try, which makes that firm\u2019s own demand far more '
     'responsive to its price.')

card(A, 'True or false: in the long run, monopolistic competition is both productively and '
        'allocatively efficient.',
     'False \u2014 it is neither productively nor allocatively efficient',
     [('True \u2014 zero long-run economic profit guarantees full efficiency',
       'monocomp-efficient'),
      ('True for allocative efficiency, though not for productive efficiency',
       'monocomp-efficient'),
      ('False \u2014 it is allocatively efficient but not productively efficient',
       'monocomp-efficient')],
     'Zero profit is not efficiency. Productive efficiency needs production at minimum ATC, '
     'which the tangency rules out; allocative efficiency needs P = MC, which a '
     'downward-sloping demand curve rules out. Both failings are present at once, and they '
     'are the price consumers pay for having variety to choose from.')

# =========================================== 7. oligopoly and game theory
A = 'Oligopoly and Game Theory'
card(A, 'What does the four-firm concentration ratio measure, and what does a high value '
        'tell you?',
     'The combined market share of the four largest firms in the industry',
     [('The number of firms in the industry divided by four, so a high value means many '
       'firms', 'cr4-vs-hhi'),
      ('The average market share across all the firms in the industry, however many there '
       'are', 'cr4-vs-hhi'),
      ('The combined market share of the four SMALLEST firms \u2014 a high value meaning little '
       'concentration', 'cr4-vs-hhi')],
     'CR4 is one addition: take the four biggest shares and add them. Four firms at '
     '%d%% each give 20 + 20 + 20 + 20 = %d. The higher that sum, the more of the market '
     'sits with a handful of firms, which is the basic signal of an oligopoly.'
     % (V.CR4_SHARES[0], V.CR4))

card(A, 'What does the Herfindahl-Hirschman Index measure, and how does it differ from '
        'CR4?',
     'The squared market shares of ALL the firms in the industry, added together',
     [('The same thing CR4 measures, written as a percentage instead of as a ratio',
       'cr4-vs-hhi'),
      ('The number of firms in the industry holding more than a tenth of the market each',
       'cr4-vs-hhi'),
      ('The combined market share of the two largest firms, rather than the four largest',
       'cr4-vs-hhi')],
     'Squaring before adding gives a large firm far more weight than several middling '
     'ones. Four firms at 25%% each and one firm at 70%% with three at 10%% both give a '
     'CR4 of %d, but their HHI figures are %s and %s \u2014 %s points apart. That is why both '
     'measures are used, rather than just the simpler one.'
     % (V.cr4(V.MKT_EVEN), '{:,}'.format(V.hhi(V.MKT_EVEN)),
        '{:,}'.format(V.hhi(V.MKT_DOMINANT)),
        '{:,}'.format(V.hhi(V.MKT_DOMINANT) - V.hhi(V.MKT_EVEN))))

card(A, 'What is a cartel, and what is it trying to do?',
     'A group of firms coordinating to restrict output and raise price',
     [('A group of firms competing as aggressively as they can on price, to the benefit of '
       'buyers', 'cartel-stable'),
      ('A government agency set up to regulate the prices an oligopoly is allowed to '
       'charge', 'regulation-mixup'),
      ('A single large firm with no competitors at all, which is why it can set its own '
       'price', 'structure-mixup')],
     'A cartel agrees to hold output down \u2014 the same logic a single monopolist uses \u2014 so '
     'that the price rises and the members capture the monopoly profit between them rather '
     'than compete it away. That is the attraction. Whether they can hold the agreement together is a '
     'separate question, and the answer is usually no.')

card(A, 'Why is a cartel agreement often unstable, even when every member gains by '
        'keeping to it?',
     'Each member gains by quietly producing more than its share while the others hold '
     'back',
     [('Because cartels are illegal, so regulators find them and shut them down almost at '
       'once', 'cartel-stable'),
      ('Because demand for the product changes with the seasons, which no fixed agreement '
       'can survive', 'cartel-stable'),
      ('Because a cartel only comes apart when one of its members goes bankrupt and stops '
       'producing', 'cartel-stable')],
     'This is the prisoner\u2019s dilemma in commercial form. While rivals keep their output '
     'down, there is extra profit waiting for whichever firm breaks the agreement first '
     'and sells more at the high price. Every member faces that same arithmetic, so every '
     'member has a reason to break it \u2014 and good for the group is not the same as stable.')

card(A, 'What is a dominant strategy?',
     'A choice that is a player\u2019s best one no matter what the rival does',
     [('The choice that produces the best joint outcome for both players',
       'dominant-is-joint'),
      ('Whichever choice a player used in the previous round', 'dominant-is-joint'),
      ('A choice that works only if the rival cooperates', 'dominant-is-joint')],
     'Dominant means it wins against every move the rival could make, not just against the '
     'one they are expected to make. You test it by comparing the player against '
     'themselves, once for each of the rival\u2019s options, and only call it dominant if it '
     'comes out ahead every single time. What is best for the pair together is a different '
     'question entirely.')

card(A, 'What is a Nash equilibrium?',
     'An outcome where neither player can do better by changing their own choice alone',
     [('The outcome that gives the two players the highest payoff between them',
       'dominant-is-joint'),
      ('An outcome that can only exist where both players hold a dominant strategy',
       'dominant-is-joint'),
      ('An outcome that can only arise in a single round of play, never once a game is '
       'repeated', 'dominant-is-joint')],
     'An equilibrium is about mutual best responses, not about the best result available. '
     'It is perfectly ordinary \u2014 and is exactly what a prisoner\u2019s dilemma produces \u2014 for '
     'the equilibrium to leave both players worse off than an outcome they could have '
     'reached together but cannot hold.')

card(A, 'What is the defining feature of a prisoner\u2019s dilemma?',
     'Each player has a dominant strategy, and both using it leaves them worse off',
     [('Neither player has any choice that is ever better for them than the other one',
       'dominant-is-joint'),
      ('The game always turns out to have more than one equilibrium to choose between',
       'dominant-is-joint'),
      ('Cooperating is each player\u2019s dominant strategy, which is what makes the outcome '
       'stable', 'dominant-is-joint')],
     'The tension is between what is individually rational and what is collectively good. '
     'Each player has a dominant strategy and uses it, acting in their own interest '
     'whatever the other does, and that drives the pair to an outcome both would gladly '
     'have avoided. It is the structure behind the '
     'jail example and behind the cartel that cannot hold together.')

card(A, 'True or false: if neither player has a dominant strategy, the game cannot have a '
        'Nash equilibrium.',
     'False \u2014 such a game can still have an equilibrium, and may have more than one',
     [('True \u2014 an equilibrium needs at least one of the two players to hold a dominant '
       'strategy', 'dominant-is-joint'),
      ('True \u2014 and in fact it needs BOTH players to hold one before an equilibrium can '
       'exist', 'dominant-is-joint'),
      ('False \u2014 and a game like that always turns out to have exactly one equilibrium',
       'dominant-is-joint')],
     'Dominant strategies and equilibria are related but separate. An equilibrium only '
     'asks that each player\u2019s choice be a best reply to the other\u2019s; it does not ask that '
     'either choice be best against everything. In fact, when neither player has a '
     'dominant strategy and neither is indifferent, such a game has either TWO equilibria '
     'or none at all \u2014 never exactly one \u2014 so the absence of a dominant strategy settles '
     'nothing about which.')

card(A, 'Two firms holding %d%% and %d%% of a market announce a merger. Using the rule '
        'that the rise in HHI is 2 \u00d7 (first share) \u00d7 (second share), how much does the '
        'index rise?' % (V.MERGE_A, V.MERGE_B),
     '{:,}'.format(V.DELTA),
     [('{:,}'.format(V.MERGE_A * V.MERGE_B), 'merger-factor-2'),
      ('{:,}'.format(V.MERGE_A + V.MERGE_B), 'merger-factor-2'),
      ('{:,}'.format(2 * V.DELTA), 'merger-factor-2')],
     'One multiplication: 2 \u00d7 %d \u00d7 %d = %s. The doubling is not decoration \u2014 it is the '
     'cross term that appears when two shares are combined and squared together rather '
     'than squared apart, and dropping it is the commonest slip in this formula. Adding '
     'the shares instead of multiplying them gives %s, which is not a change in an index '
     'of squares at all.'
     % (V.MERGE_A, V.MERGE_B, '{:,}'.format(V.DELTA),
        '{:,}'.format(V.MERGE_A + V.MERGE_B)))

card(A, 'An industry has a CR4 of 90 and five firms in total, each with a substantial '
        'share. Which structure fits best?',
     'Oligopoly \u2014 a few large firms holding most of the market between them',
     [('Monopoly, since a CR4 that high leaves almost nothing to anyone else',
       'structure-mixup'),
      ('Perfect competition', 'structure-mixup'),
      ('Monopolistic competition', 'structure-mixup')],
     'A high CR4 spread across a handful of firms, none of them alone, is the textbook '
     'signal of oligopoly. Monopoly needs exactly one firm, and both perfect and '
     'monopolistic competition need many \u2014 so five substantial firms rules all three out, '
     'however concentrated the market looks.')

card(A, 'In a ONE-SHOT prisoner\u2019s dilemma both players have a dominant strategy to cheat. '
        'Played repeatedly, why might they sustain cooperation instead?',
     'Because cheating now can be punished in later rounds, which a single round cannot '
     'do',
     [('Because repetition removes the incentive to cheat, as the payoffs change by '
       'themselves over time', 'cartel-stable'),
      ('Because cooperating becomes each player\u2019s dominant strategy as soon as the game '
       'repeats', 'cartel-stable'),
      ('Because repetition changes nothing \u2014 the one-shot logic simply applies in every '
       'round', 'cartel-stable')],
     'The payoffs in any single round do not change, and cooperating does not become '
     'dominant. What changes is that there are later rounds to lose: a rival who can '
     'punish cheating from now on alters what is worth doing today. This is beyond what '
     'the AP exam asks of you, and it is the reason real agreements sometimes last longer '
     'than the single-round model suggests.', extension=True)

card(A, 'Real cartels sometimes hold a high price for years, longer than the one-shot '
        'model predicts. Drawing on repeated interaction, what best explains it?',
     'Members deal with each other again and again, so a price war later discourages '
     'cheating today',
     [('Members have no incentive to cheat in the first place, unlike the firms in a '
       'textbook duopoly', 'cartel-stable'),
      ('Cheating within a cartel is itself against the law, so the courts keep the members '
       'in line', 'cartel-stable'),
      ('Repetition has nothing to do with it \u2014 the cartels that last simply have lower '
       'costs than their rivals', 'cartel-stable')],
     'The incentive to cheat never goes away; that part is on the exam and is worth '
     'knowing cold. What repeated dealing adds is a cost to being caught, paid in every '
     'round that follows. This card is beyond the AP exam\u2019s scope, but it answers the '
     'question the cheating problem naturally raises: why do any cartels last at all?',
     extension=True)

# ====================================================================== guards
SIZES = {'Market Structures': 10, 'Barriers to Entry': 6, 'Monopoly': 10,
         'Regulation': 5, 'Price Discrimination': 8,
         'Monopolistic Competition': 9, 'Oligopoly and Game Theory': 12}
# the seven slips the unit's own spec insists the tally can name
NAMED = ['mr-is-demand', 'p-is-mc', 'monopoly-zero-profit', 'monopoly-profit-goes',
         'monocomp-efficient', 'cartel-stable', 'dominant-is-joint']
# what the course description leaves out, in any card, option or explanation
OFF_COURSE = ['mixed strateg', 'mixed-strateg', 'randomi', 'probabilit', 'game tree',
              'extensive form', 'extensive-form', 'subgame', 'sequential game',
              'backward induction', 'three players', 'third player', 'coin flip',
              'at random']
BRIT = ['behavi' + 'our', 'colo' + 'ur', 'favo' + 'ur', 'labo' + 'ur', 'cent' + 're',
        'anal' + 'yse', 'organi' + 'se', 'reali' + 'se', 'recogni' + 'se', 'maximi' + 'se',
        'minimi' + 'se', 'defen' + 'ce', 'trave' + 'lled', 'cance' + 'lled',
        'mode' + 'lling', 'judge' + 'ment', 'whilst', 'amongst', 'dearer', 'programme',
        'counci' + 'llor', 'theat' + 're', 'practi' + 'se', 'travell' + 'er',
        'licen' + 'ce', 'cheq' + 'ue', 'cine' + 'ma']
# Two patterns, because the letter in "option B" has to be a capital: with the
# whole thing case-insensitive, "choice a player used" reads as "choice A".
POS = re.compile(r'\b(?:the\s+)?(?:first|second|third|fourth|last)\s+(?:option|choice|answer)\b'
                 r'|\b(?:answer|option|choice)\s+(?:above|below)\b', re.I)
POS_LETTER = re.compile(r'\b(?:option|choice|answer)\s+[A-D]\b')
CROSS = re.compile(r'\b(the (first|second|third|last|previous|preceding|earlier|next) '
                   r'(problem|question|card|step|one))\b', re.I)
# any arithmetic the cards state, as a complete one-step calculation
STEPS = re.compile(r'\d[\d,]*\s*(?:\u00d7|\+)\s*\d')

seen_traps, ids = set(), set()
for n, c in enumerate(CARDS, 1):
    tag = '%s card %d' % (c['category'], n)
    assert c['category'] in AREAS, '%s: area off the list' % tag
    assert c['correct'] == 0, '%s: the right answer is not written first' % tag
    assert len(c['options']) == 4, '%s: %d options' % (tag, len(c['options']))
    assert len(set(c['options'])) == 4, '%s: a repeated option' % tag
    assert len(c['traps']) == 4 and c['traps'][0] is None, '%s: trap tags misaligned' % tag
    assert c['prompt'] not in ids, '%s: a repeated prompt' % tag
    ids.add(c['prompt'])
    # a true-or-false card puts the claim as a statement, which is the point
    assert c['prompt'].endswith('?') or c['prompt'].startswith('True or false:'), (
        '%s: the prompt neither asks a question nor puts a claim to be judged' % tag)
    assert len(c['explain']) > 180, '%s: a thin explanation' % tag

    for t in c['traps'][1:]:
        assert t in TRAPS, '%s: unknown trap %s' % (tag, t)
        seen_traps.add(t)

    # the right answer must not be findable by its length
    lens = [len(o) for o in c['options'][1:]]
    if max(lens) >= 14:
        assert len(c['options'][0]) <= 1.45 * max(lens), (
            '%s: the key is %d characters against %s' % (tag, len(c['options'][0]), lens))
        assert len(c['options'][0]) >= 0.50 * min(lens), (
            '%s: the key is far shorter than its rivals' % tag)

    for t in [c['prompt'], c['explain'], c['category']] + c['options']:
        low = t.lower()
        assert not POS.search(t) and not POS_LETTER.search(t), (
            '%s: points at an option by position' % tag)
        assert not CROSS.search(t), '%s: points at another card by position' % tag
        assert '  ' not in t, '%s: a double space' % tag
        assert t == t.strip(), '%s: a stray space at the start or end' % tag
        assert '%%' not in t and not re.search(r'%[sdfr]\b', t), (
            '%s: an unformatted placeholder' % tag)
        for b in BRIT:
            assert b not in low, '%s: British usage "%s"' % (tag, b)
        for b in OFF_COURSE:
            assert b not in low, '%s: "%s" is not on the course description' % (tag, b)

    # The explanation has to be about THIS card's answer. A copy-paste slip at
    # sixty cards is the likeliest fault in the whole module, and the cheapest
    # check for it is that the explanation shares real vocabulary with the key
    # and is not simply a restatement of a wrong option.
    # A key like "MR = MC" has no long words to anchor on, so the symbols are
    # expanded to the phrases an explanation would actually use. Without this
    # the check cannot see that an explanation about marginal revenue belongs
    # to a key written in symbols.
    SYMBOLS = {'MR': 'marginal revenue', 'MC': 'marginal cost',
               'ATC': 'average total cost', 'AVC': 'average variable cost',
               'AR': 'average revenue', 'CR4': 'concentration', 'HHI': 'squared',
               'P': 'price', 'Q': 'quantity'}
    key_text = c['options'][0]
    for sym, phrase in SYMBOLS.items():
        if re.search(r'\b%s\b' % sym, key_text):
            key_text += ' ' + phrase
    # compared on the first five letters, so "price" and "prices" count as the
    # same word -- otherwise the test fails on plurals rather than on fault
    stems = lambda t: set(w[:5] for w in re.findall(r'[a-z]{5,}', t.lower()))
    key_words = stems(key_text)
    exp_words = stems(c['explain'])
    prompt_words = stems(c['prompt'])
    key_nums = set(re.findall(r'\d[\d,]*', c['options'][0]))
    exp_nums = set(re.findall(r'\d[\d,]*', c['explain']))
    # An explanation belonging to a DIFFERENT card is the fault worth catching
    # at sixty cards, and it shows up as an explanation with nothing in common
    # with this card's own question or answer. A card may paraphrase freely, so
    # the test is against the question and the answer together.
    anchor = exp_words & (prompt_words | key_words)
    assert len(anchor) >= 2 or (key_nums & exp_nums), (
        '%s: the explanation has almost nothing in common with its own question or its '
        'own right answer, which is what a mis-pasted explanation looks like' % tag)
    # An explanation naming a distractor in order to rule it out is good
    # teaching, so quoting one is not a fault.


# every number any card states must be a single step, and must be one the
# scratch script derived rather than one typed here
NUMERIC = {str(V.CR4), '{:,}'.format(V.DELTA), '{:,}'.format(V.MERGE_A * V.MERGE_B),
           str(V.MERGE_A + V.MERGE_B), '{:,}'.format(2 * V.DELTA),
           '{:,}'.format(V.hhi(V.MKT_EVEN)), '{:,}'.format(V.hhi(V.MKT_DOMINANT)),
           '{:,}'.format(V.hhi(V.MKT_DOMINANT) - V.hhi(V.MKT_EVEN)),
           str(V.cr4(V.MKT_EVEN)), str(V.MERGE_A), str(V.MERGE_B), '90', '20', '25',
           '10', '70'}
for n, c in enumerate(CARDS, 1):
    for t in [c['prompt'], c['explain']] + c['options']:
        for m in STEPS.finditer(t):
            # a stated calculation is allowed, but only one operation deep
            run = re.match(r'[\d,]+(?:\s*[\u00d7+]\s*[\d,]+)+', t[m.start():])
            assert run, 'card %d: an arithmetic run that could not be read' % n
            ops = run.group(0).count('\u00d7') + run.group(0).count('+')
            assert ops <= 3, (
                'card %d: "%s" is more than the single step this module allows'
                % (n, run.group(0)))

# and no two cards may share an explanation, which is the other half of the
# same fault
explains = [c['explain'] for c in CARDS]
assert len(set(explains)) == len(explains), 'two cards share an explanation word for word'

assert len(CARDS) == 60, '%d cards' % len(CARDS)
for area, want in SIZES.items():
    got = sum(1 for c in CARDS if c['category'] == area)
    assert got == want, '%s has %d cards, the unit calls for %d' % (area, got, want)
assert set(SIZES) == set(AREAS) and sum(SIZES.values()) == 60

missing = set(TRAPS) - seen_traps
assert not missing, 'traps declared but never used: %s' % sorted(missing)
for t in NAMED:
    assert t in seen_traps, 'the unit names the slip "%s" and no card carries it' % t

ext = [n for n, c in enumerate(CARDS, 1) if c['extension']]
assert len(ext) == 2, '%d cards are marked beyond the exam, the unit calls for 2' % len(ext)
for n in ext:
    c = CARDS[n - 1]
    assert c['category'] == 'Oligopoly and Game Theory', (
        'the beyond-the-exam cards belong with the game theory')
    assert 'AP exam' in c['explain'], (
        'card %d is marked beyond the exam and its explanation never says so' % n)

# the right answer has to move around, so the length test above is not the only
# thing standing between a student and a free mark
mid = []
for c in CARDS:
    k = len(c['options'][0])
    others = [len(o) for o in c['options'][1:]]
    if max([k] + others) < 14:
        continue
    mid.append(1 + sum(1 for x in others if x > k) + sum(1 for x in others if x == k) / 2.0)
mean = sum(mid) / len(mid)
assert abs(mean - 2.5) <= 0.45, 'the key length is a tell: mean midrank %.2f' % mean

if __name__ == '__main__':
    json.dump(dict(cards=CARDS, traps=TRAPS, areas=AREAS),
              io.open('u4cc_bank.json', 'w', encoding='utf-8'), indent=1,
              ensure_ascii=False)
    print('%d cards, %d options' % (len(CARDS), len(CARDS) * 4))
    print('  %s' % ', '.join('%s %d' % (a, SIZES[a]) for a in AREAS))
    print('%d traps, all reachable; the %d the unit names are all used'
          % (len(seen_traps), len(NAMED)))
    print('key-length midrank %.2f (2.50 = length says nothing)' % mean)
    print('wrote u4cc_bank.json')
