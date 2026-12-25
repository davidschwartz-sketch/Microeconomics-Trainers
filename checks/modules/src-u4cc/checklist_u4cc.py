# -*- coding: utf-8 -*-
"""The build brief's checklist, re-derived from the SHIPPED page.

Nothing here imports the build: it parses the card bank back out of the
published HTML, so what it checks is the file a student opens.
"""
import io, json, re, sys

HTML = io.open('/home/user/Microeconomics-Trainers/unit4-concepts-check.html',
               encoding='utf-8').read()
CARDS = json.loads(re.search(r'const CARDS = (\[.*?\n\]);\n', HTML, re.S).group(1))
TRAPS = json.loads(re.search(r'const TRAPS = (\{.*?\n\});\n', HTML, re.S).group(1))
AREAS = json.loads(re.search(r'const AREAS = (\[.*?\]);\n', HTML, re.S).group(1))
VISIBLE = HTML[:HTML.index('<script>')]

fails = []
def check(label, cond, detail=''):
    print('  %s  %s%s' % ('[x]' if cond else '[ ] FAIL', label,
                          ('  -- ' + detail) if detail else ''))
    if not cond:
        fails.append(label)

print('\nRE-DERIVED FROM THE SHIPPED PAGE\n')

WANT = [('Market Structures', 10), ('Barriers to Entry', 6), ('Monopoly', 10),
        ('Regulation', 5), ('Price Discrimination', 8),
        ('Monopolistic Competition', 9), ('Oligopoly and Game Theory', 12)]
counts = {}
for c in CARDS:
    counts[c['category']] = counts.get(c['category'], 0) + 1
check('All 60 cards present, grouped 10/6/10/5/8/9/12',
      len(CARDS) == 60 and all(counts.get(a) == n for a, n in WANT)
      and [a for a, _ in WANT] == AREAS,
      '%d cards; %s' % (len(CARDS), '/'.join(str(counts.get(a, 0)) for a, _ in WANT)))

# every card's right answer is index `correct`, and the explanation is its own
bad = [i + 1 for i, c in enumerate(CARDS)
       if c['correct'] != 0 or len(set(c['options'])) != 4
       or c['traps'][c['correct']] is not None]
stem = lambda t: set(w[:5] for w in re.findall(r'[a-z]{5,}', t.lower()))
SYM = {'MR': 'marginal revenue', 'MC': 'marginal cost', 'ATC': 'average total cost',
       'CR4': 'concentration', 'HHI': 'squared', 'P': 'price', 'Q': 'quantity'}
orphan = []
for i, c in enumerate(CARDS, 1):
    key = c['options'][c['correct']]
    for sym, phrase in SYM.items():
        if re.search(r'\b%s\b' % sym, key):
            key += ' ' + phrase
    if len(stem(c['explain']) & (stem(c['prompt']) | stem(key))) < 2 \
       and not (set(re.findall(r'\d[\d,]*', c['options'][c['correct']]))
                & set(re.findall(r'\d[\d,]*', c['explain']))):
        orphan.append(i)
check('Every "correct" index matches its own explanation',
      not bad and not orphan,
      'misaligned: %s; unanchored: %s' % (bad, orphan) if (bad or orphan)
      else 'all 60 anchored to their own question and answer')

merger = [c for c in CARDS if re.search(r'merger', c['prompt'], re.I) and 'HHI' in c['prompt']]
check('Card 7.9 merger math: 2 x 20 x 15 = 600 (not 300, not 1,200)',
      len(merger) == 1 and merger[0]['options'][merger[0]['correct']] == '600'
      and set(merger[0]['options']) == {'600', '300', '35', '1,200'},
      'options %s' % (merger[0]['options'] if merger else 'card not found'))

cr4 = [c for c in CARDS if re.search(r'four-firm concentration ratio', c['prompt'], re.I)]
check('Card 7.1 CR4 worked example: 20 + 20 + 20 + 20 = 80',
      len(cr4) == 1 and '20 + 20 + 20 + 20 = 80' in cr4[0]['explain'])

BANNED = ['mixed strateg', 'randomi', 'probabilit', 'game tree', 'extensive form',
          'subgame', 'sequential game', 'backward induction', 'three players',
          'third player', 'coin flip', 'at random']
hit = [b for b in BANNED if b in HTML.lower()]
steps = []
for i, c in enumerate(CARDS, 1):
    for t in [c['prompt'], c['explain']] + c['options']:
        for run in re.findall(r'\d[\d,]*(?:\s*[\u00d7+]\s*\d[\d,]*)+', t):
            if len(re.findall(r'[\u00d7+]', run)) > 3:
                steps.append((i, run))
check('No mixed-strategy, game-tree or >2-player content, and no multi-step arithmetic',
      not hit and not steps, 'found %s %s' % (hit, steps) if (hit or steps) else '')

ext = [i + 1 for i, c in enumerate(CARDS) if c['extension']]
check('The two course-extension cards are visibly labeled',
      len(ext) == 2
      and 'Course extension &mdash; not on the AP exam.' in VISIBLE
      and all(re.search(r'AP exam', CARDS[i - 1]['explain']) for i in ext),
      'cards %s, with a banner in the markup' % ext)

check('Trap tally renders alongside the per-category Area / Score table',
      'slipLine' in VISIBLE and 'trapBody' in VISIBLE and 'resultsBody' in VISIBLE
      and len(TRAPS) >= 7,
      '%d trap tags' % len(TRAPS))
NAMED = ['Confused marginal revenue with demand', 'Confused price with marginal cost',
         'Said a monopoly earns zero profit',
         'Said a monopoly\u2019s long-run profit is competed away',
         'Called monopolistic competition efficient', 'Took a cartel to be stable',
         'Took a dominant strategy to be the best joint outcome']
used = set(t for c in CARDS for t in c['traps'] if t)
check('All seven slips the unit names are reachable',
      all(any(TRAPS.get(t) == n for t in used) for n in NAMED),
      '%d of the 7 named' % sum(1 for n in NAMED if any(TRAPS.get(t) == n for t in used)))

check('End-screen caveat refers to Unit 4, not Unit 3',
      'Unit 4 vocabulary' in VISIBLE and 'Unit 3' not in VISIBLE)
check('Both required footer lines present verbatim',
      'This is practice feedback, not an AP score prediction.' in VISIBLE
      and ('AP&reg; is a trademark registered by the College Board, which is not '
           'affiliated with and does not endorse this product.') in VISIBLE)
check('No toggle button exists anywhere',
      not any(t in HTML for t in
              ['AP-style', 'AP Exam Difficulty', 'lvl1Btn', 'lvl2Btn', 'Helpful Review']))
PAL = {'--bg': '#FBF6EE', '--surface': '#FFFFFF', '--surface-alt': '#F4EBDA',
       '--border': '#E7DCC6', '--ink': '#2B2118', '--ink-soft': '#6B5D4C',
       '--accent': '#D9A441', '--correct': '#2F7D4F', '--correct-soft': '#E5F2E9',
       '--incorrect': '#C23B3B', '--incorrect-soft': '#FBEAEA'}
missing = [k for k, v in PAL.items() if ('%s: %s' % (k, v)) not in HTML]
check('Palette exact, system fonts only, self-contained',
      not missing and '-apple-system' in HTML and 'Georgia' not in HTML
      and '@font-face' not in HTML and 'localStorage' not in HTML
      and 'https://' not in HTML, 'missing: %s' % missing if missing else '')

print('')
if fails:
    print('  %d CHECKLIST ITEM(S) FAILED' % len(fails))
    sys.exit(1)
print('  all verified')
