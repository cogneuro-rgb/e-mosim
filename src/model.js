/* Vestibular / graviceptive virtual-lesion model.
   Mechanistic brainstem-cerebellar oculomotor layer + HGF cortical verticality layer.
   Conventions (examiner's view): horizontal + = patient's right; vertical + = up;
   torsion / roll + = upper pole / head toward patient's RIGHT ear. Angles in deg. */
const VM = (function () {
'use strict';
const DT = 0.005;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const comb = (pairs) => { let p = 1; for (const [s, w] of pairs) p *= 1 - clamp(s * w, 0, 1); return 1 - p; };

const SITES = [
  { k: 'LAB',  n: 'Labyrinth / vestibular nerve', lat: true,  g: 'Periphery' },
  { k: 'UTR',  n: 'Utricle (otolith) only',       lat: true,  g: 'Periphery' },
  { k: 'VN',   n: 'Vestibular nucleus',           lat: true,  g: 'Brainstem: vestibular / gaze' },
  { k: 'MLF',  n: 'MLF — pons (posterior INO)',    lat: true,  g: 'Brainstem: vestibular / gaze' },
  { k: 'MLFM', n: 'MLF — midbrain (anterior INO)', lat: true,  g: 'Brainstem: vestibular / gaze' },
  { k: 'VI',   n: 'Abducens nucleus (VI)',        lat: true,  g: 'Brainstem: vestibular / gaze' },
  { k: 'N3N',  n: 'Oculomotor nucleus (III)',      lat: true,  g: 'Ocular motor nerves' },
  { k: 'N4N',  n: 'Trochlear nucleus (IV)',        lat: true,  g: 'Ocular motor nerves' },
  { k: 'N3',   n: 'Oculomotor nerve (III): motor',  lat: true,  g: 'Ocular motor nerves' },
  { k: 'N3P',  n: 'Oculomotor nerve (III): pupil fibres', lat: true, g: 'Ocular motor nerves' },
  { k: 'N4',   n: 'Trochlear nerve (IV)',         lat: true,  g: 'Ocular motor nerves' },
  { k: 'N6',   n: 'Abducens nerve (VI)',          lat: true,  g: 'Ocular motor nerves' },
  { k: 'PPRF', n: 'PPRF (horizontal burst)',      lat: true,  g: 'Brainstem: saccade generator' },
  { k: 'OPN',  n: 'Omnipause neurons (RIP)',      lat: false, g: 'Brainstem: saccade generator' },
  { k: 'RIMLF',n: 'riMLF (vertical burst)',       lat: true,  g: 'Brainstem: saccade generator' },
  { k: 'NI',   n: 'NPH / MVN (horizontal integrator)', lat: false, g: 'Gaze-holding integrators' },
  { k: 'INC',  n: 'INC (vertical/torsion integrator, OTR)', lat: true, g: 'Gaze-holding integrators' },
  { k: 'PC',   n: 'Posterior commissure (upgaze)', lat: false, g: 'Gaze-holding integrators' },
  { k: 'FLOC', n: 'Flocculus / paraflocculus',    lat: true,  g: 'Cerebellum' },
  { k: 'NOD',  n: 'Nodulus / uvula',              lat: false, g: 'Cerebellum' },
  { k: 'FAS',  n: 'Fastigial / dorsal vermis',    lat: true,  g: 'Cerebellum' },
  { k: 'SC',   n: 'Superior colliculus',          lat: true,  g: 'Midbrain / thalamus / basal ganglia' },
  { k: 'THAL', n: 'Vestibular thalamus',          lat: true,  g: 'Midbrain / thalamus / basal ganglia' },
  { k: 'BG',   n: 'Basal ganglia (striatum/SNr)', lat: true,  g: 'Midbrain / thalamus / basal ganglia' },
  { k: 'FEF',  n: 'FEF (frontal eye field)',      lat: true,  g: 'Cortical eye fields' },
  { k: 'PEF',  n: 'PEF / LIP (parietal eye field)', lat: true, g: 'Cortical eye fields' },
  { k: 'MT',   n: 'MT / MST (visual motion; pursuit)', lat: true, g: 'Cortical eye fields' },
  { k: 'FEFP', n: 'FEF pursuit area (frontal)',   lat: true,  g: 'Cortical eye fields' },
  { k: 'PIVC', n: 'PIVC / insula: LESION',        lat: true, g: 'Vestibular cortex (PIVC)' },
  { k: 'PIVCs',n: 'PIVC: SEIZURE (irritative)',   lat: true, g: 'Vestibular cortex (PIVC)' },
  { k: 'MFC',  n: 'MFC: LESION (SEF/ACC)',        lat: true, g: 'Medial frontal cortex (MFC)' },
];
function blank() { const o = {}; for (const s of SITES) o[s.k] = { L: 0, R: 0 }; return o; }

const PRESETS = {
  'Healthy': {},
  'Acute R vestibular neuritis': { LAB: { R: 1 } },
  'L INO, pontine MLF (posterior; convergence spared)': { MLF: { L: 0.9 } },
  'L INO, midbrain MLF (anterior; convergence lost)': { MLFM: { L: 0.9 } },
  'Bilateral pontine INO (convergence spared)': { MLF: { L: 0.9, R: 0.9 } },
  'WEBINO (bilateral midbrain INO)': { MLFM: { L: 0.9, R: 0.9 } },
  'R lateral medullary (Wallenberg)': { VN: { R: 0.8 }, FLOC: { R: 0.3 } },
  'Nodulus / uvula lesion': { NOD: { L: 1, R: 1 } },
  'Bilateral floccular (downbeat)': { FLOC: { L: 0.9, R: 0.9 } },
  'Cerebellar vermis (fastigial R)': { FAS: { R: 0.9 } },
  'Neural integrator failure (GEN)': { NI: { L: 0.9, R: 0.9 } },
  'R midbrain tegmentum (INC)': { INC: { R: 0.9 } },
  'R thalamic infarct': { THAL: { R: 0.9 } },
  'R vestibular cortex (PIVC/insula)': { PIVC: { R: 0.9 } },
  'R PIVC seizure (ictal nystagmus)': { PIVCs: { R: 0.9 } },
  'R frontal eye field lesion': { FEF: { R: 0.9 } },
  'R parietal eye field lesion': { PEF: { R: 0.9 } },
  'R superior colliculus lesion': { SC: { R: 0.9 } },
  'R PPRF (R horizontal gaze palsy)': { PPRF: { R: 1 } },
  'Bilateral riMLF (vertical saccades)': { RIMLF: { L: 1, R: 1 } },
  'Posterior commissure (Parinaud: upgaze palsy)': { PC: { L: 1, R: 1 } },
  'Omnipause neuron lesion (opsoclonus, slow saccades)': { OPN: { L: 0.9, R: 0.9 } },
  'Medial frontal cortex lesion': { MFC: { L: 0.8, R: 0.8 } },
  'Parkinsonian (basal ganglia)': { BG: { L: 0.7, R: 0.7 } },
  'R abducens nucleus (gaze palsy)': { VI: { R: 1 } },
  'R oculomotor (III) nerve palsy, pupil-sparing (microvascular)': { N3: { R: 1 } },
  'R oculomotor (III) nerve palsy, pupil-involving (compressive)': { N3: { R: 1 }, N3P: { R: 1 } },
  'R MT/MST (ipsilateral pursuit deficit)': { MT: { R: 1 } },
  'R FEF pursuit area (ipsilateral pursuit, memory pursuit lost)': { FEFP: { R: 1 } },
  'R trochlear (IV) nerve palsy': { N4: { R: 1 } },
  'R trochlear nucleus (contralateral L superior oblique palsy)': { N4N: { R: 1 } },
  'R oculomotor nucleus (R III palsy, bilateral ptosis, L elevation weak)': { N3N: { R: 1 } },
  'R abducens (VI) nerve palsy': { N6: { R: 1 } },
};
function presetLesions(name) {
  const o = blank(); const p = PRESETS[name] || {};
  for (const k in p) { for (const sd in p[k]) o[k][sd] = p[k][sd]; }
  return o;
}

/* ---------------- derived parameters from lesions ---------------- */
function derive(les, opt) {
  opt = opt || {};
  const c = clamp(opt.comp || 0, 0, 1);
  const S = (k, sd) => clamp((les[k] && les[k][sd]) || 0, 0, 1);
  const mx = (k) => Math.max(S(k, 'L'), S(k, 'R'));
  const mean = (k) => (S(k, 'L') + S(k, 'R')) / 2;
  const mlf = (sd) => comb([[S('MLF', sd), 1], [S('MLFM', sd), 1]]);   // pontine + midbrain MLF: adduction / abducting-eye / OTR effects are the same
  const D = { canalLoss: {}, otoLoss: {} };
  for (const sd of ['L', 'R']) {
    D.canalLoss[sd] = comb([[S('LAB', sd), 1], [S('VN', sd), 0.9]]);
    D.otoLoss[sd] = comb([[S('LAB', sd), 1], [S('UTR', sd), 1], [S('VN', sd), 0.6]]);
  }
  const stat = 1 - 0.9 * c;                       // central compensation of static signs
  const B = D.canalLoss.L - D.canalLoss.R;        // >0: right labyrinth stronger
  D.vBiasH = -18 * B * stat;                      // slow-phase toward the weaker side
  D.vBiasT = -7 * B * stat;
  const flocMean = mean('FLOC');
  D.vBiasV = 7 * flocMean;
  // PIVC seizure (irritative focus): ictal nystagmus, slow phase toward the focus side, fast phase
  // contralateral (reported ictal pattern); not reduced by central compensation. Magnitude assumed.
  const sz = S('PIVCs', 'R') - S('PIVCs', 'L');
  D.ictal = Math.max(S('PIVCs', 'R'), S('PIVCs', 'L'));
  D.vBiasH += 32 * sz; D.vBiasT += 5 * sz;                        // downbeat: slow phase up
  // otolith-ocular tilt reaction (OTR) / verticality indices (+ = rightward)
  const low = (sd) => comb([[S('LAB', sd), 1], [S('UTR', sd), 0.6], [S('VN', sd), 1]]);
  const hiO = (sd) => comb([[mlf(sd), 0.35], [S('INC', sd), 0.8], [S('THAL', sd), 0.25]]);
  const hiS = (sd) => comb([[mlf(sd), 0.35], [S('INC', sd), 0.8], [S('THAL', sd), 0.5],
                            [S('PIVC', sd), sd === 'R' ? 0.55 : 0.4], [S('BG', sd), 0.08]]);
  D.Iotr = ((low('R') - low('L')) - (hiO('R') - hiO('L'))) * stat;
  D.Isvv = ((low('R') - low('L')) - (hiS('R') - hiS('L'))) * stat;
  D.skewR = -1.5 * D.Iotr; D.skewL = 1.5 * D.Iotr;   // right eye lower when I>0
  D.otrTors = 6 * D.Iotr;
  D.svvBias = 12 * D.Isvv;
  D.gOto = 1 - 0.1 * (D.otoLoss.L + D.otoLoss.R);
  D.gOCR = 1 - 0.5 * (D.otoLoss.L + D.otoLoss.R);
  // canal dynamics
  // dynamic (VOR-gain) compensation by adaptation: central gain for the weaker canal input is partly restored (limit 50 %, assumed)
  const dyn = clamp(opt.dyn || 0, 0, 1);
  D.gCanal = { L: (1 - D.canalLoss.L) + 0.5 * dyn * D.canalLoss.L, R: (1 - D.canalLoss.R) + 0.5 * dyn * D.canalLoss.R };
  D.tauC = 5; D.Ae = 0.8; D.Ai = 0.2;
  const nod = mx('NOD');
  // nodulus/uvula inhibits velocity storage (gravity dumping): a lesion LENGTHENS it (Waespe, Cohen & Raphan 1985; magnitudes assumed)
  D.tauVS = 20 + 25 * nod;
  D.tauVSv = 10 + 15 * nod;
  D.dump = 0.5 * (1 - nod);                     // tilt-dependent dumping rate (1/s per unit tilt), lost with the lesion
  D.gainH = 0.95 * (1 + 0.25 * flocMean);
  D.gainV = 0.95 * (1 - 0.35 * Math.max(mlf('L'), mlf('R')));
  D.gainT = 0.65;
  D.pitchGain = clamp(1 - 0.5 * (D.canalLoss.L + D.canalLoss.R), 0, 1);
  // neural integrator
  D.niS = mx('NI');
  D.flocS = { L: S('FLOC', 'L'), R: S('FLOC', 'R') };
  // pursuit / fixation loop
  D.Gp = 2.0; D.ff = 0.75; D.tauF = 0.15; D.delay = 0.08;
  D.purS = { R: (1 - 0.85 * S('FLOC', 'R')) * (1 - 0.95 * S('PPRF', 'R')), L: (1 - 0.85 * S('FLOC', 'L')) * (1 - 0.95 * S('PPRF', 'L')) };
  D.purSV = (1 - 0.5 * flocMean) * (1 - 0.5 * Math.min(S('MT', 'L'), S('MT', 'R'))) * (1 - 0.4 * Math.min(S('FEFP', 'L'), S('FEFP', 'R')));
  // cortical pursuit stages (ipsilateral): MT/MST = visual motion (retinal slip and target velocity, mainly the ipsilateral direction, and the contralateral hemifield);
  // FEF pursuit area = gain / extraretinal (predictive, memory) drive
  D.mtS = { R: S('MT', 'R'), L: S('MT', 'L') }; D.fefpS = { R: S('FEFP', 'R'), L: S('FEFP', 'L') };
  // saccades
  const bg = mx('BG');
  D.sacLat = 0.15 + 0.03 * bg;                          // reflexive latency: BG (SNr -> SC) only mildly
  D.latVol = 0.15 * bg + 0.06 * mean('MFC');           // voluntary / memory / anti: BG disinhibition + MFC initiation
  D.sacGainBG = 1 - 0.12 * bg;                          // hypometria (Parkinsonian), reflexive
  D.volGainBG = 1 - 0.18 * bg;                          // extra hypometria for voluntary saccades
  D.bgSlow = 0.5 * bg;                                  // slow saccades (Huntington/PSP-like)
  D.qpGain = 1 - 0.3 * bg;
  // --- saccadic system (R/L = direction of the saccade; the driving hemisphere / SC is contralateral, the PPRF ipsilateral)
  const cs = (k, dir) => S(k, dir === 'R' ? 'L' : 'R');
  D.latAdd = {}; D.latMem = {}; D.gainDir = {}; D.memGain = {}; D.scDur = {}; D.pprf = {};
  for (const dir of ['R', 'L']) {
    D.latAdd[dir] = 0.03 * cs('FEF', dir) + 0.14 * cs('PEF', dir) + 0.12 * cs('SC', dir);
    D.latMem[dir] = 0.12 * cs('FEF', dir) + 0.06 * cs('PEF', dir) + 0.10 * cs('SC', dir);
    D.gainDir[dir] = 1 - comb([[cs('FEF', dir), 0.10], [cs('PEF', dir), 0.15], [cs('SC', dir), 0.20]]);
    D.memGain[dir] = 1 - comb([[cs('FEF', dir), 0.25], [cs('PEF', dir), 0.15], [cs('SC', dir), 0.10]]);
    D.scDur[dir] = 0.6 * cs('SC', dir);
    D.pprf[dir] = S('PPRF', dir);
  }
  D.pprfLim = { R: 45 * (1 - S('PPRF', 'R')), L: 45 * (1 - S('PPRF', 'L')) };   // reachable horizontal range toward the lesioned side (gaze palsy)
  D.opn = mx('OPN');
  const a_ = Math.max(S('RIMLF', 'L'), S('RIMLF', 'R')), b_ = Math.min(S('RIMLF', 'L'), S('RIMLF', 'R'));
  { const a = a_, b = b_;
    D.rimU = 1 - (0.15 * a + 0.5 * b); D.rimD = 1 - (0.2 * a + 0.75 * b); }
  D.pc = mx('PC'); D.vUp = 45 * (1 - 0.9 * D.pc);   // dorsal midbrain: upward range collapses (Parinaud)
  D.pcVor = 1 - 0.5 * D.pc; D.pcPur = 1 - 0.8 * D.pc; D.pcSac = 1 - 0.8 * D.pc;   // upward VOR, pursuit and saccade gain (vertical VOR is variably spared in real patients; assumed)
  D.incS = mean('INC');
  D.pAnti = clamp(0.06 + 0.7 * comb([[mean('MFC'), 0.8], [mean('FEF'), 0.5], [bg, 0.4]]), 0, 0.95);
  D.fasR = S('FAS', 'R'); D.fasL = S('FAS', 'L');
  // motor stage
  D.addScale = { R: 1 - 0.85 * mlf('R'), L: 1 - 0.85 * mlf('L') };
  D.addScaleV = { R: 1 - 0.4 * mlf('R'), L: 1 - 0.4 * mlf('L') }; // vestibular adduction partly spared
  D.ovMLF = { R: 0.25 * mlf('L'), L: 0.25 * mlf('R') };
  // convergence capacity (deg, total vergence): ~38 deg => near point ~9 cm; reduced by midbrain, BG, bilateral MLF (WEBINO)
  D.vergMax = 38 * (1 - comb([[mean('INC'), 0.75], [mean('BG'), 0.4], [Math.min(S('MLFM', 'L'), S('MLFM', 'R')), 0.8]]));
  // convergence travels in the midbrain (near-response neurons next to the oculomotor nucleus), not in the pontine MLF:
  // a midbrain MLF lesion removes the convergence contribution of the ipsilateral medial rectus
  D.vgEye = { R: (1 - 0.9 * S('MLFM', 'R')) * (1 - 0.95 * S('N3', 'R')), L: (1 - 0.9 * S('MLFM', 'L')) * (1 - 0.95 * S('N3', 'L')) };   // III nerve: the medial rectus of that eye cannot converge
  D.dnS = { R: mlf('L'), L: mlf('R') };   // dissociated abducting-eye nystagmus strength // abducting eye overshoot (contralateral MLF)
  const n = (k) => ({ R: S(k, 'R'), L: S(k, 'L') });
  // nuclei: the III nucleus lesion gives an ipsilateral complete III palsy, a weak contralateral superior rectus (crossed fibres) and bilateral ptosis (central caudal nucleus);
  // the IV nucleus is crossed, so its lesion paralyses the CONTRALATERAL superior oblique
  D.n3 = { R: Math.max(S('N3', 'R'), S('N3N', 'R')), L: Math.max(S('N3', 'L'), S('N3N', 'L')) };
  D.srWeak = { R: S('N3N', 'L'), L: S('N3N', 'R') };
  D.n3p = n('N3P'); D.n4 = { R: Math.max(S('N4', 'R'), S('N4N', 'L')), L: Math.max(S('N4', 'L'), S('N4N', 'R')) }; D.n6 = n('N6');
  const nucPt = Math.max(S('N3N', 'R'), S('N3N', 'L'));
  D.ptosis = { R: Math.max(0.85 * D.n3.R, 0.85 * nucPt), L: Math.max(0.85 * D.n3.L, 0.85 * nucPt) }; D.pupil = { R: D.n3p.R, L: D.n3p.L };   // lid drop and pupil dilation (display; pupil involvement separates compressive from microvascular III palsy)
  D.rimLimU = 45 * (1 - comb([[b_, 0.95], [a_, 0.3]])); D.rimLimD = 45 * (1 - comb([[b_, 0.95], [a_, 0.55]]));   // saccadic (burst) vertical reach; pursuit and VOR can still carry the eyes (supranuclear)
  D.viScale = { R: 1 - 0.95 * S('VI', 'R'), L: 1 - 0.95 * S('VI', 'L') };
  // HGF (cortical) parameters
  const sens = comb([[mean('THAL'), 0.6], [mean('PIVC'), 0.7]]);
  D.sens = sens;
  D.mfc = mean('MFC');
  D.bg = bg;
  if (opt.over) Object.assign(D, opt.over);
  return D;
}


/* ---------------- vestibular rehabilitation: compensation time course ---------------- */
// Each programme: static compensation kappa_s -> ks*(1-exp(-t/ts)), dynamic (VOR gain) kd*(1-exp(-t/td)); t in weeks. Values are ASSUMED, illustrative.
const REHAB = {
  rest:   { n: 'Bed rest / long-term vestibular suppressants',          ks: 0.35, ts: 8, kd: 0.05, td: 12, ex: false },
  normal: { n: 'Normal activity only (spontaneous recovery)',            ks: 0.70, ts: 3, kd: 0.20, td: 8,  ex: false },
  gaze1:  { n: 'Gaze stabilisation, x1 viewing (head turns, target fixed)', ks: 0.75, ts: 3, kd: 0.45, td: 5, ex: true },
  gaze2:  { n: 'Gaze stabilisation x1 + x2 viewing (progressive)',       ks: 0.75, ts: 3, kd: 0.65, td: 4, ex: true },
  habit:  { n: 'Habituation (repeated provoking movements, Brandt-Daroff)', ks: 0.90, ts: 2, kd: 0.20, td: 8, ex: true },
  full:   { n: 'Combined: gaze stabilisation + habituation + balance',   ks: 0.92, ts: 2, kd: 0.65, td: 4, ex: true },
};
function rehabCurve(key, weeks, dose) {
  const P = REHAB[key], f = P.ex ? clamp(dose / 30, 0.2, 2) : 1, sp = P.ex ? 0.5 + 0.5 * f : 1;   // dose = minutes of exercise per day
  return { ks: P.ks * (1 - Math.exp(-weeks * sp / P.ts)), kd: P.kd * (1 - Math.exp(-weeks * sp / P.td)) };
}
function asym(x, gR, gL, Ae, Ai) {
  if (x >= 0) return gR * Ae * Math.min(x, 400) + gL * Ai * Math.min(x, 200);
  const y = -x; return -(gL * Ae * Math.min(y, 400) + gR * Ai * Math.min(y, 200));
}

/* ---------------- protocols ---------------- */
function pulse(t, t0, T, disp) { // raised-cosine velocity pulse, area = disp
  if (t < t0 || t >= t0 + T) return 0;
  return (disp / T) * (1 - Math.cos(2 * Math.PI * (t - t0) / T));
}
const IPD = 6.3; // cm
const vergDemand = (d) => 2 * Math.atan(IPD / 2 / Math.max(d, 1)) * 180 / Math.PI;
const still = () => ({ yv: 0, pv: 0, rv: 0 });
const far = (h, v, hv, vv) => ({ vis: true, h: h || 0, v: v || 0, hv: hv || 0, vv: vv || 0, verg: 0 });

function protocol(name, p) {
  p = p || {};
  const P = { name, dur: 10, head: still, tgt: () => far(0, 0) };
  switch (name) {
    case 'spont_dark':  P.dur = 10; P.tgt = () => ({ vis: false, h: 0, v: 0, hv: 0, vv: 0, verg: 0 }); break;
    case 'spont_fix':   P.dur = 10; break;
    case 'tilt': {
      const th = p.angle == null ? 30 : p.angle; P.dur = 40;
      P.head = (t) => ({ yv: 0, pv: 0, rv: pulse(t, 1, 10, th) });
      P.tgt = () => ({ vis: false, h: 0, v: 0, hv: 0, vv: 0, verg: 0 }); break; }
    case 'saccade': {
      P.dur = 12; const seq = [[0, 0], [1, 20], [3, -20], [5, 20], [7, -20], [9, 20], [11, 0]];
      P.tgt = (t) => { let h = 0; for (const [ts, a] of seq) if (t >= ts) h = a; return far(h, 0); }; break; }
    case 'vsac': {
      P.dur = 15; const seq = [[0, 0], [1, 15], [3, -15], [5, 15], [7, -15], [9, 25], [11, -25], [13, 0]];
      P.tgt = (t) => { let v = 0; for (const [ts, a] of seq) if (t >= ts) v = a; return far(0, v); }; break; }
    case 'memsac': { // memory-guided saccades: flash 150 ms, 1 s delay, go = fixation off
      P.dur = 1 + 6 * 3.5 + 0.5; P.trials = [];
      for (let n = 0; n < 6; n++) P.trials.push({ t0: 1 + 3.5 * n, stim: n % 2 === 0 ? 15 : -15, go: 1 + 3.5 * n + 1.15 });
      P.tgt = (t) => { if (t < 1) return far(0, 0); const n = Math.min(5, Math.floor((t - 1) / 3.5)), ph = t - 1 - 3.5 * n, st = P.trials[n].stim;
        if (ph >= 1.15 && ph < 2.35) return { vis: false, sg: true, h: st, v: 0, hv: 0, vv: 0, verg: 0, flash: 0 };
        return Object.assign(far(0, 0), { flash: ph < 0.15 ? st : 0 }); }; break; }
    case 'antisac': { // 8 trials, stimulus 1.5 s every 3 s; correct response = look to the mirror location
      P.dur = 1 + 8 * 3; P.trials = [];
      for (let n = 0; n < 8; n++) P.trials.push({ t0: 1 + 3 * n, stim: n % 2 === 0 ? 12 : -12 });
      P.tgt = (t) => { if (t < 1) return far(0, 0); const n = Math.min(7, Math.floor((t - 1) / 3)), ph = t - 1 - 3 * n;
        if (ph < 1.5) return Object.assign(far(P.trials[n].stim, 0), { anti: true, trial: n });
        return far(0, 0); }; break; }
    case 'gaze9': { // nine diagnostic positions of gaze, 4 s each, steady fixation (alignment and ductions of each eye)
      const pos = [[0, 0], [20, 0], [-20, 0], [0, 15], [0, -15], [20, 15], [-20, 15], [20, -15], [-20, -15]]; P.dur = 1 + 4 * pos.length; P.pos = pos;
      P.tgt = (t) => { const i = Math.min(pos.length - 1, Math.floor(Math.max(0, t - 1) / 4)); return far(pos[i][0], pos[i][1]); }; break; }
    case 'gaze': {
      P.dur = 14; P.tgt = (t) => far(t >= 8 ? -30 : t >= 1 ? 30 : 0, 0); break; }
    case 'hit': {
      P.dur = 9;
      P.head = (t) => ({ yv: pulse(t, 1, 0.15, 11.25) + pulse(t, 2.2, 2, -11.25) + pulse(t, 4.5, 0.15, -11.25) + pulse(t, 5.7, 2, 11.25), pv: 0, rv: 0 });
      P.tgt = () => far(0, 0); P.hit = [{ t0: 1, T: 0.15, dir: 'R' }, { t0: 4.5, T: 0.15, dir: 'L' }]; break; }
    case 'sine': {
      const f = p.freq || 0.2, V = p.vel || 50, ax = p.axis || 'yaw';
      P.dur = Math.max(12, Math.min(110, 5 / f + 3)); P.f = f; P.V = V; P.axis = ax;
      P.head = (t) => { const v = V * Math.sin(2 * Math.PI * f * t); return { yv: ax === 'yaw' ? v : 0, pv: ax === 'pitch' ? v : 0, rv: ax === 'roll' ? v : 0 }; };
      P.tgt = p.light ? () => far(0, 0) : () => ({ vis: false, h: 0, v: 0, hv: 0, vv: 0, verg: 0 }); break; }
    case 'step': {
      const V = p.vel || 100, hold = p.hold || 60, post = p.post || 60, ax = p.axis || 'yaw';
      P.dur = 2 + hold + post; P.V = V; P.hold = hold; P.axis = ax; P.tStop = 1 + hold;
      P.head = (t) => { const v = V * 0.5 * (1 - Math.cos(Math.PI * clamp(t, 0, 1))) * (t < 1 + hold ? 1 : 0)
                  + (t >= 1 + hold ? V * 0.5 * (1 + Math.cos(Math.PI * clamp(t - (1 + hold), 0, 1))) : 0);
        return { yv: ax === 'yaw' ? v : 0, pv: ax === 'pitch' ? v : 0, rv: ax === 'roll' ? v : 0 }; };
      P.tgt = () => ({ vis: false, h: 0, v: 0, hv: 0, vv: 0, verg: 0 }); break; }
    case 'pursuit': {
      const f = p.freq || 0.4, A = p.amp || 20; P.dur = 10; P.f = f; P.A = A;
      P.tgt = (t) => far(A * Math.sin(2 * Math.PI * f * t), 0, A * 2 * Math.PI * f * Math.cos(2 * Math.PI * f * t), 0); break; }
    case 'purblank': { // constant-velocity ramps (12 deg/s) to the right then to the left; target blanked for the last 1.2 s of each ramp (memory / extraretinal pursuit)
      P.dur = 8;
      P.tgt = (t) => { let h, hv, vis = true;
        if (t < 0.5) { h = -18; hv = 0; } else if (t < 3.5) { h = -18 + 12 * (t - 0.5); hv = 12; if (t >= 2.3) vis = false; }
        else if (t < 4.5) { h = 18; hv = 0; } else if (t < 7.5) { h = 18 - 12 * (t - 4.5); hv = -12; if (t >= 6.3) vis = false; } else { h = -18; hv = 0; }
        return { vis, h, v: 0, hv, vv: 0, verg: 0 }; }; break; }
    case 'npc': { // near point of convergence: target from 40 cm to 3 cm over 14 s
      P.dur = 17; P.dist = (t) => t < 1 ? 40 : t < 15 ? 40 - 37 * (t - 1) / 14 : 3;
      P.tgt = (t) => ({ vis: true, h: 0, v: 0, hv: 0, vv: 0, verg: vergDemand(P.dist(t)) }); break; }
    case 'converge': {
      P.dur = 8; P.tgt = (t) => { const v = (t >= 1 && t < 5) ? 8.9 : 0; return { vis: true, h: 0, v: 0, hv: 0, vv: 0, verg: v }; }; break; }
  }
  return P;
}

/* ---------------- simulator ---------------- */
function makeEngine(les, opt) {
  opt = opt || {};
  const dt = opt.dt || DT;
  let LES = les, D = derive(les, opt);
  const S = (k, sd) => clamp((LES[k] && LES[k][sd]) || 0, 0, 1);
  const pareses = (e) => D.n3[e] + D.n4[e] + D.n6[e];
  const pickView = () => (opt.view && opt.view !== 'auto') ? opt.view : (Math.abs(pareses('R') - pareses('L')) > 0.05) ? (pareses('R') > pareses('L') ? 'L' : 'R') : (comb([[S('MLF', 'R'), 1], [S('MLFM', 'R'), 1]]) > comb([[S('MLF', 'L'), 1], [S('MLFM', 'L'), 1]]) ? 'L' : 'R');
  let view = pickView();
  const sacs = [];
  const tauC = D.tauC, tauP = 0.2;
  let qy = 0, qp = 0, qr = 0, sy = 0, sp = 0, sr = 0, hy = 0, hp = 0, hr = 0;
  const NI = { h: 0, v: 0, t: 0 }; let NIv = 0;
  const E = { R: { h: 0, v: 0, t: 0 }, L: { h: 0, v: 0, t: 0 } };
  let pH = 0, pV = 0, vg = 0, oc = 0, thEst = 0, vsH = 0, vsV = 0, vsT = 0;
  const nd = Math.max(1, Math.round(D.delay / dt));
  const bSH = new Float32Array(nd), bSV = new Float32Array(nd), bTH = new Float32Array(nd), bTV = new Float32Array(nd);
  let bi = 0, sac = { active: false }, pend = -1, suppressUntil = -1, pvH = 0, pvV = 0;
  const KOBS = 1.5;
  const UR = [0.52, 0.08, 0.77, 0.31, 0.95, 0.15, 0.64, 0.41, 0.23, 0.88, 0.05, 0.71, 0.36, 0.59, 0.12, 0.82];
  let antiTrial = -1, antiErr = false, antiStage = 0, antiWait = 0, opT = 0.3, opSign = 1, swjT = 1.5; const orng = rng(4242);
  const dn = { R: 0, L: 0 }, dnJ = { R: 0, L: 0 };   // abducting-eye (INO) monocular drift offset, abduction-positive

  function launch(t, Ah, Av, At, kind) {
    if (Ah !== 0) { const sd = Ah > 0 ? 'R' : 'L'; Ah *= 1 - 0.95 * D.pprf[sd];          // PPRF: horizontal burst toward the lesioned side
      const lim = D.pprfLim[sd];                                                             // ... and a hard range limit = horizontal gaze palsy
      if (Ah > 0) Ah = Math.min(Ah, Math.max(0, lim - NI.h)); else Ah = Math.max(Ah, -Math.max(0, lim + NI.h)); }
    if (Av > 0) Av *= D.pcSac;
    if (Av > 0) Av = Math.min(Av, Math.max(0, D.rimLimU - NI.v)); else if (Av < 0) Av = Math.max(Av, -Math.max(0, D.rimLimD + NI.v));   // riMLF: vertical burst range (up and down saccades/quick phases)
    Ah = clamp(NI.h + Ah, -45, 45) - NI.h; Av = clamp(NI.v + Av, -45, D.vUp) - NI.v; At = clamp(NI.t + At, -30, 30) - NI.t;
    const mag = Math.max(Math.hypot(Ah, Av), Math.abs(At));
    if (mag < 0.3) return false;
    let dm = (kind === 'op' || kind === 'fl' ? 1 : 1 + 0.9 * D.opn) + D.bgSlow + (kind === 'sac' && Ah !== 0 ? D.scDur[Ah > 0 ? 'R' : 'L'] : 0);
    if (Av !== 0) dm = Math.max(dm, 1 / Math.max(0.17, Av > 0 ? D.rimU : D.rimD));
    const N = Math.max(4, Math.round(Math.min(0.5, dm * Math.min(0.16, 0.022 + 0.0032 * mag)) / dt));
    sac = { active: true, t0: t, N, k: 0, dur: N * dt, Ah, Av, At, kind };
    sacs.push({ t, Ah, Av, At, kind, dur: N * dt });
    suppressUntil = t + N * dt + (kind === 'op' ? 0.0 : kind === 'fl' ? 0.02 : 0.05);
    return true;
  }

  function step(t, H, T) {
    hy += H.yv * dt; hp += H.pv * dt; hr += H.rv * dt;
    // canals + velocity storage
    qy += -dt * (qy + H.yv) / tauC; qp += -dt * (qp + H.pv) / tauC; qr += -dt * (qr + H.rv) / tauC;
    const xy = qy + H.yv, xp = qp + H.pv, xr = qr + H.rv;
    const cy = asym(xy, D.gCanal.R, D.gCanal.L, D.Ae, D.Ai), cp = D.pitchGain * xp, cr = asym(xr, D.gCanal.R, D.gCanal.L, D.Ae, D.Ai);
    const tiltDump = D.dump * Math.hypot(Math.sin(hr * Math.PI / 180), Math.sin(hp * Math.PI / 180));
    sy += dt * (-sy * (1 / D.tauVS + tiltDump) + (1 / tauC - 1 / D.tauVS) * cy);
    sp += dt * (-sp / D.tauVSv + (1 / tauC - 1 / D.tauVSv) * cp);
    sr += dt * (-sr / D.tauVSv + (1 / tauC - 1 / D.tauVSv) * cr);
    let vh = -D.gainH * (cy + sy), vv = -D.gainV * (cp + sp), vt = -D.gainT * (cr + sr);
    if (vv > 0) vv *= D.pcVor;
    const alex = 1 + 0.5 * clamp(-Math.sign(D.vBiasH || 0) * NI.h / 30, -1, 1);
    vh += D.vBiasH * alex; vv += D.vBiasV; vt += D.vBiasT;
    // observer for gravity (roll tilt) and SVV
    const thOto = D.gOto * hr - D.svvBias;
    thEst += dt * (cr + KOBS * (thOto - thEst));
    const ocT = -7 * D.gOCR * Math.sin(hr * Math.PI / 180); oc += dt * (ocT - oc) / 0.7;
    let vhS, vvS, vtS, vbH = 0, vbV = 0, vbT = 0;
    if (opt.core) { vhS = vh; vvS = vv; vtS = vt; }
    else {
      // visual feedback (fixation suppression / pursuit)
      const supp = sac.active || t < suppressUntil;
      let slipH = 0, slipV = 0;
      if (T.vis && !supp) {
        const ev = E[view]; slipH = T.hv - H.yv - (ev.h - pvH) / dt; slipV = T.vv - H.pv - (ev.v - pvV) / dt;
        const ecc = T.h - (hy + ev.h);                                         // target in the right hemifield is processed by the LEFT MT, and vice versa
        if (ecc > 1.5) slipH *= 1 - 0.6 * D.mtS.L; else if (ecc < -1.5) slipH *= 1 - 0.6 * D.mtS.R;
      }
      const dSH = bSH[bi], dSV = bSV[bi], dTH = bTH[bi], dTV = bTV[bi];
      bSH[bi] = slipH; bSV[bi] = slipV; bTH[bi] = T.vis ? T.hv : 0; bTV[bi] = T.vis ? T.vv : 0; bi = (bi + 1) % nd;
      if (T.vis) {
        if (!supp) {
          let uH = D.Gp * dSH + D.ff * dTH, uV = D.Gp * dSV + D.ff * dTV;
          { const sd = uH > 0 ? 'R' : 'L';   // direction = side of the lesion that impairs it (ipsilateral)
            const mt = 1 - 0.85 * D.mtS[sd], fp = (1 - 0.5 * D.fefpS[sd]);
            uH = D.Gp * dSH * mt * fp + D.ff * dTH * mt * fp * (1 - 0.6 * D.fefpS[sd]); }
          uH *= (uH > 0 ? D.purS.R : D.purS.L); uV *= D.purSV * (uV > 0 ? D.pcPur : 1);
          pH += dt * (uH - pH) / D.tauF; pV += dt * (uV - pV) / D.tauF;
        }
      } else { const sdm = pH > 0 ? 'R' : 'L', tauM = 0.3 + 0.9 * (1 - 0.9 * D.fefpS[sdm]);   // extraretinal (memory) pursuit persists while the target is blanked; FEF pursuit area lesion shortens it
        pH -= dt * pH / tauM; pV -= dt * pV / 0.3; }
      pH = clamp(pH, -100, 100); pV = clamp(pV, -100, 100);
      vhS = vh + pH; vvS = vv + pV; vtS = vt;
      vsH += dt * (vhS - vsH) / 0.15; vsV += dt * (vvS - vsV) / 0.15; vsT += dt * (vtS - vsT) / 0.15;
      // saccade / quick-phase generator
      if (!sac.active && t >= suppressUntil) {
        let launched = false;
        if (T.vis || T.sg) {
          const ev = E[view];
          const gH = hy + ev.h, gV = hp + ev.v;
          let tH = T.h, tV = T.v, hold = false, extraLat = 0, volitional = !!T.sg;
          if (T.anti) {                                   // antisaccade trial: look to the mirror location (or err toward the stimulus)
            volitional = true;
            if (T.trial !== antiTrial) { antiTrial = T.trial; antiErr = UR[T.trial % UR.length] < D.pAnti; antiStage = antiErr ? 0 : 1; antiWait = 0; pend = -1; }
            if (antiStage === 0) { tH = T.h; volitional = false; if (Math.abs(T.h - gH) < 2) { antiStage = 1; antiWait = t + 0.25; } }
            else { tH = -T.h; extraLat = antiErr ? 0 : 0.07; if (t < antiWait) hold = true; }
          }
          const eH = tH - gH, eV = tV - gV, mag = Math.hypot(eH, eV), dirK = eH >= 0 ? 'R' : 'L';
          if (hold) pend = -1;
          else if (pend < 0) { if (mag > 1.5) pend = D.sacLat + extraLat + (volitional ? D.latMem[dirK] + D.latVol : D.latAdd[dirK]); }
          else if (mag <= 1.0) pend = -1;
          else { pend -= dt; if (pend <= 0) { pend = -1;
              const gh = eH > 0 ? 1 + 0.3 * D.fasR - 0.1 * D.fasL : 1 + 0.3 * D.fasL - 0.1 * D.fasR;
              const gd = D.gainDir[dirK] * (volitional ? D.memGain[dirK] * D.volGainBG : 1);
              launched = launch(t, eH * gh * D.sacGainBG * gd, eV * D.sacGainBG, 0, 'sac'); } }
        } else pend = -1;
        if (!launched && D.opn > 0.35 && t >= opT) {
          // disinhibited burst generators: spontaneous back-to-back saccades with no intersaccadic interval, present with or without a target.
          // moderate loss: horizontal only = ocular flutter; severe loss: multidirectional = opsoclonus.
          const ev = E[view], gH = hy + ev.h, gV = hp + ev.v, sev = clamp((D.opn - 0.35) / 0.3, 0, 1), am = 1.5 + 4.5 * D.opn;
          let Ah, Av = 0, At = 0, kd = 'fl';
          if (D.opn < 0.65) { Ah = opSign * am * 0.7; opSign = -opSign; }
          else { kd = 'op'; const th = 2 * Math.PI * orng(); const r = am * (0.4 + 0.8 * orng());
            Ah = r * Math.cos(th) - 0.5 * gH; Av = r * Math.sin(th) * sev - 0.5 * gV; At = (orng() - 0.5) * 3 * sev; }
          launched = launch(t, Ah, Av, At, kd);
          opT = t + (D.opn < 0.65 ? 0.12 : 0.0) + 0.02 * orng();
        }
        if (!launched && D.bg > 0.25 && T.vis && !T.sg && t >= swjT) {      // basal-ganglia/SC disinhibition: square-wave jerks (intrusive saccade, then refixation)
          swjT = t + 1.0 + (1.5 / D.bg) * orng(); launched = launch(t, (orng() < 0.5 ? -1 : 1) * (2.5 + 2 * D.bg), 0, 0, 'swj'); }
        if (!launched) {
          const axes = T.vis ? ['t'] : ['h', 'v', 't'];
          const vs = { h: vsH, v: vsV, t: vsT }, Qth = { h: 3, v: 3, t: 4 };
          let trig = false;
          for (const a of axes) if (Math.abs(vs[a]) > 0.3 && Math.sign(vs[a]) * NI[a] > Qth[a]) trig = true;
          if (trig) {
            const A = { h: 0, v: 0, t: 0 };
            for (const a of axes) if (Math.abs(vs[a]) > 0.3) A[a] = -(NI[a] + Math.sign(vs[a]) * 1.5) * D.qpGain;
            launch(t, A.h, A.v, A.t, 'qp');
          }
        }
      }
      if (sac.active) {
        const w = (1 - Math.cos(2 * Math.PI * sac.k / sac.N)) / sac.dur;
        vbH = sac.Ah * w; vbV = sac.Av * w; vbT = sac.At * w;
        if (++sac.k >= sac.N) { sac.active = false; }
      }
      // neural integrator (leaky) and plant
      const sxH = comb([[D.niS, 1], [NI.h > 0 ? D.flocS.R : D.flocS.L, 0.6]]);
      const sxV = comb([[D.niS, 0.5], [D.incS, 0.8], [(D.flocS.L + D.flocS.R) / 2, 0.4]]);
      const sxT = comb([[D.niS, 0.4], [D.incS, 0.8]]);
      const leakH = (1 - sxH) / 40 + sxH / 0.35;
      NI.h += dt * (-leakH * NI.h + vhS + vbH); NIv += dt * (-leakH * NIv + vh);
      NI.v += dt * (-((1 - sxV) / 30 + sxV / 0.35) * NI.v + vvS + vbV);
      NI.t += dt * (-((1 - sxT) / 2.5 + sxT / 0.35) * NI.t + vtS + vbT);
      NI.h = clamp(NI.h, -45, 45); NIv = clamp(NIv, -90, 90); NI.v = clamp(NI.v, -45, D.vUp); NI.t = clamp(NI.t, -30, 30);
      vg += dt * (Math.min(T.verg || 0, D.vergMax) - vg) / 0.25;
      // dissociated nystagmus of the abducting eye in INO: drifts back toward adduction, monocular abducting fast phase
      for (const e of ['R', 'L']) {
        const s = D.dnS[e]; if (s <= 0.02 && Math.abs(dn[e]) < 0.01) { dn[e] = 0; continue; }
        const abd = e === 'R' ? E.R.h : -E.L.h;
        if (dnJ[e] > 0) { dn[e] += (1.0 - dn[e]) / dnJ[e]; dnJ[e]--; continue; }
        dn[e] += dt * (-0.45 * s * Math.max(0, abd) - dn[e]) / 0.6;
        if (dn[e] < -4 && abd > 5) { dnJ[e] = 8; sacs.push({ t, Ah: (e === 'R' ? 1 : -1) * (1 - dn[e]), Av: 0, At: 0, kind: 'dn', dur: 0.04 }); }
      }
      pvH = E[view].h; pvV = E[view].v;
      for (const e of ['R', 'L']) {
        const ab = (e === 'R' ? 1 : -1) * vbH > 0 ? D.ovMLF[e] : 0;
        const mV = NIv + tauP * vh, mS = (NI.h - NIv) + tauP * (pH + vbH * (1 + ab)), mTot = mV + mS;
        let gS = mTot > 0 ? D.viScale.R : D.viScale.L, gV = gS;
        const adduct = (e === 'R' && mTot < 0) || (e === 'L' && mTot > 0);
        if (e === 'R' && mTot < 0) { gS *= D.addScale.R; gV *= D.addScaleV.R; }
        if (e === 'L' && mTot > 0) { gS *= D.addScale.L; gV *= D.addScaleV.L; }
        const sg = e === 'R' ? 1 : -1;                       // + = abduction for the right eye, adduction for the left
        const n3 = D.n3[e], n4 = D.n4[e], n6 = D.n6[e];
        if (adduct) { gS *= 1 - 0.95 * n3; gV *= 1 - 0.95 * n3; } else { gS *= 1 - 0.95 * n6; gV *= 1 - 0.95 * n6; }   // III: medial rectus; VI nerve: lateral rectus (this eye only)
        const addDeg = Math.max(0, -sg * E[e].h);             // current adduction of this eye (deg)
        // resting deviations of the paretic eye: VI esotropia, III exotropia + hypotropia (+ unopposed intorsion), IV hypertropia + extorsion
        const mhC = gV * mV + gS * mS, adC = Math.max(0, -sg * mhC), abC = Math.max(0, sg * mhC);   // commanded adduction / abduction of this eye
        const offH = sg * (-16 * n6 * Math.max(0, 1 - adC / 16) + 18 * n3 * Math.max(0, 1 - abC / 18));   // rest deviation fades as the paretic eye is driven into the opposite field (incomitance)
        const downDeg = Math.max(0, -NI.v), intDemand = e === 'R' ? Math.max(0, -oc) : Math.max(0, oc);   // intorsion demanded by head tilt toward this side (Bielschowsky)
        const offV = -6 * n3 + n4 * (7 + 0.10 * addDeg + 2.0 * intDemand);
        const offT = sg * (4 * n3 * -1 + 8 * n4);
        const mh = gV * mV + gS * mS + offH;
        let mv0 = NI.v + tauP * (vvS + vbV);
        if (mv0 < 0) mv0 *= 1 - 0.85 * n4 * clamp(addDeg / 20, 0, 1);            // IV: the superior oblique is the main depressor of the ADDUCTED eye (depression in abduction is carried by the inferior rectus)
        else mv0 *= 1 - 0.9 * D.srWeak[e];                                          // III nucleus: contralateral superior rectus
        const mv = mv0 * (1 - 0.9 * n3) + (e === 'R' ? D.skewR : D.skewL) + offV;
        const mt = NI.t + tauP * (vtS + vbT) + oc + D.otrTors + offT;
        const x = E[e]; x.h += dt * (mh - x.h) / tauP; x.v += dt * (mv - x.v) / tauP; x.t += dt * (mt - x.t) / tauP;
      }
    }
    return { t, vg: vg * (D.vgEye.R + D.vgEye.L) / 2, ptR: D.ptosis.R, ptL: D.ptosis.L, puR: D.pupil.R, puL: D.pupil.L, vgDem: T.verg || 0, hy, hp, hr, hyv: H.yv, th: T.h, tv: T.v, vis: T.vis ? 1 : 0,
      Rh: E.R.h + dn.R - vg / 2 * D.vgEye.R, Rv: E.R.v, Rt: E.R.t, Lh: E.L.h - dn.L + vg / 2 * D.vgEye.L, Lv: E.L.v, Lt: E.L.t,
      sh: vhS, sv: vvS, st: vtS, thEst, svv: -(thEst - hr), vor: -D.gainH * (cy + sy), vorV: -D.gainV * (cp + sp), vorT: -D.gainT * (cr + sr) };
  }
  function setLesions(l, o) { LES = l; if (o) opt = Object.assign({}, opt, o); D = derive(LES, opt); view = pickView(); }
  return { step, setLesions, sacs, dt, get D() { return D; }, get view() { return view; } };
}
function simulate(proto, les, opt) {
  opt = opt || {};
  const eng = makeEngine(les, opt), dt = eng.dt, n = Math.floor(proto.dur / dt);
  const mk = () => new Float32Array(n);
  const O = { n, dt, t: mk(), hy: mk(), hp: mk(), hr: mk(), hyv: mk(), th: mk(), tv: mk(),
    Rh: mk(), Rv: mk(), Rt: mk(), Lh: mk(), Lv: mk(), Lt: mk(), sh: mk(), sv: mk(), st: mk(),
    svv: mk(), vg: mk(), vgDem: mk(), thEst: mk(), vor: mk(), vorV: mk(), vorT: mk(), vis: new Uint8Array(n), sacs: eng.sacs, D: eng.D, view: eng.view };
  for (let i = 0; i < n; i++) {
    const r = eng.step(i * dt, proto.head(i * dt), proto.tgt(i * dt));
    for (const k in r) if (O[k]) O[k][i] = r[k];
  }
  return O;
}

/* ---------------- analysis helpers ---------------- */
function idx(O, t) { return clamp(Math.round(t / O.dt), 0, O.n - 1); }
function meanRange(a, O, t0, t1) { let s = 0, c = 0; for (let i = idx(O, t0); i < idx(O, t1); i++) { s += a[i]; c++; } return c ? s / c : 0; }
function sinFit(O, a, f, t0, t1) {
  let c = 0, s = 0, N = 0;
  for (let i = idx(O, t0); i < idx(O, t1); i++) { const w = 2 * Math.PI * f * O.t[i]; c += a[i] * Math.cos(w); s += a[i] * Math.sin(w); N++; }
  c *= 2 / N; s *= 2 / N; return { amp: Math.hypot(c, s), phase: Math.atan2(c, s) * 180 / Math.PI, c, s };
}
function expTau(O, a, t0, t1) { // log-linear fit of |a| over window -> tau, amplitude at t0
  const xs = [], ys = [];
  for (let i = idx(O, t0); i < idx(O, t1); i += 10) { const v = Math.abs(a[i]); if (v > 0.2) { xs.push(O.t[i] - t0); ys.push(Math.log(v)); } }
  if (xs.length < 5) return { tau: NaN, a0: 0 };
  const m = xs.length, mx = xs.reduce((p, q) => p + q) / m, my = ys.reduce((p, q) => p + q) / m;
  let nu = 0, de = 0; for (let i = 0; i < m; i++) { nu += (xs[i] - mx) * (ys[i] - my); de += (xs[i] - mx) ** 2; }
  const sl = nu / de; return { tau: -1 / sl, a0: Math.exp(my - sl * mx) };
}
function peakVel(a, O, t0, t1) { let m = 0; for (let i = idx(O, t0) + 1; i < idx(O, t1); i++) m = Math.max(m, Math.abs((a[i] - a[i - 1]) / O.dt)); return m; }
function sacCount(O, t0, t1, kind) { return O.sacs.filter(s => s.t >= t0 && s.t < t1 && (!kind || s.kind === kind)).length; }

/* ---------------- full bedside examination ---------------- */
function exam(les, opt) {
  opt = opt || {}; const X = {};
  const run = (name, p) => simulate(protocol(name, p), les, opt);
  // spontaneous
  let O = run('spont_dark');
  X.snH = meanRange(O.sh, O, 3, 10); X.snV = meanRange(O.sv, O, 3, 10); X.snT = meanRange(O.st, O, 3, 10);
  const qps = O.sacs.filter(s => s.kind === 'qp' && s.t > 3);
  X.qpRate = qps.length / 7;
  X.qpDirH = qps.reduce((a, s) => a + s.Ah, 0); X.qpDirV = qps.reduce((a, s) => a + s.Av, 0); X.qpDirT = qps.reduce((a, s) => a + s.At, 0);
  const O2 = run('spont_fix');
  X.fixH = meanRange(O2.sh, O2, 3, 10); X.fixV = meanRange(O2.sv, O2, 3, 10); X.fixT = meanRange(O2.st, O2, 3, 10);
  const mag = (h, v, t) => Math.hypot(h, v, t);
  X.snMag = mag(X.snH, X.snV, 0); X.fixMag = mag(X.fixH, X.fixV, 0);
  X.fixSupp = X.snMag > 1 ? 100 * (1 - X.fixMag / X.snMag) : NaN;
  X.fixBeats = sacCount(O2, 3, 10) / 7;
  { const ops = O2.sacs.filter(s => (s.kind === 'op' || s.kind === 'fl') && s.t > 3);
    X.opRate = ops.length / 7; X.opKinds = ops.some(s => s.kind === 'op') ? 'op' : (ops.length ? 'fl' : '');
    X.opVertFrac = ops.length ? ops.filter(s => Math.abs(s.Av) > 0.5 * Math.abs(s.Ah)).length / ops.length : 0;
    X.swjRate = O2.sacs.filter(s => s.kind === 'swj' && s.t > 3).length / 7; }
  // tilt
  O = run('tilt', { angle: 30 });
  X.ocr = (meanRange(O.Rt, O, 32, 40) + meanRange(O.Lt, O, 32, 40)) / 2;
  X.skew = meanRange(O.Rv, O, 32, 40) - meanRange(O.Lv, O, 32, 40);
  X.svv = meanRange(O.svv, O, 32, 40);
  X.D = O.D;
  O = run('tilt', { angle: 0 });
  X.svv0 = meanRange(O.svv, O, 32, 40); X.ocr0 = (meanRange(O.Rt, O, 32, 40) + meanRange(O.Lt, O, 32, 40)) / 2;
  X.skew0 = meanRange(O.Rv, O, 32, 40) - meanRange(O.Lv, O, 32, 40);
  // HIT
  O = run('hit'); X.hit = {};
  for (const h of protocol('hit').hit) {
    const i0 = idx(O, h.t0), i1 = idx(O, h.t0 + h.T + 0.02);
    const dHead = O.hy[i1] - O.hy[i0];
    let iv = 0; for (let i = i0; i < i1; i++) iv += O.vor[i] * O.dt;
    const gV = -iv / dHead, gR = -(O.Rh[i1] - O.Rh[i0]) / dHead, gL = -(O.Lh[i1] - O.Lh[i0]) / dHead;
    const cu = O.sacs.filter(q => q.kind === 'sac' && q.t > h.t0 + 0.05 && q.t < h.t0 + 0.8 && Math.sign(q.Ah) === -Math.sign(dHead) && Math.abs(q.Ah) > 2).length;
    X.hit[h.dir] = { gR, gL, g: gV, catchup: cu };
  }
  // saccades
  O = run('saccade'); X.sacc = {};
  for (const [ts, dir] of [[1, 'R'], [3, 'L'], [5, 'R'], [7, 'L'], [9, 'R']]) {
    const pR = peakVel(O.Rh, O, ts, ts + 0.8), pL = peakVel(O.Lh, O, ts, ts + 0.8);
    const fR = meanRange(O.Rh, O, ts + 0.7, ts + 0.95) - meanRange(O.Rh, O, ts - 0.25, ts - 0.05);
    const fL = meanRange(O.Lh, O, ts + 0.7, ts + 0.95) - meanRange(O.Lh, O, ts - 0.25, ts - 0.05);
    (X.sacc[dir] = X.sacc[dir] || []).push({ pR, pL, fR, fL });
  }
  const avg = (arr, k) => arr.reduce((a, o) => a + o[k], 0) / arr.length;
  X.sac = {}; for (const d of ['R', 'L']) { X.sac[d] = {}; for (const k of ['pR', 'pL', 'fR', 'fL']) X.sac[d][k] = avg(X.sacc[d], k); }
  { let mxR = 0, mxL = 0; for (let i = 0; i < O.n; i++) { const g = (O.Rh[i] + O.Lh[i]) / 2; if (g > mxR) mxR = g; if (-g > mxL) mxL = -g; } X.rangeR = mxR; X.rangeL = mxL; }
  X.sacExtra = sacCount(O, 1, 12, 'sac') - 6;   // saccades per target step (1 = single clean saccade)
  // reflexive saccade latency / gain (from the same recording)
  { const steps = [[1, 20, 'R'], [3, -20, 'L'], [5, 20, 'R'], [7, -20, 'L'], [9, 20, 'R']], acc = { R: { l: [], g: [] }, L: { l: [], g: [] } };
    for (const [ts, tg, d] of steps) {
      const i0 = idx(O, ts - 0.02), g0 = (O.Rh[i0] + O.Lh[i0]) / 2 + O.hy[i0], amp = tg - g0;
      const w = O.sacs.filter(s => s.kind === 'sac' && s.t >= ts && s.t < ts + 0.9 && Math.abs(s.Ah) > 1.5);
      if (w.length) { acc[d].l.push(w[0].t - ts); acc[d].g.push(w[0].Ah / amp); } else acc[d].g.push(0); }
    const av = (a) => a.length ? a.reduce((p, q) => p + q) / a.length : NaN;
    X.latR = av(acc.R.l); X.latL = av(acc.L.l); X.gainR = av(acc.R.g); X.gainL = av(acc.L.g); }
  // vertical saccades
  O = run('vsac'); X.vs = {};
  { const up = [1, 5], dn = [3, 7]; const pv = (a, O, L) => L.reduce((s, ts) => s + peakVel(a, O, ts, ts + 0.9), 0) / L.length;
    X.vs.pU = Math.max(pv(O.Rv, O, up), pv(O.Lv, O, up)); X.vs.pD = Math.max(pv(O.Rv, O, dn), pv(O.Lv, O, dn));   // better eye, so a single-eye (nerve) palsy is not read as a gaze centre lesion
    X.vs.maxUp = Math.max(meanRange(O.Rv, O, 10.3, 10.9), meanRange(O.Lv, O, 10.3, 10.9)); X.vs.maxDown = -Math.min(meanRange(O.Rv, O, 12.3, 12.9), meanRange(O.Lv, O, 12.3, 12.9));
    X.flutter = sacCount(O, 0, 13, 'fl') + sacCount(O, 0, 13, 'op'); }
  // nine positions of gaze: each eye separately (ductions) and the alignment between the eyes
  { const P = protocol('gaze9'); O = run('gaze9'); X.g9 = [];
    P.pos.forEach((q, i) => { const a = 1 + 4 * i + 2.5, b = 1 + 4 * i + 4;
      X.g9.push({ h: q[0], v: q[1], Rh: meanRange(O.Rh, O, a, b), Lh: meanRange(O.Lh, O, a, b), Rv: meanRange(O.Rv, O, a, b), Lv: meanRange(O.Lv, O, a, b), Rt: meanRange(O.Rt, O, a, b), Lt: meanRange(O.Lt, O, a, b) }); });
    const g = X.g9, f = (x, y) => (y ? x / y : 0);
    X.dev0 = { h: g[0].Rh - g[0].Lh, v: g[0].Rv - g[0].Lv, t: g[0].Rt - g[0].Lt };   // R minus L: h < 0 esotropia, h > 0 exotropia; v > 0 right hypertropia
    X.mot = { R: { abd: f(g[1].Rh, 20), add: f(-g[2].Rh, 20), up: f(g[3].Rv, 15), dn: f(-g[4].Rv, 15) },
              L: { abd: f(-g[2].Lh, 20), add: f(g[1].Lh, 20), up: f(g[3].Lv, 15), dn: f(-g[4].Lv, 15) } };
    X.mot.R.dnAdd = f(g[0].Rv - g[8].Rv, -g[8].v); X.mot.R.dnAbd = f(g[0].Rv - g[7].Rv, -g[7].v); X.mot.L.dnAdd = f(g[0].Lv - g[7].Lv, -g[7].v); X.mot.L.dnAbd = f(g[0].Lv - g[8].Lv, -g[8].v);   // depression in down-and-in vs down-and-out gaze, relative to the demand
    X.vDevDown = { R: g[7].Rv - g[7].Lv, L: g[8].Rv - g[8].Lv };   // vertical deviation in down-gaze to the right (left eye adducted) / left (right eye adducted)
    X.vDevUp = { R: g[5].Rv - g[5].Lv, L: g[6].Rv - g[6].Lv };
    X.vDevSide = { R: g[1].Rv - g[1].Lv, L: g[2].Rv - g[2].Lv };
    X.ptosis = { R: O.D.ptosis.R, L: O.D.ptosis.L }; X.pupil = { R: O.D.pupil.R, L: O.D.pupil.L };
    O = run('tilt', { angle: 0 }); }
  // head tilt test (Bielschowsky): vertical deviation with the head tilted to each shoulder
  { const mk = (ang) => { const o = simulate(Object.assign(protocol('tilt', { angle: 0 }), { dur: 30, head: (t) => ({ yv: 0, pv: 0, rv: pulse(t, 1, 5, ang) }), tgt: () => far(0, 0) }), les, opt); return meanRange(o.Rv, o, 22, 29) - meanRange(o.Lv, o, 22, 29); };
    X.bielsch = { pos: mk(20), neg: mk(-20) }; }
  // memory-guided saccades
  { const P = protocol('memsac'); O = run('memsac'); X.mem = { R: { l: [], g: [] }, L: { l: [], g: [] } };
    for (const tr of P.trials) { const d = tr.stim > 0 ? 'R' : 'L'; const w = O.sacs.filter(s => s.kind === 'sac' && s.t >= tr.go && s.t < tr.go + 1.1 && Math.abs(s.Ah) > 2);
      if (w.length) { X.mem[d].l.push(w[0].t - tr.go); X.mem[d].g.push(w[0].Ah / tr.stim); } else { X.mem[d].l.push(NaN); X.mem[d].g.push(0); } }
    const av = (a) => { const b = a.filter(isFinite); return b.length ? b.reduce((p, q) => p + q) / b.length : NaN; };
    for (const d of ['R', 'L']) { X.mem[d].lat = av(X.mem[d].l); X.mem[d].gain = av(X.mem[d].g); } }
  // antisaccades
  { const P = protocol('antisac'); O = run('antisac'); let err = 0, cor = 0, lat = [];
    for (const tr of P.trials) { const w = O.sacs.filter(s => s.kind === 'sac' && s.t >= tr.t0 && s.t < tr.t0 + 1.5 && Math.abs(s.Ah) > 2);
      if (!w.length) continue; if (Math.sign(w[0].Ah) === Math.sign(tr.stim)) err++; else { cor++; lat.push(w[0].t - tr.t0); } }
    X.antiErr = 100 * err / P.trials.length; X.antiLat = lat.length ? lat.reduce((p, q) => p + q) / lat.length : NaN; }
  // gaze holding
  O = run('gaze');
  X.gazeR = sacCount(O, 2.5, 7.5, 'sac') / 5; X.gazeL = sacCount(O, 9.5, 13.5, 'sac') / 4;
  // convergence
  O = run('converge');
  { const Pn = protocol('npc'), On = run('npc'); X.npcLim = 3; X.npc = 3; X.vgMax = 0;
    for (let i = 0; i < On.n; i++) { X.vgMax = Math.max(X.vgMax, On.vg[i]); }
    for (let i = Math.round(1 / On.dt); i < On.n; i++) { if (On.vgDem[i] - On.vg[i] > 6) { X.npc = Pn.dist(On.t[i]); break; } } }
  X.convR = -meanRange(O.Rh, O, 3.5, 4.9); X.convL = meanRange(O.Lh, O, 3.5, 4.9);
  // velocity step (yaw)
  O = run('step', { hold: 40, post: 40 });
  const post = protocol('step', { hold: 40, post: 40 });
  const ep = expTau(O, O.vor, post.tStop + 4, post.tStop + 34);
  X.tauVOR = ep.tau; X.spv0 = ep.a0;
  // sinusoidal VOR
  O = run('sine', { freq: 0.2, vel: 50, axis: 'yaw' });
  const sf = sinFit(O, O.vor, 0.2, 5, 15);
  X.vorGain = sf.amp / 50;
  // vertical VOR (pitch sinusoid in the dark): upward / downward eye excursion
  O = run('sine', { freq: 0.2, vel: 50, axis: 'pitch' });
  { let up = 0, dn = 0, c = 0; for (let i = idx(O, 5); i < idx(O, 15); i++) { const v = O.sv[i]; if (v > 0) up += v; else dn -= v; c++; } X.vorUp = up / c; X.vorDown = dn / c;   // mean upward / downward slow-phase drive (deg/s)
    let mu = 0, md = 0; for (let i = 0; i < O.n; i++) { const v = (O.Rv[i] + O.Lv[i]) / 2; if (v > mu) mu = v; if (-v > md) md = -v; } X.vorUpPos = mu; X.vorDownPos = md; }
  // pursuit
  O = run('pursuit'); const pf = sinFit(O, O.sh, 0.4, 2.5, 10);
  X.pursuitGain = pf.amp / (20 * 2 * Math.PI * 0.4);
  { const tvel = (t) => 20 * 2 * Math.PI * 0.4 * Math.cos(2 * Math.PI * 0.4 * t);
    const dirG = (Ox, t0, t1, sgn) => { let a = 0, b = 0; for (let i = idx(Ox, t0); i < idx(Ox, t1); i++) { const tv = tvel(Ox.t[i]); if (sgn * tv > 8) { a += Ox.sh[i] * tv; b += tv * tv; } } return b ? a / b : 0; };
    X.purDir = { R: dirG(O, 2.5, 10, 1), L: dirG(O, 2.5, 10, -1) };                                   // slow-phase gain to the right / left (visible target)
    const Ob = run('purblank'), mv = (a, b, s) => s * meanRange(Ob.sh, Ob, a, b) / 12;
    X.purMem = { R: mv(2.5, 3.3, 1), L: mv(6.5, 7.3, -1), visR: mv(1.5, 2.2, 1), visL: mv(5.5, 6.2, -1) };   // slow-phase gain with the target blanked, and just before blanking
    X.purMem.rR = X.purMem.visR > 0.1 ? X.purMem.R / X.purMem.visR : 0; X.purMem.rL = X.purMem.visL > 0.1 ? X.purMem.L / X.purMem.visL : 0;
  }
  X.pursuitDirR = X.purDir.R; 
  return X;
}

/* ---------------- HGF (continuous, 2 levels, Mathys et al. 2011/2014) ---------------- */
function hgfDefaults() { return { kappa: 1, omega1: -2.0, omega2: -3.5, piu: 1 / 4, mu1_0: 0, s1_0: 4, mu2_0: 0, s2_0: 1 }; }
function hgfRun(us, P) {
  let mu1 = P.mu1_0, s1 = P.s1_0, mu2 = P.mu2_0, s2 = P.s2_0;
  const N = us.length, R = { mu1: new Float64Array(N), mu2: new Float64Array(N), pe1: new Float64Array(N),
    pe2: new Float64Array(N), psi2: new Float64Array(N), lr: new Float64Array(N), s1: new Float64Array(N) };
  for (let k = 0; k < N; k++) {
    const u = us[k];
    const v1 = Math.exp(P.kappa * mu2 + P.omega1), s1hat = s1 + v1, s2hat = s2 + Math.exp(P.omega2);
    const pi1 = 1 / s1hat + P.piu, newS1 = 1 / pi1, d1 = u - mu1, lr = P.piu / pi1, newMu1 = mu1 + lr * d1;
    const d2 = (newS1 + (newMu1 - mu1) * (newMu1 - mu1)) / s1hat - 1;
    const w1 = v1 / s1hat, r1 = (v1 - s1) / s1hat;
    const pi2 = Math.max(1 / s2hat + 0.5 * P.kappa * P.kappa * w1 * (w1 + r1 * d2), 1e-4);
    const newMu2 = mu2 + 0.5 * P.kappa * w1 * d2 / pi2;
    R.pe1[k] = d1; R.pe2[k] = d2; R.psi2[k] = 0.5 * P.kappa * w1 * d2 / pi2; R.lr[k] = lr;
    mu1 = newMu1; s1 = newS1; mu2 = clamp(newMu2, -8, 8); s2 = 1 / pi2;
    R.mu1[k] = mu1; R.mu2[k] = mu2; R.s1[k] = s1;
  }
  return R;
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
// block-structured hidden tilt: stable / volatile / stable
function svvSequence(seed) {
  const r = rng(seed || 1), x = []; let cur = 0;
  const blocks = [{ n: 50, pj: 0.0 }, { n: 80, pj: 0.2 }, { n: 50, pj: 0.0 }]; const bid = [];
  blocks.forEach((b, bi) => { for (let k = 0; k < b.n; k++) {
    if (k === 0 && bi === 0) cur = 0; else if (k === 0 && bi === 2) cur = (r() < 0.5 ? -1 : 1) * 8; else if (r() < b.pj) cur = (r() * 2 - 1) * 14;
    x.push(cur); bid.push(bi); } });
  return { x, bid };
}
function hgfParamsFromLesions(les, opt, base) {
  const D = derive(les, opt), P = Object.assign(hgfDefaults(), base || {});
  P.kappa *= (1 - D.mfc); P.omega1 -= 1.5 * D.bg; P.piu *= (1 - 0.6 * D.sens);
  return { P, D };
}
function svvTask(les, opt, seed, base) {
  opt = opt || {}; const { P, D } = hgfParamsFromLesions(les, opt, base);
  const seq = svvSequence(seed), r = rng((seed || 1) * 7919 + 13), sd = 2 * (1 + 2 * D.sens);
  const u = seq.x.map(v => v + sd * gauss(r) + 0);                  // brainstem estimate (noisy)
  const R = hgfRun(u, P);
  const rep = Array.from(R.mu1, v => v + D.svvBias);                 // reported SVV-aligned percept incl. central bias
  const stats = {};
  for (let b = 0; b < 3; b++) {
    let se = 0, c = 0, lr = 0; for (let k = 0; k < seq.x.length; k++) if (seq.bid[k] === b) { se += (R.mu1[k] - seq.x[k]) ** 2; lr += R.lr[k]; c++; }
    stats['rmse' + b] = Math.sqrt(se / c); stats['lr' + b] = lr / c;
  }
  let m2 = 0, c2 = 0; for (let k = 0; k < seq.x.length; k++) if (seq.bid[k] === 1) { m2 += R.mu2[k]; c2++; }
  stats.mu2vol = m2 / c2; let m2s = 0, c2s = 0; for (let k = 0; k < seq.x.length; k++) if (seq.bid[k] === 0) { m2s += R.mu2[k]; c2s++; }
  stats.mu2stab = m2s / c2s;
  stats.meanBias = D.svvBias; stats.sd = sd;
  return { seq, u, R, rep, P, D, stats };
}

/* ---------------- parameter estimation (Nelder-Mead) ---------------- */
function nelderMead(f, x0, o) {
  o = o || {}; const n = x0.length, maxIt = o.maxIt || 200, step = o.step || 0.3;
  let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += step; S.push(x); }
  let F = S.map(f);
  for (let it = 0; it < maxIt; it++) {
    const ord = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); S = ord.map(i => S[i]); F = ord.map(i => F[i]);
    if (Math.abs(F[n] - F[0]) < 1e-9 * (1 + Math.abs(F[0]))) break;
    const c = new Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const pt = (a) => c.map((v, j) => v + a * (S[n][j] - v));
    const xr = pt(-1), fr = f(xr);
    if (fr < F[0]) { const xe = pt(-2), fe = f(xe); if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
    else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
    else { const xc = pt(fr < F[n] ? -0.5 : 0.5), fc = f(xc);
      if (fc < Math.min(fr, F[n])) { S[n] = xc; F[n] = fc; }
      else { for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); F[i] = f(S[i]); } } }
  }
  const b = F.indexOf(Math.min(...F)); return { x: S[b], f: F[b] };
}
// VOR dynamics fit: post-rotatory slow-phase velocity (t since stop, spv) -> tauVS and gain.
// (canal time constant is fixed at its default: post-rotatory decay beyond ~3 s carries no information about it)
function fitVOR(data, les, opt) {
  const proto = protocol('step', { hold: 40, post: 40 }), tS = proto.tStop;
  const pred = (th) => {
    const O = simulate(proto, les, Object.assign({}, opt, { core: true, dt: 0.01, over: { tauVS: Math.exp(th[0]), gainH: Math.exp(th[1]) } }));
    return data.map(d => O.vor[Math.min(O.n - 1, Math.round((tS + d[0]) / O.dt))]);
  };
  const cost = (th) => { if (th[0] < Math.log(5.5) || th[0] > Math.log(80)) return 1e9;
    const p = pred(th); let s = 0; for (let i = 0; i < data.length; i++) s += (p[i] - data[i][1]) ** 2; return s / data.length; };
  const r = nelderMead(cost, [Math.log(12), Math.log(0.8)], { maxIt: 120, step: 0.3 });
  return { tauVS: Math.exp(r.x[0]), gain: Math.exp(r.x[1]), rmse: Math.sqrt(r.f), pred: pred(r.x) };
}
// HGF fit: reported percept series (response per trial) given input series
function fitHGF(u, resp, base) {
  const cost = (th) => { if (Math.abs(th[0]) > 8 || th[1] < -0.5 || th[1] > 3) return 1e9;
    const R = hgfRun(u, Object.assign(hgfDefaults(), base, { omega1: th[0], kappa: th[1] })); let s = 0; for (let k = 0; k < u.length; k++) s += (R.mu1[k] - resp[k]) ** 2; return s / u.length; };
  let best = null;
  for (const w of [-4, -2, 0]) { const r = nelderMead(cost, [w, 1], { maxIt: 120, step: 0.4 }); if (!best || r.f < best.f) best = r; }
  return { omega1: best.x[0], kappa: best.x[1], rmse: Math.sqrt(best.f) };
}


/* ---------------- automated self-test ---------------- */
function selfTest() {
  const rows = []; const T = (name, val, lo, hi, unit) => rows.push({ name, val, lo, hi, unit: unit || '', ok: isFinite(val) && val >= lo && val <= hi });
  const H = exam(blank(), {});
  T('Healthy: VOR gain, 0.2 Hz sinusoid (dark)', H.vorGain, 0.9, 1.05);
  T('Healthy: VOR time constant, velocity step', H.tauVOR, 17, 23, 's');
  T('Healthy: spontaneous nystagmus (dark)', H.snMag, 0, 0.5, 'deg/s');
  T('Healthy: ocular counter-roll at 30 deg tilt', H.ocr, -4.2, -2.4, 'deg');
  T('Healthy: SVV error at 30 deg tilt', Math.abs(H.svv), 0, 1, 'deg');
  T('Healthy: head-impulse gain R', H.hit.R.g, 0.9, 1.1); T('Healthy: head-impulse gain L', H.hit.L.g, 0.9, 1.1);
  T('Healthy: saccade peak velocity (mixed 20-40 deg)', H.sac.R.pR, 400, 650, 'deg/s');
  T('Healthy: convergence, R eye adduction (target 4.45)', H.convR, 4.0, 4.9, 'deg'); T('Healthy: convergence, L eye adduction', H.convL, 4.0, 4.9, 'deg');
  T('Healthy: smooth-pursuit gain', H.pursuitGain, 0.8, 1.0);
  T('Healthy: gaze-evoked beats at 30 deg', H.gazeR + H.gazeL, 0, 0.5, '/s');
  const N = exam(presetLesions('Acute R vestibular neuritis'), {});
  T('R neuritis: horizontal SPV in dark (+ = toward R)', N.snH, 10, 25, 'deg/s');
  T('R neuritis: beats away (left)', N.qpDirH, -1e9, -20);
  T('R neuritis: fixation suppression', N.fixSupp, 40, 95, '%');
  T('R neuritis: HIT gain toward lesion (R)', N.hit.R.g, 0, 0.4); T('R neuritis: HIT gain toward intact side (L)', N.hit.L.g, 0.6, 1.0);
  T('R neuritis: catch-up saccades after R impulse', N.hit.R.catchup, 1, 10);
  T('R neuritis: SVV tilt toward lesion (upright)', N.svv0, 8, 16, 'deg');
  T('R neuritis: skew (R-L; R eye lower => negative)', N.skew0, -4, -1.5, 'deg');
  T('R neuritis: static OCR toward lesion ear (upright)', N.ocr0, 3, 8, 'deg');
  const Nc = exam(presetLesions('Acute R vestibular neuritis'), { comp: 0.9 });
  T('Compensated (90%): SPV reduced vs acute', Math.abs(Nc.snH) / Math.abs(N.snH), 0, 0.3);
  T('Compensated (90%): HIT deficit persists (R)', Nc.hit.R.g, 0, 0.4);
  const I = exam(presetLesions('L INO, pontine MLF (posterior; convergence spared)'), {});
  T('L INO: adducting/abducting peak velocity ratio, R-ward saccade', I.sac.R.pL / I.sac.R.pR, 0, 0.5);
  T('L INO: convergence preserved (L eye)', I.convL, 3.5, 5, 'deg');
  T('L INO: skew, ipsilesional (L) eye higher => negative', I.skew0, -3, -0.3, 'deg');
  { const O = simulate(protocol('gaze'), presetLesions('L INO, pontine MLF (posterior; convergence spared)'), {}); // R-gaze hold 1-8 s (patient's right)
    T('L INO: abducting (R) eye nystagmus beats/s in right gaze', O.sacs.filter(s => s.kind === 'dn' && s.t > 2 && s.t < 8).length / 6, 1.5, 6, '/s');
    let mx = 0, mn = 0; for (let i = Math.round(3 / O.dt); i < Math.round(8 / O.dt); i++) { mx = Math.max(mx, O.Rh[i] - O.Lh[i]); mn = Math.min(mn, O.Rh[i] - O.Lh[i]); }
    T('L INO: R-L eye position difference swing (sawtooth amplitude)', mx - mn, 6, 40, 'deg'); }
  { const Z = exam(presetLesions('R PIVC seizure (ictal nystagmus)'), {}), Hh = exam(blank(), {});
    T('R PIVC seizure: horizontal slow-phase velocity toward R (dark)', Z.snH, 15, 45, 'deg/s');
    T('R PIVC seizure: beats/s', Z.qpRate, 1, 10, '/s');
    T('R PIVC seizure: no canal/otolith deficit (HIT gain R)', Z.hit.R.g, 0.85, 1.1); }
  { const rows = [['R frontal eye field lesion', 'L', 'lat'], ['R parietal eye field lesion', 'L', 'lat'], ['R superior colliculus lesion', 'L', 'lat']];
    for (const [pn] of rows) { const Z = exam(presetLesions(pn), {});
      T(pn + ': leftward (contralateral) latency exceeds rightward (s)', Z.latL - Z.latR, pn.includes('frontal') ? 0.0 : 0.04, 0.5, 's'); }
    const F = exam(presetLesions('R frontal eye field lesion'), {});
    T('R FEF: memory-guided leftward latency vs healthy (s)', F.mem.L.lat - H.mem.L.lat, 0.08, 0.6, 's');
    T('R FEF: memory-guided leftward gain', F.mem.L.gain, 0.4, 0.85);
    T('R FEF: antisaccade errors increase (%)', F.antiErr - H.antiErr, 10, 100, '%');
    const Pf = exam(presetLesions('R parietal eye field lesion'), {});
    T('R PEF: leftward reflexive saccades hypometric', Pf.gainL, 0.5, 0.95);
    const Sc = exam(presetLesions('R superior colliculus lesion'), {});
    T('R SC: leftward saccade peak velocity ratio vs rightward', Sc.sac.L.pR / Sc.sac.R.pR, 0.4, 0.9);
    const Pp = exam(presetLesions('R PPRF (R horizontal gaze palsy)'), {});
    T('R PPRF: rightward saccade gain collapses, leftward intact', Pp.gainR, 0, 0.35); T('R PPRF: leftward gain intact', Pp.gainL, 0.85, 1.15);
    T('R PPRF: VOR (HIT toward R) spared', Pp.hit.R.g, 0.8, 1.15);
    T('R PPRF: VOR toward the palsied side (HIT to L drives the eyes right) spared in both eyes', Math.min(Pp.hit.L.gR, Pp.hit.L.gL), 0.8, 1.2);
    { const Vi = exam(presetLesions('R abducens nucleus (gaze palsy)'), {}); T('R abducens nucleus: VOR toward the palsied side lost (eye-based HIT gain)', Math.min(Vi.hit.L.gR, Vi.hit.L.gL), 0, 0.3); }
    T('R PPRF: ipsilateral horizontal gaze palsy (max rightward gaze, 20 deg asked)', Pp.rangeR, 0, 3, 'deg'); T('R PPRF: leftward gaze full', Pp.rangeL, 17, 25, 'deg');
    const Ri = exam(presetLesions('Bilateral riMLF (vertical saccades)'), {});
    T('Bilateral riMLF: vertical saccade peak velocity ratio vs healthy', Ri.vs.pD / H.vs.pD, 0, 0.45);
    T('Bilateral riMLF: horizontal saccades spared', Ri.sac.R.pR / H.sac.R.pR, 0.8, 1.2);
    const Pc = exam(presetLesions('Posterior commissure (Parinaud: upgaze palsy)'), {});
    T('PC: maximum upward gaze limited (deg)', Pc.vs.maxUp, 0, 8, 'deg'); T('PC: upward slow-phase VOR drive (pitch sinusoid) reduced vs healthy', Pc.vorUp / H.vorUp, 0.3, 0.7, ''); T('PC: downward slow-phase VOR preserved', Pc.vorDown / H.vorDown, 0.8, 1.2, ''); T('Healthy: maximum upward gaze reaches target (deg)', H.vs.maxUp, 22, 27, 'deg');
    { T('Healthy: pursuit gain is symmetric (R/L)', H.purDir.R / H.purDir.L, 0.9, 1.1, ''); T('Healthy: pursuit kept when target blanked (fraction)', H.purMem.rR, 0.45, 0.85, '');
      const Mt = exam(presetLesions('R MT/MST (ipsilateral pursuit deficit)'), {});
      T('R MT/MST: pursuit toward R impaired', Mt.purDir.R, 0, 0.45, ''); T('R MT/MST: pursuit toward L normal', Mt.purDir.L, 0.7, 1.05, ''); T('R MT/MST: blanked-target fraction kept in proportion', Mt.purMem.rR, 0.45, 0.85, '');
      const Fp = exam(presetLesions('R FEF pursuit area (ipsilateral pursuit, memory pursuit lost)'), {});
      T('R FEF pursuit area: pursuit toward R impaired', Fp.purDir.R, 0, 0.65, ''); T('R FEF pursuit area: pursuit toward L normal', Fp.purDir.L, 0.7, 1.05, ''); T('R FEF pursuit area: memory pursuit fraction lost', Fp.purMem.rR, 0, 0.4, ''); }
    { const Rm = exam(presetLesions('Bilateral riMLF (vertical saccades)'), {});
      T('riMLF bilateral: maximum upward saccadic gaze limited (deg)', Rm.vs.maxUp, 0, 8, 'deg'); T('riMLF bilateral: maximum downward saccadic gaze limited (deg)', Rm.vs.maxDown, 0, 8, 'deg');
      T('riMLF bilateral: horizontal saccade peak velocity spared (ratio)', Rm.sac.R.pR / H.sac.R.pR, 0.85, 1.15, ''); T('riMLF bilateral: upward VOR preserved', Rm.vorUp / H.vorUp, 0.8, 1.2, '');
      const N3 = exam(presetLesions('R oculomotor (III) nerve palsy, pupil-involving (compressive)'), {});
      T('III palsy: R adduction limited', N3.mot.R.add, -1, 0.3, ''); T('III palsy: R elevation limited', N3.mot.R.up, -1, 0.5, ''); T('III palsy: R abduction preserved', N3.mot.R.abd, 0.7, 1.2, ''); T('III palsy: L eye normal adduction', N3.mot.L.add, 0.8, 1.2, '');
      T('III palsy: ptosis R', N3.ptosis.R, 0.5, 1, ''); T('III palsy: pupil dilation R (compressive)', N3.pupil.R, 0.5, 1, ''); T('III palsy: exotropia R eye (deg)', N3.dev0.h, 10, 30, 'deg');
      const N3s = exam(presetLesions('R oculomotor (III) nerve palsy, pupil-sparing (microvascular)'), {}); T('III palsy, pupil-sparing: pupil normal', N3s.pupil.R, 0, 0.05, '');
      const N4 = exam(presetLesions('R trochlear (IV) nerve palsy'), {});
      T('IV palsy: R hypertropia (deg)', N4.dev0.v, 2.5, 8, 'deg'); T('IV palsy: R extorsion (deg)', N4.dev0.t, 3, 8, 'deg'); T('IV palsy: vertical deviation larger in L gaze than R gaze (deg)', N4.vDevSide.L - N4.vDevSide.R, 0.5, 8, 'deg'); T('IV palsy: Bielschowsky, larger vertical deviation with R tilt than L tilt (deg)', N4.bielsch.pos - N4.bielsch.neg, 1, 15, 'deg'); T('IV palsy: no ptosis', N4.ptosis.R, 0, 0.05, ''); T('IV palsy: R depression in adduction limited relative to abduction', N4.mot.R.dnAdd / N4.mot.R.dnAbd, -1, 0.6, ''); T('IV palsy: L eye depression in adduction normal', N4.mot.L.dnAdd, 0.5, 1.5, '');
      const N4n = exam(presetLesions('R trochlear nucleus (contralateral L superior oblique palsy)'), {}); T('IV nucleus R: L eye hypertropia (R minus L < 0, deg)', N4n.dev0.v, -8, -2.5, 'deg'); T('IV nucleus R: R eye spared (depression in adduction)', N4n.mot.R.dnAdd, 0.5, 1.5, '');
      const N3n = exam(presetLesions('R oculomotor nucleus (R III palsy, bilateral ptosis, L elevation weak)'), {}); T('III nucleus R: R adduction lost', N3n.mot.R.add, -1, 0.3, ''); T('III nucleus R: bilateral ptosis (L)', N3n.ptosis.L, 0.5, 1, ''); T('III nucleus R: L eye elevation weak, adduction normal', N3n.mot.L.up, -1, 0.4, ''); T('III nucleus R: L eye adduction normal', N3n.mot.L.add, 0.8, 1.2, '');
      const N6 = exam(presetLesions('R abducens (VI) nerve palsy'), {});
      T('VI nerve palsy: R abduction lost', N6.mot.R.abd, -1, 0.25, ''); T('VI nerve palsy: L abduction normal', N6.mot.L.abd, 0.8, 1.2, ''); T('VI nerve palsy: esotropia in primary position (deg)', N6.dev0.h, -30, -8, 'deg'); T('VI nerve palsy: R adduction normal', N6.mot.R.add, 0.8, 1.2, '');
      const V6 = exam(presetLesions('R abducens nucleus (gaze palsy)'), {}); T('VI nucleus: both eyes affected (L eye adduction to R gaze reduced)', V6.mot.L.add, -1, 0.35, ''); }
    const Op = exam(presetLesions('Omnipause neuron lesion (opsoclonus, slow saccades)'), {});
    T('OPN: slow horizontal saccades (peak velocity ratio)', Op.sac.R.pR / H.sac.R.pR, 0.2, 0.7); T('OPN: spontaneous saccadic intrusions in fixation (opsoclonus)', Op.opRate, 8, 60, '/s');
    T('OPN: multidirectional (vertical component fraction)', Op.opVertFrac, 0.3, 1, '');
    const Of = exam(Object.assign(blank(), { OPN: { L: 0.5, R: 0.5 } }), {}); T('OPN moderate: horizontal ocular flutter only', Of.opVertFrac, 0, 0.05, ''); T('OPN moderate: flutter beats present', Of.opRate, 2, 60, '/s'); }
  T('Healthy: reflexive saccade latency (s)', H.latR, 0.12, 0.2, 's'); T('Healthy: antisaccade error rate (%)', H.antiErr, 0, 15, '%');
  { const Mf = exam(presetLesions('Medial frontal cortex lesion'), {}); T('MFC lesion: antisaccade error rate (%)', Mf.antiErr, 25, 100, '%'); }
  T('Healthy: near point of convergence (cm)', H.npc, 5, 11, 'cm');
  T('Healthy: max vergence (deg)', H.vgMax, 33, 40, 'deg');
  { const W = exam(presetLesions('R midbrain tegmentum (INC)'), {}); T('R midbrain (INC): NPC receded vs healthy', W.npc - H.npc, 0.5, 40, 'cm'); }
  { const W = exam(presetLesions('WEBINO (bilateral midbrain INO)'), {}); T('WEBINO (bilateral midbrain MLF): convergence impaired (max vergence ratio)', W.vgMax / H.vgMax, 0, 0.6);
    const Pb = exam(presetLesions('Bilateral pontine INO (convergence spared)'), {}); T('Bilateral pontine INO: convergence spared (max vergence ratio)', Pb.vgMax / H.vgMax, 0.85, 1.1);
    const Mu = exam(presetLesions('L INO, midbrain MLF (anterior; convergence lost)'), {});
    T('Midbrain (anterior) INO: L eye convergence lost', Mu.convL, -1, 1.2, 'deg'); T('Midbrain INO: R eye still converges', Mu.convR, 3.5, 5.5, 'deg');
    T('Midbrain INO: still an INO (R-ward saccade adduction slowing)', Mu.sac.R.pL / Mu.sac.R.pR, 0, 0.5); }
  T('L INO: contralateral (R) eye abduction overshoot -> faster peak vs healthy', I.sac.R.pR / H.sac.R.pR, 1.05, 2);
  const Nd = exam(presetLesions('Nodulus / uvula lesion'), {});
  { const L = presetLesions('Acute R vestibular neuritis'), a = exam(L, {}), b = exam(L, { comp: 0.8, dyn: 0.6 });
    T('Rehab: static compensation reduces spontaneous nystagmus', Math.abs(b.snH) / Math.abs(a.snH), 0, 0.5, '');
    T('Rehab: adaptation raises VOR gain of the lesioned side', Math.min(b.hit.R.g, b.hit.L.g) - Math.min(a.hit.R.g, a.hit.L.g), 0.05, 0.6, '');
    T('Rehab curves: combined programme compensates faster than bed rest (week 6)', rehabCurve('full', 6, 30).ks - rehabCurve('rest', 6, 30).ks, 0.3, 1, ''); }
  T('Nodulus lesion: velocity storage LENGTHENED (VOR time constant, healthy 20 s)', Nd.tauVOR, 30, 60, 's');
  { const Bq = exam(presetLesions('Parkinsonian (basal ganglia)'), {}); T('BG lesion: square-wave jerks at fixation', Bq.swjRate, 0.1, 5, '/s');
    T('BG lesion: voluntary (memory) latency prolonged more than reflexive', (Bq.mem.R.lat - H.mem.R.lat) - (Bq.latR - H.latR), 0.04, 0.3, 's'); }
  const G = exam(presetLesions('Neural integrator failure (GEN)'), {});
  T('Neural-integrator lesion: gaze-evoked corrective saccades', G.gazeR + G.gazeL, 3, 20, '/s');
  const F = exam(presetLesions('Bilateral floccular (downbeat)'), {});
  T('Bilateral flocculus: downbeat SPV (up slow phase)', F.snV, 3, 12, 'deg/s'); T('Bilateral flocculus: pursuit gain collapses', F.pursuitGain, 0, 0.5);
  const C = exam(presetLesions('R midbrain tegmentum (INC)'), {});
  T('R INC: contraversive SVV tilt', C.svv0, -14, -4, 'deg'); T('R INC: ipsilesional (R) eye higher => positive skew', C.skew0, 1, 4, 'deg');
  // HGF layer
  const h0 = svvTask(blank(), {}, 3).stats, hm = svvTask(presetLesions('Medial frontal cortex lesion'), {}, 3).stats;
  T('HGF healthy: volatility belief rises in volatile block (mu2)', h0.mu2vol - h0.mu2stab, 2, 12);
  T('MFC lesion: volatile-block learning rate vs healthy', hm.lr1 / h0.lr1, 0, 0.6);
  const seq = svvSequence(5), r = rng(99), u = seq.x.map(v => v + 2 * gauss(r));
  const Rt = hgfRun(u, Object.assign(hgfDefaults(), { omega1: -1.0, kappa: 1.3 })), resp = Array.from(Rt.mu1, v => v + 0.3 * gauss(r));
  const fh = fitHGF(u, resp, {});
  T('Fit recovery: HGF omega1 (true -1.0)', fh.omega1, -1.3, -0.7); T('Fit recovery: HGF kappa (true 1.3)', fh.kappa, 1.0, 1.6);
  const proto = protocol('step', { hold: 40, post: 40 }), Ov = simulate(proto, blank(), { core: true, dt: 0.01, over: { tauVS: 9, gainH: 0.8 } });
  const data = []; for (let ts = 3; ts < 38; ts++) data.push([ts, Ov.vor[Math.round((proto.tStop + ts) / Ov.dt)] + 0.5 * gauss(r)]);
  const fv = fitVOR(data, blank(), {});
  T('Fit recovery: VOR velocity-storage tau (true 9 s)', fv.tauVS, 7.7, 10.4, 's'); T('Fit recovery: VOR gain (true 0.80)', fv.gain, 0.74, 0.86);
  // live engine == batch, and live lesion switching
  { const pr = protocol('hit'), Ob = simulate(pr, blank(), {}), eng = makeEngine(blank(), {}); let md = 0;
    for (let i = 0; i < Ob.n; i += 1) { const r = eng.step(i * DT, pr.head(i * DT), pr.tgt(i * DT)); if (i % 50 === 0) md = Math.max(md, Math.abs(r.Rh - Ob.Rh[i]), Math.abs(r.Lt - Ob.Lt[i])); }
    T('Live engine reproduces batch simulation (max |diff|)', md, 0, 1e-4, 'deg');
    const e2 = makeEngine(blank(), {}), dark = { vis: false, h: 0, v: 0, hv: 0, vv: 0, verg: 0 }; let acc = 0, c = 0;
    for (let i = 0; i < 2000; i++) e2.step(i * DT, { yv: 0, pv: 0, rv: 0 }, dark);
    e2.setLesions(presetLesions('Acute R vestibular neuritis'), {});
    for (let i = 2000; i < 4000; i++) { const r = e2.step(i * DT, { yv: 0, pv: 0, rv: 0 }, dark); if (i > 3000) { acc += r.sh; c++; } }
    T('Live lesion switch: nystagmus appears after R labyrinth lesion (SPV)', acc / c, 8, 25, 'deg/s'); }
  // numerical stability at maximal lesions
  let fin = 1; for (const k of ['LAB', 'VN', 'MLF', 'NI', 'FLOC', 'NOD', 'FAS', 'BG', 'PPRF', 'OPN', 'RIMLF', 'PC', 'SC', 'FEF', 'PEF', 'INC', 'VI', 'N3', 'N3P', 'N4', 'N6', 'N3N', 'N4N', 'MT', 'FEFP']) { const L = blank(); L[k].L = 1; L[k].R = 1;
    for (const p of ['spont_fix', 'saccade', 'hit', 'pursuit', 'purblank', 'vsac', 'memsac', 'antisac']) { const O = simulate(protocol(p), L, {}); for (const a of [O.Rh, O.Lh, O.Rv, O.Rt, O.sh]) for (let i = 0; i < O.n; i += 7) if (!isFinite(a[i]) || Math.abs(a[i]) > 400) fin = 0; } }
  T('Numerical stability: finite and bounded under every bilateral lesion', fin, 1, 1);
  return rows;
}

return { REHAB, rehabCurve, IPD, vergDemand, makeEngine, selfTest, DT, SITES, PRESETS, blank, presetLesions, derive, protocol, simulate, exam, hgfDefaults, hgfRun, svvSequence, svvTask,
  hgfParamsFromLesions, nelderMead, fitVOR, fitHGF, rng, gauss, meanRange, sinFit, expTau, peakVel, sacCount, idx, comb, clamp };
})();
if (typeof module !== 'undefined') module.exports = VM;
