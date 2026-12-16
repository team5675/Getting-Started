/* These experiments only change the illustrated examples on this page.
   No camera connection, log upload, saved answers or robot control. */
'use strict';
(() => {
  const get = id => document.getElementById(id);
  const write = (id, value) => { get(id).textContent = value; };

  function showAim() {
    const distance = Number(get('distance').value);
    const degrees = Number(get('angle').value);
    // Tangent gives the sideways gap for each metre along the chalk line.
    // The drawing stretches only that gap. The number stays in real cm.
    const gap = distance * Math.tan(degrees * Math.PI / 180);
    const x = 52 + distance * 43;
    const y = 144 - 5 * gap * 43;
    write('metres', distance + ' m');
    write('degrees', degrees + '°');
    write('aim-result', (gap * 100).toFixed(1) + ' cm to the side');
    get('chalk').setAttribute('d', 'M52 144H' + x);
    get('offset').setAttribute('d', 'M52 144L' + x + ' ' + y);
    get('gap').setAttribute('d', 'M' + x + ' 144V' + y);
    get('miss').setAttribute('cx', x);
    get('miss').setAttribute('cy', y);
    get('mark').setAttribute('transform', 'translate(' + x + ' 144)');
    get('distance').setAttribute('aria-valuetext', distance + ' m');
    get('angle').setAttribute('aria-valuetext', degrees + ' degrees');
  }

  function showGuesses() {
    // Whole-number hundredths make the equal-to case clear at both limits.
    const threshold = Number(get('cutoff').value);
    const score = (threshold / 100).toFixed(2);
    write('score', score);
    get('cutoff').setAttribute('aria-valuetext', score);
    get('tape-box').setAttribute('visibility', threshold <= 58 ? 'visible' : 'hidden');
    get('mug-box').setAttribute('visibility', threshold <= 91 ? 'visible' : 'hidden');
    let message = 'Two guesses. One correct mug and one false alarm on the tape.';
    if (threshold > 58) message = 'One guess. The mug is correct and the tape no longer has a box.';
    if (threshold > 91) message = 'No guesses. We missed the real mug.';
    write('box-result', message);
    write('detect-desc', 'One mug and a roll of tape. ' + message);
  }

  // Plan E network exercise. Count usable tag sources for the stated
  // example, including the case where a device is online but data is bad.
  const linkCases = {
    ok: [2,2,'The controller checks each reading separately. It can use one without waiting for the other three.'],
    usb: [2,1,'The Pi still processes the other USB camera. Check the missing camera’s cable, name and assigned port.'],
    pi: [2,0,'Both USB feeds depend on the Pi. The two tag Limelights keep sending results directly. The Hailo detector has its own link too.'],
    stale: [2,1,'The connection can look healthy while one picture repeats. Use that frame only once. Wait for a fresh picture from that camera.'],
    clock: [2,0,'The Pi is sending data, but a future picture time makes no sense. Skip both USB readings and check clock synchronization and time units.'],
    ll: [1,2,'The other tag Limelight and both Pi cameras still have paths to the controller. One broken camera cable affects one view.'],
    network: [0,0,'Both paths need the controller’s network link. Wheel sensors and the gyro can keep estimating motion, but drift can grow without fresh camera corrections.']
  };
  function showLinks() {
    const [ll,pi,explanation] = linkCases[get('vc-link-case').value];
    for (const [id,count] of [['vc-ll-count',ll],['vc-pi-count',pi]]) {
      write(id, count + ' of 2 usable');
      get(id).classList.toggle('vc-reduced', count < 2);
    }
    write('vc-link-count', (ll + pi) + ' of 4 tag cameras can contribute');
    write('vc-link-reason',explanation);
  }

  // One-dimensional classroom example. At 2 m/s the wheels advance
  // 1 cm every 5 ms. Use half the difference to make the math visible.
  function showTime() {
    const ms = Number(get('vc-delay').value);
    const travel = ms / 5;
    const wheel = 200 + travel;
    const timed = (200 + 210) / 2 + travel;
    const naive = (wheel + 210) / 2;
    const metres = cm => (cm / 100).toFixed(2) + ' m';
    write('vc-delay-ms', ms + ' ms');
    get('vc-delay').setAttribute('aria-valuetext',ms + ' milliseconds');
    for (const [key,cm] of [['wheel',wheel],['timed',timed],['naive',naive]]) {
      write('vc-' + key + '-label',metres(cm));
      // The illustrated tape spans 200 to 250 cm, from pixel 25 to 315.
      get('vc-' + key + '-dot').setAttribute('cx',25 + (cm - 200) * 5.8);
    }
    const answer = ms === 0 ? 'No travel yet. Both methods give ' + metres(timed) + '.' :
      'The robot moved ' + travel + ' cm. Using picture time gives ' + metres(timed) +
      ' now. Ignoring delay gives ' + metres(naive) + ', ' + (timed - naive) + ' cm behind the time-corrected answer.';
    write('vc-delay-answer',answer);
    write('vc-time-desc','Wheels alone give ' + metres(wheel) + '. ' + answer);
  }

  // Each entry pairs a place in the drawing with the device doing the job.
  // Plan C keeps the Hailo-equipped LL4 on tags and puts Coral on the LL3.
  const plans = {
    A: { rear: 'LL4 · Hailo', cost: '$0', summary: 'All 3 LL4s are for tags, including the one with Hailo. No camera is assigned to objects.' },
    B: { detector: 'LL4 · Hailo', cost: '$0', summary: '2 LL4s for tags and 1 LL4 with Hailo for objects.' },
    C: { rear: 'LL4 · Hailo', detector: 'LL3 · Coral', cost: '$0', summary: '3 LL4s for tags and 1 original LL3 with Coral for objects.' },
    D: { rear: 'LL3', detector: 'LL4 · Hailo', cost: '$0', summary: '2 LL4s and 1 rear LL3 for tags, plus 1 LL4 with Hailo for objects.' },
    E: { usb: true, detector: 'LL4 · Hailo', cost: '$124.93', summary: '2 LL4s and 2 Thriftiest Cams on the Pi 5 for tags, plus 1 LL4 with Hailo for objects.' },
    F: { rear: 'New LL4', detector: 'LL4 · Hailo', cost: '$449', summary: '3 LL4s for tags, including the new rear camera, plus 1 LL4 with Hailo for objects.' },
    G: { pair: true, detector: 'LL4 · Hailo', cost: '$0', summary: '2 LL4s and 2 spare LL3s for tags, plus 1 LL4 with Hailo for objects.' }
  };
  function showPlan() {
    const letter = get('layout').value;
    const plan = plans[letter];
    const failure = get('fault').value;
    let tags = 0;
    let detectors = 0;
    const missing = [];
    const descriptions = [];
    const mounts = [];
    function camera(id, label, device, job, position) {
      const group = get(id);
      group.setAttribute('visibility', label ? 'visible' : 'hidden');
      if (!label) return;
      const down = failure === device;
      // The overhead experiment uses these same camera jobs and outages.
      mounts.push({id, label, job, down, position});
      if (down) missing.push(position + ' ' + label);
      else if (job === 'tag') tags++;
      else detectors++;
      group.setAttribute('class', down ? 'vc-off' : 'vc-' + job);
      group.querySelector('text').textContent = down ? '× Off' : label;
      descriptions.push(position + ' ' + label + (down ? ' offline' : job === 'tag' ? ' on tags' : ' on objects'));
    }
    camera('left-cam', 'LL4', 'front', 'tag', 'Front-left');
    camera('right-cam', 'LL4', 'right', 'tag', 'Front-right');
    // The two rear corners can hold USB cameras or independent spare LL3s.
    const corner = plan.pair ? 'LL3' : plan.usb && 'USB';
    camera('usb-left', corner, plan.pair ? 'spare' : 'pi', 'tag', 'Rear-left');
    camera('usb-right', corner, plan.pair ? 'other-spare' : 'pi', 'tag', 'Rear-right');
    camera('rear-cam', plan.rear, plan.rear === 'LL3' ? 'spare' : letter === 'F' ? 'new' : 'hailo', 'tag', 'Rear');
    camera('object-cam', plan.detector, letter === 'C' ? 'spare' : 'hailo', 'object', 'Front-center');
    write('robot-desc', descriptions.join('. ') + '.');
    write('plan-name', 'Plan ' + letter);
    write('plan-amount', plan.cost);
    write('available', tags + (tags === 1 ? ' tag view' : ' tag views') + ' · ' +
      detectors + (detectors === 1 ? ' detector' : ' detectors'));
    // Count physical cameras once, including any that stopped. A Pi or
    // accelerator helps a camera do its job without adding another lens.
    const inventory = mounts.length + ' cameras total' +
      (missing.length ? ' · ' + missing.length + ' offline' : '');
    for (const card of document.querySelectorAll('.vc-inventory')) {
      card.querySelector('strong').textContent = inventory;
      card.querySelector('span').textContent = plan.summary;
    }
    let note = '';
    if (missing.length) note = 'Offline — ' + missing.join(' and ') + '. No camera changes jobs automatically.';
    else if (failure !== 'none') note = 'This plan doesn’t use that device.';
    write('reason', note);
    document.dispatchEvent(new CustomEvent('camera-plan', {detail:{letter, failure, mounts}}));
  }

  // Print text rather than scrollable boxes so a long answer is never clipped.
  // Plain text also means symbols typed by students stay exactly as written.
  for (const answer of document.querySelectorAll('.vc-sheet textarea')) {
    const copy = document.createElement('span');
    copy.className = 'vc-print-answer';
    copy.setAttribute('aria-hidden', 'true');
    answer.after(copy);
    const copyText = () => { copy.textContent = answer.value; };
    answer.addEventListener('input', copyText);
    window.addEventListener('beforeprint', copyText);
    copyText();
  }
  get('print-vote').addEventListener('click', () => window.print());
  for (const id of ['distance','angle']) get(id).addEventListener('input', showAim);
  get('cutoff').addEventListener('input', showGuesses);
  get('vc-link-case').addEventListener('change', showLinks);
  get('vc-delay').addEventListener('input', showTime);
  for (const id of ['layout','fault']) get(id).addEventListener('change', showPlan);
  function refresh() { showAim(); showGuesses(); showLinks(); showTime(); showPlan(); }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.querySelector('.vision').classList.add('vc-ready');
})();
