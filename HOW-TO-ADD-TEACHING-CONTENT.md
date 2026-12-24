# How to add teaching content to your website

Every course has its own page in the `courses` folder, for example `courses/control-systems.html`.
The **Control Systems** page is a finished example with materials, live simulations and an animation.
You can do everything below on the GitHub website. No software is needed.

---

## 1. Add lecture notes, slides or assignments (PDF, PowerPoint, Word)

**Step 1: Upload the file**

1. Go to https://github.com/gurusaravana/gurusaravana.github.io
2. Open the `courses` folder, then the `files` folder.
3. Click **Add file → Upload files**.
4. Drag your file in. To put it in a folder for the course, type the folder name before the file name, for example `process-control-fundamentals/lecture-1.pdf`.
   Tip: use simple file names with no spaces, like `lecture-1.pdf`.
5. Click **Commit changes**.

**Step 2: Show it on the course page**

1. Open the course page, for example `courses/process-control-fundamentals.html`, and click the **pencil icon** (Edit).
2. Find the part that says `<ul class="materials">`.
3. Just below it, paste this line and change the words and the file name:

```html
<li><span class="kind">Notes</span>Lecture 1: Introduction<a class="open" href="files/process-control-fundamentals/lecture-1.pdf" target="_blank">Open</a></li>
```

   The word in the first box can be anything short: `Notes`, `Slides`, `Task`, `Lab`, `Exam`, `Outline`.
4. Optional: delete the line `<p class="note">Materials for this course will be added soon.</p>`.
5. Click **Commit changes**. The page updates in about two minutes.

---

## 2. Add a live simulation

These simulations are built in and work on any course page:

| Paste this line | What it shows |
|---|---|
| `<div class="sim" data-sim="second-order"></div>` | Step response of a second-order system (damping ratio and natural frequency sliders) |
| `<div class="sim" data-sim="pid"></div>` | PID controller tuning on a process with dead time (Kp, Ki, Kd sliders) |
| `<div class="sim" data-sim="spring"></div>` | Animated mass–spring–damper with a live displacement plot |
| `<div class="sim" data-sim="pendulum"></div>` | Damped pendulum you can drag, with a live phase portrait (gravity, length, damping sliders) |
| `<div class="sim" data-sim="first-order"></div>` | First-order process with dead time: step response with the 63.2 % point marked |
| `<div class="sim" data-sim="tank"></div>` | Animated tank level with manual or automatic (PI) level control |
| `<div class="sim" data-sim="frequency"></div>` | Sine in, sine out: amplitude ratio and phase lag of a first-order process |
| `<div class="sim" data-sim="rlc"></div>` | Series RLC circuit step response (capacitor, resistor or inductor voltage) |
| `<div class="sim" data-sim="rc-ladder"></div>` | Two-loop RC network showing the loading effect |
| `<div class="sim" data-sim="two-mass"></div>` | Animated two-mass spring–damper system with a step force |
| `<div class="sim" data-sim="laplace"></div>` | Partial fractions explorer for the three root cases |

On a course page that has no simulations yet, the simulations section is switched off with two "delete this line" notes.
Delete those two lines (the one starting with `<!-- To show live simulations` and the one saying `delete this line too -->`), then put the simulation lines you want inside the section.

Ask Claude in the project whenever you want a new simulation (for example a tank level control, a robot arm, or a Bode plot). It is added to the same list and can then be used on any page.

---

## 3. Add a video or an online simulation

**YouTube video**: copy the video ID (the part after `v=` in the link, for example `dQw4w9WgXcQ`) and paste:

```html
<div class="video"><iframe src="https://www.youtube.com/embed/VIDEO-ID" allowfullscreen></iframe></div>
```

**Online simulations (PhET, GeoGebra, Falstad circuits, MATLAB Online, etc.)**: most of these sites give you an "Embed" link. Paste it the same way:

```html
<div class="video"><iframe src="PASTE-THE-EMBED-LINK-HERE" allowfullscreen></iframe></div>
```

**Your own animation file** (GIF or MP4): upload it to `courses/files/<course>/` as in section 1, then paste:

```html
<img src="files/control-systems/my-animation.gif" alt="Short description" style="max-width:100%;border-radius:12px">
<video src="files/control-systems/my-video.mp4" controls style="width:100%;border-radius:12px"></video>
```

GitHub only accepts files up to 25 MB through the website, so put long videos on YouTube and embed them.

---

## 4. Add a new course

1. Open any course page, for example `courses/nonlinear-control.html`, click **Raw**, and copy everything.
2. In the `courses` folder, click **Add file → Create new file**, name it like `my-new-course.html`, paste, and change the title and description.
3. In `teaching.html`, copy one course line (`<a class="card pc" ...>`) into the right subject and change the name, the details and the link to `courses/my-new-course.html` (see section 29).

If anything goes wrong, nothing is lost: GitHub keeps every earlier version. Just ask Claude to fix it.

---

## 5. Change the website colours

The site uses the **Glass** theme. Its colours are in `assets/css/style.css`, in the block that starts with `/* ================= Glass theme`. For example, change `--accent:#4f46e5` to another colour code to change the colour used for links and highlights.

---

## 6. Add a photo to the Gallery (professional updates)

**Step 1: Upload the photo**

1. Go to https://github.com/gurusaravana/gurusaravana.github.io and open the `assets` folder, then `gallery`.
2. Click **Add file → Upload files**, drag your photo in, and click **Commit changes**.
   Tip: name it with the date and a word or two, like `2026-03-ieee-meeting.jpg` (no spaces). Photos from a phone are fine.

**Step 2: Show it on the website**

1. Open `about.html` (the Gallery is on the About page) and click the **pencil icon** (Edit).
2. Press Ctrl+F (Cmd+F on Mac) and search for `<div class="gallery">`.
3. On the line just below it, paste this block and change the words:

```html
<figure class="gitem">
  <img src="assets/gallery/2026-03-ieee-meeting.jpg" alt="Short description of the photo" loading="lazy">
  <figcaption><span class="gdate">March 2026 · Talk</span><b>Title of the event</b>One sentence about it.</figcaption>
</figure>
```

   Newest items go first. The word after the date can be anything: Talk, Award, Conference, Workshop, Students, Visit.
4. Click **Commit changes**. The gallery updates in about two minutes.

**To change a caption:** search for the title text in `about.html` and edit the words.

**To remove a card:** delete everything from its `<figure` line to its `</figure>` line.

---

## 7. The full course site (Process Dynamics and Control)

`courses/process-dynamics-and-control.html` is a complete course site, and a model for turning any other course into one:

- **Course home**: `courses/process-dynamics-and-control.html`
- **Syllabus** and **schedule**: `courses/process-dynamics-and-control/syllabus.html` and `schedule.html`
- **Lessons**: one file each, `courses/process-dynamics-and-control/01-introduction.html` to `14-introduction-to-mpc.html`

Each lesson has objectives, notes, a lecture video slot, a simulation and exercises with hidden solutions. To edit a lesson, open its file on GitHub and change the text. Equations are written in LaTeX between `$ ... $`, for example `$G(s) = K/(\tau s + 1)$`.

To put a lecture video into a lesson, find the `<div class="video-slot">` block in that lesson and replace it with the YouTube line shown in section 3.

## 8. Current and past courses

Courses are listed on the **Teaching page** (`teaching.html`). At the top is **Current courses** (one coloured card per course); below it, **Courses by subject** in tabs. To list a current course, copy one coloured card (`<a class="card fcard"`) and also set `data-now="1"` on its line in the subject tabs. The home page shows the same Current courses card under **Now teaching** (in `index.html`), so change it there too. See section 29.

---

## 9. Add a research project

The **Research page** (`research.html`) has **Research areas** and **Research projects**. Each project is one card with a title, status (Ongoing or Completed), period, funding, your role, a short description, and an optional photo and links.

**Using VS Code and GitHub Desktop (on your computer)**

1. In GitHub Desktop, click **Fetch origin** (or **Pull origin**) so your copy is up to date.
2. Click **Open in Visual Studio Code**, then open `research.html`.
3. Press Ctrl+F (Cmd+F on Mac) and search for `HOW TO ADD A RESEARCH PROJECT`. Just below it is a ready-made card.
4. Copy the card, from `<article class="card project">` to `</article>`.
5. Paste it on the line just below `<div class="projects">`, so the newest project shows first.
6. Change the words. Delete any line you do not need, for example the photo, the Partners line or a link.
   - For an ongoing project keep `<span class="rstatus on">Ongoing</span>` (it shows in green).
   - For a finished one use `<span class="rstatus">Completed</span>`.
7. **Optional photo:** copy the photo into the folder `assets/research/` (create it the first time) and put its file name after `src=`, for example `assets/research/2026-drone-lab.jpg`. Use no spaces in the name.
8. Save the file. In GitHub Desktop, type a short summary such as "Add drone lab project", click **Commit to master**, then **Push origin**. The website updates in about two minutes.

The ready-made card looks like this:

```html
<article class="card project">
  <img class="pimg" src="assets/research/my-project.jpg" alt="Short description of the photo" loading="lazy">
  <span class="rstatus on">Ongoing</span>
  <h3>Title of the project</h3>
  <dl class="pmeta">
    <dt>Period</dt><dd>2026 – 2028</dd>
    <dt>Funding</dt><dd>Name of the funding agency · amount (optional)</dd>
    <dt>Role</dt><dd>Principal Investigator</dd>
    <dt>Partners</dt><dd>Partner university or industry (optional)</dd>
  </dl>
  <p>Two or three sentences about the aim of the project and what it produced.</p>
  <div class="plinks"><a href="https://example.com" target="_blank" rel="noopener">Project page</a></div>
</article>
```

You can add any other line in the same style, such as `<dt>Students</dt><dd>2 MSc, 1 PhD</dd>`.

**To change a project:** search for its title in `research.html` and edit the words.
**To remove a project:** delete everything from its `<article` line to its `</article>` line.
**To change a research area:** search for its title (for example `Autonomous vehicles and robotics`) and edit the text.

---

## 10. Julia simulations (notebook page)

The Control System Engineering course has a notebook-style page, `courses/control-system-engineering/julia-simulations.html`. Each example shows the Julia code, what it prints and an interactive plot with sliders. The plots run in the visitor's browser, so nobody needs Julia installed to see them. Students can copy the code, download one example as a `.jl` file, or download all examples as one Jupyter notebook (`.ipynb`).

**Change the text or the code of an example**

1. In GitHub Desktop click **Fetch origin**, then **Open in Visual Studio Code**.
2. Open `courses/control-system-engineering/julia-simulations.html`.
3. Each example starts with a comment like `<!-- ===== EXAMPLE 3: PID control ... ===== -->`.
   - The explanation is inside `<div class="nb-md notes">`. Equations work as on the lesson pages: `$ ... $`.
   - The Julia code is between `<code class="julia">` and `</code>`. Type it normally, except write `<` as `&lt;` and `>` as `&gt;`.
4. Save, then in GitHub Desktop **Commit to master** and **Push origin**.

Note: the sliders and live plot of the six built-in examples are worked out by `assets/js/julia-notebook.js` with the same equations as the Julia code. If you change the model in the code (for example a different plant), the slider plot will not change with it. Ask Claude to update the live plot too.

**Add a new example (code only)**

1. Near the end of the file, search for `TEMPLATE`. Copy the example between the comment lines.
2. Paste it just above the `TEMPLATE` comment, remove the `<!--` and `-->` around it, and change the number, title, text and code.
3. It appears with Copy and Download buttons, and is included in the downloadable notebook. (A live slider plot needs a small addition to the JavaScript; ask Claude.)

**Running the code yourself:** install Julia from julialang.org, then in Julia run `using Pkg; Pkg.add(["ControlSystems", "Plots", "IJulia"])` once. Start Jupyter with `using IJulia; notebook()` and open the downloaded notebook.

## 11. Show a Jupyter notebook on a page (read-only view)

Students can read a whole Jupyter notebook (`.ipynb`) on the website, with its notes, equations, code and any saved plots, without installing anything or downloading the file. A **Download .ipynb** button sits at the top of the view, and every code cell has a **Copy code** button.

The Julia notebook is already set up: `courses/control-system-engineering/julia-notebook.html` shows the file `courses/control-system-engineering/notebooks/control-systems-julia.ipynb`. The Julia simulations page links to it with **Read the notebook online (no download)**.

**Show the plots too (recommended, once)**

The notebook is saved without outputs, so for now the view shows text and code only. To add the plots:

1. Open the notebook in Jupyter on your computer (`using IJulia; notebook()` in Julia) and choose **Run → Run All Cells** (or **Cell → Run All**).
2. When every cell has finished, press **Save**.
3. Copy the saved file over `courses/control-system-engineering/notebooks/control-systems-julia.ipynb` (keep the same name).
4. In GitHub Desktop: **Commit to master**, then **Push origin**. The plots now appear on the website.

**After you change an example on the Julia simulations page**

Open the Julia simulations page in your browser, click **Download all examples as a Jupyter notebook**, and save the file over `notebooks/control-systems-julia.ipynb` as in step 3 (then run it again if you want the plots).

**Add any other notebook (any course, Julia or Python)**

1. Make a folder called `notebooks` next to the course page (for example `courses/control-system-engineering/notebooks/`) and put your `.ipynb` file in it.
2. Make a copy of `julia-notebook.html` in the same folder as the page and give it a new name, for example `lab-3-notebook.html`.
3. In the copy, change `data-src="notebooks/control-systems-julia.ipynb"` to your file name, and change the title and the first paragraph at the top.
4. Link to the new page from the course page, for example `<a href="control-system-engineering/lab-3-notebook.html">Lab 3 notebook</a>`.
5. Commit and push as usual.

You can also put the view inside any existing page: add `<div class="ipynb" data-src="notebooks/my-notebook.ipynb"></div>` where it should appear and `<script src="../../assets/js/ipynb-view.js"></script>` just before `</body>`.

Tips:
- Keep notebooks small (under about 10 MB). Very large plots make the page slow.
- Clear any cell output that shows private information before you save.
- When you open a page straight from your computer (double-click), the browser blocks the notebook and shows a download link instead. It works on the live website. To preview locally, use the **Go Live** button of the VS Code "Live Server" extension.

## 12. Lab experiments page (Control System Engineering Laboratory)

The page is `courses/control-system-engineering-laboratory/experiments.html`. Each experiment is one `<section class="lsec labexp" id="expN">` block with:

- the aim in `<p class="aim">`,
- a diagram: `<figure class="diagram"><img src="../../assets/img/diagrams/lab-....svg" ...></figure>`,
- the simulation: `<div class="sim labsim" data-lab="expN"></div>` (sliders and maths are in `assets/js/lab-experiments.js`),
- the practice questions: the `<ol>` inside `<div class="card questions">`.

To add or change a question, copy one `<li>...</li>` line and change the words. LaTeX between `$ ... $` works.
To change a default slider value, open `assets/js/lab-experiments.js`, find `LAB.expN` and change `val:` for that slider.

## 13. Module 1 lecture content (Control System Engineering, Lessons 1, 5 and 6)

The Module 1 slide decks (Lecture 1, block diagram reduction, signal flow graphs) are written out as web pages in:

- `courses/control-system-engineering/01-introduction.html` (what a control system is, open vs closed loop, thermostat, bimetallic strip, classification, regulator vs servo, design process),
- `courses/control-system-engineering/05-block-diagrams.html` (elements, RLC example, the nine reduction rules, superposition, the "knot" case study and 7 figure problems),
- `courses/control-system-engineering/06-signal-flow-graphs.html` (terms, Mason's gain formula, block diagram to SFG conversion, worked example and 4 problems).

All diagrams are SVG files in `assets/img/diagrams/` whose names start with `cs-` (Lesson 1), `bd-` (Lesson 5) or `sfg-` (Lesson 6). To add a problem with a figure, copy one `<li>...</li>` from the Exercises list. The figure goes inside the question like this:
`<figure class="diagram"><img src="../../assets/img/diagrams/bd-ex1.svg" alt="describe the figure"></figure>`
and the worked answer goes inside `<div class="sol">...</div>`.

## 14. Module 2 and 3 lecture content (Control System Engineering, Lessons 7 to 12)

The Module 2 PDF (time response, steady-state error, PID), the PID slide deck, the Routh-Hurwitz solved problems and the root locus rules are written out as web pages in:

- `07-first-order-response.html` (transient vs steady state, poles and zeros, order vs type, test signals, first-order system),
- `08-second-order-response.html` (standard form, the four damping cases, time specifications, worked example, case study, exercise problems 1 to 3 and the homework),
- `09-steady-state-errors.html` (final value theorem, system type, error constants, error matrix, non-unity feedback, the four exercise problems),
- `10-p-pi-pid-controllers.html` (control loop, ON/OFF, P, I, D, PID forms, op-amp PI circuit, pneumatic controller, Ziegler–Nichols and Cohen–Coon tuning with a worked example),
- `11-routh-stability.html` (stability definitions, Routh array, the three solved practice problems),
- `12-root-locus.html` (rules table, complementary root locus, two worked examples).

All diagrams are SVG files in `assets/img/diagrams/` whose names start with `tr-` (time response), `sse-` (steady-state error), `pid-`, `rh-` (Routh-Hurwitz) or `rl-` (root locus). The plots were computed from the real transfer functions, so they match the numbers in the notes.

The row of small pictures at the top of each lesson is a "figure strip": each picture jumps to that figure. To add one, copy an `<a href="#...">...</a>` inside `<nav class="figstrip">` and point it at the `id` of a figure. The course home page has the same kind of strip in its "Figures and worked problems" section.

Boxes in the notes: `<p class="key">` shows "Key insight", `<p class="warn">` shows "Watch out" and `<p class="tip">` shows "Try this".

Three textbook exercises in the source slides have an unstable closed loop (Lesson 9: problem 1(c), problem 2 and problem 4). The pages give the formula answer and then explain why it does not hold.

## 15. Linear Control Systems (EACT 533) lessons

The FTI course materials (Chapter 1, Mechanical Translational Systems, Time Domain Analysis, Chapters 3a, 3b and 4, and the handwritten OneNote class notebook) are written out as six lesson pages in `courses/linear-control-systems/`:

- `01-transfer-functions.html` (control systems, history, open and closed loop, classification, models, transfer functions, block diagram reduction, Mason's rule),
- `02-mechanical-translational.html` (spring, damper and mass, one- and two-mass systems, car suspension, rotational systems and analogies),
- `03-time-domain-analysis.html` (test signals, first- and second-order responses, the step-by-step derivation from the class notebook, specifications, steady-state error with the class example),
- `04-stability-routh-hurwitz.html` (stability, Routh array, the four special cases, examples 1 to 11, the k1/k2 signal flow graph problem and the class exercise),
- `05-root-locus.html` (angle and magnitude conditions, construction rules, three worked loci, root contours),
- `06-frequency-response.html` (frequency specifications, Bode plots with margins, polar plots, the Nyquist criterion).

The course home page `courses/linear-control-systems.html` lists the lessons and has a "Figures and worked problems" gallery. New diagrams start with `lcs-` in `assets/img/diagrams/`; the pages also reuse some Control System Engineering diagrams. Edit a lesson's notes between the `NOTES START` and `NOTES END` comments.

The phone number and email addresses on the original title slides are not on the site. Where a slide had a slip, the page gives the corrected value and says so in a "Watch out" box (Lesson 2: the damped mass-spring denominator; Lesson 5: the departure angle in the root contour example; Lesson 6: the polar plot gain margin).

## 16. Module 3 Bode deck and the root locus lecture (Control System Engineering, Lessons 12 and 13)

- The **Bode deck** (PUx EEE2510 Module 3 Bode) is now the notes of `courses/control-system-engineering/13-bode-plots.html`: why a sine gives a sine, the y = 2u + ∫u example done both ways, decibels, the three kinds of frequency response, the six specifications, the second-order formulas with a worked example, the factor table, how to draw a Bode plot (four stages, seven steps), the K s² gain-shifting example, and reading the margins. Diagrams start with `bode-` in `assets/img/diagrams/`.
- The **root locus lecture** was compared with Lesson 12; only the new parts were added to `12-root-locus.html`, after worked example 2: choosing K for K/(s(s+3)) three ways, the s = jω crossing method, worked examples 3 (poles 0, −1, −2) and 4 (the circle round a zero), designing K for an overshoot limit, varying a parameter other than K, and the MATLAB commands. New diagrams: `rl-s-s3`, `rl-steps`, `rl-three-poles`, `rl-circle`.
- The deck's pictures were redrawn rather than copied. Where a slide had a slip, Lesson 13 gives the corrected numbers in a "Watch out" box (the Mr, ωr and ωb of the second-order example, and the bandwidth chart). The Bode sketch of (2s + 1)/s is drawn with the correct shape (falling at −20 dB/decade, then flat at 6 dB).

## 17. Textbook practice problems at the end of each lesson (Control System Engineering)

Every lesson in `courses/control-system-engineering/` now ends with a **Practice problems from the textbook** section, placed between the comments `PRACTICE START` and `PRACTICE END`. The problems are the end-of-chapter Problems of N. S. Nise, *Control Systems Engineering*, 7th edition (Wiley, 2015). Each line shows:

- the problem number, for example `Nise 4.24` (Chapter 4, Problem 24),
- the textbook section it practises (`§4.6`),
- a one-line summary of what the problem asks,
- a hint, and for some problems a short answer, behind a "Hint" button.

Students work from the book's own statement and figure. Only short hints and answers written for this course are on the site; the book's full problem text, figures and solutions are not copied (they are copyrighted).

To add a problem, copy one `<li>...</li>` inside `<ol class="exlist practice">` and change the number, section, summary and hint. To give an answer as well, add `<br><b>Answer.</b> ...` after the hint and change the button text from `Hint` to `Hint and answer`.

## 18. Industrial process simulations (Control System Engineering)

The page `courses/control-system-engineering/industrial-simulations.html` has five simulations of typical industrial problems:

1. tank level control (nonlinear draining tank, P or PI with anti-windup),
2. two interacting tanks (the liquid-level system of D'Azzo, Houpis and Sheldon, Section 2.11),
3. temperature of a steam-heated tank with dead time (on/off, P, PI, PID),
4. conveyor drive speed with a 100 V voltage limit (integrator windup and anti-windup),
5. a PID tuning workbench (reaction curve, Ziegler–Nichols, Cohen–Coon and AMIGO rules on three example processes).

Each simulation is one `<section class="lsec labexp indsim">` block with the problem, a diagram (`assets/img/diagrams/ind-*.svg`, plus the existing `tank-level-control.svg` and `pid-reaction-curve.svg`), the model, the simulation, a **Sources** line and open questions. The full reference list is at the bottom of the page. If you add a simulation, always add its sources in the same style.

The maths is in `assets/js/industrial-sims.js`. It uses the same slider engine as the lab experiments page (`assets/js/lab-experiments.js`), so the page must load `industrial-sims.js` first, then Plotly, then `lab-experiments.js`. To change a default value, find the simulation in `industrial-sims.js` (for example `LAB['ind-tank']`) and change `val:` for that slider. Drop-down lists use `type: 'select'` with an `options` list.

The process numbers are example values chosen for teaching and are labelled as such on the page. Lessons 1, 4, 7, 8 and 10 link to the matching simulation, and the course home page lists them under Simulations.

## 19. Course map and outcome (OBE) mapping (Control System Engineering)

The course home page has a **Course map and outcomes** section. It shows:

- a mind map of all 19 lessons grouped by module. Clicking a topic opens its lesson. On a phone the map turns into a branching list.
- buttons CO1 to CO6. Pressing one lights up the topics that build that outcome (solid outline = main outcome, dashed = the topic also supports it) and shows the outcome statement, Bloom level, assessments and programme outcomes.
- a lesson × CO table and the CO × PO/PSO table (H, M, L from Tables 2a and 2b of the course plan).

You can link straight to one outcome: `control-system-engineering.html#co4` opens the page with CO4 lit up.

All of it is drawn by `assets/js/course-map.js` from the data block inside `<div class="cmap">` on the course page. To change the mapping, edit only that data block:

- `"co": ["CO3"]` is the main outcome of a lesson (taken from the lesson plan table of the course plan),
- `"also": ["CO5"]` lists outcomes the lesson also supports (my reading of the lesson content; change freely),
- `"label"` is the short name shown on the map, `"title"` the full name used in the list and tables,
- each outcome has `"text"`, `"bloom"`, `"assess"` and `"map"` (its PO/PSO levels).

Keep the quotes and commas exactly as they are. If the data has a typing error, the page shows a short message in place of the map.

To add a map to another course page, copy the whole `<section id="map">` block, change the data, and add `<script src="../assets/js/course-map.js"></script>` before `</body>`.

## 20. Nonlinear Control (EACT 633) lessons

The EACT 633 chapter decks are written out as lesson pages in `courses/nonlinear-control/`, one or two lessons per chapter:

- `01-introduction.html` and `02-phase-plane-analysis.html` (Chapter 1: why nonlinear control, hard nonlinearities, nonlinear phenomena, phase portraits, isoclines, singular points, limit cycles). Built from "Chapter 1 Phase plane analysis v2" (the v1 file is the same apart from its header) and TVTIx_Chapter1_NLC.
- `03-linearization.html` and `04-describing-function.html` (Chapter 2: tangent-line and Jacobian linearization, the pendulum, a tank, l'Hôpital's rule, linearizing about a trajectory; describing functions of saturation, dead zone, relays, hysteresis and backlash, and limit-cycle prediction). Built from TVTIx_Chapter2_NLC and the "Chapter2 Linearization" lecture (rewritten in our own words).
- `05-lyapunov-stability.html` (Chapter 3: equilibria, stability definitions, the Vinograd–Hahn example, positive definite functions and quadratic forms, Lyapunov theorems, the Lyapunov equation and how not to use it, LaSalle, Barbalat, instability and converse theorems, finding Lyapunov functions). Covers the same ground as the Chapter 3 Lyapunov tutorial, in our own words.
- `06-absolute-stability.html` (Chapter 4: sector nonlinearities, the Lur'e system, quadratic Lyapunov functions and the S-procedure LMI, positive real and SPR functions, the KYP lemma, the circle criterion with Examples 7.13 to 7.15, the Popov criterion, input-to-state stability and input-output stability). Built from the "Chapter 4 Sector Nonlinearity", "Chapter 4 Materials" and "Popov Circle" decks, rewritten in our own words.
- `07-feedback-linearization.html` (Chapter 5: cancelling nonlinearities, change of variables, input-state and input-output linearization, internal dynamics, relative degree and Lie derivatives, the normal form, zero dynamics and minimum phase, tracking, limits of exact cancellation, the two-tank example). Built from the "Chapter 5 tutorials" deck; its Exercises 12.1 to 12.3 are on the page with our own short answers.

The course home page `courses/nonlinear-control.html` lists every lesson by chapter (lessons not written yet show "coming soon"), has a "Figures and worked problems" gallery and the live simulations (phase plane, pendulum, describing function and circle criterion). New diagrams start with `nlc-` in `assets/img/diagrams/`. Edit a lesson's notes between the `NOTES START` and `NOTES END` comments.

**Phase plane explorer.** `assets/js/nonlinear-sims.js` draws an interactive phase plane. Put this line in any page (and load the script before `</body>`):

    <div class="sim nls" data-nls="phase-plane" data-preset="vdp"></div>

`data-preset` picks the starting system: `ex7` to `ex13` (the linear portraits of Lesson 2), `star`, `linear`, `pendulum`, `vdp` (Van der Pol), `duffing`, `quad`, `relay`.

**Describing function explorer.** In the same script:

    <div class="sim nls" data-nls="describing-function" data-preset="relay"></div>

It shows the output wave and fundamental for a chosen nonlinearity and amplitude, and the polar plot of K/(s(s+1)(s+2)) with the critical locus, listing every predicted limit cycle. Presets: `saturation`, `deadzone`, `relay`, `relaydz`, `hyst`, `dzhyst`, `backlash`, `cubic`.

**Circle criterion explorer.** In the same script:

    <div class="sim nls" data-nls="circle" data-preset="ex713"></div>

Pick a linear part and move the sector slopes alpha and beta. It draws the Nyquist plot with the disk or line of the circle criterion, picks the right case, counts encirclements and says whether the test passes. Presets: `ex713`, `ex714`, `c45`, `ex715`, `c46a`, `popov` (the plants of Lesson 6 and its practice problems). To add a plant, copy a line in the `CIRC` list in the script and give its numerator and denominator coefficients and its number of unstable poles `m`.

**Practice problems.** Each lesson ends with practice problems from the exercise compendium *Exercises in Nonlinear Control Systems* (Johansson, Bernhardsson and Johansson, Lund University), between the comments `PRACTICE START` and `PRACTICE END`. "Ex 2.5" means Chapter 2, Exercise 5 of the compendium. Only a one-line summary, a hint and a short answer written for this course are on the site; the compendium's statements, figures and solutions are not copied. To add one, copy a `<li>...</li>` line in that list.

The phone numbers, e-mail addresses, institute logos and title-slide contact blocks of the decks are not on the site. Where a slide had a slip, the page gives the corrected statement in a "Watch out" box.

## 21. Digital Control Systems (EACT 534) lessons

The FTI EACT534 slide decks are written out as seven lesson pages in `courses/digital-control-systems/`, in three modules:

| Lesson | Page | From |
|---|---|---|
| 1 | `01-discrete-time-and-z-transform.html`: why digital control, difference equations, z-transform, s-to-z mapping, inverse z-transform | Chapter 1, first half |
| 2 | `02-sampling-and-pulse-transfer.html`: sampling theorem, choosing T, ADC and DAC (ZOH) models, $G_{ZAS}(z)$, digital closed loop | Chapter 1, second half |
| 3 | `03-pulse-transfer-and-discretization.html`: pulse transfer functions of sampled loops, eight loop configurations, impulse/step invariance, forward/backward difference, Tustin | Chapter 2 |
| 4 | `04-stability.html`: BIBO and internal stability, pole-zero cancellation, Routh test with $w = (z-1)/(z+1)$, Jury test | Chapter 3 |
| 5 | `05-state-space-analysis.html`: discrete state model, state space to transfer function, companion and Jordan forms, state transition matrix | Chapter 4 |
| 6 | `06-state-space-preliminaries.html`: continuous state-space review, canonical forms, eigenvalues, similarity transforms, controllability and observability tests | Chapter 5a (preliminaries) |
| 7 | `07-pole-placement-and-observers.html`: discrete controllability and observability, pole placement, Ackermann, prediction and reduced-order observers, integral control, deadbeat control | Chapter 5 and the Chapter 5 tutorial sheet |

The course page `courses/digital-control-systems.html` lists the lessons and has a "Figures and worked problems" gallery between the `LESSONS START` and `LESSONS END` comments. New diagrams start with `dcs-` in `assets/img/diagrams/` (Lesson 6 also reuses `mass-spring-damper.svg` and `rlc-series.svg`). Edit a lesson's notes between the `NOTES START` and `NOTES END` comments, and add exercises by copying a list item in the `exlist` list.

The email address, institute name and logos on the original slides are not on the site. Every worked number on the pages was checked by calculation. Where a slide had a slip, the page gives the corrected value in a "Watch out" box:

- Lesson 1: the exponential sequence $a^k$ and its region of convergence; the sequence 4, 8, 16, 32.
- Lesson 2: the gain at 7ωb; 2π written as "2 × 3141"; T = 1 in the position-control result.
- Lesson 3: cascade figure (b); the closed-loop formula missing $X(z)$; loop configuration 4; backward-difference numerator; forward-difference $G(z)$; trapezoid limits.
- Lesson 4: $G_{ZAS}(z)$ and the sign of $D$ in the internal-stability loop; the w-polynomial of the Routh example; $b_4$ and the $|d_0| > |d_2|$ check in the Jury example.
- Lesson 5: the output row of the first companion form; the state matrix of the second companion form (it is the transpose of the first).
- Lesson 6: state order in the observable form example; the matrix $A$ in the diagonalization example (+4, not −4); $CA = [0\ -8]$ in the observability example.
- Lesson 7: desired poles in the satellite example (0.795 ± j0.256); the lead compensator $-27.5(z - 0.818)/(z - 0.2375)$; swapped terms in the reduced-order observer; the integral-state definition, $e^{-0.25}$ and the gains in the integral-control example; $Fg$ in the deadbeat example.

## 22. Exam formula sheet (Control System Engineering)

The page `courses/control-system-engineering/formula-sheet.html` collects the key formulas of all 19 lessons, in the lessons' own notation. It is linked from the course home page (the **Formula sheet** card and the **Formulas** menu link).

- Each module is one `<section class="fs-sec" data-mod="1">` block (data-mod 1 to 4).
- Each box is one `<div class="fbox">`. Its heading `<h3>` ends with a small link to the lesson it comes from, such as `<a class="src" href="08-second-order-response.html">L8</a>`.
- To add a formula, copy a whole `<div class="fbox"> ... </div>` and change the text. Write equations in LaTeX between `$ ... $` (in a line) or `$$ ... $$` (on its own line), exactly as in the lessons. Add `fwide` to the class (`class="fbox fwide"`) for a box that should span the full width.
- The buttons at the top show all modules, only the midterm modules (1 and 2), or only modules 3 and 4.
- **Print / save as PDF** prints whatever is shown, in two compact columns on A4, with the menu and colours removed. Choose "Save as PDF" in the print window to get a file to share with students.

If you change a formula in a lesson, change it here too.

## 23. More live simulations and the PID applications page (Control System Engineering)

Seven lessons now have a **Try it** section with a live simulation and a "Things to try" box:

| Lesson | Simulation | Line to paste |
|---|---|---|
| 9 Steady-state errors | System type, test input and error constants | `<div class="sim" data-sim="steady-state-error"></div>` |
| 11 Routh criterion | Live Routh table for a gain K, poles and step response | `<div class="sim" data-sim="routh"></div>` |
| 12 Root locus | Root locus with a K slider, ζ line for a target overshoot | `<div class="sim" data-sim="root-locus"></div>` |
| 14 Nyquist | Nyquist plot, Z = N + P, gain and phase margins | `<div class="sim" data-sim="nyquist"></div>` |
| 15 Compensation | Lead and lag compensator: Bode plot and step response | `<div class="sim" data-sim="lead-lag"></div>` |
| 17 State equation | Phase portrait of x′ = Ax, eigenvalues and φ(1) = e^A | `<div class="sim" data-sim="state-space"></div>` |
| 18 Controllability | Kalman tests and pole placement by state feedback | `<div class="sim" data-sim="state-feedback"></div>` |

A new page, **PID applications** (`courses/control-system-engineering/pid-applications.html`), has three animated rigs, each with the problem, the model, "Things to try" and questions:

- Ball and beam: `<div class="sim" data-sim="ball-beam"></div>`
- Magnetic levitation: `<div class="sim" data-sim="maglev"></div>`
- Inverted pendulum on a cart (with an optional outer loop on the cart position): `<div class="sim" data-sim="cart-pendulum"></div>`

How it works:

- All ten simulations live in `assets/js/sims.js`, after the comment "Analysis simulations added for Lessons 9, 11, ...". Any page that loads `sims.js` can show them by pasting the line above.
- The example systems in each drop-down list are the worked examples from the lesson notes. To add one, copy a line in the `PR = { ... }` (or `PL = { ... }`) list of that simulation. Polynomials are written highest power first, so `[1, 3, 2]` means s² + 3s + 2, and `pmulAll([[1, 0], [1, 2]])` means s(s + 2). Then add a matching `['key', 'label']` entry to the `select(...)` call just below it.
- The "Things to try" boxes are ordinary lists (`<div class="card questions trythis">`) in the lesson pages: edit the text directly.
- The PID rigs use a PID with derivative on the measurement, a derivative filter and anti-windup (explained on the page). Physical values (masses, lengths, gains) are at the top of each `SIMS['ball-beam']`, `SIMS['maglev']` and `SIMS['cart-pendulum']` block.

## 24. Course menu (Control System Engineering and its lab)

Every Control System Engineering page (course home, the 19 lessons, syllabus, schedule, formula sheet, simulation pages, Julia pages) and the two lab pages share the same one-row header:

- Your name (goes to the home page), **EEE2510 Course home**, on lesson pages the "‹ 5/19 ›" buttons for the previous and next lesson, the **Course menu** button, **All courses**, and the light / dark switch.
- **Course menu** opens one panel with everything in the course: all 19 lessons by module, **Simulations** (lesson simulations, PID applications, industrial simulations, Julia simulations, Julia notebook), **Lab and exam** (formula sheet, lab course home, lab experiments), **Course info** (course home, syllabus, schedule, course map, figures) and, on longer pages, **On this page**. The page you are on is highlighted.
- On a phone the header shows only icons and the panel fills the screen.

The header is plain HTML between `<!-- COURSE NAV START -->` and `<!-- COURSE NAV END -->` in each page, written by `tools/course_nav.py` so all pages stay the same. To add a lesson or a page:

1. Open `tools/course_nav.py` and add a line to the right list (`MODULES` for lessons; `SIMS`, `LABMENU` or `INFO` for the panel; `ON_PAGE` for "On this page" links). For a new page, also add it to `PAGES` near the end.
2. From the main folder of the website, run `python3 tools/course_nav.py`. It rewrites the header of every listed page and prints which ones changed.

The styles are in `assets/css/style.css` under "Course menu", and the small script that closes the panel is at the end of `assets/js/site.js`. The `tools/` folder is not published with the website.

## 25. Home page top area and "Research in motion"

The top of the home page has your name, a rotating "Research on ..." line, your photo inside a phase-portrait drawing, and three small badges (Senior Member IEEE, 18+ years, 32 papers).

- **To change a badge:** open `index.html`, search for `h-badge`, and edit the words between `<b>` and `</b>` (big text) and after it (small text). Update the paper count when it grows.
- **To change the rotating research phrases:** open `assets/js/home-demos.js` and edit the list that starts with `var list=[`. Keep each phrase in quotes, separated by commas.

Below that is **Research in motion**: eight live sketches (evolutionary PID tuning, adaptive control, autonomous-vehicle path planning, a digital twin with state estimation, an exoskeleton walking under fuzzy sliding mode control from the IEEE Access 2025 paper, networked control for cyber-physical systems, a PLC ladder-logic filling line, and IEC 61499 function blocks spread over three devices). Each is a small real simulation drawn by `assets/js/home-demos.js`. The words under each sketch are ordinary text in `index.html` (search for `rim-card`). The "Related papers" link opens the Publications page already searched for the word after `?q=` (for example `publications.html?q=Tuning`). Visitors can stop the animation with the Pause button, and the sketches stay still for visitors who ask their device for reduced motion.

## 26. Lesson summaries, "Mark as reviewed" and reading progress (Control System Engineering)

- **Lesson summaries in the Course menu:** each lesson in the menu shows a one-line summary under its title. The summaries live in `tools/course_nav.py`, as the third item of each lesson line in the `MODULES` list. Edit the words there, then run `python3 tools/course_nav.py` from the top folder of the site to update every page.
- **Mark as reviewed:** at the end of every lesson there is a box with a "Mark as reviewed" button. It is made by the same script (between the `REVIEW START` and `REVIEW END` comments), so don't edit it by hand.
- **Progress counter and filter:** the Course menu and the course home page show "N / 19 reviewed" with a small bar, and the menu has All / Reviewed / Not reviewed buttons. Reviewed lessons get a green tick in the menu, the course home lesson list and the "All lessons" side list.
- **Where progress is kept:** only in each student's own browser (`localStorage`, key `eee2510-reviewed`). Nothing is sent to a server, so a student's ticks do not follow them to another phone or browser, and clearing the browser data removes them. "Clear progress" on the course home (click twice) resets them.
- **Start button:** the course home top area has "Start with Lesson 1". Once a student has ticked a lesson, a second button "Continue with Lesson N" appears, pointing to the first lesson they have not ticked yet. The code is the "reading progress" block at the end of `assets/js/site.js`.

## 27. Visitor count and visitor countries (Control System Engineering)

The course pages of Control System Engineering (course page and every lesson page) are counted with
[GoatCounter](https://www.goatcounter.com), a free counter that uses no cookies and keeps no personal data.

- **Switch it on:** sign up at goatcounter.com, then open `assets/js/site.js`, find the block
  `VISITOR STATS`, and replace `YOUR-GOATCOUNTER-CODE` with your site code
  (the word before `.goatcounter.com` in your dashboard address).
- **Footer number:** in GoatCounter, open *Settings* and tick *Allow adding visitor counts on your website*.
  The footer of each course page then shows "Course visitors: N" (visits to the main course page;
  the number can lag by up to 4 hours). Until this is ticked, the footer simply shows nothing extra.
- **Countries:** log in to your dashboard (`https://YOUR-CODE.goatcounter.com`) and look at the
  *Locations* panel. Click a page in the list to see the countries for just that page.
- **Another course:** add its name to `STATS_COURSES`, for example
  `['control-system-engineering','control-system-engineering-laboratory']`.
- **Remove it:** delete the whole `VISITOR STATS` block.

## 28. Robotics Interactive (industrial robot arm simulator)

`courses/robotics-interactive.html` is a separate item in the Teaching section of the home page (under **Robotics Interactive**, between Current courses and Past courses). It is a 3D simulator of three six-axis arms, one of each class: KUKA KR 16-2, ABB IRB 120 and FANUC LR Mate 200iD. It has five tabs:

- **Forward kinematics**: joint sliders, presets (zero, ready, random and the three singular poses), the live DH table, $A_i$ and $T_{0i}$, and the flange pose in KUKA (X Y Z A B C), ABB (x y z and quaternion) and FANUC (X Y Z W P R) style.
- **Inverse kinematics**: a target pose, all eight closed-form solutions with a "Go" button, "follow the target live", and a numerical damped least-squares solver.
- **Jacobian**: the 6 × 6 geometric Jacobian, det J, manipulability, singular values, how close each of the three singularities is, a sweep plot, and the velocity ellipsoid in the 3D view.
- **Dynamics & control**: recursive Newton–Euler dynamics, PD, PD + gravity compensation and computed-torque control with one ωn and ζ, payload and "payload the controller assumes" sliders, joint or straight-line moves, a push button, and plots of error, torque and reference vs actual.
- **Robot data**: the numbers used for the selected arm.

Where the code is:

- `assets/js/robotics-core.js`: the robot data (the `ROBOTS` list) and all the maths. To change a link length, a joint range, a mass or a torque limit, edit that robot's entry. Every value is an approximate teaching value; the page says so.
- `assets/js/robotics-interactive.js`: the 3D view, panels, simulation loop and plots.
- `assets/vendor/three/three.min.js`: three.js (MIT licence) stored on the site, so the page needs no internet once loaded.

The exercises are near the end of the page in `<ol class="exlist">`, in the same style as the lessons (answer inside `<div class="sol">`). Exercise 4 quotes numbers from the simulator (gravity torque about 25.5 N·m, error about 10 to 11°); if you change the ABB robot's data, run it again and update them.

The arms are drawn as plain cylinders and carry no vendor logos or artwork. The vendor names say only which real robot each model's numbers resemble.

---

## 29. Site pages and top menu

Since December 2026 the site has separate pages instead of one long page. The top menu is the same on all of them:

| Menu | File | What is on it |
|---|---|---|
| Home | `index.html` | Photo and links, Research in motion, Now teaching, Explore cards |
| Research | `research.html` | Research areas and projects (section 9) |
| Publications | `publications.html` | All papers with search and Journal/Conference filter |
| Teaching | `teaching.html` | Current courses as coloured cards, then courses in subject tabs |
| Simulations | `simulations.html` | Links to every interactive model on the site |
| About | `about.html` | Biography, experience, education, service, awards, Gallery (section 6), SDGs, contact |

Every one of these pages has the same footer with your email and profile links. Course pages keep their own menus, and their "All courses" link opens `teaching.html`.

- **Add a publication:** open `publications.html`, copy one `<li class="pub" ...> ... </li>` block under the right year and change the words. Update the counts in the sentence and buttons at the top of the list, and the "32 papers" on the home page (`index.html`, search for `h-badge` and `Explore`).
- **Add a course to the Teaching page:** open `teaching.html`. Each subject (Control systems, Process control, Automation and robotics, Instrumentation and measurement, Circuits, electronics and research methods) is one `<div class="spane">` block; the subject tabs on the left are made from these blocks automatically, with the course counts. Copy one line that starts with `<a class="card pc"` inside the right subject and change the link, name and details. Set `data-level="ug"`, `"pg"` or `"ug pg"`; `data-rich="1"` if the course has lessons or simulations online (it then shows under the filter "With lessons or simulations"); `data-now="1"` if you teach it now (current courses stay bright and outlined; all others, `data-now="0"`, are shown faded until a visitor points at them). To add a new subject, copy a whole `<div class="spane">` block and give it a new `id`. A link like `teaching.html#process` opens that subject's tab.
- **Change the current courses:** at the top of `teaching.html` each current course is one coloured card (`<a class="card fcard"`); edit its code, name and badge. Also update the *Now teaching* card on the home page (`index.html`).
- **Add a simulation to the Simulations page:** open `simulations.html` and copy one `<a class="card xcard" ...> ... </a>` line into the right group, then change the link and the words.
- **Change the menu:** the menu line is `<nav class="links" aria-label="Site">` near the top of each of the six pages. Change it the same way on all six.
- **Old links still work:** a bookmark such as `gurusaravana.github.io/#publications` from the old one-page site opens the new Publications page (a small script at the top of `index.html`).
- **Publishing:** the publish workflow copies every `.html` file in the top folder, so a new top-level page goes online without other changes.


## 30. Quarto slide decks (reveal.js)

You write slides as a plain text file (`.qmd`, Quarto Markdown). When you save it to the `master` branch, the website's publish workflow installs Quarto, builds every deck into a reveal.js slide show, and puts it online. You do **not** need to install Quarto, and you should **not** run `quarto publish gh-pages`: that command would replace the whole website with only the slides.

**Where things are**

| What | Where |
|---|---|
| Settings for all decks (theme, footer, logo, slide numbers) | `slides/_quarto.yml` |
| Colours and fonts (match the site's Glass theme) | `slides/theme.scss` |
| Decks for Control System Engineering | `slides/eee2510/` (sample: `01-introduction.qmd`) |
| Web address of a deck | `gurusaravana.github.io/slides/eee2510/01-introduction.html` |
| List of decks on the course page | `courses/control-system-engineering.html`, between `SLIDES START` and `SLIDES END` |

**Add a new deck on the GitHub website**

1. Go to https://github.com/gurusaravana/gurusaravana.github.io and open the `slides` folder, then `eee2510`.
2. Open `01-introduction.qmd`, click the copy button (two squares, top right of the file) to copy its text.
3. Go back to the `eee2510` folder, click **Add file → Create new file**, name it for example `02-laplace.qmd` (small letters, no spaces) and paste.
4. Change the title at the top and write your slides (see the cheat sheet below). Click **Commit changes**.
5. Show it on the course page: open `courses/control-system-engineering.html`, find `SLIDES START`, copy the `<li>...</li>` line below it, and change `01-introduction.html` to your file name with `.html` at the end (`02-laplace.html`) and the words. Commit.
6. Wait 2 to 3 minutes (the **Actions** tab shows a green tick when it is done), then open the course page.

For another course, make a new folder next to `eee2510` (for example `slides/eee3102/`). Keep decks exactly one folder below `slides`, because the pictures, maths and logo are found with `../../`.

**Cheat sheet for writing slides**

```markdown
## Slide title            <- every "## " line starts a new slide

- A bullet point with **bold** and $\omega_n$ maths
- Display maths: $$T(s)=\frac{G(s)}{1+G(s)H(s)}$$

![](../../assets/img/diagrams/cs-open-loop.svg){fig-align="center" width="80%"}

::: {.incremental}
- These bullets appear one at a time
:::

. . .                      <- a pause: the rest of the slide appears on the next click

::: {.card}
A white box, like the cards on the website.
:::

:::: {.columns}
::: {.column width="50%"}
Left side
:::
::: {.column width="50%"}
Right side
:::
::::

::: {.notes}
Speaker notes: only you see them (press S).
:::
```

- Use any picture already on the site with `../../assets/img/...`. For a new picture, upload it to `assets/img/slides/` and use `../../assets/img/slides/NAME.png`.
- Add `{.smaller}` after a slide title (`## Quick check {.smaller}`) when a slide has a lot of text.
- Keys during a talk: **F** full screen, **S** speaker view, **O** overview, **M** menu, **E** print view (then print to PDF to make a handout).
- **If the deck does not appear:** open the **Actions** tab. A red cross on "Publish website" means Quarto found a mistake; click it and look at the "Build slide decks" step, which names the file and line. Fix it and commit again. While a deck has a mistake the site is not updated at all, so fix it soon.
- **Preview on your own computer (optional):** install Quarto from https://quarto.org/docs/get-started/, open a terminal in the `slides` folder and run `quarto preview eee2510/02-laplace.qmd`. Pictures from `assets` show only after it is online.
- Do not put phone numbers, home address or other private details in a deck; it is public like the rest of the site.

## 31. Self-paced courses (MOOC style) with quizzes and scores

The self-paced Linear Control Systems course lives in `mooc/linear-control-systems/` and is linked from Teaching ("Self-paced courses") and from `mooc/index.html`. It does not change the existing lesson pages: every unit links to the matching part of the full lesson and reuses the existing figures and live simulations.

- `course.js` lists the modules and units (id, file name, title, minutes). The left menu, previous / next buttons, unit list, dashboard and certificate are all made from it by `assets/js/mooc.js`. Styles are in `assets/css/mooc.css`.
- Each unit page has: goals, "Key ideas" (one `<li>` per idea), a figure, an optional live simulation (`<div class="sim" data-sim="...">`), "Go deeper" links to the full lesson, and a quiz.
- **Quiz questions** are written in the page, one `<div class="qq">` each:
  - multiple choice: `data-type="one" data-answer="2"` (the 2nd `<li>` is right; options are shuffled for the learner),
  - several answers: `data-type="many" data-answer="1,3"`,
  - true / false: `data-type="tf" data-answer="true"` (no list),
  - number: `data-type="num" data-answer="0.354" data-tol="0.01"` (or `data-tol="2%"`; add `data-unit-label="rad/s"`). Learners may type a fraction such as `1/21`.
  - `data-hint` is no longer shown (quizzes are one attempt). `<div class="why">` is the worked answer: it appears, together with the correct options and ✓ / ✗ marks, once the learner has submitted every unit quiz of that module (for the final assessment, right after submitting).
- Pass mark is 70% (`pass` in course.js). **Each quiz can be submitted once** (guru's choice, 2026-12-15): the learner presses "Submit quiz", confirms, and the answers and score are saved and locked. The final assessment (`final-assessment.html`) uses `data-pick="12"` to draw 12 questions at random from its pool; the drawn set is saved with the answers. Signed-in learners cannot reset their progress; the earliest submission always wins when devices sync.
- Course score = 70% average of unit quiz scores (unsubmitted count 0) + 30% final assessment. A module badge is earned when all its quizzes are submitted. The certificate (guru's rule, 2026-12-15) appears once at least one module is completed (all its unit quizzes submitted). It says "has completed N of 6 modules", lists the score in each module (average of its unit quizzes) and the final assessment if taken, and gives the average score over the completed modules. All 6 modules + the final = "Certificate of completion" (also shows the course score); otherwise "Certificate of progress"; the learner types their name and can print it or save it as PDF. Its small print reads "Self Learning purpose only." (wording chosen by guru, in `assets/js/mooc.js`), and it shows the logo set in `course.js` (`logo`).
- **Where scores are kept:** always in the learner's browser (localStorage key `mooc:lcs`). Learners can "Download my progress" as a file and load it on another device. Once you set up Supabase (section 33), learners can also sign in with Google or email; their scores are then saved in their account, follow them to any device, and you see everyone on the teacher page.
- Keep a unit's id unchanged once learners have started, because scores are saved under the id.
- To add another self-paced course: copy the folder, change `id`, `title` and `code` (the course code shown on the course home and the certificate, e.g. `PUMOOC_EEE01`) and the units in its `course.js`, and add a card in `mooc/index.html` and in teaching.html.
- The answers are visible in the page source (any static site has this limit), so these quizzes are for self-checking, not for marked exams.

## 32. Fundamentals of Industrial Automation (EEE3102) lessons

Fifteen lessons and a tutorial page live in `courses/fundamentals-of-industrial-automation/`:

- Module 1 (PLC hardware): 01 What is a PLC, 02 Parts and operation, 03 Scan cycle, 04 CPU, power supply and memory,
  05 Racks, addressing and discrete I/O, 06 Analog and special I/O.
- Module 2 (PLC programming): 07 Ladder logic basics, 08 Relay schematics to ladder, 09 Timers, 10 Counters,
  11 Program control and safety.
- Module 3 (DAS and SCADA): 12 Data acquisition, 13 SCADA architecture, 14 RTU and MTU, 15 SCADA communication.
- `tutorial-worksheet.html`: the 14 questions of the tutorial question bank, each with an I/O table, a ladder
  solution and an explanation inside "Show worked solution". Question 8 repeats question 3, so it points to it.

- **Edit a lesson:** open its `.html` file and change the text between `NOTES START` and `NOTES END`.
  Exercises are the `<li>` items inside `<ol class="exlist">`.
- **Course page:** the three module cards and the figure gallery sit between `LESSONS START` and `LESSONS END`
  in `courses/fundamentals-of-industrial-automation.html`.
- **Add a lesson:** copy a lesson file, rename it (e.g. `16-dcs-introduction.html`), change the title,
  notes and exercises, then add a `<li>` line to the course page list and to the "All lessons" side list of every lesson.
- **Diagrams:** figures are `assets/img/diagrams/fia-*.svg`. Module 1 figures are drawn by `tools/eee3102_diagrams.py`;
  Module 2 and 3 figures and the tutorial ladder solutions by `tools/eee3102_diagrams_m23.py`, which uses
  `tools/ladder_svg.py` to draw ladder rungs from a short list (see the `tut()` function for examples).
  Run `python3 tools/eee3102_diagrams_m23.py` from the repository root to redraw them.
  You can also edit an SVG file directly as text.
- **Interactive widgets:** `assets/js/plc-module1.js`. Put one line in a lesson and load the script
  at the bottom of the page (`<script src="../../assets/js/plc-module1.js"></script>`):
  - `<div class="sim plcw" data-widget="scan"></div>` step through a PLC scan (Lesson 3)
  - `<div class="sim plcw" data-widget="adc"></div>` ADC resolution and scaling calculator (Lesson 6)
  - `<div class="sim plcw" data-widget="timer"></div>` TON / TOF / RTO timer trainer (Lesson 9)
  - `<div class="sim plcw" data-widget="counter"></div>` up/down counter trainer (Lesson 10)
  - `<div class="sim plcw" data-widget="sar"></div>` successive-approximation A/D stepper (Lesson 12)
- Corrections to the slides are shown in pink "warn" boxes (Lessons 1, 4, 12, 14 and 15).
- The Petruzella textbook chapters were used only as a topic reference: no text or figures are copied.

## 33. Student sign-in, cloud scores and the teacher page (self-paced courses)

The self-paced Linear Control Systems course can save each learner's quiz scores in the cloud, using a free **Supabase** project. The website stays on GitHub Pages; Supabase only stores the scores and handles sign-in.

**How it behaves**
- Learners who do not sign in: nothing changes. Scores stay in their own browser.
- Learners who sign in (Google, or email + password): their scores are saved in their account after every quiz and appear on any phone or computer where they sign in. Scores they earned before signing in are added to the account (the best score of each unit wins). Signing out clears the scores from that browser, so the next person on a shared computer starts fresh.
- You open **`mooc/linear-control-systems/teacher.html`** (link "Teacher view" at the bottom of the course home, once sign-in is on), sign in, and see every signed-in learner: course score, units passed, final assessment, last active, a bar for each unit showing how many passed, and each learner's unit-by-unit results when you click their row. "Download CSV" gives a spreadsheet.
- Until the keys are filled in, the site works exactly as before and shows no sign-in button.

**Files**
- `assets/js/mooc-config.js`: **the only file you edit**: Supabase URL and key, and which sign-in buttons to show.
- `assets/js/mooc-cloud.js`: sign-in button and dialog, saving and merging scores. `assets/js/mooc-teacher.js`: the teacher page. `assets/vendor/supabase/`: the Supabase library (version 2.120.0, copied into the site).
- `supabase/setup.sql`: tables and security rules (run once). `supabase/make-me-teacher.sql`: makes your account the teacher.

### One-time setup (about 20 minutes)

**Step 1. Create the Supabase project**
1. Go to https://supabase.com and press **Start your project**. Sign up with your GitHub or Google account (free plan, no card needed).
2. Press **New project**. Organization: your own. Project name: `course-scores` (any name). Database password: press **Generate a password** and save it somewhere safe (you will not need it for the website). Region: choose **South Asia (Mumbai)**, the closest to your students. Press **Create new project** and wait about two minutes.

**Step 2. Copy the URL and the key**
1. In the project, press **Connect** at the top (or open **Project Settings → API Keys** and **Project Settings → Data API**).
2. Copy the **Project URL**. It looks like `https://abcdefghijklmnop.supabase.co`.
3. Copy the **Publishable key** (starts with `sb_publishable_`). If you only see the older keys, copy the **anon public** key (a long text starting with `eyJ`). Both are made to be put in web pages.
4. **Never** copy the **secret** key or the **service_role** key into the website.

**Step 3. Paste them into the website**
1. On GitHub, open `assets/js/mooc-config.js` and press the pencil (Edit).
2. Put the URL between the quotes after `url:` and the key between the quotes after `key:`. Example:
   ```js
   url: 'https://abcdefghijklmnop.supabase.co',
   key: 'sb_publishable_AbC123...',
   ```
3. If you are not setting up Google sign-in yet (step 6), change `google: true` to `google: false` for now.
4. Press **Commit changes**. The site updates in a minute or two.

**Step 4. Create the tables and the security rules**
1. In Supabase, open **SQL Editor** (left side) and press **New query** (or the + button).
2. Open `supabase/setup.sql` on GitHub, press the **Copy raw file** button, paste everything into the editor and press **Run**. It should say "Success. No rows returned". (Running it again later is safe.)
3. What the rules do: each learner can read and change only their own row; a teacher can read everyone's rows but cannot change them; visitors who are not signed in cannot read anything. The email in each row always comes from the signed-in account.

**Step 5. Settings for email sign-in and the website address**
1. **Authentication → URL Configuration**: Site URL `https://gurusaravana.github.io`. Under **Redirect URLs** press **Add URL** and add `https://gurusaravana.github.io/**` (with the two stars). Save.
2. **Authentication → Sign In / Providers → Email**: keep it enabled and switch **Confirm email** **off**, then Save. Reason: Supabase's free built-in email sender only delivers to your own team's addresses (and only a few per hour), so confirmation emails would not reach students. With it off, students can create an account with email + password and start at once.
3. Forgotten passwords: the reset email also needs an email sender, so ask students to prefer **Continue with Google** (no password to forget). If you want email resets to work, set up a free sender such as Brevo or Resend under **Authentication → Emails → SMTP Settings** (optional; their sites explain the values to paste).

**Step 6. Google sign-in (recommended: one tap for students)**
1. Open https://console.cloud.google.com and sign in with your Google account. At the top, create a **New project** (name: `course-sign-in`).
2. Open **Google Auth Platform** (search "OAuth consent screen" in the top search box). Press **Get started**: App name `Saravanakumar G courses`, support email your email, Audience **External**, contact email your email, agree and **Create**.
3. In **Audience**, press **Publish app** so any student can sign in (Google only asks for name, email and photo, so no review is needed).
4. Go to **Clients → Create client**. Application type **Web application**, name `Supabase`.
   - Authorized JavaScript origins: `https://gurusaravana.github.io`
   - Authorized redirect URIs: the **Callback URL** shown in Supabase under **Authentication → Sign In / Providers → Google** (it looks like `https://abcdefghijklmnop.supabase.co/auth/v1/callback`).
   - Press **Create**, then copy the **Client ID** and the **Client secret**.
5. Back in Supabase: **Authentication → Sign In / Providers → Google**: switch it on, paste the Client ID and Client secret, **Save**.
6. If you set `google: false` in step 3, change it back to `google: true` in `assets/js/mooc-config.js`.

**Step 7. Make yourself the teacher**
1. Open https://gurusaravana.github.io/mooc/linear-control-systems/ and press **Sign in** (top right). Sign in with the Google account (or email) you want to use as teacher.
2. In Supabase, **Authentication → Users**: check that your email appears once.
3. **SQL Editor → New query**: paste `supabase/make-me-teacher.sql`, change `your.email@gmail.com` to your email, press **Run**. The result should show your email.
4. Open https://gurusaravana.github.io/mooc/linear-control-systems/teacher.html (bookmark it). You now see the class.

**Step 8. Quick test**: on your phone, sign in as a student with a second account, pass one quiz, then open the course on your computer with the same account: the unit should show as passed. Refresh the teacher page and the learner is listed.

### Good to know
- **Free plan limits:** 50,000 monthly active users and 500 MB database (each learner uses about 2 KB). A free project is **paused after 7 days with no activity**; Supabase emails you first, and you press **Restore** in the dashboard. While paused, the course still works, saving only in browsers. Any learner activity keeps it awake during term.
- **Scores are self-check scores.** The quiz answers are in the page, and a determined student could send any score for themselves. Use the teacher page to follow study, not for marks.
- **Privacy:** only name, email and quiz progress are stored, in your Supabase project. The sign-in box tells students this. Do not add other personal data.
- **Add another teacher:** run `make-me-teacher.sql` with their email after they have signed in once.
- **Another self-paced course:** copy `teacher.html` into the new course folder. The same tables are used; rows are separated by the course `id` in `course.js`.
- **Turn sign-in off:** empty the `url` and `key` in `mooc-config.js`. Scores already in browsers are kept.


## 34. Pluto notebooks with ControlSystems.jl (Julia, interactive)

Real Julia notebooks with sliders, made with **Pluto.jl** and **ControlSystems.jl**. Students can use them in three ways:

1. **In the browser, instantly.** The website's publish workflow runs each notebook with Julia and turns it into a web page. Sliders in "Part 1" of a notebook work right away because Julia computed every slider position when the site was published.
2. **Live on Binder (free).** On the notebook page, **Edit or run this notebook → binder** (top right) starts a real Julia in the cloud. Every slider then works for any value. It takes about 3 to 6 minutes to start.
3. **On their own computer.** "Download .jl", then open it in Pluto (steps are on the course page).

**Where things are**
- Notebooks: `pluto/<course>/<name>.jl` (top of the repository). First one: `pluto/control-system-engineering/second-order-step.jl`.
- Course page that links to them: `courses/control-system-engineering/pluto-notebooks.html` (Course menu → Simulations → Pluto notebooks).
- The script that runs them: `tools/export_pluto.jl`. The workflow step "Run the Pluto notebooks" in `.github/workflows/deploy.yml` calls it.
- Published pages: `https://gurusaravana.github.io/pluto/<course>/<name>.html` and the download `…/<name>.jl`.

**What happens when you merge**
- GitHub installs Julia, runs every notebook and publishes the pages. The first run takes about 10 to 15 minutes (it installs the packages); later runs are faster because the packages are kept.
- On a pull request the same build runs as a check, but nothing is published. If a notebook cell has an error, the check turns red and the log names the cell.
- On master, a broken notebook does not stop the rest of the website from publishing; only the Pluto pages are missing that time.

**Add a new notebook**
1. On your computer, install Julia and Pluto (`]add Pluto`, then `using Pluto; Pluto.run()`).
2. Make the notebook in Pluto. Start from a copy of `second-order-step.jl` if you like: it shows the two kinds of sliders.
   - **Part 1 style (works on the website):** compute every case in Julia on a small grid (keep it under about 100 cases), then draw with JavaScript (the `@htl` cell). This is what works without a running Julia.
   - **Part 2 style (needs Binder or a computer):** `@bind K Slider(...)` from PlutoUI. On the website these show their default value; on Binder they are live.
3. Save the `.jl` file and put it in `pluto/<course>/` on GitHub (**Add file → Upload files**, then **Commit changes** to a new branch and open a pull request). Wait for the green check, then merge.
4. Add a link on the course page: in `pluto-notebooks.html` copy the block between `NOTEBOOK START` and `NOTEBOOK END` and change the file names, title and text.

**Notes**
- Do not commit anything in `_pluto/`; the website makes it by itself.
- The `.jl` file you put in the repository does not need package versions; the published download includes them.
- Keep slider grids small: a 6 × 11 grid (66 step responses) adds about 0.2 MB to the page.

## 35. Study features on the self-paced unit pages (question, worked example, quick checks, PDF)

Added 2026-12-20 to the 19 unit pages of `mooc/linear-control-systems/`, using ideas from the layout of open online textbooks (opening question, numbered sections, practice checks with hints). All the text comes from your EACT533 lecture notes; nothing is copied from another book. The script is `assets/js/mooc-learn.js`; styles are at the end of `assets/css/mooc.css`.

Each unit page now has, in this order:
1. **Versions bar**: Interactive (this page) · PDF / print (the browser's print dialog; choose "Save as PDF"; menus and the graded quiz are left out of the print) · Full lesson notes · Simulation (only if the unit has one).
2. **The question**: `<div class="lx-question">`, a short real problem in italics. It is answered at the end in **Back to the question** (`<div class="lx-back">`).
3. **Unit facts** (`<dl class="lx-front">`): prerequisites, simulation, practice count, graded quiz.
4. Goals and **Key ideas** (unchanged), then quick check **a**.
5. **Worked example** (`<div class="lx-example">`): Problem, Solution (one `<li>` per step) and a green Check box. Then quick checks **b** and **c**.
6. Try it (simulation, unchanged; it now has `id="try"`).
7. **Wrap-up**: quick check **d** ("in your own words"), Key takeaways, Back to the question.
8. Go deeper and the graded Unit quiz (unchanged).

Section headings are numbered automatically (3.2.1, 3.2.2 ...) and listed in the **On this page** box above the unit menu, with a bar showing how many quick checks the learner has done.

**Quick checks** are practice only: unlimited tries, hints, and they never change the quiz score or the certificate. Progress is kept in the learner's browser (key `mooc-checks:lcs`). Write one like this:

```html
<div class="qc" data-type="one" data-id="3.2-a" data-answer="1">
  <div class="qc-q">Closed-loop poles at $-2 \pm j3$. The step response is</div>
  <ol><li>Underdamped</li><li>Overdamped</li><li>Critically damped</li></ol>
  <ol class="qc-hints"><li>Look at the imaginary part.</li></ol>   <!-- optional, shown one at a time -->
  <div class="qc-ans">Complex poles with negative real part: a decaying oscillation.</div>
  <div class="qc-src"><a href="../../courses/linear-control-systems/03-time-domain-analysis.html#second">Lesson 3 · Second-order systems</a></div>  <!-- optional -->
</div>
```

- `data-type="one"`: multiple choice; `data-answer` = number of the right `<li>` as written (options are shuffled on screen).
- `data-type="num"`: number; `data-answer="0.559" data-tol="2%"` (or an absolute tolerance like `0.01`), optional `data-unit-label="s"`. No `<ol>` of options.
- `data-type="predict"`: the learner picks, locks in the prediction, then presses Reveal.
- `data-type="words"`: a text box; after writing, the learner sees `<div class="qc-key"><ul>…</ul></div>` (key points), `<div class="qc-ans">` (the notes' answer) and `<div class="qc-myth">` (a common misconception).
- `data-id` must be unique and should not change, because progress is saved under it.
- After two wrong tries a "Show the answer" button appears.

---

## 36. Add a student achievement (About page)

1. Upload the photos to `assets/gallery` (see section 6, Step 1).
2. Open `about.html`, click the **pencil icon** and search for `HOW TO ADD A STUDENT ACHIEVEMENT`.
3. Copy one whole block, from `<article class="card achieve">` to its `</article>`, and paste it just below that comment so the newest is first.
4. Change the date, prize, project title, team names, photo names and captions, then click **Commit changes**.

To show only one photo, delete the second `<figure class="gitem">` block. To remove an achievement, delete its whole `<article>` block.

---

## 37. The 3D helicopter trainer (Control System Engineering)

The model is one page, `courses/control-system-engineering/helicopter-trainer.html`. The course page shows a picture of it in the section `id="helicopter"`; **Start the 3D model** opens it there on a computer, and as its own page on a phone.

- To change the words, open the model page, click the **pencil icon** and search for `const tour=` (guided tour), `const PL=` (parts list) or `const W=` (cables). Change only the text between the quotes. Write an apostrophe as ’ and not as \'.
- The picture on the course page is `assets/img/helicopter-trainer.jpg` (1600 × 900).
- The circuit board picture is inside `assets/js/helicopter-board.js`. The 3D library is `assets/vendor/three/three-r128.min.js`; the robotics page uses a different version, so keep both files.
- When the trainer is built, update the "No unit has been built yet" line in the model page and the note under the picture on the course page.

## 38. Course page layout and search (Control System Engineering)

The course page `courses/control-system-engineering.html` has four parts: the search box, the **Lessons**, six **Study tools** cards, and **More to explore**, where each part (simulations, slides, helicopter trainer, figures, course map, documents) stays closed until a student opens it.

- **Search:** students can search lessons, topics inside lessons, simulations, slides, formulas, exercises, lab experiments, the syllabus and the schedule. It works inside the browser; nothing a student types is sent anywhere.
- **Nothing to do after editing a lesson:** the search list is made again each time the website is published. To refresh it on your own computer, run `python3 tools/course_search.py` from the top folder of the site.
- **Add a simulation:** find `id="sims"` in the course page and copy one `<li>...</li>` line. It appears in the search too. Slide decks (`id="slides"`) and documents (`id="docs"`) work the same way.
- **Add other words students may type** (for example a short form such as "SFG"): edit the `ALSO` list at the top of `tools/course_search.py`.
- **Link to a search:** `control-system-engineering.html?q=bode` opens the page with that search done. Links such as `#sims` or `#map` open that part by themselves.
