# Design snapshot — WhiteSpaceLearning

Canvas (source of truth while designing): https://claude.ai/artifact/TLpoDXSgjUMQdce9NF2uh4. The files in `screens/` were exported from canvas version 50 on 2026-11-21. Re-export them when the canvas changes.

**Look:** ivory #FAF9F5 and ink #141413, with amber #B8862F and teal #2F6F73 accents.

**Fonts:**
- Bricolage Grotesque 800: the WhiteSpaceLearning wordmark
- Lora: headings
- Hanken Grotesk: body text
- IBM Plex Mono: labels
- Caveat: sticky notes only

**Cards:** threads are notebook cards, and personal notes are sticky notes.

| Screen | File | Milestone |
|---|---|---|
| Learner header (shared) | every learner screen | WS6 |
| Course page: outline, player, threads, materials, transcript, notes, docking mini player | `Course.dc.html` | WS2 (page and player), WS3 (threads), WS4 (notes column) |
| Notes | `Notes.dc.html` | WS4 |
| Courses catalogue | `Courses.dc.html` | WS5 (free enrol); AP1 and AP2 (lock, invite and paid states, checkout) |
| Desk | `Main.dc.html` | WS5 |
| Landing | `Landing.dc.html` | WS6 |
| Sign in | `SignIn.dc.html` | WS6 |
| Studio, edit course: content and video sources | `Builder.dc.html` | WS2 |
| Studio, edit course: Access & pricing tab | `Builder.dc.html` | AP1 and AP2 |
| Studio, dashboard: people, stats, media | `Admin.dc.html` | WS1 |
| Studio, dashboard: Access requests and Payments | `Admin.dc.html` | AP1 and AP2 |
