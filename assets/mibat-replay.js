// Eleven moments from Team 5675's FRC_20260329_194352_MIBAT_E11.wpilog.
// site/validation/verify_camera_mibat.cjs compares these with the original log.
// Positions are metres, heading is degrees. Tags are grouped by mount in the
// order climber, hailo, shooter. Empty lists mean no tag report at this instant.
// MT1 = X, Y, yaw, ambiguity of first tag. MT2 = X, Y, tag count, mean distance.
// We publish the few numbers needed by this lesson, never the original file.
(() => {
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
  const byId = name => document.getElementById('mb-' + name);
  const show = (name,value) => { byId(name).textContent = value; };
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const cm = metres => Math.round(metres*100);
  const fixed = (n,k=2) => (Math.abs(n) < 0.5*10**(-k) ? 0 : n).toFixed(k).replace('-', '−');
  const xy = p => '(' + fixed(p[0]) + ', ' + fixed(p[1]) + ')';
  const degrees = h => fixed(h,1)+'°';
  const first = frames[4];
  const close = frames[7];
  const turn = frames[9];

  // The historical odometry trace starts at its own zero. Only compare
  // displacements from the same instant. Do not call this ground truth.
  function aligned(f) {
    return f.wheels?.map((v,i) => first.pose[i] + v - first.wheels[i]);
  }
  function advice(i,model) {
    const f = frames[i];
    const gap = f.wheels && cm(distance(f.pose,aligned(f)));
    if (model) {
      if (i === 0) return ['Waiting for a landmark',
        'We start this example at zero. The robot can be sitting in the right place even though Java has no idea where that is.',
        'Watch the corner. Will the first tag move the robot icon?'];
      if (i < 3) return ['Wait for a clearer picture',
        'The climber camera suggests ' + xy(f.mt1) + ' m. Its single-tag ambiguity is ' + fixed(f.mt1[3]) + '. That exceeds our 0.20 limit. There are two plausible ways to read the picture.',
        'Keep waiting. Java does not seed from this picture. Leave MT2 corrections off.'];
      return ['MT1 sets all three numbers',
        'The Hailo camera sees four mapped hub tags. Its MT1 result gives Java a starting position and heading together. In this preview the purple marker jumps straight to that reading.',
        'The robot stayed put during the jump. The computer changed its mind. Check the nose, then send the trusted heading to the cameras for MT2.'];
    }
    return [
      ['Look at the blue corner',
       'The first few field readings are almost (0, 0). The arrow points along +X. A starting value like zero tells us where the program began counting.',
       'Look over the wall. If the real robot is near the white outline, would you give the drive team the all-clear?'],
      ['One tag gives a possible answer',
       'The climber camera sees #32 on the tower wall. Its MT1 answer is ' + xy(frames[1].mt1) + ' m, facing −3.5°. The purple dot is still in the corner.',
       'The ambiguity is 0.79. Try today’s rule below. Is seeing one tag enough?'],
      ['The estimate travels across the map',
       'A second later, the purple marker is partway across the field. Wheel odometry is still near zero. The robot did not need to drive four metres for its estimate to change.',
       'This recording changes in steps. It does not show a confirmed MT1 reset. Try the preview to see how our practice code handles that tag.'],
      ['Four tags on the blue hub',
       'Now the Hailo camera sees four hub tags in one picture. Its MT1 result is (3.48, 5.70) m, heading −44.0°. Compare it with the purple field reading.',
       'One picture gives one pose. Try today’s rule to see where Java would put the marker with this seed.'],
      ['Does the nose line up?',
       'LeftBumpShootOnce starts at ' + xy(target) + ' m, facing −45°. The recorded estimate is ' + cm(distance(first.pose,target)) + ' cm from that target and only 0.2° off in heading.',
       'The outlines nearly overlap. Check the zoom and read the Position row. This gap compares the estimate with the plan. We still need to check the actual robot.'],
      ['Moving without a tag in sight',
       'All three cameras are responding. None reports a tag at this instant. Wheel travel and gyro turns still move the dot. The amber marker started at the purple dot when auto began.',
       'The two estimates are now ' + gap + ' cm apart. Predict what happens when a tag comes back.'],
      ['A trench tag comes into view',
       'The climber camera reports #22 at about 2.46 m. The two estimates are ' + gap + ' cm apart. Wheel slip can build drift, and an earlier camera correction can also leave a gap.',
       'A fresh reading can pull the estimate toward the measured spot a little at a time. We need an independent mark to tell which estimate is closer.'],
      ['Back near the hub',
       'We skipped the return drive. The shooter camera sees #24. Its MT2 reading puts us at ' + xy(close.mt2) + ' m. The purple dot is about ' + cm(distance(close.mt2,close.pose)) + ' cm away.',
       'In the zoom, the blue diamond is the camera reading. Predict which way the purple dot will move next.'],
      ['The wheels barely moved',
       'In 1.5 seconds the purple estimate moved ' + cm(distance(close.pose,frames[8].pose)) + ' cm toward the earlier camera reading. Wheel odometry changed by less than 2 mm between those two samples.',
       'That is what a correction can look like. The log shows many readings, so we can’t credit the whole change to one picture.'],
      ['Watch the nose during driver control',
       'Jump ahead to a different part of the field. The robot faces almost straight toward the blue wall. No camera reports a tag in this snapshot.',
       'Predict which way the purple nose will swing on a left turn. Look at the shooter camera on the next step.'],
      ['A left turn reveals tag #23',
       'In 0.68 seconds the heading changed from −178.3° to −147.3°. That’s about ' + Math.round(frames[10].pose[2]-turn.pose[2]) + '° left. The rear-facing shooter camera now sees a trench tag. The field marker for this camera updates to the MT2 reading of (0.96, 7.37) m.',
       'This is a new chance to correct the dot. Would you give this one distant tag as much influence as the four nearby hub tags? Check your answer below.']
    ][i];
  }
  // Project metres onto the blue end. SVG y grows down, so reverse both
  // the vertical coordinate and the on-screen rotation.
  const position = p => 'translate('+(28+44*p[0])+' '+(371-44*p[1])+')';
  const setVisible = (name,on) => byId(name).setAttribute('visibility',on?'visible':'hidden');
  function draw(i,pose,wheels) {
    byId('purple').setAttribute('transform',position(pose)+' rotate('+(-pose[2])+')');
    byId('white').setAttribute('transform',position(target)+' rotate(45)');
    // The aligned markers coincide at the start. Reveal amber on the drive.
    setVisible('ghost',i>4 && !!wheels);
    byId('wheel-key').hidden = !(i>4 && wheels);
    if (wheels) byId('ghost').setAttribute('transform',position(wheels));
    const layer = byId('sights');
    layer.replaceChildren();
    for (const id of new Set(frames[i].tags.flat())) {
      const marker = document.createElementNS('http://www.w3.org/2000/svg','rect');
      marker.setAttribute('transform',position(tags[id]));
      marker.setAttribute('x','-5');
      marker.setAttribute('y','-5');
      marker.setAttribute('width','10');
      marker.setAttribute('height','10');
      marker.setAttribute('stroke','#12384a');
      marker.setAttribute('fill','#60e5ff');
      layer.appendChild(marker);
    }
    // A ten-centimetre grid makes the small movements visible. Keep the
    // camera reference at the EARLIER sample on both sides of the comparison.
    const camera = i===7 || i===8;
    const reference = camera ? close.mt2 : target;
    setVisible('zoom',camera || i===3 || i===4);
    setVisible('camera',camera);
    setVisible('goal',i===3 || i===4);
    show('zoom-name',camera ? 'Earlier MT2' : 'Auto target');
    byId('zoom-dot').setAttribute('cx',355+300*(pose[0]-reference[0]));
    byId('zoom-dot').setAttribute('cy',258-300*(pose[1]-reference[1]));
  }

  function render() {
    const i = Number(byId('step').value)-1;
    const f = frames[i];
    if (i>3) byId('model').checked = false;
    byId('preview').hidden = i>3;
    const model = byId('model').checked;
    const pose = model ? (i===3 ? f.mt1 : [0,0,0]) : f.pose;
    const wheels = aligned(f);
    const mode = i<4 ? 'Disabled' : i<9 ? 'Auto +'+fixed(f.t-first.t)+' s' : 'Driver +'+fixed(f.t-driverStart)+' s';
    const scene = advice(i,model);
    const cameras = f.tags.map((ids,j)=>ids.length ? names[j]+' #'+ids.join(', #') : '').filter(Boolean).join(' · ');
    const seen = cameras || (i===0 ? 'No tag reading yet' : 'No tags reported');
    const readout = 'X '+fixed(pose[0])+' m · Y '+fixed(pose[1])+' m · '+degrees(pose[2]);
    byId('live').dataset.preview = String(model);
    show('count',(i+1)+' of '+frames.length);
    show('mode',mode);
    show('clock','Log '+fixed(f.t)+' s');
    // Use the recording even if the student is trying the current MT1 rule.
    // An index avoids rounding a time into the next camera sample.
    byId('open').href = 'log-replay.html?run=E11&moment='+(i+1);
    show('open','Open recorded moment '+(i+1)+' in Log Replay v15.1 ↗');
    show('kind',model ? 'Preview · Today’s MT1 rule' : 'Recorded · MiBAT E11');
    show('head',scene[0]);
    show('pos',readout);
    show('seen',seen);
    show('story',scene[1]);
    show('watch',scene[2]);
    show('desc',byId('kind').textContent+'. '+mode+'. '+readout+'. '+seen+'. '+scene[0]+'. '+scene[2]);
    byId('step').setAttribute('aria-valuetext',byId('count').textContent+'. '+mode+'. '+scene[0]);
    byId('back').disabled = i===0;
    show('next',i===frames.length-1?'Replay':'Next');
    draw(i,pose,wheels);
  }
  function go(n) {
    byId('step').value = n;
    render();
  }
  byId('step').addEventListener('input',render);
  byId('model').addEventListener('change',render);
  byId('back').addEventListener('click',()=>go(Number(byId('step').value)-1));
  byId('next').addEventListener('click',()=>go(Number(byId('step').value)%frames.length+1));
  for (const [name,n] of [['restart',1],['hub',4],['auto',5],['turn',10]]) {
    byId(name).addEventListener('click',()=>go(n));
  }
  byId('model').checked = false;
  go(1);
  byId('live').hidden = false;
})();
