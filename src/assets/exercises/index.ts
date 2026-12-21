/** Exercise guides: one render per movement pattern, working muscles in amber. */
import backExtension from './back-extension.jpg';
import backSquat from './back-squat.jpg';
import benchPress from './bench-press.jpg';
import bentRow from './bent-row.jpg';
import birdDog from './bird-dog.jpg';
import cableRow from './cable-row.jpg';
import calf from './calf.jpg';
import chestPress from './chest-press.jpg';
import curl from './curl.jpg';
import deadBug from './dead-bug.jpg';
import extension from './extension.jpg';
import facePull from './face-pull.jpg';
import flatPress from './flat-press.jpg';
import gluteBridge from './glute-bridge.jpg';
import hinge from './hinge.jpg';
import hipThrust from './hip-thrust.jpg';
import inclinePress from './incline-press.jpg';
import lateralRaise from './lateral-raise.jpg';
import legPress from './leg-press.jpg';
import lunge from './lunge.jpg';
import lyingCurl from './lying-curl.jpg';
import pallof from './pallof.jpg';
import pullUp from './pull-up.jpg';
import pulldown from './pulldown.jpg';
import pullover from './pullover.jpg';
import pushUp from './push-up.jpg';
import rearFly from './rear-fly.jpg';
import seatedCurl from './seated-curl.jpg';
import shoulderPress from './shoulder-press.jpg';
import singleRow from './single-row.jpg';
import splitSquat from './split-squat.jpg';
import squat from './squat.jpg';
import superman from './superman.jpg';
import supportedRow from './supported-row.jpg';
import triceps from './triceps.jpg';
import tricepsOverhead from './triceps-overhead.jpg';

export const EXERCISE_IMAGES = {
  back_extension: backExtension,
  back_squat: backSquat,
  bench_press: benchPress,
  bent_row: bentRow,
  bird_dog: birdDog,
  cable_row: cableRow,
  calf: calf,
  chest_press: chestPress,
  curl: curl,
  dead_bug: deadBug,
  extension: extension,
  face_pull: facePull,
  flat_press: flatPress,
  glute_bridge: gluteBridge,
  hinge: hinge,
  hip_thrust: hipThrust,
  incline_press: inclinePress,
  lateral_raise: lateralRaise,
  leg_press: legPress,
  lunge: lunge,
  lying_curl: lyingCurl,
  pallof: pallof,
  pull_up: pullUp,
  pulldown: pulldown,
  pullover: pullover,
  push_up: pushUp,
  rear_fly: rearFly,
  seated_curl: seatedCurl,
  shoulder_press: shoulderPress,
  single_row: singleRow,
  split_squat: splitSquat,
  squat: squat,
  superman: superman,
  supported_row: supportedRow,
  triceps: triceps,
  triceps_overhead: tricepsOverhead
};

export type PoseId = keyof typeof EXERCISE_IMAGES;
