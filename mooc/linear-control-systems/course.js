/* Self-paced Linear Control Systems: the list of modules and units.
   To add a unit: copy one unit page in this folder, give it a new file name and id, and add one line here.
   Unit ids must stay the same once learners have started, because scores are saved under the id. */
window.MOOC_COURSE = {
  id: 'lcs', code: 'PUMOOC_EEE01', title: 'Linear Control Systems', pass: 70,
  /* logo at the top of the certificate (leave out to show none) */
  logo: '../../assets/img/presidency-university-logo.png', logoAlt: 'Presidency University',
  modules: [
    { n: 1, title: "Control systems and models", blurb: "Open and closed loops, classes of systems, transfer functions, block diagrams and Mason's rule.", units: [
      { id: '1.1', file: '1-1-open-and-closed-loop.html', title: "Open loop and closed loop", mins: 10 },
      { id: '1.2', file: '1-2-classifying-systems-and-models.html', title: "Classifying systems and building models", mins: 10 },
      { id: '1.3', file: '1-3-transfer-functions.html', title: "Transfer functions", mins: 12 },
      { id: '1.4', file: '1-4-block-diagrams-and-mason.html', title: "Block diagrams and Mason's rule", mins: 15 }
    ] },
    { n: 2, title: "Mechanical systems", blurb: "Springs, dampers and masses, Newton's law in the s-domain, two-mass systems and analogies.", units: [
      { id: '2.1', file: '2-1-mechanical-elements.html', title: "Springs, dampers and masses", mins: 10 },
      { id: '2.2', file: '2-2-mass-spring-damper.html', title: "The mass–spring–damper", mins: 12 },
      { id: '2.3', file: '2-3-two-masses-and-analogies.html', title: "Two masses, suspension and analogies", mins: 12 }
    ] },
    { n: 3, title: "Time response", blurb: "Test signals, first- and second-order step responses, specifications and steady-state error.", units: [
      { id: '3.1', file: '3-1-first-order-response.html', title: "Test signals and first-order systems", mins: 10 },
      { id: '3.2', file: '3-2-second-order-response.html', title: "Second-order systems and specifications", mins: 15 },
      { id: '3.3', file: '3-3-steady-state-error.html', title: "Steady-state error", mins: 12 }
    ] },
    { n: 4, title: "Stability", blurb: "Poles and stability, the Routh array, its special cases and design with Routh.", units: [
      { id: '4.1', file: '4-1-poles-and-stability.html', title: "Poles and stability", mins: 8 },
      { id: '4.2', file: '4-2-routh-array.html', title: "The Routh array", mins: 15 },
      { id: '4.3', file: '4-3-routh-special-cases-and-design.html', title: "Rows of zeros and design with Routh", mins: 15 }
    ] },
    { n: 5, title: "Root locus", blurb: "How the closed-loop poles move with gain: angle and magnitude conditions, sketching rules, root contours.", units: [
      { id: '5.1', file: '5-1-what-is-a-root-locus.html', title: "What a root locus shows", mins: 10 },
      { id: '5.2', file: '5-2-root-locus-rules.html', title: "Sketching rules", mins: 15 },
      { id: '5.3', file: '5-3-gain-and-root-contours.html', title: "Choosing a gain and root contours", mins: 12 }
    ] },
    { n: 6, title: "Frequency response", blurb: "Sinusoidal steady state, Bode plots, gain and phase margins, polar plots and the Nyquist criterion.", units: [
      { id: '6.1', file: '6-1-bode-plots.html', title: "Frequency response and Bode plots", mins: 15 },
      { id: '6.2', file: '6-2-gain-and-phase-margins.html', title: "Gain and phase margins", mins: 12 },
      { id: '6.3', file: '6-3-polar-and-nyquist.html', title: "Polar plots and the Nyquist criterion", mins: 15 }
    ] }
  ],
  final: { file: 'final-assessment.html', title: 'Final assessment', mins: 25, blurb: "12 questions drawn at random from all six modules. Pass it to unlock your certificate." }
};
