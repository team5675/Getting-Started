// Eleven moments from Team 5675's FRC_20260329_194352_MIBAT_E11.wpilog.
// site/validation/verify_camera_mibat.cjs compares these with the original log.
// Positions are metres, heading is degrees. Tags are grouped by mount in the
// order climber, hailo, shooter. Empty lists mean no tag report at this instant.
// MT1 = X, Y, yaw, ambiguity of first tag. MT2 = X, Y, tag count, mean distance.
// We publish the few numbers needed by this lesson, never the original file.
const mibatE11 = (() => {
  'use strict';
  const frames = [
    {"t":10.5,"pose":[-0.00045,0.00008,-0.01666],"tags":[[],[],[]]},
    {"t":22.98,"pose":[-0.00047,0.00008,0.04935],"tags":[[32],[],[]],"mt1":[3.42128,5.2571,-3.51897,0.7906]},
    {"t":24,"pose":[2.1438,3.3241,0.08526],"tags":[[32],[],[]],"mt1":[3.43817,5.26083,-3.48444,0.78151]},
    {"t":50,"pose":[3.4707,5.67311,-44.6505],"tags":[[32],[21,24,25,26],[]],"mt1":[3.47618,5.69868,-44.00862,0.1065]},
    {"t":210.74553,"pose":[3.46468,5.69714,-44.80432],"wheels":[0.00593,0.00062],"tags":[[],[21,24,25,26],[]],"mt2":[3.46452,5.69775,4,1.43998]},
    {"t":211.94553,"pose":[4.6881,5.57939,-48.84845],"wheels":[1.46579,-0.02914],"tags":[[],[],[]]},
    {"t":213.99553,"pose":[7.44585,6.64302,-84.5821],"wheels":[4.93943,1.09358],"tags":[[22],[],[]],"mt2":[7.36186,6.76383,1,2.46021]},
    {"t":219.64553,"pose":[3.38785,5.45679,135.02361],"wheels":[0.02409,0.10616],"tags":[[],[],[24]],"mt2":[3.47782,5.43795,1,1.12158]},
    {"t":221.14553,"pose":[3.47754,5.43928,135.01954],"wheels":[0.02281,0.10659],"tags":[[],[],[24]],"mt2":[3.4777,5.44257,1,1.12419]},
    {"t":260.6,"pose":[1.15211,7.54978,-178.32029],"tags":[[],[],[]]},
    {"t":261.28,"pose":[0.88129,7.26725,-147.31803],"tags":[[],[],[23]],"mt2":[0.96183,7.37241,1,3.4252]}
  ];
  const target = [3.53732,5.61006,-45];
  const driverStart = 234.91887;
  const tags = {"21":[4.62562,4.63804],"22":[4.66308,7.42478],"23":[4.58818,7.42478],"24":[4.27002,4.63804],"25":[4.02186,4.39024],"26":[4.02186,4.03464],"32":[0.00808,4.17751]};
  const names = ['Climber','Hailo','Shooter'];
  return {frames, target, driverStart, tags, names};
})();
