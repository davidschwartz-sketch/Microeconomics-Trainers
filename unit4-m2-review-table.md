# Unit 4, Module 2 — Monopoly: From Demand to Profit

**Review table — nothing has been built yet.** Ten problems, 48 steps. Every number below was derived from the problem’s primitives in `verify_mono.py` and asserted there; every distractor is COMPUTED from the error it represents, so the trap tally can say truthfully which slip a student made.

Each step shows the **Helpful Review** wording first and the **AP Exam Difficulty** wording beneath it in italics. ✅ marks the key.

## Bands

| From | Band |
| --- | --- |
| 90% | Exam-ready |
| 70% | Solid |
| 55% | Developing |
| 0% | Not yet |

## The traps being tallied

| Tag | The mistake |
| --- | --- |
| `competitive-q` | Uses the price-taker rule (demand crosses MC) instead of MR = MC |
| `figure-swap` | Reports one of the problem’s other figures — a quantity as a price, a total as a per-unit, a cost as a price |
| `monopoly-always-profits` | Assumes a monopolist cannot lose money |
| `mr-always-positive` | Assumes another unit always adds revenue — ignores that MR falls to zero and then goes negative |
| `mr-equals-p` | Treats MR as the demand curve — the price-taker assumption from Unit 3 |
| `price-off-mr-mc` | Reads the price off MR or MC instead of up to demand |
| `profit-minus-mc` | Computes profit as (P − MC) × Q instead of (P − ATC) × Q |
| `reads-wrong-row` | Misreads the whole-unit rule — stops a unit early, or takes one unit too many |
| `revenue-max` | Maximizes revenue (MR = 0) instead of profit (MR = MC) |
| `shutdown-rule` | Applies the long-run (ATC) test where the short-run (AVC) test belongs |
| `slope-not-doubled` | Keeps demand’s own slope (or moves the intercept) instead of doubling the slope |
| `wrong-rectangle` | Bounds the rectangle with the wrong pair of curves, or reports a per-unit figure as a total |

---

## M1 — The patented cartridge

*Clearwell holds the patent on a water-filtration cartridge, so it is the only seller. Demand for the cartridges is P = 20 − Q, each one costs $4 to make, and the patent and the plant cost $16 a day whatever Clearwell produces.*

`P = 20 − Q · MC = $4 · FC = $16`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **1.1** | Demand is P = 20 − Q. Marginal revenue has the same vertical intercept and twice the slope. What is Clearwell’s MR curve?<br>*Write the marginal revenue curve for P = 20 − Q.* | ✅ **MR = 20 − 2Q** | — |
|  |  | MR = 20 − Q | `mr-equals-p`<br>That is the demand curve itself. For a price taker P = MR, but a monopolist has to cut the price on EVERY unit to sell one more, so its MR lies below demand at every quantity past the first. |
|  |  | MR = 10 − Q | `slope-not-doubled`<br>This halves the intercept and leaves the slope alone — backwards. The intercept stays at 20; it is the SLOPE that doubles, from 1 to 2. |
|  |  | MR = 40 − 2Q | `slope-not-doubled`<br>The slope is right but the intercept has been doubled too. MR starts at the same place as demand and falls away twice as fast: MR = 20 − 2Q. |
| **1.2** | Set MR = MC and solve: 20 − 2Q = 4. At what quantity does Clearwell maximize profit?<br>*Calculate the profit-maximizing quantity. Show your work.* | ✅ **Q = 8** | — |
|  |  | Q = 16 | `competitive-q`<br>That is where DEMAND crosses MC — the quantity a competitive industry would reach. A monopolist stops where its own MR crosses MC, which is a smaller quantity. |
|  |  | Q = 10 | `revenue-max`<br>That is where MR = 0, the quantity that brings in the most REVENUE. Clearwell wants the most profit, and the last four of those units each cost $4 to make while adding less than $4 to revenue. |
|  |  | Q = 12 | `figure-swap`<br>Check the algebra: 20 − 2Q = 4 gives 2Q = 16, not 2Q = 24. The 16 is what is left after taking the $4 off the intercept. |
| **1.3** | Clearwell makes 8 cartridges. Read the PRICE straight up to the demand curve at that quantity. What is it?<br>*State the price Clearwell charges, and say which curve you read it from.* | ✅ **$12** | — |
|  |  | $4 | `price-off-mr-mc`<br>That is the height of MR and MC at this quantity, not of demand. MR = MC only locates the QUANTITY; the price is whatever buyers will pay for that quantity, read up to the demand curve. |
|  |  | $8 | `figure-swap`<br>That is the quantity, not the price. At Q = 8 the demand curve sits at P = 20 − 8 = $12. |
|  |  | $10 | `revenue-max`<br>That is the price at the revenue-maximizing quantity of 10. Clearwell is selling 8, where demand stands at $12. |
| **1.4** | ATC = AVC + AFC. Each cartridge costs $4 to make and the $16 of fixed cost is spread over 8 cartridges. What is ATC at that quantity?<br>*Calculate average total cost at the profit-maximizing quantity.* | ✅ **$6** | — |
|  |  | $4 | `wrong-rectangle`<br>That is average VARIABLE cost. The $16 is owed as well, and spread over 8 cartridges it adds $2 to the cost of each one. |
|  |  | $2 | `wrong-rectangle`<br>That is average FIXED cost alone. ATC is the two averages added together: $4 + $2 = $6. |
|  |  | $48 | `figure-swap`<br>That is TOTAL cost, not cost per unit. Divide by the 8 cartridges. |
| **1.5** | Profit = (P − ATC) × Q — the same rectangle as Unit 3. What is Clearwell’s profit?<br>*Calculate Clearwell’s profit. Explain using numbers.* | ✅ **$48** | — |
|  |  | $64 | `profit-minus-mc`<br>This uses MC where ATC belongs. MC is what the LAST cartridge cost; the rectangle’s height is price minus AVERAGE total cost, which carries the fixed $16 as well. |
|  |  | $6 | `wrong-rectangle`<br>That is the profit on ONE cartridge — the height of the rectangle. Multiply by the 8 cartridges to get its area. |
|  |  | $96 | `wrong-rectangle`<br>That is total revenue, with no cost taken off at all. Profit is revenue minus total cost: $96 − $48. |
| **1.6** | Last, the comparison that Module 3 will build on. If this were a competitive industry instead, price would be driven down to MC along the DEMAND curve. What quantity would that be?<br>*Calculate the quantity a competitive market would reach, and compare it with the monopoly quantity.* | ✅ **Q = 16** | — |
|  |  | Q = 8 | `competitive-q`<br>That is the monopoly quantity. Competition pushes output further, until the price buyers pay has fallen all the way to the $4 the last cartridge costs. |
|  |  | Q = 10 | `revenue-max`<br>That is where MR = 0, which is the monopolist’s revenue peak and no part of the competitive answer — competitive firms have no MR curve of their own below demand. |
|  |  | Q = 20 | `figure-swap`<br>That is where demand reaches a price of zero. Competition stops at marginal cost, not at free. |

---

## M2 — The island ferry

*One ferry company holds the license for the crossing to Ash Island, so it is the only way across. Demand for crossings is P = 24 − 2Q, and each crossing costs $4 to run. Its accountant reports that average total cost at the quantity it has chosen is $9.*

`P = 24 − 2Q · MC = $4 · ATC at the chosen Q = $9`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **2.1** | Demand is P = 24 − 2Q. Same intercept, twice the slope. What is MR?<br>*Write the marginal revenue curve for P = 24 − 2Q.* | ✅ **MR = 24 − 4Q** | — |
|  |  | MR = 24 − 2Q | `mr-equals-p`<br>That is demand again. Doubling the slope of 2 gives 4: MR = 24 − 4Q, falling twice as steeply as the price does. |
|  |  | MR = 12 − 2Q | `slope-not-doubled`<br>The intercept has been halved and the slope left alone. It is the other way round: the intercept stays at 24 and the slope doubles. |
|  |  | MR = 48 − 4Q | `slope-not-doubled`<br>The slope is right, but MR shares demand’s vertical intercept — both start at 24. Only the slope doubles. |
| **2.2** | Set 24 − 4Q = 4. How many crossings does the ferry run?<br>*Calculate the profit-maximizing number of crossings. Show your work.* | ✅ **Q = 5** | — |
|  |  | Q = 10 | `competitive-q`<br>That is where demand itself crosses MC — what competition would deliver. The monopolist runs half as many crossings, which is exactly the restriction Module 3 will measure as deadweight loss. |
|  |  | Q = 6 | `revenue-max`<br>That is where MR = 0 and revenue peaks. Each crossing past 5 adds less than the $4 it costs to run. |
|  |  | Q = 4 | `figure-swap`<br>The $4 is the cost of a crossing, not a number of crossings. Solving 24 − 4Q = 4 gives 4Q = 20. |
| **2.3** | Read the price up to demand at Q = 5. What does a crossing sell for?<br>*State the price per crossing, and name the curve it is read from.* | ✅ **$14** | — |
|  |  | $4 | `price-off-mr-mc`<br>That is marginal cost — and the price a COMPETITIVE ferry market would be driven to. A monopolist charges what demand will bear at its chosen quantity. |
|  |  | $5 | `figure-swap`<br>That is the number of crossings. The price is demand’s height there: 24 − 2(5) = $14. |
|  |  | $12 | `revenue-max`<br>That is the price at the revenue-maximizing quantity of 6 crossings, not at the profit-maximizing 5. |
| **2.4** | Now the comparison. If the crossing were competitive instead — price driven down to marginal cost on the DEMAND curve — what quantity and price?<br>*Calculate the competitive quantity and price for this market.* | ✅ **Q = 10 at P = $4** | — |
|  |  | Q = 5 at P = $14 | `competitive-q`<br>Those are the monopoly figures. Competition would push the price down ONTO the demand curve at marginal cost, which is a different point entirely. |
|  |  | Q = 10 at P = $14 | `price-off-mr-mc`<br>The quantity is right, but a competitive market cannot hold the monopoly price: at Q = 10 demand stands at $4. |
|  |  | Q = 12 at P = $0 | `figure-swap`<br>That is where demand hits the quantity axis — where the price is zero, not where it equals the $4 marginal cost. |
| **2.5** | ATC at 5 crossings is $9. Profit = (P − ATC) × Q. What is it?<br>*Calculate the ferry’s profit. Explain using numbers.* | ✅ **$25** | — |
|  |  | $50 | `profit-minus-mc`<br>This uses MC in place of ATC. The $4 is what the last crossing cost to run; the rectangle stands on ATC, which also carries the ferry’s fixed costs. |
|  |  | $5 | `wrong-rectangle`<br>That is the profit on a single crossing. The rectangle is that height times the 5 crossings. |
|  |  | $70 | `wrong-rectangle`<br>That is revenue, not profit — nothing has been taken off for cost. |

---

## M3 — The only 3-D screen in town

*The Palace is the only cinema within fifty miles with a 3-D screen. It can sell 1, 2, 3, 4 or 5 hundred seats a week, and to fill each extra hundred it has to drop the price for EVERYONE: P = 11 − Q. Each hundred seats costs $5 to run, and the projector lease is $6 a week whatever it shows.*

`Table, Q = 1 to 5 · P = 11 − Q · MC = $5 · FC = $6`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **3.1** | Marginal revenue is the CHANGE in total revenue from one more unit. Fill the MR column: what are the five figures?<br>*Complete the marginal revenue column.* | ✅ **10, 8, 6, 4, 2** | — |
|  |  | 10, 9, 8, 7, 6 | `mr-equals-p`<br>That is the price column. For a monopolist the two come apart immediately: selling the 2nd hundred means dropping the price on the 1st hundred too, so the 2nd adds $8 rather than the $9 it sells for. |
|  |  | 10, 18, 24, 28, 30 | `figure-swap`<br>That is total revenue. MR is the DIFFERENCE between one row’s total revenue and the row above it. |
|  |  | 5, 5, 5, 5, 5 | `figure-swap`<br>That is the marginal COST column. MR comes from the revenue side. |
| **3.2** | Take every hundred seats whose MR is at least the $5 it costs. Where does the Palace stop?<br>*Determine the profit-maximizing quantity from the table. Show your work.* | ✅ **Q = 3** | — |
|  |  | Q = 5 | `mr-always-positive`<br>The 4th and 5th hundreds add $4 and $2 of revenue while costing $5 each — real revenue, but less than they cost. Each one shrinks profit. |
|  |  | Q = 4 | `reads-wrong-row`<br>The 4th hundred is the first that does NOT pay: MR = $4 against MC = $5. Stop at the last row where MR is still at least MC. |
|  |  | Q = 2 | `reads-wrong-row`<br>This stops one row early. The 3rd hundred still pays its way — MR = $6 against MC = $5 — so it belongs in. |
| **3.3** | At 3 hundred seats, what does the Palace charge? Read the price column, not the MR column.<br>*State the ticket price at the profit-maximizing quantity.* | ✅ **$8** | — |
|  |  | $5 | `price-off-mr-mc`<br>That is marginal cost. The price comes from the demand side of the table, where Q = 3 sells at $8. |
|  |  | $6 | `price-off-mr-mc`<br>That is the MR of the 3rd hundred — what it ADDED to revenue, not what a seat sells for. Price comes from the P column. |
|  |  | $10 | `figure-swap`<br>That is the price for the first hundred only. To sell 3 hundred the Palace has to drop the price to $8 for all of them. |
| **3.4** | Total revenue at 3 hundred is $24; total cost is the $6 lease plus $5 a hundred. What is the profit?<br>*Calculate the Palace’s weekly profit. Explain using numbers.* | ✅ **$3** | — |
|  |  | $9 | `profit-minus-mc`<br>This is (P − MC) × Q, which quietly drops the $6 lease. Total cost at three hundred is $21, not $15. |
|  |  | $24 | `wrong-rectangle`<br>That is total revenue — what the three hundred seats brought in, with neither the $5-a-hundred running cost nor the $6 lease taken off. |
|  |  | $18 | `wrong-rectangle`<br>This takes off the $6 lease but not the $15 the three hundred seats cost to run. Total cost is both together: $21. |

---

## M4 — The only lab in the county

*Brightpath runs the only accredited water-testing lab in the county — no one else can legally certify a sample. Demand for tests is P = 16 − Q and each test costs $6 to run. Its accountant reports average total cost of $12 at the quantity it has chosen.*

`P = 16 − Q · MC = $6 · ATC at the chosen Q = $12`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **4.1** | Demand is P = 16 − Q. What is MR?<br>*Write the marginal revenue curve for P = 16 − Q.* | ✅ **MR = 16 − 2Q** | — |
|  |  | MR = 16 − Q | `mr-equals-p`<br>That is demand. Only a price taker has MR sitting on its demand curve; a monopolist’s MR falls away twice as fast. |
|  |  | MR = 8 − Q | `slope-not-doubled`<br>The intercept has been halved instead of the slope doubled. MR starts where demand starts and falls away twice as fast, so the intercept is untouched. |
|  |  | MR = 32 − 2Q | `slope-not-doubled`<br>The slope is right, but MR starts where demand starts — at 16 — and only the slope doubles. Both lines leave the price axis from the same point. |
| **4.2** | Set 16 − 2Q = 6. How many tests?<br>*Calculate the profit-maximizing quantity. Show your work.* | ✅ **Q = 5** | — |
|  |  | Q = 10 | `competitive-q`<br>That is demand crossing MC — the competitive answer. Brightpath has no competitors to push it there. |
|  |  | Q = 8 | `revenue-max`<br>That is where MR = 0 and revenue is largest. Tests beyond 5 cost $6 each and add less than $6. |
|  |  | Q = 11 | `figure-swap`<br>That is the PRICE this firm will end up charging, not the number of tests. |
| **4.3** | Read up to demand at Q = 5. What does Brightpath charge?<br>*State the price charged per test.* | ✅ **$11** | — |
|  |  | $6 | `price-off-mr-mc`<br>That is marginal cost, where MR met MC. The price is read up to DEMAND. |
|  |  | $12 | `price-off-mr-mc`<br>That is average total cost. A firm does not get to charge its costs — the price is whatever demand will bear, and here demand only reaches $11. |
|  |  | $5 | `figure-swap`<br>That is the number of tests, not a price. The price is demand’s height at that quantity: 16 − 5 = $11. |
| **4.4** | ATC is $12 and the price is $11. Profit = (P − ATC) × Q. What is the result?<br>*Calculate Brightpath’s profit or loss. Explain using numbers.* | ✅ **A LOSS of $5** | — |
|  |  | A PROFIT of $5 | `wrong-rectangle`<br>The size is right and the sign is not. Price $11 minus ATC $12 is NEGATIVE $1 a test: the rectangle sits below the price line, and it is red. |
|  |  | A PROFIT of $25 | `profit-minus-mc`<br>This uses MC instead of ATC. Each test does bring in $5 more than it costs to RUN, but that $5 a test never covers the rest of what the lab costs to keep open. |
|  |  | $0 — a monopolist cannot lose money | `monopoly-always-profits`<br>Barriers to entry stop rivals from taking the price away; they do not make the firm’s own costs low enough to profit. Here ATC sits above demand at every quantity it could pick, so the best it can do is lose $5. |

---

## M5 — The quarry

*Hollis Stone is the only quarry with a permit in the valley. Demand for its gravel is P = 24 − Q, and because the easy stone goes first, marginal cost RISES with output: MC = 2Q. At the quantity it chooses, average total cost is $15.*

`P = 24 − Q · MC = 2Q · ATC at the chosen Q = $15`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **5.1** | Demand is P = 24 − Q. What is MR?<br>*Write the marginal revenue curve for P = 24 − Q.* | ✅ **MR = 24 − 2Q** | — |
|  |  | MR = 24 − Q | `mr-equals-p`<br>That is the demand curve itself. Only a price taker has MR sitting on its demand curve; a monopolist’s MR falls away twice as fast. |
|  |  | MR = 12 − Q | `slope-not-doubled`<br>Halving the intercept is not the same as doubling the slope. MR keeps demand’s intercept of 24 and falls twice as steeply: MR = 24 − 2Q. |
|  |  | MR = 24 − 4Q | `slope-not-doubled`<br>Demand’s slope is 1, so doubling it gives 2, not 4. MR = 24 − 2Q falls twice as steeply as the price does, not four times. |
| **5.2** | MC is not flat here. Set MR = MC: 24 − 2Q = 2Q. What quantity?<br>*Calculate the profit-maximizing quantity when MC = 2Q. Show your work.* | ✅ **Q = 6** | — |
|  |  | Q = 8 | `competitive-q`<br>That is where DEMAND meets MC (24 − Q = 2Q) — the competitive quantity. The monopolist sets its own MR against MC instead, and stops at 6. |
|  |  | Q = 12 | `revenue-max`<br>That is where MR = 0. With rising MC, those extra loads are the most expensive ones the quarry could cut. |
|  |  | Q = 18 | `figure-swap`<br>That is the price the quarry will charge. Quantity is measured along the bottom axis and comes out of MR = MC: 24 − 2Q = 2Q. |
| **5.3** | Read up to demand at Q = 6. What is the price?<br>*State the price per load.* | ✅ **$18** | — |
|  |  | $12 | `price-off-mr-mc`<br>That is MC at this quantity — the height where MR and MC crossed. The price is read up to demand, which stands at $18. |
|  |  | $16 | `competitive-q`<br>That is the price at the COMPETITIVE quantity of 8. Hollis Stone is not selling 8 loads. |
|  |  | $6 | `figure-swap`<br>That is the quantity, not a price. The price is the height of the demand curve above that quantity. |
| **5.4** | For comparison: if the valley’s quarries were competitive, price would be driven to MC along the demand curve. What quantity?<br>*Calculate the competitive quantity for this market.* | ✅ **Q = 8** | — |
|  |  | Q = 6 | `competitive-q`<br>That is the monopoly quantity. Competition would push output up until the price buyers pay equals the cost of the last load. |
|  |  | Q = 12 | `revenue-max`<br>That is the revenue-maximizing quantity, which belongs to neither market structure’s rule. |
|  |  | Q = 24 | `figure-swap`<br>That is where demand hits zero price, which no one would supply. |
| **5.5** | ATC at 6 loads is $15, and the price is $18. What is the profit?<br>*Calculate the quarry’s profit. Explain using numbers.* | ✅ **$18** | — |
|  |  | $36 | `profit-minus-mc`<br>This uses MC where ATC belongs. With RISING marginal cost the gap is especially misleading: the last load cost $12, but the average load cost $15. |
|  |  | $3 | `wrong-rectangle`<br>That is the margin on a single load — the HEIGHT of the profit rectangle. Its area is that height times the 6 loads: $18. |
|  |  | $108 | `wrong-rectangle`<br>That is total revenue — price times quantity, with no cost taken off at all. |

---

## M6 — The toll bridge

*A single company owns the only bridge across the river and sets the toll. Demand for crossings is P = 20 − Q. The company’s manager wants "the most money coming in"; the owner wants the most PROFIT, and each crossing costs $4 to handle.*

`P = 20 − Q · MC = $4`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **6.1** | Total revenue is largest where MR = 0 — where the next crossing would add nothing. Set 20 − 2Q = 0. What quantity brings in the most revenue?<br>*Calculate the revenue-maximizing quantity. Show your work.* | ✅ **Q = 10** | — |
|  |  | Q = 8 | `revenue-max`<br>That is the PROFIT-maximizing quantity, which comes later. Revenue alone peaks where MR hits zero. |
|  |  | Q = 20 | `mr-always-positive`<br>This assumes another crossing always adds revenue. Past Q = 10 marginal revenue is NEGATIVE: the toll has to fall so far to attract one more crossing that total revenue goes down. |
|  |  | Q = 16 | `competitive-q`<br>That is where demand crosses MC. Revenue takes no notice of cost at all. |
| **6.2** | Now the owner’s question. With MC = $4, set 20 − 2Q = 4. What is the profit-maximizing quantity?<br>*Calculate the profit-maximizing quantity. Show your work.* | ✅ **Q = 8** | — |
|  |  | Q = 10 | `revenue-max`<br>That is the revenue peak. Those last two crossings bring in $4 between them and cost $8 to handle — revenue up, profit down. |
|  |  | Q = 16 | `competitive-q`<br>That is the competitive quantity, where DEMAND crosses MC. The bridge’s owner is not a price taker — it sets its own MR against MC and stops sooner. |
|  |  | Q = 12 | `figure-swap`<br>Check the algebra: 20 − 2Q = 4 gives 2Q = 16, so Q = 8. The 16 is what is left of the intercept after taking the $4 off, not the answer itself. |
| **6.3** | Read up to demand at Q = 8. What toll does the owner set?<br>*State the profit-maximizing toll.* | ✅ **$12** | — |
|  |  | $10 | `revenue-max`<br>That is the toll at the revenue-maximizing quantity. Fewer crossings means a HIGHER toll, not a lower one: $12. |
|  |  | $4 | `price-off-mr-mc`<br>That is marginal cost — the height where MR met MC, which is what fixed the QUANTITY. The price is read straight up from that quantity to the DEMAND curve. |
|  |  | $8 | `figure-swap`<br>That is the quantity, not a price. The price is the height of the demand curve above that quantity. |
| **6.4** | At Q = 8 elasticity is 1.5; at Q = 10 it is exactly 1. Why does a monopolist never settle in the inelastic range?<br>*Explain why a monopolist never produces on the inelastic portion of demand.* | ✅ **Past the unit-elastic point MR is negative: selling one more means cutting the price for everyone, which loses more than the extra units bring in — so RAISING the price there would raise revenue AND cut cost** | — |
|  |  | In the inelastic range revenue rises with output, but costs rise faster | `mr-always-positive`<br>Revenue does not rise with output there — it falls. Inelastic means buyers barely respond to price, so a price CUT loses more from the lower toll than it gains from the extra crossings. Turn it round and it is the sentence from Unit 2: where demand is inelastic, RAISING the price raises revenue. Same fact, read from the other end — and MR < 0 is how it shows up on the firm’s own curves. Here: 12 crossings at $8 brings in $96; 10 crossings at $10 brings in $100. |
|  |  | A monopolist produces where demand is unit-elastic, so elasticity equals 1 | `revenue-max`<br>Unit-elastic is the REVENUE peak (Q = 10 here). The profit-maximizing quantity is smaller still — 8, where elasticity is 1.5 — because cost matters too. |
|  |  | Elasticity is a demand-side idea, so it has nothing to say about the firm’s output choice | `mr-always-positive`<br>Elasticity and marginal revenue are the same fact in two languages: MR is positive where demand is elastic, zero at unit elasticity, negative where it is inelastic. |

---

## M7 — Reading it off the graph

*Northline is the only broadband provider in a rural county. Its demand curve is drawn on the diagram, crossing the price axis at $30 and the quantity axis at 15 thousand subscriptions. Marginal cost is flat at $6, and at the quantity Northline picks, average total cost is $14.*

`Demand plotted through (0, $30) and (15, $0) · MC = $6 · ATC at the chosen Q = $14`

> ⚠ **For your eye:** Problem 7 is the graph-reading one: check by eye that the plotted intercepts read as $30 and 15, and that the profit rectangle is bounded by the price line above and ATC below.

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **7.1** | The line falls from $30 at Q = 0 to $0 at Q = 15, so the slope is 30 ÷ 15. What is the demand equation?<br>*Write the demand equation from the plotted intercepts.* | ✅ **P = 30 − 2Q** | — |
|  |  | P = 30 − Q | `slope-not-doubled`<br>A slope of 1 would put the quantity intercept at 30, not 15. Over 15 units the price falls $30, so each unit costs $2 of price. |
|  |  | P = 15 − 2Q | `figure-swap`<br>The intercepts have been swapped. $30 is the PRICE intercept — where the line meets the vertical axis. |
|  |  | P = 30 − 0.5Q | `slope-not-doubled`<br>This divides 15 by 30 instead of 30 by 15. The slope is the price drop per unit: $2. |
| **7.2** | Same intercept, twice the slope. What is MR?<br>*Write the marginal revenue curve.* | ✅ **MR = 30 − 4Q** | — |
|  |  | MR = 30 − 2Q | `mr-equals-p`<br>That is the demand curve you just read off the graph. On the diagram MR starts at the same point on the price axis and reaches the quantity axis at half the distance — at 7.5, not 15. |
|  |  | MR = 15 − 2Q | `slope-not-doubled`<br>This halves the intercept instead of doubling the slope — and on the diagram, MR starts at the SAME point on the price axis as demand. |
|  |  | MR = 60 − 4Q | `slope-not-doubled`<br>The slope is right, but the intercept stays at $30 — on the graph, demand and MR leave the price axis from the same point. |
| **7.3** | Set 30 − 4Q = 6. How many subscriptions?<br>*Calculate the profit-maximizing quantity. Show your work.* | ✅ **Q = 6** | — |
|  |  | Q = 12 | `competitive-q`<br>That is where DEMAND meets MC on the diagram — the competitive quantity, twice what Northline supplies. |
|  |  | Q = 7.5 | `revenue-max`<br>That is where MR crosses the quantity axis, the revenue peak. |
|  |  | Q = 3 | `slope-not-doubled`<br>This looks like the slope has been doubled a second time. From 30 − 4Q = 6: 4Q = 24. |
| **7.4** | Go straight up from Q = 6 to the DEMAND curve, not to MR or MC. What price?<br>*State the price Northline charges, and name the curve you read it from.* | ✅ **$18** | — |
|  |  | $6 | `price-off-mr-mc`<br>That is the height where MR crosses MC — the point that fixed the QUANTITY. Going up to demand instead gives $18. |
|  |  | $14 | `price-off-mr-mc`<br>That is ATC, the height of the cost curve at this quantity. It sets the bottom of the profit rectangle, not the price. |
|  |  | $30 | `figure-swap`<br>That is demand’s intercept — the most anyone would pay for the first subscription, not the price at 6 thousand. |
| **7.5** | The rectangle runs from the price down to ATC, across 6 thousand subscriptions. What is Northline’s profit?<br>*Calculate Northline’s profit. Explain using numbers.* | ✅ **$24 thousand** | — |
|  |  | $72 thousand | `profit-minus-mc`<br>This takes the rectangle down to MC instead of ATC. MC is $6, ATC is $14, and only the second one counts every cost of running the network. |
|  |  | $4 thousand | `wrong-rectangle`<br>That is the height of the rectangle — profit per subscription. Its AREA is that times 6. |
|  |  | $108 thousand | `wrong-rectangle`<br>That is total revenue — the whole rectangle under the price line, with no cost taken out. |
| **7.6** | On the same diagram, where demand crosses MC, is what a competitive industry would supply. What quantity is that?<br>*Calculate the competitive quantity and compare it with Northline’s.* | ✅ **Q = 12** | — |
|  |  | Q = 6 | `competitive-q`<br>That is Northline’s own quantity, where its MR crosses MC. The competitive point is further right, where DEMAND crosses MC — twice as many subscriptions. |
|  |  | Q = 7.5 | `revenue-max`<br>That is where MR reaches zero. Competition has nothing to do with the monopolist’s MR curve. |
|  |  | Q = 15 | `figure-swap`<br>That is where the demand line meets the quantity axis, at a price of zero. Competition drives the price to MC = $6, not to nothing. |

---

## M8 — The campus laundry

*One company holds the laundry concession for a university’s halls, so it is the only service students can use. Demand is P = 18 − Q and each wash costs $2 in soap, water and power. At the quantity it chooses, average total cost works out at $10.*

`P = 18 − Q · MC = $2 · ATC at the chosen Q = $10`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **8.1** | Demand is P = 18 − Q. What is MR?<br>*Write the marginal revenue curve for P = 18 − Q.* | ✅ **MR = 18 − 2Q** | — |
|  |  | MR = 18 − Q | `mr-equals-p`<br>That is the demand curve itself. A monopolist has to cut the price on EVERY unit to sell one more, so its marginal revenue falls away twice as fast and lies below demand at every quantity past the first. |
|  |  | MR = 9 − Q | `slope-not-doubled`<br>This halves the intercept and leaves the slope alone. It is the other way round: the intercept stays at 18, and the slope doubles from 1 to 2. |
|  |  | MR = 36 − 2Q | `slope-not-doubled`<br>The slope is right, but MR and demand share a vertical intercept — both start at the same price. Only the slope doubles. |
| **8.2** | Set 18 − 2Q = 2. How many washes?<br>*Calculate the profit-maximizing quantity. Show your work.* | ✅ **Q = 8** | — |
|  |  | Q = 16 | `competitive-q`<br>That is where DEMAND crosses MC — the competitive quantity, twice what the concession supplies. A monopolist sets its own MR against MC and stops at half that. |
|  |  | Q = 9 | `revenue-max`<br>That is where MR = 0, the revenue peak. Every unit past it adds less to revenue than it costs to make, so it cannot be the profit-maximizing quantity. |
|  |  | Q = 10 | `figure-swap`<br>That is the price this firm ends up charging, not the number of units it sells — the two are read off different axes. |
| **8.3** | Read up to demand at Q = 8. What is the price of a wash?<br>*State the price charged per wash.* | ✅ **$10** | — |
|  |  | $2 | `price-off-mr-mc`<br>That is marginal cost — the height where MR met MC, which is what fixed the QUANTITY. The price is read straight up from that quantity to the DEMAND curve. |
|  |  | $8 | `figure-swap`<br>That is the quantity, not a price. The price is the height of the demand curve above that quantity. |
|  |  | $18 | `figure-swap`<br>That is the demand intercept — the most anyone would pay for a single wash. |
| **8.4** | ATC at 8 washes is $10, and the price is $10. What is the profit?<br>*Calculate the laundry’s profit. Explain using numbers.* | ✅ **$0** | — |
|  |  | $64 | `profit-minus-mc`<br>This uses MC instead of ATC. Price does beat the $2 of soap and water by a long way; it does not beat the FULL cost per wash, which is exactly $10. |
|  |  | $80 | `wrong-rectangle`<br>That is total revenue — the whole area under the price line. Profit is only the part of it left after total cost. |
|  |  | There is no way to tell without knowing the fixed cost | `wrong-rectangle`<br>The fixed cost is already inside ATC — that is what makes it AVERAGE TOTAL cost. Price $10 on top of ATC $10 leaves a rectangle of height zero. |

---

## M9 — The only distillery with the licence

*Ridgeway is the sole licensed distillery in its state. It can sell 1 to 6 thousand cases, and to shift each extra thousand it must cut the price on all of them: P = 13 − Q. Its marginal cost rises as it pushes the stills harder: $2, $3, $4, $5, $7, $9. Total cost at the quantity it picks is $24 thousand.*

`Table, Q = 1 to 6 · P = 13 − Q · MC = 2, 3, 4, 5, 7, 9 · TC at the chosen Q = $24`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **9.1** | MR is the change in total revenue from one more thousand cases. What is the MR column?<br>*Complete the marginal revenue column.* | ✅ **12, 10, 8, 6, 4, 2** | — |
|  |  | 12, 11, 10, 9, 8, 7 | `mr-equals-p`<br>That is the price column. The 2nd thousand SELLS for $11 but only ADDS $10, because the first thousand now sells for less too. |
|  |  | 12, 22, 30, 36, 40, 42 | `figure-swap`<br>That is total revenue. MR is the step from one of those totals to the next. |
|  |  | 2, 3, 4, 5, 7, 9 | `figure-swap`<br>That is the marginal cost column, which is what MR has to be compared WITH. |
| **9.2** | Take every thousand whose MR is at least its own MC — note that MC changes row by row here. Where does Ridgeway stop?<br>*Determine the profit-maximizing quantity. Show your work.* | ✅ **Q = 4** | — |
|  |  | Q = 6 | `mr-always-positive`<br>The last two thousand add $4 and $2 while costing $7 and $9. Positive revenue is not the test — revenue ABOVE cost is. |
|  |  | Q = 5 | `reads-wrong-row`<br>The 5th thousand is the first that fails: MR = $4 against MC = $7. Stop at the row before it. |
|  |  | Q = 3 | `reads-wrong-row`<br>This stops one row early. The 4th thousand still pays: MR = $6 against MC = $5. |
| **9.3** | At 4 thousand cases, what is the price?<br>*State the price per case at the profit-maximizing quantity.* | ✅ **$9** | — |
|  |  | $5 | `price-off-mr-mc`<br>That is the marginal cost of the 4th thousand — what it cost to distill, not what a case sells for. The price comes from the P column: $9. |
|  |  | $6 | `price-off-mr-mc`<br>That is its marginal revenue — what it added, not what it sells for. |
|  |  | $12 | `figure-swap`<br>That is the price of the FIRST thousand. To shift 4 thousand, Ridgeway has to drop the price on all of them to $9. |
| **9.4** | Total revenue at 4 thousand is $36 and total cost is $24. What is the profit, and what is ATC?<br>*Calculate profit and average total cost at the profit-maximizing quantity.* | ✅ **Profit $12, ATC $6** | — |
|  |  | Profit $16, ATC $5 | `profit-minus-mc`<br>This treats the $5 marginal cost of the last thousand as if it were the average. It is not: total cost $24 over 4 thousand cases is $6 each. |
|  |  | Profit $36, ATC $6 | `wrong-rectangle`<br>The ATC is right but the profit is revenue with no cost taken off. |
|  |  | Profit $6, ATC $12 | `figure-swap`<br>These two have been swapped. $6 is the cost per case; $12 is the profit on all 4 thousand. |

---

## M10 — Rural broadband: the capstone

*Fenwick is the only broadband provider for a scattered rural district. Demand is P = 50 − Q (Q in hundreds of households). Running the network costs $10 per household connected, and the towers and fiber cost $500 whatever happens: TC = 500 + 10Q, so MC = AVC = $10. The board is asking whether to keep the service running at all.*

`P = 50 − Q · TC = 500 + 10Q (so MC = AVC = $10, FC = $500) · MR = 50 − 2Q`

| # | Prompt | Options | Trap |
| --- | --- | --- | --- |
| **10.1** | MR = 50 − 2Q. Set it equal to MC = $10. How many hundred households does Fenwick serve?<br>*Calculate the profit-maximizing quantity. Show your work.* | ✅ **Q = 20** | — |
|  |  | Q = 40 | `competitive-q`<br>That is where demand crosses MC — what a competitive market would serve. It is twice Fenwick’s quantity, and Module 3 will price that gap as deadweight loss. |
|  |  | Q = 25 | `revenue-max`<br>That is where MR = 0 and revenue peaks — but those extra households each cost $10 to connect. |
|  |  | Q = 30 | `figure-swap`<br>That is the price Fenwick charges, not the number of households. Quantity comes from MR = MC; the price is then read up to demand. |
| **10.2** | Read up to demand at Q = 20. What does Fenwick charge?<br>*State the price charged.* | ✅ **$30** | — |
|  |  | $10 | `price-off-mr-mc`<br>That is MC, which here equals AVC — the height where MR met MC. That crossing fixed the QUANTITY; the price is read up from it to the demand curve. |
|  |  | $35 | `price-off-mr-mc`<br>That is average total cost. Fenwick would LIKE to charge above its costs; demand only lets it reach $30. |
|  |  | $20 | `figure-swap`<br>That is the quantity, not a price. The price is the height of the demand curve above that quantity. |
| **10.3** | Total cost at Q = 20 is 500 + 10(20) = $700. What is ATC?<br>*Calculate average total cost at the profit-maximizing quantity.* | ✅ **$35** | — |
|  |  | $10 | `wrong-rectangle`<br>That is average VARIABLE cost. The $500 of towers and fiber is owed as well, and over 20 hundred households it adds $25 each. |
|  |  | $25 | `wrong-rectangle`<br>That is average FIXED cost on its own — the $500 spread over 20. ATC adds the $10 of variable cost to it: $10 + $25 = $35. |
|  |  | $700 | `figure-swap`<br>That is TOTAL cost for all 20 hundred households. ATC is cost per unit, so divide by 20: $35. |
| **10.4** | Price $30, ATC $35, quantity 20. What is the profit or loss?<br>*Calculate Fenwick’s profit or loss. Explain using numbers.* | ✅ **A LOSS of $100** | — |
|  |  | A PROFIT of $100 | `wrong-rectangle`<br>Right size, wrong sign. ATC $35 stands ABOVE the price of $30, so the rectangle hangs below the price line — red, not green. |
|  |  | A PROFIT of $400 | `profit-minus-mc`<br>That is (P − AVC) × Q — real and useful, but it is the CONTRIBUTION toward fixed cost, not profit. Set it against the $500: $400 − $500 = −$100. |
|  |  | A LOSS of $500 | `wrong-rectangle`<br>That is what Fenwick would lose by producing NOTHING — the fixed cost on its own. Operating cuts the loss to $100, which is the next question. |
| **10.5** | Unit 3’s short-run test: produce if P ≥ AVC. Here P = $30 and AVC = $10, and closing would cost the $500 of fixed cost. What should the board do?<br>*Should Fenwick keep operating in the short run? Justify your answer with numbers.* | ✅ **Keep operating — the $100 loss is smaller than the $500 it would lose by shutting down** | — |
|  |  | Shut down — the firm is losing money | `shutdown-rule`<br>A loss is not the test. Shutting down does not make the $500 go away, so the question is which loss is smaller: $100 by operating, $500 by closing. |
|  |  | Shut down — the price is below average total cost | `shutdown-rule`<br>P < ATC is the LONG-run test, and in the long run Fenwick does leave. In the short run the fixed cost is sunk, so the bar is AVC — and $30 clears $10 easily. |
|  |  | Keep operating — a monopolist is protected from competition, so it will come right in the end | `monopoly-always-profits`<br>The decision is right and the reason is wrong, which will not earn the point. Barriers keep rivals out; they do not pay the bills. What justifies operating is that each household contributes $20 toward the $500. |
| **10.6** | One last comparison, and the bridge to Module 3. If this district had a competitive broadband market, price would be driven to MC on the demand curve. How many households would be served?<br>*Calculate the competitive quantity and compare it with Fenwick’s.* | ✅ **Q = 40** | — |
|  |  | Q = 20 | `competitive-q`<br>That is Fenwick’s quantity. Competition would serve twice as many households at a price of $10 — and the households in between are the ones Module 3 will count as deadweight loss. |
|  |  | Q = 25 | `revenue-max`<br>That is the revenue-maximizing quantity, which belongs to neither structure: it ignores cost entirely. |
|  |  | Q = 50 | `figure-swap`<br>That is where demand hits a price of zero. Competition stops where price meets the $10 marginal cost. |

