# Bug fixes (Part 1)

One commit per bug. Each new test was run before the fix to confirm it failed.

## 1. Order total was wrong

- *File:* src/lib/pricing.ts, computeTotals
- *What was wrong:* delivery is a string, so subtotal + delivery joined text instead of adding. £109.00 + £4.99 became 1094.99.
- *Why it matters:* the customer is shown, and could be charged, about ten times the right amount.
- *Fix:* convert with Number(delivery) and format the total with toFixed(2).
- *Test:* keeps two decimals in the total

## 2. VAT was too high

- *File:* src/lib/pricing.ts, computeTotals
- *What was wrong:* VAT was worked out as 20% on top, but prices already include it. A £12.00 item showed £2.40 VAT instead of £2.00.
- *Why it matters:* invoices are wrong and the business would overstate its VAT.
- *Fix:* divide by 100 + vatRate instead of 100.
- *Test:* only counts VAT on the 20% items in a mixed order

## 3. Price lock lasted almost a day too long

- *File:* src/lib/pricing.ts, isPriceLockActive
- *What was wrong:* the time was rounded down to whole days and compared with <=, so 25 days and 23 hours still counted as 25 days.
- *Why it matters:* late orders got £40 off each pen that they should not have.
- *Fix:* compare exact milliseconds with <. At exactly 25 days the lock is off.
- *Tests:* is on 1 ms before the 25 days are up, is off at exactly 25 days

## 4. Price lock used the oldest pen order

- *File:* src/lib/pricing.ts, lastSinglePenDispatch
- *What was wrong:* orders.find returned the first pen order ever dispatched, not the most recent one.
- *Why it matters:* loyal customers who reordered on time were charged the full price, £40 too much per pen.
- *Fix:* check every dispatched pen order and keep the latest date.
- *Test:* uses the most recent pen dispatch, whatever the array order

## 5. Customers could read other people's orders

- *File:* src/app.ts, GET /orders/:id
- *What was wrong:* the route checked that someone was logged in, but not that the order was theirs. Order ids are 1, 2, 3, so they are easy to guess.
- *Why it matters:* this is patient health data. Any customer could see what another patient was taking.
- *Fix:* look the order up by id and user id. Someone else's order returns 404, the same as one that does not exist.
- *Test:* only lets customers see their own orders

## 6. Repeated webhooks were processed again

- *File:* src/app.ts, POST /webhooks/payment
- *What was wrong:* every "paid" webhook ran in full. A repeat gave the referrer another £5, so did the friend's second order, and a late repeat moved a dispatched order back to paid.
- *Why it matters:* the business gives away credit it does not owe, and an order set back to paid could be sent out twice.
- *Fix:* only a pending order can become paid, and credit is given only for the customer's first paid order. Repeats still get a 200, so the provider stops retrying.
- *Tests:* gives the referral credit once when a webhook is repeated, gives no referral credit for a second paid order, does not move a dispatched order back to paid
- *Not covered:* a payment for a cancelled order is ignored. In production it should be flagged for a refund.

## 7. Impossible quantities were accepted

- *File:* src/app.ts, createOrderSchema
- *What was wrong:* quantity could be any number, including 0, -1 and 0.5.
- *Why it matters:* a negative quantity gives a negative total, and nobody can dispatch half a pen.
- *Fix:* quantity must be a whole number of 1 or more.
- *Tests:* rejects a quantity of 0, -1 and 0.5