# E-MoSim · Eye movements simulator

E-MoSim is an eye movement simulator built to improve clinical understanding and to support clinical training. It is a virtual patient: damage a chosen part of the vestibular and eye-movement pathways (inner ear, brainstem, cerebellum, basal ganglia, thalamus, cortex), then examine the patient at the bedside and read the findings.

**Teaching and research model, not a diagnostic tool.** Lesion effects are simplified, with sizes taken from typical published ranges and not fitted to patient data.

**Live app:** [https://cogneuro-rgb.github.io/e-mosim/](https://cogneuro-rgb.github.io/e-mosim/)

## Features
- Virtual lesions at about 36 sites, with presets (neuritis, pontine and midbrain INO, WEBINO, PPRF and abducens nuclear palsy, riMLF vertical saccade palsy, oculomotor (pupil-sparing and pupil-involving), trochlear and abducens nerve palsies, oculomotor and trochlear nuclear lesions, Parinaud, opsoclonus, cerebellar, basal ganglia, cortical lesions and more)
- Live bedside exam with a cartoon face (choose skin tone, hair colour and style, eye colour): finger, head impulses, convergence, light on and off
- Full examination compared with a healthy reference, with findings that suggest the lesion site
- Subjective visual vertical and a Hierarchical Gaussian Filter model of verticality perception
- Vestibular rehabilitation (central compensation) simulator
- Anatomy page and a mathematics page with every equation
- Case-based quiz (28 cases) in which the lesion is hidden until you answer
- Smooth pursuit with cortical stages (MT/MST visual motion, FEF pursuit area), directional gains and a blanked-target test
- Vestibular rehabilitation: recovery curves and an animated exercise guide (gaze stabilisation x1 and x2, Brandt-Daroff, balance, walking with head turns, saccades and pursuit)
- Parameter fitting for VOR dynamics and the HGF
- Runs fully offline; installable as an app

## Use it
Open the deployed page (see the repository's Pages URL), or download `E-MoSim.html` from a release and double-click it. No server, account or network is needed.

## Develop
```
npm test         # model self-test (89 checks)
npm run build    # writes dist/index.html, dist/E-MoSim.html and the app files
npm start        # build and serve dist/ locally
```
Source is in `src/` (`app.html` interface, `model.js` simulation, `math.html` mathematics page). `scripts/build.js` inlines the model and the mathematics page into one file.

## Deploy
Pushing to `main` runs the self-test, builds, and publishes `dist/` to GitHub Pages (Settings → Pages → Source: GitHub Actions). Any static host also works: serve the contents of `dist/`.

## Authors and contributors
- **A.T. Prabhakar** — concept, clinical design and development. Professor of Neurology, Department of Neurological Sciences, Christian Medical College Vellore; lead, Cognitive Neuroscience and Clinical Phenomenology (COPHE) Laboratory. ORCID: [0000-0003-2008-1808](https://orcid.org/0000-0003-2008-1808)

Additional contributors are welcome; see the commit history.

## License and citation
Licensed under [Creative Commons Attribution 4.0 (CC BY 4.0)](LICENSE). You may share and adapt it, including commercially, if you credit the author: A.T. Prabhakar, E-MoSim (Eye movements simulator), Christian Medical College Vellore, https://github.com/cogneuro-rgb/e-mosim.

## Limitations
Lesion–sign mappings are phenomenological. Basal ganglia, medial frontal and vertical/torsional VOR effects are simplified. Literature references on the mathematics page were written from memory and should be checked before citation.
