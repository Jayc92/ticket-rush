import type { FanScenario } from '../game/types';

/**
 * The fan scenario pool. Fans are always sympathetic — friction comes from
 * confusion, scarcity, fraudsters, and venue complexity, never from the fans.
 *
 * Each scenario carries a `complexity` tier (obvious → standard → fakeout →
 * complex) and levels gate which tiers may appear. Every tier, including
 * `fakeout` and `complex`, has exactly ONE defensible correct action and states
 * its tell on the card — the player loses because they rushed, never because
 * the wording was ambiguous.
 *
 * ── The pill tells you what it LOOKS like, not what to do ──────────────────
 *
 * `ticketType` (the pill's words) and `apparentIssueType` (the pill's colour)
 * describe how the ticket PRESENTS. `issueType` and `correctAction` describe
 * what it actually is. On `obvious` and `standard` fans those always agree, so
 * Levels 1-2 teach the visual language honestly. On `fakeout` and `complex`
 * fans the pill may deliberately point at the tempting wrong lane — and when it
 * does, the scenario text carries ONE decisive, objective clue that settles it.
 *
 * Rules every mismatched fan here obeys:
 *   - the clue is a fact about the ticket, never a judgement about the fan;
 *   - the clue alone is sufficient — no outside knowledge, no vibes;
 *   - accessibility is never the deception. An ADA pill always means ADA. The
 *     only ADA misdirection allowed is the kind way round: a plain-looking
 *     ticket that turns out to need accessible entry.
 *
 * Recurring patterns the player is meant to learn:
 *   accepted transfer  → Scan       (a completed transfer is a real ticket)
 *   re-issued barcode  → Scan       (official resale mints a fresh barcode)
 *   never re-issued    → Fraud      (a resale that never moved accounts)
 *   duplicate scan     → Fraud      (a barcode can only enter once)
 *   gate mismatch      → Help Desk  (the ticket is fine, the route isn't)
 *   wrong date/venue   → Help Desk  (valid ticket, wrong night or building)
 *   companion seating  → ADA        (accessibility services, not a seat swap)
 *   VIP access on pass → VIP        (perks get checked in at the premium gate)
 *   VIP merch add-on   → Scan       (a tote is not an entrance)
 */
export const FAN_SCENARIOS: FanScenario[] = [
  // ----- Valid tickets → SCAN -----
  {
    id: 'valid-1',
    avatar: '🧑‍🎤',
    fanName: 'Riley',
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Valid mobile ticket, barcode glowing and ready.',
    seatInfo: 'Section 102 · Row G',
    urgency: 'chill',
    note: 'First concert ever — practically vibrating with excitement.',
    correctAction: 'scan',
    explanation: 'A valid mobile ticket with a live barcode goes straight through Scan.',
    complexity: 'obvious',
  },
  {
    id: 'valid-2',
    avatar: '👵',
    fanName: 'Marge',
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Printed-at-home ticket, barcode crisp and untouched.',
    seatInfo: 'GA Floor',
    urgency: 'chill',
    note: 'She arrived two hours early. Respect.',
    correctAction: 'scan',
    explanation: 'Print-at-home tickets with clean barcodes are valid — Scan it.',
    complexity: 'obvious',
  },
  {
    id: 'valid-3',
    avatar: '🧑‍🦱',
    fanName: 'Dev',
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Mobile ticket loaded, brightness already turned up.',
    seatInfo: 'Section 8 · Row C',
    urgency: 'normal',
    correctAction: 'scan',
    explanation: 'Ready-to-go barcode, valid ticket — that is a Scan.',
    complexity: 'obvious',
  },
  {
    id: 'valid-4',
    avatar: '🤘',
    fanName: 'Zoe',
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Ticket in official app wallet, all details match tonight.',
    seatInfo: 'Balcony · Row A',
    urgency: 'normal',
    note: 'Superfan — seen this act eleven times and counting.',
    correctAction: 'scan',
    explanation: 'In-app wallet ticket for the right show — Scan.',
    complexity: 'obvious',
  },
  {
    id: 'valid-5',
    avatar: '🧢',
    fanName: 'Marcus',
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Last-minute purchase, confirmation and barcode both loaded fine.',
    seatInfo: 'Section 215 · Row J',
    urgency: 'stressed',
    note: 'Bought it in the parking lot. It happens!',
    correctAction: 'scan',
    explanation: 'Last-minute but legit — barcode is live, so Scan.',
    complexity: 'standard',
  },
  {
    id: 'transfer-1',
    avatar: '🧣',
    fanName: 'Priya',
    ticketType: 'Transferred Ticket',
    issueType: 'transfer',
    scenario: 'Ticket transferred from a friend, fully accepted in her account.',
    seatInfo: 'Section 110 · Row D',
    urgency: 'normal',
    note: 'Friend bailed last minute — she scored the extra seat.',
    correctAction: 'scan',
    explanation: 'An accepted transfer is a real ticket in her account — Scan.',
    complexity: 'standard',
  },
  {
    id: 'transfer-2',
    avatar: '🎒',
    fanName: 'Sam',
    ticketType: 'Transferred Ticket',
    issueType: 'transfer',
    scenario: 'Birthday gift ticket, transfer accepted, barcode active.',
    seatInfo: 'Section 4 · Row B',
    urgency: 'chill',
    correctAction: 'scan',
    explanation: 'Completed transfers behave like any valid ticket — Scan.',
    complexity: 'standard',
  },

  // ----- VIP -----
  {
    id: 'vip-1',
    avatar: '🕶️',
    fanName: 'Jade',
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'VIP Lounge access. Premium entrance required.',
    seatInfo: 'VIP Lounge · Table 3',
    urgency: 'normal',
    note: 'Saved for a year for this splurge. Beaming.',
    correctAction: 'vip',
    explanation: 'VIP packages use the premium entrance so perks get checked in — VIP lane.',
    complexity: 'obvious',
  },
  {
    id: 'vip-7',
    avatar: '🥂',
    fanName: 'Ivy',
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Pass is stamped VIP CHECK-IN — premium entrance only.',
    seatInfo: 'VIP Lounge · Table 9',
    urgency: 'chill',
    note: 'Her first-ever VIP night. She keeps re-reading the pass.',
    correctAction: 'vip',
    explanation: 'A pass marked for VIP check-in goes through the VIP lane.',
    complexity: 'obvious',
  },
  {
    id: 'vip-8',
    avatar: '🎟️',
    fanName: 'Bo',
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'VIP box seat — the box has its own entrance.',
    seatInfo: 'Box 4 · VIP entrance',
    urgency: 'normal',
    note: 'Brought binoculars he will absolutely not need.',
    correctAction: 'vip',
    explanation: 'Box and suite tickets check in at the VIP lane for their own entrance.',
    complexity: 'obvious',
  },
  {
    id: 'vip-2',
    avatar: '💃',
    fanName: 'Carmen',
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Meet-and-greet package with early entry window.',
    seatInfo: 'Pit · VIP Early Entry',
    urgency: 'stressed',
    note: 'Early entry closes soon!',
    correctAction: 'vip',
    explanation: 'Meet-and-greet packages check in at the VIP lane for their extras.',
    complexity: 'standard',
  },
  {
    id: 'vip-3',
    avatar: '🎩',
    fanName: 'Theo',
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Suite ticket with lounge wristband pickup.',
    seatInfo: 'Suite 12',
    urgency: 'chill',
    note: 'Arrived hours early just to soak it all in.',
    correctAction: 'vip',
    explanation: 'Suite guests pick up wristbands at the VIP lane.',
    complexity: 'standard',
  },
  {
    id: 'vip-4',
    avatar: '✨',
    fanName: 'Nia',
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Fan-club premium bundle: tote, laminate, and lounge access.',
    seatInfo: 'Section 1 · Row A',
    urgency: 'normal',
    correctAction: 'vip',
    explanation: 'Premium bundles route through VIP so the merch and laminate get handed out.',
    complexity: 'standard',
  },

  // ----- Help Desk -----
  {
    id: 'help-1',
    avatar: '🤳',
    fanName: 'Jordan',
    ticketType: 'Mobile Ticket',
    issueType: 'app-issue',
    scenario: 'Mobile ticket will not load. Fan has the confirmation email.',
    seatInfo: 'Section 119 · Row M',
    urgency: 'stressed',
    note: 'Phone at 2% battery. We have all been there.',
    correctAction: 'helpdesk',
    explanation: 'App or loading trouble with proof of purchase is a Help Desk fix, not a rejection.',
    complexity: 'obvious',
  },
  {
    id: 'help-2',
    avatar: '🗺️',
    fanName: 'Luis',
    ticketType: 'Verified Ticket',
    issueType: 'wrong-entrance',
    scenario: 'Ticket says Gate C, but Luis is here at Gate A.',
    seatInfo: 'Section 305 · Gate C',
    urgency: 'normal',
    correctAction: 'helpdesk',
    explanation: 'Wrong entrance just needs friendly directions — Help Desk sorts it.',
    complexity: 'obvious',
  },
  {
    id: 'help-3',
    avatar: '🔑',
    fanName: 'Ana',
    ticketType: 'Account Issue',
    issueType: 'account-issue',
    scenario: 'Locked out of her account; tickets are inside it.',
    seatInfo: 'Unknown until login',
    urgency: 'stressed',
    correctAction: 'helpdesk',
    explanation: 'Account recovery is a Help Desk job — they can verify identity safely.',
    complexity: 'standard',
  },
  {
    id: 'help-4',
    avatar: '📧',
    fanName: 'Pat',
    ticketType: 'Transfer Pending',
    issueType: 'account-issue',
    scenario: 'Friend sent a transfer, but Pat never accepted it. Ticket is in limbo.',
    seatInfo: 'Pending transfer',
    urgency: 'normal',
    correctAction: 'helpdesk',
    explanation: 'Unaccepted transfers are not in the account yet — Help Desk walks them through it.',
    complexity: 'standard',
  },
  {
    id: 'help-5',
    avatar: '📵',
    fanName: 'Grandpa Joe',
    ticketType: 'Mobile Ticket',
    issueType: 'app-issue',
    scenario: 'Has a flip phone. Ticket was bought online by his granddaughter.',
    seatInfo: 'Section 12 · Row F',
    urgency: 'chill',
    note: 'He brought earplugs for the loud parts.',
    correctAction: 'helpdesk',
    explanation: 'No smartphone? Help Desk can reissue or print — nobody misses the show.',
    complexity: 'obvious',
  },
  {
    id: 'help-6',
    avatar: '🌀',
    fanName: 'Kim',
    ticketType: 'Mobile Ticket',
    issueType: 'app-issue',
    scenario: 'App keeps spinning on the loading screen. Venue Wi-Fi is jammed.',
    seatInfo: 'Section 224 · Row B',
    urgency: 'stressed',
    correctAction: 'helpdesk',
    explanation: 'Network congestion at gates is common — Help Desk has offline lookup.',
    complexity: 'standard',
  },
  {
    id: 'help-7',
    avatar: '🧭',
    fanName: 'Omar',
    // Pill says VERIFIED (green). Correct lane is Help Desk.
    ticketType: 'Verified Ticket',
    issueType: 'wrong-entrance',
    apparentIssueType: 'valid',
    scenario: 'Barcode is live and the date is tonight — but the ticket names the venue across the street.',
    seatInfo: 'Different venue!',
    urgency: 'stressed',
    correctAction: 'helpdesk',
    // Apparent: a live, valid, tonight ticket — everything a Scan wants.
    // Tempting wrong lane: Scan (two of the three facts check out).
    // Decisive clue: the ticket names a different venue.
    explanation: 'Right night, wrong building — Help Desk redirects him across the street in time.',
    complexity: 'complex',
  },
  {
    id: 'help-11',
    avatar: '👨‍👩‍👧',
    fanName: 'Delia',
    // Truthful pill.
    ticketType: 'Account Issue',
    issueType: 'account-issue',
    scenario:
      'Tickets sit on a family account she can no longer sign into. She has the purchase card and photo ID.',
    seatInfo: 'Unknown until lookup',
    urgency: 'stressed',
    correctAction: 'helpdesk',
    // Apparent: matches the answer.
    // Tempting wrong lane: Fraud Review (someone else's account sounds suspicious).
    // Decisive clue: she holds the card the tickets were bought with, plus ID.
    explanation: 'Card plus ID is enough for Help Desk to verify her and release the tickets.',
    complexity: 'complex',
  },

  // ----- ADA Access -----
  {
    id: 'ada-1',
    avatar: '🦽',
    fanName: 'Dana',
    ticketType: 'Accessible Seating',
    issueType: 'ada',
    scenario: 'Accessible seating ticket with companion seat.',
    seatInfo: 'ADA Platform · Seats 1-2',
    urgency: 'chill',
    correctAction: 'ada',
    explanation: 'Accessible seating routes through ADA Access for step-free entry.',
    complexity: 'obvious',
  },
  {
    id: 'ada-2',
    avatar: '🦮',
    fanName: 'Evan',
    ticketType: 'Accessible Seating',
    issueType: 'ada',
    scenario: 'Arriving with a service dog; needs the elevator route.',
    seatInfo: 'Section 101 · ADA Row',
    urgency: 'normal',
    note: 'His dog Biscuit has a show bandana on. A very good boy.',
    correctAction: 'ada',
    explanation: 'Service animal teams use ADA Access for the elevator route.',
    complexity: 'obvious',
  },
  {
    id: 'ada-7',
    avatar: '🧑‍🦼',
    fanName: 'Hana',
    ticketType: 'Accessible Seating',
    issueType: 'ada',
    scenario: 'Accessible platform ticket — needs the step-free entrance.',
    seatInfo: 'ADA Platform · Seat 6',
    urgency: 'normal',
    note: 'Came straight from work and made it with minutes to spare.',
    correctAction: 'ada',
    explanation: 'Accessible platform tickets use ADA Access for the step-free route.',
    complexity: 'obvious',
  },
  {
    id: 'ada-3',
    avatar: '🧓',
    fanName: 'Ruth',
    ticketType: 'Accessible Seating',
    issueType: 'companion',
    scenario: 'Limited mobility; asked for seat-side assistance to Row 30.',
    seatInfo: 'Section 230 · Row 30',
    urgency: 'normal',
    correctAction: 'ada',
    explanation: 'Mobility assistance requests go through ADA Access — they have the staff and carts.',
    complexity: 'standard',
  },
  {
    id: 'ada-4',
    avatar: '👨‍👧',
    fanName: 'Miguel + Lily',
    ticketType: 'Accessible Seating',
    issueType: 'companion',
    scenario: 'Dad with daughter who uses a sensory-friendly quiet entry.',
    seatInfo: 'Section 105 · Quiet entry',
    urgency: 'chill',
    note: 'Lily brought her star headphones.',
    correctAction: 'ada',
    explanation: 'Sensory-friendly entry is an ADA Access service — low lights, no crowd crush.',
    complexity: 'standard',
  },
  {
    id: 'ada-5',
    avatar: '🤟',
    fanName: 'Quinn',
    ticketType: 'Accessible Seating',
    issueType: 'ada',
    scenario: 'Deaf fan picking up the interpreter-section seating.',
    seatInfo: 'Interpreter section · Row 1',
    urgency: 'normal',
    correctAction: 'ada',
    explanation: 'Interpreter-section seating checks in at ADA Access.',
    complexity: 'standard',
  },

  // ----- Fraud Review -----
  {
    id: 'fraud-1',
    avatar: '📸',
    fanName: 'Mystery Fan',
    ticketType: 'Screenshot',
    issueType: 'screenshot',
    scenario: 'Barcode screenshot detected. Dynamic barcode required.',
    seatInfo: 'Section 102 · Row G',
    urgency: 'normal',
    correctAction: 'fraud',
    explanation: 'Screenshots freeze the rotating barcode — Fraud Review checks if the real ticket exists.',
    complexity: 'obvious',
  },
  {
    id: 'fraud-2',
    avatar: '😬',
    fanName: 'Hmm…',
    ticketType: 'Duplicate Scan',
    issueType: 'duplicate',
    scenario: 'Duplicate ticket — already scanned 4 minutes ago.',
    seatInfo: 'Section 110 · Row D',
    urgency: 'stressed',
    correctAction: 'fraud',
    explanation: 'A barcode can only enter once. Fraud Review figures out who has the real one.',
    complexity: 'obvious',
  },
  {
    id: 'fraud-3',
    avatar: '🕵️',
    fanName: 'Slick Stranger',
    ticketType: 'Resale Ticket',
    issueType: 'suspicious-resale',
    scenario: 'Resale ticket where the name, date, and section all mismatch.',
    seatInfo: 'Says Section 999…?',
    urgency: 'normal',
    correctAction: 'fraud',
    explanation: 'Multiple mismatches on a resale ticket is a classic fake — Fraud Review verifies it.',
    complexity: 'standard',
  },
  {
    id: 'fraud-4',
    avatar: '🖨️',
    fanName: 'Paper Pete',
    ticketType: 'Printed Ticket',
    issueType: 'fake',
    scenario: 'Home-printed ticket with a blurry, smudged barcode and odd font.',
    seatInfo: 'Section 1 · Row 1 (suspicious!)',
    urgency: 'normal',
    correctAction: 'fraud',
    explanation: 'Front-row print with a smudged barcode? Fraud Review can check the real record.',
    complexity: 'standard',
  },
  {
    id: 'fraud-5',
    avatar: '🤖',
    fanName: 'Bulk Buyer',
    // Truthful pill — but it wears the SAME words as the legitimate group
    // organiser (valid-9), so the label alone cannot decide this one.
    ticketType: 'Bulk Order',
    issueType: 'bot-pattern',
    scenario: 'Nine tickets across nine different accounts, all created in the same minute.',
    seatInfo: 'Sections all over',
    urgency: 'chill',
    correctAction: 'fraud',
    // Apparent: matches the answer.
    // Tempting wrong lane: Scan (bulk buying is not illegal on its face).
    // Decisive clue: NINE accounts created in one minute — contrast valid-9's single order.
    explanation: 'Many accounts created at once is a bot-buying pattern — Fraud Review investigates.',
    complexity: 'complex',
  },
  {
    id: 'fraud-6',
    avatar: '🫣',
    fanName: 'Nervous Nate',
    ticketType: 'Screenshot',
    issueType: 'screenshot',
    scenario: 'Bought a barcode photo from a stranger online for half price.',
    seatInfo: 'Photo of Section 117',
    urgency: 'stressed',
    note: 'He saved up for this. The scammer is the villain here.',
    correctAction: 'fraud',
    explanation: 'He was scammed — Fraud Review confirms it and can point him to legit options.',
    complexity: 'standard',
  },
  {
    id: 'fraud-7',
    avatar: '👯',
    fanName: 'Twin Tickets',
    ticketType: 'Duplicate Scan',
    issueType: 'duplicate',
    scenario: 'Two fans at two gates, same barcode, same second.',
    seatInfo: 'Section 140 · Row K',
    urgency: 'stressed',
    correctAction: 'fraud',
    explanation: 'Same barcode at two gates means one copy is fake — Fraud Review sorts out which.',
    complexity: 'obvious',
  },

  // ----- Late-game curveballs (mixed) -----
  {
    id: 'valid-6',
    avatar: '🌟',
    fanName: 'Becca',
    // Pill says RESALE (red) — the same pill fraud-8 wears. Correct lane is Scan.
    ticketType: 'Resale Ticket',
    issueType: 'valid',
    apparentIssueType: 'suspicious-resale',
    scenario:
      'Bought on the official resale marketplace, and the barcode was re-issued to her account.',
    seatInfo: 'Section 322 · Row P',
    urgency: 'normal',
    // Apparent: a resale ticket, which usually means Fraud Review.
    // Tempting wrong lane: Fraud Review.
    // Decisive clue: the barcode was RE-ISSUED to her — the exact thing fraud-8 lacks.
    correctAction: 'scan',
    explanation: 'Official resale re-issues a fresh barcode to the buyer, so it scans like new — Scan.',
    complexity: 'complex',
  },
  {
    id: 'valid-10',
    avatar: '💍',
    fanName: 'Wren',
    // Truthful pill. Complexity comes from three facts that all have to line up.
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Ticket is in her maiden name. Account, order number and photo ID all match, barcode live.',
    seatInfo: 'Section 217 · Row B',
    urgency: 'normal',
    note: 'Married in June. The paperwork has not caught up.',
    correctAction: 'scan',
    // Apparent: matches the answer.
    // Tempting wrong lane: Fraud Review or Help Desk (a name mismatch looks like both).
    // Decisive clue: the account, order and ID all match, so the name is not in doubt.
    explanation: 'A name change is not a name mismatch — account, order and ID all agree, so Scan.',
    complexity: 'complex',
  },
  {
    id: 'vip-5',
    avatar: '🎸',
    fanName: 'Dee',
    // Pill says VERIFIED (green). Correct lane is VIP. Mirror image of vip-6.
    ticketType: 'Verified Ticket',
    issueType: 'vip',
    apparentIssueType: 'valid',
    scenario: 'Standard seat ticket, plus a separate VIP lounge ACCESS add-on on the same order.',
    seatInfo: 'Section 118 + Lounge access',
    urgency: 'normal',
    // Apparent: an ordinary seat ticket, which normally just scans.
    // Tempting wrong lane: Scan.
    // Decisive clue: a lounge ACCESS add-on — access is checked in at VIP (contrast vip-6's merch).
    correctAction: 'vip',
    explanation: 'Lounge access has to be checked in at VIP, even alongside a standard seat.',
    complexity: 'complex',
  },
  {
    id: 'vip-11',
    avatar: '👬',
    fanName: 'Otto',
    // Truthful pill.
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Pass covers two guests. Only Otto is here, and the second wristband is unissued.',
    seatInfo: 'VIP Lounge · Table 7 (2 guests)',
    urgency: 'normal',
    correctAction: 'vip',
    // Apparent: matches the answer.
    // Tempting wrong lane: Help Desk (a missing guest looks administrative).
    // Decisive clue: wristbands are issued at VIP check-in.
    explanation: 'Wristbands are issued at VIP check-in — they can hold the second one for his guest.',
    complexity: 'complex',
  },
  {
    id: 'help-8',
    avatar: '🧊',
    fanName: 'Frosty Phone Fiona',
    ticketType: 'Mobile Ticket',
    issueType: 'app-issue',
    scenario: 'Phone died in the cold. Has photo ID and order number memorized.',
    seatInfo: 'Section 203 · Row E',
    urgency: 'stressed',
    correctAction: 'helpdesk',
    explanation: 'Dead phone with ID and an order number — Help Desk can look it up.',
    complexity: 'standard',
  },
  {
    id: 'ada-6',
    avatar: '🤰',
    fanName: 'June',
    // Truthful pill — accessibility is never the deception in this game.
    ticketType: 'Accessible Seating',
    issueType: 'ada',
    scenario: 'Day-of accessible seating swap approved; needs the new seat assignment.',
    seatInfo: 'Reassigned · ADA Platform',
    urgency: 'normal',
    correctAction: 'ada',
    // Apparent: matches the answer.
    // Tempting wrong lane: Help Desk (a seat reassignment sounds administrative).
    // Decisive clue: the swap is an ACCESSIBLE seating swap, which ADA owns.
    explanation: 'Day-of accessible swaps are handled at ADA Access.',
    complexity: 'complex',
  },
  {
    id: 'ada-10',
    avatar: '🩼',
    fanName: 'Priya S.',
    // Pill says VERIFIED (green). Correct lane is ADA — again the kind
    // direction only: a need the pill did not advertise.
    ticketType: 'Verified Ticket',
    issueType: 'ada',
    apparentIssueType: 'valid',
    scenario:
      'Barcode is live for a regular seat, but the order carries an approved accessible relocation for tonight.',
    seatInfo: 'Relocating · ADA Platform',
    urgency: 'normal',
    note: 'Broke her ankle a week ago. Still would not miss it.',
    correctAction: 'ada',
    // Apparent: a live regular-seat ticket — everything a Scan wants.
    // Tempting wrong lane: Scan (the barcode really is fine).
    // Decisive clue: an APPROVED accessible relocation is attached to the order.
    explanation: 'The relocation is already approved — ADA Access has her new seat and the step-free route.',
    complexity: 'complex',
  },
  {
    id: 'fraud-13',
    avatar: '🔓',
    fanName: 'Locked-Out Lyle',
    // Pill says ACCOUNT ISSUE (blue) — the pattern that normally means Help Desk.
    ticketType: 'Account Issue',
    issueType: 'duplicate',
    apparentIssueType: 'account-issue',
    scenario:
      'Says he is locked out, but the order number he gives belongs to a ticket already scanned an hour ago.',
    seatInfo: 'Order already used',
    urgency: 'stressed',
    correctAction: 'fraud',
    // Apparent: an account lockout, which is a Help Desk fix.
    // Tempting wrong lane: Help Desk (lockouts genuinely are Help Desk work).
    // Decisive clue: that order was already scanned in — a barcode enters once.
    explanation: 'The order behind the story was already used — Fraud Review works out what happened.',
    complexity: 'complex',
  },
  {
    id: 'ada-11',
    avatar: '🧏',
    fanName: 'Marisol',
    // Truthful pill.
    ticketType: 'Accessible Seating',
    issueType: 'ada',
    scenario: 'Interpreter seats moved to the far side of the stage tonight; she needs the new route.',
    seatInfo: 'Interpreter section · Moved',
    urgency: 'normal',
    correctAction: 'ada',
    // Apparent: matches the answer.
    // Tempting wrong lane: Help Desk (a route change sounds like directions).
    // Decisive clue: interpreter seating is an ADA service, moved or not.
    explanation: 'Interpreter seating stays with ADA Access — they know tonight’s new route.',
    complexity: 'complex',
  },
  {
    id: 'vip-13',
    avatar: '🎧',
    fanName: 'Soundcheck Sy',
    // Truthful pill.
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Package includes a soundcheck slot that began ten minutes ago, plus a lounge wristband.',
    seatInfo: 'Pit · VIP soundcheck',
    urgency: 'stressed',
    correctAction: 'vip',
    // Apparent: matches the answer.
    // Tempting wrong lane: Help Desk (a missed slot sounds like a problem to fix).
    // Decisive clue: the wristband still has to be issued, and VIP issues wristbands.
    explanation: 'Late for soundcheck or not, the wristband is issued at VIP — send him straight there.',
    complexity: 'complex',
  },

  // ----- New personalities + clean fakeouts -----
  {
    id: 'valid-7',
    avatar: '🏃',
    fanName: 'Late Dad Dan',
    ticketType: 'Verified Ticket',
    issueType: 'valid',
    scenario: 'Sprinting in with a live barcode — parked a mile away.',
    seatInfo: 'Section 118 · Row F',
    urgency: 'stressed',
    note: 'Promised his kid they would not miss the opener.',
    correctAction: 'scan',
    // Apparent: matches the answer — this fakeout uses tone, not a misleading pill.
    // Tempting wrong lane: Help Desk (the panic reads like a problem).
    // Decisive clue: the barcode is live.
    explanation: 'Stress is not a ticket problem — the barcode is valid, so Scan him straight in.',
    complexity: 'fakeout',
  },
  {
    id: 'valid-8',
    avatar: '🎂',
    fanName: 'Birthday Bea',
    // Pill says RESALE (red). Correct lane is Scan.
    ticketType: 'Resale Ticket',
    issueType: 'transfer',
    apparentIssueType: 'suspicious-resale',
    scenario: 'Verified resale transfer completed. New dynamic barcode active in her account.',
    seatInfo: 'Section 204 · Row C',
    urgency: 'chill',
    note: 'Her friends are already inside with a banner.',
    correctAction: 'scan',
    // Apparent: a resale ticket, which usually means Fraud Review.
    // Tempting wrong lane: Fraud Review.
    // Decisive clue: the transfer completed AND a new dynamic barcode is live.
    explanation:
      'A completed transfer with a new dynamic barcode is a real ticket in her account — Scan.',
    complexity: 'fakeout',
  },
  {
    id: 'valid-9',
    avatar: '👥',
    fanName: 'Group Organizer Gia',
    // Pill says BULK ORDER (red) — the same pill the bot buyer gets. Correct lane is Scan.
    ticketType: 'Bulk Order',
    issueType: 'valid',
    apparentIssueType: 'bot-pattern',
    scenario: 'Six tickets on a single order in her own name. Every barcode is live.',
    seatInfo: 'Section 120 · Rows K-L',
    urgency: 'normal',
    note: 'Annual friends trip. She plans it every year.',
    correctAction: 'scan',
    // Apparent: a bulk buy, which reads like the bot-buying pattern.
    // Tempting wrong lane: Fraud Review.
    // Decisive clue: ONE order in ONE name — the bot pattern is many accounts.
    explanation: 'One order, one buyer, live barcodes — a group booking scans through normally.',
    complexity: 'fakeout',
  },
  {
    id: 'vip-6',
    avatar: '🙋',
    fanName: 'Curious Cal',
    // Pill says VIP PASS (gold). Correct lane is Scan.
    ticketType: 'VIP Pass',
    issueType: 'valid',
    apparentIssueType: 'vip',
    scenario:
      'VIP merchandise add-on attached, but the admission ticket is standard entry and the barcode is active.',
    seatInfo: 'Section 210 · Row H',
    urgency: 'chill',
    note: 'Delighted about the tote bag. Asks where the lounge is anyway.',
    correctAction: 'scan',
    // Apparent: a VIP package, which checks in at the premium entrance.
    // Tempting wrong lane: VIP.
    // Decisive clue: the ADMISSION ticket is standard entry — merch is not access.
    explanation:
      'A merch add-on is not entrance access. His admission ticket is standard entry — Scan.',
    complexity: 'fakeout',
  },
  {
    id: 'fraud-8',
    avatar: '🧾',
    fanName: 'Too-Good Deal',
    ticketType: 'Resale Ticket',
    issueType: 'suspicious-resale',
    scenario: 'Third-party resale, but the barcode was never re-issued to this buyer.',
    seatInfo: 'Section 115 · Row D',
    urgency: 'normal',
    note: 'They seem sincere — but the ticket never moved accounts.',
    correctAction: 'fraud',
    // Truthful pill, and the deliberate mirror of valid-6: IDENTICAL pill words
    // and colour, opposite answer. Official resale re-issues the barcode; this
    // one never did. The pill cannot separate them — only the sentence can.
    // Apparent: matches the answer.
    // Tempting wrong lane: Scan (it is a real marketplace purchase).
    // Decisive clue: the barcode was never re-issued to this buyer.
    explanation: 'Official resale re-issues a fresh barcode. This one never moved accounts — Fraud Review.',
    complexity: 'complex',
  },
  {
    id: 'fraud-11',
    avatar: '🔀',
    fanName: 'Double-Sent Dorian',
    // Pill says TRANSFERRED (green) — the pattern the player learned means Scan.
    ticketType: 'Transferred Ticket',
    issueType: 'duplicate',
    apparentIssueType: 'transfer',
    scenario: 'Transfer shows accepted — but the same barcode was sent to a second account, and both copies are live.',
    seatInfo: 'Section 133 · Row H',
    urgency: 'normal',
    correctAction: 'fraud',
    // Apparent: an accepted transfer, which the game has taught means Scan.
    // Tempting wrong lane: Scan ("accepted transfer → Scan" is a real learned rule).
    // Decisive clue: TWO live copies of one barcode — only one can be genuine.
    explanation: 'One barcode cannot be live in two accounts — Fraud Review works out which copy is real.',
    complexity: 'complex',
  },
  {
    id: 'help-9',
    avatar: '👶',
    fanName: 'New Parent Nora',
    // Pill says VERIFIED (green). Correct lane is Help Desk.
    ticketType: 'Verified Ticket',
    issueType: 'wrong-entrance',
    apparentIssueType: 'valid',
    scenario: 'Ticket is valid, but the fan is standing at Gate A and the ticket requires Gate D.',
    seatInfo: 'Section 108 · Gate D',
    urgency: 'normal',
    note: 'Baby is asleep in the stroller. Bless.',
    correctAction: 'helpdesk',
    // Apparent: a clean verified ticket, which normally just scans.
    // Tempting wrong lane: Scan.
    // Decisive clue: she is at Gate A, the ticket requires Gate D.
    explanation: 'The ticket is fine — the entrance is wrong. Help Desk points her to Gate D.',
    complexity: 'fakeout',
  },
  {
    id: 'fraud-9',
    avatar: '📱',
    fanName: 'Hopeful Hana',
    // Pill says VERIFIED (green). Correct lane is Fraud Review.
    ticketType: 'Verified Ticket',
    issueType: 'screenshot',
    apparentIssueType: 'valid',
    scenario:
      'Seller sent a screenshot. The ticket was never transferred and no dynamic barcode is in her account.',
    seatInfo: 'Photo of Section 214',
    urgency: 'stressed',
    note: 'She thinks she is holding a real ticket. The seller is the villain here.',
    correctAction: 'fraud',
    // Apparent: a verified-looking ticket image, which invites a quick Scan.
    // Tempting wrong lane: Scan.
    // Decisive clue: no transfer, no dynamic barcode — a screenshot is not a ticket.
    explanation:
      'A screenshot with no transfer and no dynamic barcode is not a ticket — Fraud Review can prove it and help her.',
    complexity: 'fakeout',
  },
  {
    id: 'vip-10',
    avatar: '📝',
    fanName: 'Guest-List Gabe',
    // Pill says VERIFIED (green). Correct lane is VIP.
    ticketType: 'Verified Ticket',
    issueType: 'vip',
    apparentIssueType: 'valid',
    scenario: 'Plain general-admission ticket, but it is stamped GUEST LIST — PREMIUM ENTRANCE.',
    seatInfo: 'GA Floor · Guest list',
    urgency: 'normal',
    note: 'Someone in the band owes him a favour and he cannot believe it worked.',
    correctAction: 'vip',
    // Apparent: an ordinary GA ticket, which normally just scans.
    // Tempting wrong lane: Scan.
    // Decisive clue: the ticket itself is stamped PREMIUM ENTRANCE.
    explanation: 'The stamp routes him: anything marked premium entrance checks in at VIP.',
    complexity: 'fakeout',
  },
  {
    id: 'help-10',
    avatar: '📅',
    fanName: 'A Night Early Nadia',
    // Pill says VIP PASS (gold). Correct lane is Help Desk.
    ticketType: 'VIP Pass',
    issueType: 'wrong-entrance',
    apparentIssueType: 'vip',
    scenario: 'Real VIP pass in hand, but it is dated for tomorrow night, not tonight.',
    seatInfo: 'VIP Lounge · WRONG DATE',
    urgency: 'chill',
    note: 'Genuinely thrilled. Genuinely twenty-four hours early.',
    correctAction: 'helpdesk',
    // Apparent: a genuine VIP pass, which checks in at the premium entrance.
    // Tempting wrong lane: VIP.
    // Decisive clue: the pass is dated for tomorrow.
    explanation: 'A pass for the wrong night cannot enter tonight — Help Desk breaks it to her gently.',
    complexity: 'fakeout',
  },
  {
    id: 'fraud-10',
    avatar: '🙃',
    fanName: 'Glitch-Blaming Gus',
    // Truthful pill. The fakeout is tonal: he is sympathetic and insistent.
    ticketType: 'Duplicate Scan',
    issueType: 'duplicate',
    scenario: 'Insists the app glitched, but this barcode already admitted someone at Gate B.',
    seatInfo: 'Section 141 · Row C',
    urgency: 'stressed',
    correctAction: 'fraud',
    // Apparent: matches the answer — this fakeout uses tone, not a misleading pill.
    // Tempting wrong lane: Help Desk (he sounds like a technical problem).
    // Decisive clue: the barcode already admitted someone.
    explanation: 'Already-admitted barcodes are a Fraud Review call, however convincing the story.',
    complexity: 'fakeout',
  },
  {
    id: 'ada-8',
    avatar: '👫',
    fanName: 'Rosa',
    // Truthful pill — accessibility is never the deception. Tonal fakeout only.
    ticketType: 'Accessible Seating',
    issueType: 'companion',
    scenario: 'Companion seat ticket. Her partner is still parking and will follow her in.',
    seatInfo: 'ADA Platform · Seats 4-5',
    urgency: 'normal',
    correctAction: 'ada',
    // Apparent: matches the answer.
    // Tempting wrong lane: Help Desk (a missing second person sounds like a problem).
    // Decisive clue: it is a companion seat ticket, which is an ADA service.
    explanation: 'Companion seating is ADA Access — they will seat her and watch for her partner.',
    complexity: 'fakeout',
  },
  {
    id: 'ada-9',
    avatar: '🦻',
    fanName: 'Tomas',
    // Pill says VERIFIED (green). Correct lane is ADA. This is the ONLY
    // direction accessibility misdirection is allowed to run: a plain-looking
    // ticket that turns out to need accessible entry, so the attentive operator
    // catches a need the pill hid. An ADA pill never means anything but ADA.
    ticketType: 'Verified Ticket',
    issueType: 'ada',
    apparentIssueType: 'valid',
    scenario: 'Ordinary-looking seat ticket, but it is flagged WHEELCHAIR SPACE and needs step-free entry.',
    seatInfo: 'Section 104 · Wheelchair space',
    urgency: 'normal',
    correctAction: 'ada',
    // Apparent: a plain valid ticket, which normally just scans.
    // Tempting wrong lane: Scan.
    // Decisive clue: the ticket is flagged WHEELCHAIR SPACE.
    explanation: 'A wheelchair-space ticket needs the step-free route — ADA Access every time.',
    complexity: 'fakeout',
  },
  {
    id: 'fraud-12',
    avatar: '🪪',
    fanName: 'Laminate Larry',
    // Pill says VIP PASS (gold). Correct lane is Fraud Review.
    ticketType: 'VIP Pass',
    issueType: 'fake',
    apparentIssueType: 'vip',
    scenario: 'Glossy VIP laminate, but it is a colour photocopy — no hologram and no matching order.',
    seatInfo: 'Claims VIP Lounge',
    urgency: 'chill',
    correctAction: 'fraud',
    // Apparent: a VIP pass, which checks in at the premium entrance.
    // Tempting wrong lane: VIP.
    // Decisive clue: photocopied, no hologram, no matching order.
    explanation: 'No hologram and no order behind it — Fraud Review checks whether a real pass exists.',
    complexity: 'fakeout',
  },
  {
    id: 'help-12',
    avatar: '🧾',
    fanName: 'Confident Cliff',
    // Truthful pill. Tonal fakeout: he is certain, and certainty is not a barcode.
    ticketType: 'Mobile Ticket',
    issueType: 'app-issue',
    scenario: 'Holds up a printed order confirmation and insists it scans. A receipt has no barcode.',
    seatInfo: 'Section 226 · Row A',
    urgency: 'normal',
    correctAction: 'helpdesk',
    // Apparent: matches the answer.
    // Tempting wrong lane: Scan (he is very sure, and it is a real purchase).
    // Decisive clue: a confirmation receipt carries no barcode.
    explanation: 'A receipt proves he bought it, not that it scans — Help Desk can issue the real ticket.',
    complexity: 'fakeout',
  },
  {
    id: 'vip-12',
    avatar: '😳',
    fanName: 'Modest Mo',
    // Truthful pill. Tonal fakeout: she talks herself out of her own upgrade.
    ticketType: 'VIP Pass',
    issueType: 'vip',
    scenario: 'Apologises for probably being in the wrong line — but her pass reads LOUNGE ACCESS.',
    seatInfo: 'VIP Lounge · Table 2',
    urgency: 'chill',
    note: 'Won it in a radio contest and cannot quite believe it.',
    correctAction: 'vip',
    // Apparent: matches the answer.
    // Tempting wrong lane: Scan (she says she does not belong here).
    // Decisive clue: the pass itself reads LOUNGE ACCESS.
    explanation: 'Her pass says lounge access, so she is exactly where she should be — VIP.',
    complexity: 'fakeout',
  },
  {
    id: 'vip-14',
    avatar: '🔁',
    fanName: 'Second-Hand Sena',
    // Pill says RESALE (red). Correct lane is VIP.
    ticketType: 'Resale Ticket',
    issueType: 'vip',
    apparentIssueType: 'suspicious-resale',
    scenario:
      'Resale VIP package from the official marketplace. Lounge wristband still needs issuing at premium check-in.',
    seatInfo: 'VIP Lounge · Table 5',
    urgency: 'normal',
    correctAction: 'vip',
    // Apparent: a resale ticket, which usually means Fraud Review.
    // Tempting wrong lane: Fraud Review.
    // Decisive clue: a wristband to be issued at premium check-in — that is VIP's job.
    // Deliberately avoids the word "transfer": the taught cue "completed transfer
    // → Scan" must keep mapping to exactly one lane.
    explanation: 'Bought legitimately, and the wristband is issued at premium check-in — VIP.',
    complexity: 'fakeout',
  },
  {
    id: 'valid-11',
    avatar: '🖨️',
    fanName: 'Print-At-Home Pam',
    // Pill says PRINTED TICKET (red) — the same pill the forgery wears (fraud-4).
    ticketType: 'Printed Ticket',
    issueType: 'valid',
    apparentIssueType: 'fake',
    scenario: 'Plain-paper print-at-home ticket, but the barcode is sharp and the order matches tonight.',
    seatInfo: 'Section 209 · Row D',
    urgency: 'chill',
    note: 'Printed it at the library. Works fine.',
    correctAction: 'scan',
    // Apparent: a home-printed ticket, which reads like fraud-4's forgery.
    // Tempting wrong lane: Fraud Review.
    // Decisive clue: sharp barcode AND a matching order — the opposite of fraud-4.
    explanation: 'Home-printed is not the same as fake: sharp barcode, matching order — Scan.',
    complexity: 'fakeout',
  },
];
