
/* GLX-PHAND1360 (t1360/t1361): closed, gripping hands on the Highland pistol in first person.
   Preset grip poses, the way first-person shooters pose viewmodel hands: one fixed curl table per hold (fingers closed
   round the grip, closed round the fresh magazine, palm push with the fingers still wrapped, fingers hooked over the slide
   serrations), blended by reload stage through the 1.2.124 magazine reload (GLX-PMAG1359). Nothing is sculpted; the
   hands-fp-1285 glove bones are only curled further. Right hand: middle, ring and little fingers wrapped tight round the
   grip, index along the frame by the trigger, thumb down the far side; the glove sits a little higher on the grip.
   window.__noPhand1360 = 1 (or __phand1360.on = 0) puts the 1.2.124 poses back. */
(function (W) {
  'use strict';
  const prev = W.__phand1360;
  const U = W.__phand1360 = {on: prev && prev.on != null ? prev.on : 1, err: null, applied: 0, n: 0, ver: 'phand-1360'};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  U.active = () => !W.__noPhand1360 && !!U.on;
  /* p = knuckle joint (finger*01), d = middle+end joints (finger*02), index..little; t = thumb base/tip, tY/tZ = thumb
     swing/roll. Radians toward the palm. 1.7+ is a closed wrap; nothing is left half open. */
  const GRIP = {p: [0.35, 1.75, 1.8, 1.75], d: [0.2, 1.7, 1.7, 1.65], t: [0.6, 0.4], tY: 0.2, tZ: 0.6};
  U.GRIP = GRIP;
  U.SEAT = {y: 0.06};   // hands-fp-1285 pistol seat: glove higher up the grip (y along the fingers)
  U.POSE = {
    fist:  {p: [1.2, 1.75, 1.8, 1.75], d: [1.0, 1.7, 1.7, 1.65], t: [0.6, 0.4], tY: 0.2, tZ: 0.6},   // right hand through the reload (index curled in to the guard)
    carry: {p: [1.6, 1.7, 1.75, 1.7], d: [1.45, 1.55, 1.6, 1.55], t: [0.9, 0.7], tY: 0.5, tZ: 0.3},   // closed on the magazine
    flat:  {p: [1.5, 1.6, 1.65, 1.6], d: [1.35, 1.45, 1.5, 1.45], t: [0.8, 0.6], tY: 0.45, tZ: 0.3},  // palm push, fingers still wrapped
    rack:  {p: [1.55, 1.65, 1.7, 1.65], d: [1.5, 1.6, 1.6, 1.55], t: [1.0, 0.8], tY: 0.6, tZ: 0.35},  // hooked over the serrations
    home:  {p: [1.5, 1.6, 1.65, 1.6], d: [1.35, 1.45, 1.5, 1.45], t: [0.8, 0.6], tY: 0.45, tZ: 0.3}   // back down, closed
  };
  /* GLX-PMAG1359 grip frames: the right palm on the left side of its frame (the fist then closes round the grip instead
     of opening toward the lens), and the rack hand set down on the slide (not hovering above it) so the closed fingers hook
     over the far side of the serrations. */
  U.HFR = {side: -1};
  U.HFLr = {d: -0.04};
  U.faR = 0.01;   // the right linen sleeve tucked away while the hand is seated (it was left behind as a floating cuff)
  const setPose = (P, v) => { P.p = v.p.slice(); P.d = v.d.slice(); P.t = v.t.slice(); P.tY = v.tY; P.tZ = v.tZ; };
  const cp = o => JSON.parse(JSON.stringify(o));
  function sync() {
    const H = W.__handsFp1285; if (!H || !H.POSES || !H.POSES.pistol || !H.seat || !H.seat.pistol) return;
    const PM = W.__pmag1359, busy = PM && PM._poseOn;   // never swap the base pose in the middle of a reload
    if (busy) return;
    if (U.active() && !U.applied) {
      U.old = {pose: cp(H.POSES.pistol), seatY: H.seat.pistol.y};
      setPose(H.POSES.pistol, GRIP); H.seat.pistol.y = U.SEAT.y; U.applied = 1; if (PM) PM._pose0 = null;
      if (PM && PM.HF && PM.HF.R && PM.HF.Lr) { U.oldHF = {R: cp(PM.HF.R), Lr: cp(PM.HF.Lr)}; Object.assign(PM.HF.R, U.HFR); Object.assign(PM.HF.Lr, U.HFLr); U.oldHF.faR = PM.HF.faR; PM.HF.faR = U.faR; U.hfOn = PM.HF; }
    } else if (!U.active() && U.applied && U.old) {
      setPose(H.POSES.pistol, U.old.pose); H.seat.pistol.y = U.old.seatY; U.applied = 0; if (PM) PM._pose0 = null;
      if (U.hfOn && U.oldHF) { for (const k of ['R', 'Lr']) { const o = U.hfOn[k]; for (const key of Object.keys(o)) delete o[key]; Object.assign(o, U.oldHF[k]); } U.hfOn.faR = U.oldHF.faR; U.hfOn = null; }
    }
  }
  U.sync = sync;
  let tries = 0;
  const iv = setInterval(() => { try { sync(); U.n++; } catch (e) { ERR('sync', e); } if (++tries > 40) clearInterval(iv); }, 500);
  try { sync(); } catch (e) { ERR('sync0', e); }
})(typeof window !== 'undefined' ? window : this);
