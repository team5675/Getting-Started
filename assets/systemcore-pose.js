// A self-contained replay. No network, robot, stored settings or coverage plan is involved.
(() => {
  'use strict';
  const byId = id => document.getElementById('sc-' + id);
  const write = (id, value) => { byId(id).textContent = value; };

  // These are alternative pictures at cold start, not three votes in a row.
  const starts = {
    none: ['Waiting for MT1', 'The gyro can track a turn, but we still need a landmark. Java waits for a usable picture.'],
    one: ['Waiting for MT1', 'This one tag gives two plausible answers. Its ambiguity is 0.35, above our 0.20 limit. Skip it and try again.'],
    two: ['MT1 sets the pose', 'This fresh pair passes the checks. Java sets the dot and arrow together. Once the heading has reached the cameras, MT2 can help with position.']
  };
  const views = document.querySelectorAll('#sc-boot button');
  function showStart(view) {
    const seeded = view === 'two';
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    byId('ray-one').setAttribute('visibility', view === 'none' ? 'hidden' : 'visible');
    byId('ray-one').querySelector('path').setAttribute('stroke', seeded ? '#6eefce' : '#ffce72');
    byId('ray-two').setAttribute('visibility', seeded ? 'visible' : 'hidden');
    byId('pin').setAttribute('visibility', seeded ? 'visible' : 'hidden');
    byId('status').parentElement.classList.toggle('sc-ok', seeded);
    const pose = seeded ? 'X = 1 m   ·   Y = 2 m   ·   Heading = 0°' : 'X = ?   ·   Y = ?   ·   Heading = ?';
    write('status', starts[view][0]);
    write('seed-pose', pose);
    write('reason', starts[view][1]);
    write('map-desc', 'Stationary robot facing along the tape. ' + starts[view].join('. ') + ' ' + pose);
  }
  views.forEach(button => button.addEventListener('click', () => showStart(button.dataset.view)));
  showStart('none');
  byId('boot').hidden = false;

  const cameras = [
    {id:'a', at:3, measuredY:2.00, initial:'pair'},
    {id:'b', at:5, measuredY:2.01, initial:'trio'}
  ];
  const pictures = {
    off: {name:'Off'},
    far: {name:'1 tag at 4 m', tags:1, distance:4},
    single: {name:'1 tag at 2 m', tags:1, distance:2},
    pair: {name:'2 tags at 2 m', tags:2, distance:2},
    trio: {name:'3 tags at 2 m', tags:3, distance:2},
    old: {name:'Stale (700 ms)'}
  };
  for (const c of cameras) {
    for (const [key, p] of Object.entries(pictures)) byId(c.id).add(new Option(p.name, key));
  }

  // Match VisionSubsystem.xyStdDevMeters in 2027Practice for accepted LL frames.
  function sigma(p) {
    let metres = 0.50 + 0.15 * p.distance;
    if (p.tags >= 2) metres *= 0.5;
    if (p.tags >= 3) metres *= 0.8;
    return Math.max(0.1, Math.min(3, metres));
  }
  const cm = metres => Math.round(metres * 100);
  const sign = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
  function side(metres) {
    const error = cm(metres);
    return error === 0 ? 'on the line' : Math.abs(error) + ' cm ' + (error > 0 ? 'left' : 'right');
  }

  // True X starts at 1 m. Use sideways offsets from the tape (true Y = 2 m).
  // Each step is one real metre. Rotate the reported robot-relative motion
  // into the field, including the heading error, before adding it to the pose.
  function replay(distance, slip, degrees, bias) {
    const radians = degrees * Math.PI / 180;
    const dx = Math.cos(radians) - slip * Math.sin(radians);
    const dy = Math.sin(radians) + slip * Math.cos(radians);
    const path = [[0,0]];
    let x = 1, offset = 0;
    const updates = cameras.map(c => {
      const key = byId(c.id).value;
      return {...c, key, picture:pictures[key], used:false};
    });
    for (let d = 1; d <= distance; d++) {
      x += dx;
      offset += dy;
      path.push([d,offset]);
      const observation = updates.find(c => c.at === d);
      if (!observation || !observation.picture.tags) continue;

      // These synthetic fixes arrive immediately. Both coordinates get the
      // same illustrative WPILib gain. No claim about Phoenix's internal gain.
      const uncertainty = sigma(observation.picture);
      const gain = 0.20 / (0.20 + uncertainty);
      const reading = observation.measuredY - 2 + bias;
      const before = offset;
      x += gain * (1 + d - x);
      offset += gain * (reading - offset);
      Object.assign(observation, {used:true, before, reading, after:offset, gain, uncertainty});
      // Same horizontal location twice draws the jump in the estimate.
      // The physical robot has not jumped sideways.
      path.push([d,offset]);
    }
    return {x,offset,raw:distance*dy,fullDrift:6*dy,path,updates,distance};
  }

  function describeUpdate(c, distance) {
    const name = c.id.toUpperCase() + ' · ' + c.at + ' m · ';
    let state, reason;
    if (c.key === 'off') {
      state = 'Off';
      reason = 'No picture. Keep the motion estimate.';
    } else if (distance < c.at) {
      state = 'Ahead';
      reason = 'Move the distance slider to ' + c.at + ' m to see this picture.';
    } else if (c.key === 'old') {
      state = 'Skipped';
      reason = '700 ms is older than our 500 ms limit. No correction.';
    } else {
      state = 'σ = ' + cm(c.uncertainty) + ' cm';
      reason = 'Estimate ' + side(c.before) + '. Camera ' + side(c.reading) +
        '. Close ' + Math.round(100 * c.gain) + '% of the gap. Now ' + side(c.after) + '.';
    }
    write(c.id+'-status', name + state);
    write(c.id+'-math', reason);
  }

  // Lay out the SVG in screen-sized units so the marks remain readable on a phone.
  function draw(run) {
    const track = byId('track');
    const width = Math.max(210, track.clientWidth);
    const height = width < 360 ? 245 : 282;
    track.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const drawing = byId('drawing');
    drawing.replaceChildren();
    const node = (tag, attrs, value) => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key,val] of Object.entries(attrs)) n.setAttribute(key, val);
      if (value !== undefined) n.textContent = value;
      drawing.append(n);
      return n;
    };
    const ink = '#153c56', green = '#02736a', orange = '#ae4a0b';
    const label = (x,y,text,anchor='middle',weight=500) =>
      node('text',{x,y,'text-anchor':anchor,'font-size':width < 360 ? 12 : 14,'font-weight':weight,fill:ink},text);
    const line = (x1,y1,x2,y2,stroke,dash='',weight=1) =>
      node('line',{x1,y1,x2,y2,stroke,'stroke-width':weight,'stroke-dasharray':dash || 'none'});

    // Keep the vertical scale fixed as the student rewinds a run.
    const left = 42, right = width - 16, top = 43, bottom = height - 48;
    const x = d => left + (right-left)*d/6;
    // Leave room for the readings themselves, even with a shared 50 cm bias.
    const low = run.fullDrift < -0.14 ? -80 : -20;
    const high = run.fullDrift > 0.74 ? 140 : 80;
    const y = m => top + (high-m*100)*(bottom-top)/(high-low);
    label(10,19,'Sideways error (cm)','start',700);
    const spacing = high-low > 110 ? 40 : 20;
    for (let tick = Math.ceil(low/spacing)*spacing; tick <= high; tick += spacing) {
      line(left,y(tick/100),right,y(tick/100),tick ? '#d8e4ed' : '#435b74', tick ? '' : '2 3', tick ? 1 : 2);
      label(left-5,y(tick/100)+4,sign(tick),'end');
    }
    for (let d=0; d<=6; d++) label(x(d),bottom+18,d);
    label((left+right)/2,height-8,'Metres driven');
    for (const c of run.updates) {
      const marker = label(x(c.at),top-4,c.id.toUpperCase(),'middle',700);
      marker.setAttribute('fill',c.used ? green : '#596c7b');
      line(x(c.at),top,x(c.at),bottom,'#8ba3b7','3 5');
      if (c.used) {
        const u = x(c.at), v = y(c.reading);
        line(u,y(c.before),u,v,'#6446a2','3 3',2);
        node('path',{'data-picture':c.id,d:'M'+u+' '+(v-6)+'l6 6-6 6-6-6Z',fill:'#6446a2'});
      }
    }
    // A dashed centre inside the wider solid line shows where both agree.
    node('polyline',{id:'sc-fused',points:run.path.map(([d,v]) => x(d)+','+y(v)).join(' '),
      fill:'none',stroke:green,'stroke-width':4.5,'stroke-linejoin':'round'});
    line(left,y(0),x(run.distance),y(run.raw),orange,'7 5',2.7).id = 'sc-wheels';
    node('circle',{cx:x(run.distance),cy:y(run.raw),r:5,stroke:orange,'stroke-width':2.5,fill:'white'});
    for (const c of run.updates) {
      if (!c.used) continue;
      line(x(c.at),y(c.before),x(c.at),y(c.after),green,'',4);
      node('circle',{cx:x(c.at),cy:y(c.after),r:4,fill:'#fff',stroke:green,'stroke-width':2.5});
    }
    node('circle',{id:'sc-dot',cx:x(run.distance),cy:y(run.offset),r:4,fill:green});
  }

  let run;
  function render() {
    const distance = Number(byId('metres').value);
    const slip = Number(byId('slip').value);
    // A good seed comes first. Apply the simulated gyro error when motion starts.
    const yaw = Number(byId('yaw').value);
    run = replay(distance, slip/100, yaw, byId('bias').checked ? 0.50 : 0);
    write('dist', distance + ' m');
    write('slip-val', slip + ' cm/m');
    write('yaw-val', sign(yaw) + '°');
    const pose = 'X ' + run.x.toFixed(2) + ' m · Y ' + (run.offset+2).toFixed(2) + ' m · ' + sign(distance ? yaw : 0) + '°';
    const result = 'Wheels + gyro put the dot ' + side(run.raw) + '. The pose estimate is ' + side(run.offset) + '.';
    write('pose',pose);
    write('result',result);
    for (const c of run.updates) describeUpdate(c,distance);
    write('graph-desc','At ' + distance + ' m. ' + pose + '. ' + result + ' ' +
      run.updates.map(c => byId(c.id+'-status').textContent + '. ' + byId(c.id+'-math').textContent).join(' '));
    draw(run);
  }

  function reset() {
    for (const c of cameras) byId(c.id).value = c.initial;
    for (const id of ['metres','slip','yaw']) byId(id).value = byId(id).defaultValue;
    byId('bias').checked = false;
    render();
  }
  byId('live').addEventListener('input',render);
  byId('off').addEventListener('click',() => {
    for (const c of cameras) byId(c.id).value = 'off';
    render();
  });
  byId('reset').addEventListener('click',reset);
  byId('live').hidden = false;
  reset();
  // Width can change without a page reload, especially when rotating a phone.
  let lastWidth = byId('track').clientWidth;
  new ResizeObserver(() => {
    const w = byId('track').clientWidth;
    if (w !== lastWidth && w > 0) {
      lastWidth = w;
      draw(run);
    }
  }).observe(byId('track'));
})();
