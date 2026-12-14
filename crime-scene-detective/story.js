/* Crime Scene Detective: story data. Fictional case, fictional people and places. Textbook-level, non-graphic procedure for high school. */
(function () {
  "use strict";
  var SUS = [
    { n: "Ray Kessler", d: "A landscaper the homeowner let go last month. He has no alibi for the night.", shoe: "a work boot with a deep zigzag lug sole, about size 11", fiber: "orange and gray polyester blend", pat: "loop", toolw: "1 inch", tool: "a flat pry bar with a 1 inch blade" },
    { n: "Dana Pruitt", d: "A neighbor who argued with the homeowner about the fence line. She says she was home alone.", shoe: "a running shoe with a wavy-line sole, about size 8", fiber: "red cotton knit", pat: "whorl", toolw: "3/8 inch", tool: "a flat screwdriver with a 3/8 inch tip" },
    { n: "Cole Ashby", d: "The homeowner's nephew, who owes money to several people. He says he was at work, but nobody has checked yet.", shoe: "a flat canvas sneaker with a diamond-pattern sole, about size 10", fiber: "blue cotton denim", pat: "arch", toolw: "1/2 inch", tool: "a small crowbar with a 1/2 inch blade" }
  ];
  var PATDESC = {
    loop: "Ridges enter from one side, curve around, and leave on the same side. There is one delta (a small triangle of ridges) off to one side.",
    whorl: "Ridges form circles or spirals around a center. There are two deltas, one on each side.",
    arch: "Ridges enter from one side, rise in the middle like a small hill, and leave on the other side. There is no delta and no loop."
  };
  function O(g, pts, t, fb, set, next) { return { g: g, pts: pts, t: t, fb: fb, set: set || null, next: next || null }; }
  var N = {};

  N.arrive = {
    area: "Arrival", img: "street", title: "Secure the scene",
    text: function (S) { return "You arrive at 412 Larkspur Lane. Officer Reyes is at the front door. The homeowner, Mr. Whitfield, is on the porch and wants to show you what is missing. The back door was forced open, the back window is broken, and a jewelry box in the bedroom was opened. Rain is expected in about 40 minutes. What is your first move?"; },
    opts: function (S) { return [
      O("best", 100, "Have the officer set a perimeter that includes the yard and every entry and exit route, start a scene log, and keep everyone out, including the homeowner.", "Correct. The perimeter must cover everywhere evidence could be, and the log records who enters and leaves. Fewer people means less contamination and less lost evidence."),
      O("bad", 0, "Let Mr. Whitfield walk you through the rooms first so he can tell you what is missing.", "Not a good plan. Anyone walking through can leave prints, fibers and footwear marks, or move items. Interview the owner at the perimeter instead.", function (S) { S.homeowner = true; }),
      O("ok", 30, "Tape off only the back door, since that is where the break-in happened.", "Too small. Evidence can be in the yard, on paths and along the route the burglar used. Officers will now walk through the yard, so some outdoor evidence may be damaged.", function (S) { S.yardTrampled = true; }),
      O("bad", 0, "Start picking up the obvious evidence right away, before anyone else disturbs it.", "Collecting before you secure, photograph and document the scene breaks the process and can destroy the context of the evidence. Secure first, then document, then collect.", function (S) { S.contam += 1; })
    ]; },
    next: function (S) { return S.homeowner ? "homeowner" : "safety"; }
  };

  N.homeowner = {
    area: "Arrival", img: "street", title: "The owner already went inside",
    text: function (S) { return "Mr. Whitfield tells you he already walked through the house. He touched the back door knob, the jewelry box and the bedroom dresser. What do you do?"; },
    opts: function (S) { return [
      O("best", 100, "Write down everything he touched, and collect his fingerprints and a DNA reference sample (with his consent) as elimination samples.", "Correct. Elimination samples let the lab separate the owner's prints and DNA from the burglar's. You also note exactly what he touched."),
      O("bad", 0, "Ask him to wipe the door knob and the box so they are clean for you.", "Never wipe or clean evidence surfaces. That destroys any prints that might be there.", function (S) { S.contam += 1; }),
      O("bad", 0, "Ignore it. Prints on his own things cannot matter.", "It matters. Without elimination prints, the owner's prints on items could be mistaken for the burglar's or confuse the comparison.", function (S) { S.contam += 1; })
    ]; },
    next: function () { return "safety"; }
  };

  N.safety = {
    area: "Scene safety", img: "street", title: "Scene safety and protective gear",
    text: function () { return "The officers have cleared the house. There is broken window glass near the back door and splintered wood on the door frame. How do you prepare to enter?"; },
    opts: function () { return [
      O("best", 100, "Confirm the house is cleared, note the glass and sharp edges, then put on a coverall, gloves, shoe covers and a mask. Use one marked path in and out.", "Correct. Safety comes first, and protective gear protects you from hazards and keeps your own DNA, hair and fibers out of the scene. One common path limits damage to evidence."),
      O("ok", 55, "Put on gloves only, then go in the shortest way.", "Gloves help, but you also shed hair, fibers and skin cells, and your shoes can leave marks. Full protective gear and a single entry path are standard.", function (S) { S.contam += 0; }),
      O("bad", 0, "Go in with your street shoes and bare hands. The officers already walked through, so it is already messy.", "Other people's mistakes do not excuse more contamination. Every extra person adds hair, fibers and prints that the lab must sort out.", function (S) { S.noPPE = true; S.contam += 1; })
    ]; },
    next: function (S) { return S.noPPE ? "safetyfix" : "walk"; }
  };

  N.safetyfix = {
    area: "Scene safety", img: "door", title: "You touched the door frame",
    text: function () { return "Inside, you realize you touched the door frame with your bare hand. A supervisor is nearby. What do you do?"; },
    opts: function () { return [
      O("best", 100, "Tell your supervisor right away, document it in your notes, and give elimination fingerprints and a DNA sample.", "Correct. Honest documentation lets the lab exclude you. Courts accept a documented, small mistake much more easily than a hidden one.", function (S) { S.contam = Math.max(0, S.contam - 1); }),
      O("bad", 0, "Say nothing and hope the lab does not find your prints.", "Hiding it is the worst choice. If your prints or DNA turn up later, the defense can question the whole investigation.", function (S) { S.contam += 2; })
    ]; },
    next: function () { return "walk"; }
  };

  N.walk = {
    area: "Documentation", img: "bedroom", title: "Walkthrough and photographs",
    text: function () { return "The lead investigator asks for a first walkthrough and photographs. Nothing has been touched yet. What is the right approach?"; },
    opts: function () { return [
      O("best", 100, "Walk the path slowly without touching anything. Then photograph the scene from overall, to mid-range, to close-up (with a scale on close-ups) before anything is moved.", "Correct. Photos go from the whole scene to the small details, and everything is photographed in place before it is touched, collected or moved."),
      O("ok", 55, "Photograph only the items you plan to collect, close up.", "Close-ups alone lose the context. Overall and mid-range photos show where each item was and how items relate to each other.", function (S) { S.contam += 0; }),
      O("bad", 0, "Move the items to the well-lit kitchen table and photograph them there.", "Never move evidence before photographing it in place. Its position is part of the story of what happened.", function (S) { S.contam += 1; }),
      O("bad", 0, "Collect everything first, then take photos of the bags.", "Photos of bags do not show the scene. Document first, collect second.", function (S) { S.contam += 1; })
    ]; },
    next: function () { return "notes"; }
  };

  N.notes = {
    area: "Documentation", img: "bedroom", title: "Notes and sketch",
    text: function () { return "Next you record the scene in writing. What goes into your notes and sketch?"; },
    opts: function () { return [
      O("best", 100, "Notes with date, time, weather, who is present, and what you see. A rough sketch with measurements from two fixed points (like a door frame and a wall corner), a north arrow and a legend.", "Correct. Measurements from fixed points let anyone locate each item later, even if the sketch is not drawn to scale."),
      O("ok", 50, "Good notes and photographs are enough. Skip the sketch.", "Photographs are great, but a sketch with measurements shows exact locations and distances that photos can hide or distort.", function () {}),
      O("bad", 0, "Sketch the evidence by eye, and finish your notes tonight from memory.", "Notes should be written at the scene while you work. Memory fades, and estimates without measurements cannot be checked.", function (S) { S.contam += 0; }),
      O("bad", 0, "Skip notes and only record what the sergeant tells you to focus on.", "Observations must be complete and unbiased. Writing only what supports one idea builds in bias.", function () {})
    ]; },
    next: function () { return "plan"; }
  };

  N.plan = {
    area: "Planning", img: "yard", title: "What do you process first?",
    text: function (S) { var sg = SUS[S.sgt]; return "Three areas have evidence: the back yard and garden bed, the back door, and the bedroom. Dark clouds are moving in and rain is about 25 minutes away. Sergeant Alvarez says, \"It was obviously " + sg.n.split(" ")[0] + ". Just grab the pry marks and the jewelry box and wrap this up.\" How do you plan the order?"; },
    opts: function () { return [
      O("best", 100, "Yard first (rain can wash it away), then the back door, then the bedroom. Most fragile evidence first, outside to inside.", "Correct. Process the most fragile or easily lost evidence first, and work from the area least likely to be disturbed to the most. Rain would destroy footwear impressions and stains outside.", function (S) { S.q = ["yard", "shoe", "glass", "tool", "trace", "bed", "printid"]; }),
      O("ok", 55, "Back door first, then the yard, then the bedroom.", "The door evidence is not in danger from rain, so it can wait. By the time you reach the yard, rain has started and some detail is lost.", function (S) { S.q = ["tool", "trace", "yard", "shoe", "glass", "bed", "printid"]; S.rain = true; }),
      O("bad", 0, "Bedroom first, since that is where the valuables were.", "Value is not the priority. Rain washes away the outdoor evidence while you are inside, and it is gone for good.", function (S) { S.q = ["bed", "printid", "tool", "trace"]; S.yardLost = true; }),
      O("bad", 0, "Follow the sergeant. Take the pry marks and the jewelry box, and skip the rest.", "That is tunnel vision. Decide what happened from the evidence, not a hunch. Skipping the yard means the footwear and the stain are lost for good.", function (S) { S.q = ["tool", "bed", "printid"]; S.yardLost = true; S.bias = true; })
    ]; },
    next: null
  };

  N.yard = {
    area: "Back yard", img: "yard", title: "Search the yard",
    text: function () { return "The back yard is a large open lawn, about 30 by 40 feet, with a garden bed along the house. Three searchers are available, and small items could be anywhere. Which search pattern fits?"; },
    opts: function () { return [
      O("best", 100, "Grid: searchers walk the area in lines, then walk it again at right angles to the first pass.", "Correct. A grid (double strip) search covers a large open area twice from two directions, so small items are less likely to be missed."),
      O("ok", 70, "Line (strip): the three searchers walk side by side across the yard in one direction.", "Line searches work well on open ground, but one pass can miss small items. A grid adds a second pass at right angles."),
      O("bad", 20, "Zone: split the whole yard into sections and search each one.", "Zone searches suit buildings and areas with natural divisions, like the rooms of a house. They are useful, but this open lawn is better covered by lines and a grid."),
      O("bad", 20, "Spiral: one searcher starts at the house and walks outward in a widening circle.", "A spiral is for one searcher in a smaller area, often outdoors. Three searchers on a large lawn should use lines or a grid."),
      O("bad", 0, "Wheel: everyone starts at the center of the lawn and walks outward like spokes.", "A wheel (ray) search is for circular areas. This lawn is rectangular, and the spokes spread far apart at the edges.")
    ]; },
    next: function () { return "shoe"; }
  };

  N.shoe = {
    area: "Back yard", img: "yard", title: "Footwear impression",
    text: function (S) { var c = SUS[S.culprit]; return "In the soft soil of the garden bed, you find a clear shoe impression near the window. It shows a tread pattern from " + c.shoe + (S.rain ? ", but rain has started and is softening the edges" : "") + ". Rain is on the way. How do you handle it?"; },
    opts: function (S) { return [
      O("best", 100, "Photograph it with a scale beside it, camera on a tripod pointing straight down, then use low-angle light for detail. Then pour a cast with dental stone.", "Correct. Photograph first, because casting can damage the impression. Use a scale and a straight-down camera for a photo the lab can measure, then make a 3D cast of the soil impression.", function (S) { S.ev.shoe = S.rain ? "limited" : "good"; }),
      O("ok", 50, "Pour a dental stone cast right away, without photographs.", "A cast is good, but you should photograph first. If the cast fails, the photo is your only record.", function (S) { S.ev.shoe = "limited"; }),
      O("bad", 0, "Dust it with black fingerprint powder and lift it with tape.", "Powder and tape are for flat prints on dry surfaces. A shoe impression in soil is three-dimensional, so it needs photographs and a cast.", function (S) { }),
      O("bad", 0, "Press your own shoe next to it to compare sizes.", "You must never touch or step near an impression. You can destroy it and add your own tread to the scene.", function (S) { S.contam += 1; })
    ]; },
    next: function () { return "glass"; }
  };

  N.glass = {
    area: "Back yard", img: "yard", title: "Glass with a stain",
    text: function () { return "Under the broken back window, a shard of glass lies in the flower bed. At one edge is a small, dry, reddish-brown stain that could be blood. How do you collect it?"; },
    opts: function () { return [
      O("best", 100, "Photograph it in place with a scale. With gloves on, lift it by the clean edges without touching the stain, and place it in a paper bag or cardboard box. Label and seal it.", "Correct. Wear gloves, avoid touching the stain, and use paper or cardboard so any moisture can escape. Plastic traps moisture and lets DNA break down.", function (S) { S.ev.dna = "good"; }),
      O("ok", 50, "Place it in a paper bag with gloves on, but do not photograph it first.", "The packaging is right, but photograph it in place first. Where the glass fell can matter in understanding the entry.", function (S) { S.ev.dna = "good"; }),
      O("bad", 0, "Seal it in a plastic zip bag so nothing can get to it.", "Plastic holds moisture and speeds up the breakdown of biological evidence. Use paper or cardboard for these items.", function (S) { }),
      O("bad", 0, "Touch the stain with a bare finger to see if it is dry.", "Never touch it. Your skin cells add your own DNA, and this is exactly the kind of contamination that causes a case to be questioned.", function (S) { S.contam += 1; })
    ]; },
    next: function () { return "tool"; }
  };

  N.tool = {
    area: "Back door", img: "door", title: "Pry marks on the door frame",
    text: function (S) { var c = SUS[S.culprit]; return "At the back door, the frame has a fresh pry mark about " + c.toolw + " wide next to the deadbolt. There is also splintered wood around it. How do you handle the tool mark?"; },
    opts: function () { return [
      O("best", 100, "Photograph it with a scale, close up and straight on, then make a cast of the mark with a silicone casting material (or collect that section of the frame).", "Correct. Photograph with a scale first, then preserve the mark so the lab can compare it to any tools later.", function (S) { S.ev.tool = "good"; }),
      O("bad", 20, "Describe it in your notes. The mark is obvious, so photos are not needed.", "Notes are not a replacement for photographs with a scale. Marks can also be damaged during later work.", function (S) { }),
      O("bad", 0, "Test-fit a screwdriver from the garage into the mark to see if it matches.", "Never put a tool into a tool mark. You change the mark and add new marks. The lab makes its own test marks in a controlled way.", function (S) { S.contam += 1; }),
      O("bad", 0, "Wipe the dirt and paint chips off so the mark is easier to see.", "Do not clean evidence. The debris can be evidence too, and wiping can damage the fine detail inside the mark.", function (S) { })
    ]; },
    next: null
  };

  N.trace = {
    area: "Back door", img: "door", title: "Fibers and a hair",
    text: function (S) { var c = SUS[S.culprit]; return "On the splintered wood, a few " + c.fiber + " fibers are snagged. There is also one short hair caught nearby. How do you collect them?"; },
    opts: function () { return [
      O("best", 100, "Photograph them in place. With gloves and clean forceps (or a tape lift), put the fibers in one paper fold and the hair in another. Put each fold in its own labeled envelope.", "Correct. Fibers and hair are trace evidence. Use clean tools, and package each type separately in a paper fold inside an envelope so they cannot mix or be lost.", function (S) { S.ev.trace = "good"; }),
      O("ok", 40, "Use one piece of tape to lift both together and stick it in one envelope.", "Close, but keep each type separate so the lab can examine them without mixing or confusing them. Put different items on different tape pieces, or in separate folds.", function (S) { S.ev.trace = "limited"; }),
      O("bad", 0, "Vacuum along the whole door frame to collect all the debris.", "Vacuuming mixes everything together, making the pieces impossible to tie to a location. Pick out items individually.", function (S) { }),
      O("bad", 0, "Pick them off with your bare fingers.", "Your fingers add skin cells, oils and your own fibers. Use gloves and clean tools.", function (S) { S.contam += 1; })
    ]; },
    next: null
  };

  N.bed = {
    area: "Bedroom", img: "bedroom", title: "The jewelry box",
    text: function (S) { return S.porous
      ? "On the dresser, a paper envelope from the drawer has been opened and tossed aside. The surface is paper, and a person's hands may have left prints on it. How do you handle it?"
      : "On the dresser, the jewelry box has a smooth, glossy lid. It was opened and may have fingerprints on it. How do you handle it?"; },
    opts: function (S) {
      if (S.porous) return [
        O("best", 100, "Photograph it in place, then handle it by the edges with gloves, place it in a paper envelope, and send it to the lab for chemical processing (like ninhydrin).", "Correct. Paper is porous, so prints soak in. Chemicals like ninhydrin, used in the lab, develop prints on paper. Do not use powder.", function (S) { S.ev.print = "good"; }),
        O("bad", 0, "Brush black powder on the paper to find prints.", "Powder is for smooth, non-porous surfaces. On paper it sticks everywhere, smears the print, and can ruin later chemical processing.", function (S) { }),
        O("bad", 0, "Put it in a plastic bag so no one touches it.", "A plastic bag is not the best choice for paper evidence. Use a paper envelope. Moisture trapped in plastic can damage paper and prints.", function (S) { }),
        O("bad", 0, "Pick it up with bare hands to carry it to the lab.", "Your fingers add your own prints. Wear gloves and handle items by the edges.", function (S) { S.contam += 1; })
      ];
      return [
        O("best", 100, "Photograph it in place, brush with black powder, photograph the print with a scale, then lift it with tape onto a backing card. Label the card.", "Correct. Black powder sticks to the oils in the print on a smooth surface. Photograph first, lift with tape, and mount on a card with a contrasting color.", function (S) { S.ev.print = "good"; }),
        O("ok", 70, "Carefully take the whole box by the edges in gloves, bag it in paper, and send it to the lab to be processed there.", "Acceptable. The lab can process it with methods like superglue fuming. It is safer to photograph first and handle only the edges.", function (S) { S.ev.print = "good"; }),
        O("bad", 0, "Spray it with ninhydrin.", "Ninhydrin reacts with amino acids in paper and other porous surfaces. It is the wrong tool for a smooth glossy lid.", function (S) { }),
        O("bad", 0, "Wipe the lid first so the powder shows up better.", "Wiping removes the very print you are looking for.", function (S) { S.contam += 1; })
      ];
    },
    next: function () { return "printid"; }
  };

  N.printid = {
    area: "Bedroom", img: "bedroom", title: "Name the print pattern",
    text: function (S) { var c = SUS[S.culprit]; return S.ev.print ? "You have a clear print. Look at the ridge flow in the picture. Which general pattern is it?" : "You did not preserve a print, but the sergeant shows you a photo from another case with a similar pattern, for practice. Which general pattern is it?"; },
    opts: function (S) {
      var c = SUS[S.culprit].pat, all = ["loop", "whorl", "arch"], out = [];
      all.forEach(function (p) {
        var good = p === c;
        out.push(O(good ? "best" : "bad", good ? 100 : 0, p.charAt(0).toUpperCase() + p.slice(1), good ? "Correct. " + PATDESC[p] : "Not this one. " + PATDESC[p] + " Look again at how the ridges flow.", null));
      });
      out.push(O("bad", 0, "Not enough detail to say.", "This print has enough ridge flow to call a pattern. Level 1 pattern calls are loop, whorl or arch.", null));
      return out;
    },
    next: function () { return "pack"; }
  };

  N.pack = {
    area: "Packaging", img: "lab", title: "Package and label",
    text: function (S) { var names = evNames(S); return "You are ready to package your collection. Items in hand: " + (names.length ? names.join(", ") : "nothing yet") + ". How do you package and label them?"; },
    opts: function () { return [
      O("best", 100, "Each item in its own paper bag, envelope or box. Label with case number, item number, description, date and time, location and your initials. Seal it and initial across the seal. Log each item.", "Correct. Separate packages prevent cross-contamination. Paper lets biological items dry, and a labeled, sealed package with initials across the seal shows it has not been opened."),
      O("ok", 40, "Separate paper bags, but you will fill in the labels at the station later.", "Label at the scene while the information is fresh. Unlabeled packages can be mixed up or questioned in court.", function (S) { S.contam += 0; }),
      O("bad", 0, "Put everything in one big plastic bag to save time.", "Items touching each other can transfer fibers, DNA and prints, and plastic traps moisture. Package each item separately.", function (S) { S.contam += 2; }),
      O("bad", 0, "Write the case number directly on the cast and the glass.", "Never mark the evidence itself. Label the package. Writing on an item can alter it.", function (S) { S.contam += 1; })
    ]; },
    next: function () { return "custody"; }
  };

  N.custody = {
    area: "Chain of custody", img: "lab", title: "Chain of custody",
    text: function () { return "It is late in the evening. All the packaged evidence is in your vehicle. How do you get it to the evidence room?"; },
    opts: function () { return [
      O("best", 100, "Keep it in your control, drive straight to the evidence room, and complete a chain of custody form with date, time, items and signatures when the evidence custodian takes it.", "Correct. A chain of custody form documents everyone who has held the evidence, when, and why. Every transfer needs a date, time and signature."),
      O("ok", 75, "Lock it in the department's temporary evidence locker, sign the log with the time, and send it to the lab in the morning with the form.", "Acceptable, as long as the locker is secure, the log is signed and the form follows. Direct delivery is better."),
      O("bad", 0, "Stop for dinner and leave the evidence in your unlocked car.", "Unsecured evidence breaks the chain of custody. The defense can argue that someone could have tampered with it.", function (S) { S.chain = true; }),
      O("bad", 0, "Give the bags to a coworker heading to the station, with no paperwork.", "Every person who handles evidence must be recorded. Unrecorded handoffs break the chain of custody.", function (S) { S.chain = true; })
    ]; },
    next: function () { return "lab"; }
  };

  function evNames(S) {
    var m = { shoe: "footwear cast and photos", dna: "glass shard with a stain", tool: "tool mark photos and cast", trace: "fibers and hair", print: "fingerprint" };
    var a = []; for (var k in m) if (S.ev[k]) a.push(m[k]); return a;
  }
  function labLines(S) {
    var c = SUS[S.culprit], out = [], o1 = SUS[(S.culprit + 1) % 3], o2 = SUS[(S.culprit + 2) % 3];
    if (S.ev.shoe) out.push(["Footwear", "The cast shows " + c.shoe + ". It is consistent with the shoes taken from " + c.n + ". It does not match the shoes from " + o1.n + " or " + o2.n + "." + (S.ev.shoe === "limited" ? " Rain and handling limited the fine detail." : "")]);
    if (S.ev.dna) out.push(["Biological stain", "The stain tested positive for blood. The DNA profile matches the reference sample from " + c.n + " and excludes " + o1.n + " and " + o2.n + "."]);
    if (S.ev.trace) out.push(["Trace", "The fibers are " + c.fiber + ", consistent with a garment of " + c.n + ". The hair has no root, so it cannot be tied to one person. Fibers and hair are class evidence."]);
    if (S.ev.tool) out.push(["Tool mark", "The blade width is " + c.toolw + ", consistent with " + c.tool + ", like the one linked to " + c.n + ". Class characteristics alone cannot prove which tool made it."]);
    if (S.ev.print) out.push(["Fingerprint", "Pattern: " + c.pat + ". Comparison of ridge details (bifurcations, ridge endings, islands and a dot) found enough matching points with " + c.n + ". " + o1.n + " (" + o1.pat + ") and " + o2.n + " (" + o2.pat + ") are excluded."]);
    return out;
  }
  N.lab = {
    area: "Lab results", img: "lab", title: "Lab results and your conclusion",
    text: function (S) { return "The lab report is back. Review it and the suspects, then decide."; },
    opts: function (S) {
      var o = [];
      SUS.forEach(function (s, i) { var good = i === S.culprit; o.push(O(good ? "best" : "bad", good ? 100 : 0, "Name " + s.n + " as the person responsible.", good ? "The lab results support " + s.n + "." : "The lab results do not support " + s.n + ". Conclusions should follow the evidence, not motive or opinion.", function (S) { S.pick = i; })); });
      o.push(O("ok", 30, "Hold off. Ask for more testing before naming anyone.", "Being careful can be wise, but if the evidence is strong and well collected, it is enough to act.", function (S) { S.pick = -1; }));
      return o;
    },
    next: null
  };

  var ENDINGS = {
    exemplary: { t: "CASE CLOSED: Exemplary work", bonus: 300, d: "Your scene work was clean, your evidence was well documented and properly packaged, the chain of custody held, and four or more independent lines of evidence point to the same person. The prosecutor accepts the case." },
    solved: { t: "CASE CLOSED", bonus: 200, d: "Your evidence was handled properly and the lab results support your conclusion. The prosecutor accepts the case. A few more pieces of well-collected evidence would have made it stronger." },
    chain: { t: "CASE THROWN OUT: Broken chain of custody", bonus: 0, d: "You named the right person, but the court threw out the evidence. Someone could have tampered with it while it was unsecured or unrecorded, and the defense showed there was a gap in the chain of custody." },
    contam: { t: "CASE THROWN OUT: Contaminated evidence", bonus: 0, d: "You named the right person, but the defense showed the evidence was contaminated by scene mistakes. The judge ruled it unreliable." },
    wrong: { t: "WRONG SUSPECT", bonus: 0, d: "The lab results point to someone else. Motive and suspicion are not evidence. An arrest based on a hunch can harm an innocent person and let the real suspect go free." },
    weak: { t: "NOT ENOUGH EVIDENCE", bonus: 50, d: "You named the right person, but too little usable evidence was collected. The prosecutor declines to file charges for now. Collecting each type of evidence properly would have built the case." },
    careful: { t: "CASE STAYS OPEN: Wise caution", bonus: 50, d: "With so little reliable evidence, holding off was a sound call. The case stays open while you look for more evidence." },
    slow: { t: "CASE DELAYED: Too cautious", bonus: 50, d: "The lab results and your clean procedures were strong enough to name a suspect. Waiting gave the person time to cause more trouble. Good procedure lets you act with confidence." }
  };

  window.FSGCSD = { SUS: SUS, PATDESC: PATDESC, N: N, ENDINGS: ENDINGS, labLines: labLines, evNames: evNames };
})();
