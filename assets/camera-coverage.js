/* A level view from above. The camera plan and fault simulation come from
   camera-choices.js. A drag changes this example only, never the robot. */
'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const get = name => byId('cv-' + name);
  const field = get('field');
  const put = (name, text) => {
    if (get(name).textContent !== text) get(name).textContent = text;
  };
  const svg = (parent, name, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  };

  // All measurements for mounts are in cm from the middle of an example deck.
  // Left yaw is positive. A camera keeps its direction when its mount moves.
  const start = {
    'left-cam':   [-28,  29,   12],
    'right-cam':  [ 28,  29,  -12],
    'usb-left':   [-30, -30,  132],
    'usb-right':  [ 30, -30, -132],
    'rear-cam':   [  0, -30,  180],
    'object-cam': [  0,  30,    0]
  };
  function stock(cam) {
    const [x, y, yaw] = start[cam.id];
    return { x, y, yaw, fov:cam.label.startsWith('LL3') ? 62.5 : 82 };
  }
  const savedPlans = new Map();
  const jobs = {tag:'Tags', object:'Objects', both:'Both jobs'};
  const lensColor = {tag:'#60ead2', object:'#ffaf63'};
  const fanColor = {tag:'#116d72', object:'#a04e20'};
  let letter, cameras, selected, summary, drag;
  const job = () => get('job').value;
  const matches = c => job() === 'both' || job() === c.job;
  const live = c => !c.down && matches(c);
  const name = c => c.label === 'USB' ? 'Thriftiest Cam' : c.label;
  const device = c => c.number + ' · ' + name(c) + ' · ' + jobs[c.job] + (c.down ? ' · OFF' : '');
  const ring = 220;
  const scale = ring / 100; // 1 m is 100 cm
  const rad = Math.PI / 180;
  const clamp = (v, limit) => Math.max(-limit, Math.min(limit, Math.round(v)));

  // The page uses right and down for drawing. A forward camera points up.
  const lens = c => [c.x * scale, -c.y * scale];
  const unit = yaw => [-Math.sin(yaw * rad), -Math.cos(yaw * rad)];
  const along = ([x,y], [dx,dy], length) => [x + dx * length, y + dy * length];
  function rays(c) {
    const origin = lens(c);
    const axis = unit(c.yaw);
    // The remote edge of this triangle is beyond every corner, even at 140°.
    const left = along(origin, unit(c.yaw + c.fov/2), 1800);
    const right = along(origin, unit(c.yaw - c.fov/2), 1800);
    return {origin, axis, left, right, points:[left,origin,right].join(' ')};
  }
  function drawViews(working) {
    const fills = get('fans');
    const edges = get('rays');
    fills.replaceChildren();
    edges.replaceChildren();
    const triangles = working.map(rays);
    // Paint each view at its real lens position. A stripe of floor stays
    // visible if no camera looks there. Clip each pair to mark shared area.
    triangles.forEach(({points},i) => {
      const mask = svg(fills, 'clipPath', {id:'cv-clip-' + i});
      svg(mask, 'polygon', {points});
      svg(fills, 'polygon', {points, fill:fanColor[working[i].job]});
    });
    triangles.forEach(({points, origin, axis}, i) => {
      for (let j = 0; j < i; j++) {
        svg(fills,'polygon',{points, 'clip-path':'url(#cv-clip-' + j + ')', fill:'url(#cv-dots)'});
      }
      const c = working[i];
      const chosen = c === selected;
      svg(edges,'polyline',{points, fill:'none', stroke:chosen ? 'white' : lensColor[c.job],
        'stroke-width':chosen ? 3.5 : 2.3});
      svg(edges,'polyline',{points:origin+' '+along(origin, axis, 600), fill:'none',
        stroke:chosen ? 'white' : lensColor[c.job], 'stroke-width':chosen ? 3 : 1.7,
        'stroke-dasharray':chosen ? '8 6' : '4 6', opacity:chosen ? 1 : 0.75});
    });
  }

  // Check a point from the LENS, not from the center of the robot. The
  // angle to the point must be within half the width on either side.
  function sees(c, [x,y]) {
    const dx = x - c.x, forward = y - c.y;
    const angle = Math.atan2(-dx, forward) / rad;
    const distance = Math.abs(angle - c.yaw);
    return Math.min(distance, 360 - distance) <= c.fov/2 + 1e-8;
  }
  const stops = Array.from({length:360}, (_, i) => {
    const a = unit(0.51 - i);
    const b = unit(-0.51 - i);
    return {
      point:[100 * Math.sin(i*rad), 100 * Math.cos(i*rad)],
      path:'M' + (a[0]*ring).toFixed(2) + ',' + (a[1]*ring).toFixed(2) +
           'L' + (b[0]*ring).toFixed(2) + ',' + (b[1]*ring).toFixed(2)
    };
  });
  const compass = ['front','front right','right','rear right','rear','rear left','left','front left'];
  function gapText(blind) {
    if (blind.every(Boolean)) return 'All 360° are blind for this selection.';
    if (!blind.some(Boolean)) return 'The cameras cover all 360° of this ring. Check closer and farther away on the real robot.';
    // Walk twice to join a gap split across the front at 359° and 0°.
    let longest = 0, run = 0, center = 0;
    for (let i = 0; i < 720; i++) {
      run = blind[i % 360] ? run + 1 : 0;
      if (run > longest) {
        longest = run;
        center = i - (run - 1) / 2;
      }
    }
    return 'The longest blind stretch covers ' + longest + '° near the ' + compass[Math.round(center/45) % 8] + '.';
  }
  function countRing(working) {
    const counts = [0,0,0];
    const blind = [];
    const arcs = new Map();
    // Paint one degree per stop. Combining the short arcs into four paths
    // keeps dragging smooth and the small gaps visible at any screen size.
    stops.forEach(({point,path},i) => {
      const hits = working.filter(c => sees(c,point));
      if (i === 0) {
        const front = hits.length === 1 ? 'Camera ' + hits[0].number + ' sees' :
          hits.length ? 'Cameras ' + hits.map(c => c.number).join(', ').replace(/, (\d+)$/, ' and $1') + ' see' :
          'No camera sees';
        put('front',front + ' the point straight ahead.');
      }
      counts[Math.min(hits.length,2)]++;
      blind.push(!hits.length);
      const color = hits.length > 1 ? '#ffe066' : hits.length ? lensColor[hits[0].job] : '#f58399';
      arcs.set(color,(arcs.get(color) || '') + path);
    });
    get('ring').replaceChildren();
    for (const [stroke,d] of arcs) svg(get('ring'),'path',{stroke,d});
    const title = 'Plan ' + letter + ' · ' + jobs[job()] + ' · 1 m ring';
    put('count-title', title);
    // One sample per degree. Even three cameras sharing a point contribute
    // just one degree to Overlap, so the three categories always total 360°.
    const degrees = counts.map(n => n + '°');
    ['none','one','many'].forEach((el,i) => put(el, degrees[i]));
    let gap = gapText(blind);
    if (!working.length) gap = (cameras.some(matches) ? 'No working camera for this job. ' :
      'This plan has no object detector. ') + gap;
    put('gap',gap);
    summary = 'Plan ' + letter + ' · ' + jobs[job()] + ' · ' + get('fault').selectedOptions[0].text +
      ' — ' + degrees[0] + ' blind, ' + degrees[1] + ' with one view, ' + degrees[2] + ' of overlap.';
    put('desc', summary + ' ' + gap + ' Selected camera ' + device(selected) + '. ' +
      cameras.map(c => device(c) + ', ' + side(c.x) + ', ' + depth(c.y) + ', facing ' + aim(c.yaw) +
      ', ' + c.fov + ' degrees wide.').join(' '));
  }

  function drawMounts() {
    const group = get('markers');
    group.replaceChildren();
    // Draw the active number last so a nearby camera cannot cover its handle.
    for (const c of [...cameras.filter(cam => cam !== selected),selected]) {
      const chosen = c === selected;
      const color = c.down ? '#d7deea' : lensColor[c.job];
      const mark = svg(group,'g',{'data-camera':c.number, transform:'translate(' + lens(c) + ')'});
      svg(mark,'title',{}).textContent = device(c) + ' · drag to move';
      svg(mark,'circle',{r:25,fill:'transparent'});
      if (chosen) svg(mark,'circle',{r:23,stroke:'white','stroke-width':3,fill:'#0c2235'});
      svg(mark,'path',{d:'M-10 -16L0 -32L10 -16Z', transform:'rotate(' + -c.yaw + ')',
        fill:color,stroke:'#09233a','stroke-width':2});
      svg(mark,'circle',{r:18,fill:color,stroke:'#061b2e','stroke-width':3});
      const text = svg(mark,'text',{'text-anchor':'middle',y:7,fill:'#0b1d32',
        'font-size':21,'font-weight':800});
      text.textContent = c.number;
      if (c.down) {
        svg(mark,'circle',{cx:14,cy:-14,r:11,fill:'#872043',stroke:'white','stroke-width':1.5});
        svg(mark,'path',{d:'M9 -19L19 -9M9 -9L19 -19',stroke:'white','stroke-width':3});
      }
    }
    const turn = get('turn');
    turn.setAttribute('visibility',live(selected) ? 'visible' : 'hidden');
    if (!live(selected)) return;
    // Intersect the lens center line with a circle just inside the sample
    // ring. This keeps the turn handle outside the deck at every angle.
    const origin = lens(selected), axis = unit(selected.yaw);
    const projection = origin[0]*axis[0] + origin[1]*axis[1];
    const distance = Math.sqrt(185**2 - origin[0]**2 - origin[1]**2 + projection**2) - projection;
    turn.setAttribute('transform','translate(' + along(origin,axis,distance) + ')');
  }

  const side = x => !x ? 'Centered' : Math.abs(x) + ' cm ' + (x < 0 ? 'left' : 'right');
  const depth = y => !y ? 'Centered' : Math.abs(y) + ' cm ' + (y > 0 ? 'forward' : 'back');
  const aim = yaw => !yaw ? '0° front' : Math.abs(yaw) === 180 ? '180° rear' :
    Math.abs(yaw) + '° ' + (yaw > 0 ? 'left' : 'right');
  function refresh() {
    const c = selected;
    get('pick').value = c.id;
    for (const [key,target,label] of [
      ['x','side',side(c.x)], ['y','depth',depth(c.y)], ['yaw','aim',aim(c.yaw)], ['fov','angle',c.fov+'°']
    ]) {
      get(key).value = c[key];
      get(key).setAttribute('aria-valuetext',label);
      put(target,label);
    }
    put('stock','Stock lens · ' + stock(c).fov + '° horizontal. Change the width to try a different lens.');
    const samePlace = cameras.some((a,i) => cameras.slice(i+1).some(b => Math.hypot(a.x-b.x,a.y-b.y) < 18));
    const status = c.down ? 'Camera ' + c.number + ' is offline. Restore working devices to see its fan.' :
      !matches(c) ? 'Camera ' + c.number + ' has a different job. Choose Both jobs to see its fan.' :
      'The dashed white line points where camera ' + c.number + ' looks.';
    put('notice',live(c) ? '' : status);
    put('status',status + (samePlace ? ' Two markers are close. Select by number to separate them.' : ''));
    const working = cameras.filter(live);
    drawViews(working);
    countRing(working);
    drawMounts();
  }
  function pick(cam) {
    selected = cam;
    // Choosing a marker never adds detector coverage to a tag experiment.
    refresh();
  }
  function matchJob() {
    if (!matches(selected)) selected = cameras.find(live) || cameras.find(matches) || selected;
    refresh();
  }
  function applyPlan({detail}) {
    drag = null;
    const changed = letter !== detail.letter;
    letter = detail.letter;
    get('plan').value = letter;
    get('fault').value = detail.failure;
    if (!savedPlans.has(letter)) {
      // A new plan shows every cone. Keep later filter choices with the
      // mounts so a student can revisit a tag-only or detector-only trial.
      savedPlans.set(letter, {
        filter:'both',
        cameras:detail.mounts.map((mount,i) => ({...mount,...stock(mount),number:i+1}))
      });
    }
    const plan = savedPlans.get(letter);
    cameras = plan.cameras;
    get('job').value = plan.filter;
    // Keep edits on a failed device so recovery restores the same view.
    for (const c of cameras) c.down = detail.mounts.find(m => m.id === c.id).down;
    const menu = get('pick');
    menu.replaceChildren(...cameras.map(c => new Option(device(c),c.id)));
    if (changed) selected = cameras[0];
    matchJob();
    byId('coverage-lab').hidden = false;
  }
  // Use the same plan and fault options in both exercises. Changes flow
  // through the original simulator once, including its no-device case.
  function setChoice(id, value) {
    byId(id).value = value;
    byId(id).dispatchEvent(new Event('change'));
  }
  for (const [mirror,id] of [['plan','layout'],['fault','fault']]) {
    get(mirror).replaceChildren(...Array.from(byId(id).options, option => option.cloneNode(true)));
    get(mirror).addEventListener('change', () => setChoice(id,get(mirror).value));
  }
  document.addEventListener('camera-plan', applyPlan);
  get('job').addEventListener('change', () => {
    savedPlans.get(letter).filter = job();
    matchJob();
  });
  get('pick').addEventListener('change', () => pick(cameras.find(c => c.id === get('pick').value)));
  for (const key of ['x','y','yaw','fov']) get(key).addEventListener('input', () => {
    selected[key] = Number(get(key).value);
    refresh();
  });
  get('reset-one').addEventListener('click', () => {
    Object.assign(selected,stock(selected));
    refresh();
  });
  get('reset').addEventListener('click', () => {
    savedPlans.delete(letter);
    selected = null;
    letter = null;
    setChoice('fault','none');
  });
  get('pin').addEventListener('click', () => {
    const edits = cameras.filter(c => Object.entries(stock(c)).some(([key,v]) => c[key] !== v));
    const setup = edits.map(c => 'Camera ' + c.number + ' is ' +
      (c.x ? side(c.x) : 'centered across') + ', ' + (c.y ? depth(c.y) : 'centered front to back') +
      ', facing ' + aim(c.yaw) + ', ' + c.fov + '° wide.');
    put('saved',summary + ' ' + get('front').textContent + ' ' +
      (setup.length ? setup.join(' ') : 'Starting positions and lenses.'));
    put('pin','Replace comparison');
  });

  // SVG coordinates stay accurate through scrolling, resizing and browser zoom.
  function point(event) {
    const svgPoint = new DOMPoint(event.clientX,event.clientY).matrixTransform(field.getScreenCTM().inverse());
    return [svgPoint.x / scale, -svgPoint.y / scale];
  }
  function onDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const [x,y] = point(event);
    if (drag.turn) {
      const dx = x - selected.x, dy = y - selected.y;
      if (Math.hypot(dx,dy) < 3) return;
      selected.yaw = Math.round(Math.atan2(-dx,dy) / rad);
    } else {
      selected.x = clamp(x - drag.dx,35);
      selected.y = clamp(y - drag.dy,35);
    }
    refresh();
  }
  // The browser may take over an SVG drag for scrolling even when the
  // handle has touch-action set. Reserve only one-finger drags starting
  // on a control. A swipe on blank floor still scrolls the lesson.
  field.addEventListener('touchstart', event => {
    if (event.touches.length === 1 && event.cancelable &&
        event.target.closest('[data-camera],#cv-turn')) event.preventDefault();
  }, {passive:false});
  field.addEventListener('pointerdown', event => {
    const marker = event.target.closest('[data-camera]');
    const turn = event.target.closest('#cv-turn');
    if ((!turn && !marker) || event.button !== 0 || drag) return;
    event.preventDefault();
    field.setPointerCapture(event.pointerId);
    const [x,y] = point(event);
    if (marker) pick(cameras[Number(marker.dataset.camera)-1]);
    drag = {id:event.pointerId, turn:!!turn, dx:x-selected.x, dy:y-selected.y};
  });
  field.addEventListener('pointermove',onDrag);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    field.addEventListener(type, event => {
      if (drag && event.pointerId === drag.id) drag = null;
    });
  }
})();
