// One field and one selected sample throughout the lesson. The historical
// data is shared with the camera guide and the Log Replay moment picker.
(() => {
  'use strict';
  const {frames, tags, names, target} = mibatE11;
  const $ = id => document.getElementById(id);
  const put = (id, value) => { $(id).textContent = value; };
  const fixed = (n, digits = 2) =>
    (Math.abs(n) < 0.5 * 10 ** -digits ? 0 : n).toFixed(digits).replace('-', '−');
  const deg = n => fixed(n,1) + '°';
  const clock = f => fixed(f.t,3) + ' s';
  const pair = f => '(' + fixed(f[0]) + ', ' + fixed(f[1]) + ')';
  function sightings(frame) {
    return frame.tags.map((list, i) => list.length ? names[i]+' #'+list.join(', #') : '')
      .filter(Boolean).join(' · ') || (frame === frames[0] ? 'No reading yet' : 'No tags reported');
  }
  // Each stop asks students to predict something they can check on this page.
  const stops = [
    ['Why is our dot in the corner?',
     'Imagine the robot is lined up near the white outline, where we plan to begin autonomous driving. Its first saved estimate is near zero. Pose means position plus the direction the robot faces.',
     'Read X to the right, Y up and the arrow for heading. Facing right is 0°. Turning left adds degrees.',
     'Did we start in the corner? What could help us find out?',
     'The map shows the code’s best estimate. Check a measured starting mark on the carpet. A picture of a known landmark could give us a starting pose.'],
    ['One tag. Two possible answers.',
     'An AprilTag is a numbered square with a known place on the field. A camera uses its corners to estimate distance and direction. We also need to know where the lens sits on the robot.',
     'Climber sees #32. MegaTag1 (MT1) estimates position and heading from the picture. Its ambiguity score is 0.79. A high score means another answer also looks plausible.',
     'Our practice code allows at most 0.20 for one tag. Would you use this picture to set the starting pose?',
     'Wait for a clearer view. Setting a starting pose is called seeding. This is a check from our practice code. The recording cannot tell us exactly which 2026 picture was accepted.'],
    ['Did we drive across the field?',
     'The dot jumped to (2.14, 3.32). Wheel travel stayed near zero. The same camera still reports #32.',
     'A field estimate can move as the code learns where the robot is. The robot does not have to drive that distance.',
     'Would a picture with several landmarks give us another way to check?',
     'Yes. Several known corners and distances can narrow down the possible poses. A bad camera mount measurement can still shift all of them.'],
    ['Four tags in one picture',
     'Climber still sees #32. A second camera, named Hailo, reports four hub tags in one picture. Each blue square marks a reported landmark.',
     'Hailo’s MT1 result is (3.48, 5.70) m, heading −44.0°. Compare that with the three recorded numbers under the map.',
     'How many separate estimates came from that Hailo picture? Is this a plausible seed?',
     'One. The four tags narrow down the possible answers. It is close to the map estimate, but we still check the camera setup and our actual starting mark.'],
    ['Auto begins. Who moves the dot?',
     'During autonomous driving, the robot follows its code. Wheel sensors report distance. A gyro measures turns. Combining those changes to track motion is called odometry.',
     'In our SystemCore example, Java starts with a trusted heading and sends it to the cameras. MegaTag2 (MT2) uses it to estimate position. Java checks each reading before blending it in.',
     'What happens to our dot if every tag disappears?',
     'The wheels and gyro keep it moving. A small heading error or wheel slip can slowly push the estimate off course.'],
    ['Driving without a sighting',
     'No camera reports a tag at this stop. The amber cross uses wheels and gyro alone, shifted to start beside the purple estimate when auto began.',
     'The two estimates were given the same starting point so we can compare their movement. Nearby markers may overlap.',
     'Does the distance between two estimates tell you exactly how far the real robot drifted?',
     'No. We need an independent measurement. A missing sighting in this sample also tells us nothing about the pictures between our sampled times.'],
    ['A tag comes back',
     'The climber camera reports #22. Its MT2 position is (7.36, 6.76) m. The purple estimate uses more than this one report.',
     'Combining sensor estimates is called fusion. Java can reject a stale picture or give a distant tag less influence. Two cameras with the same bad heading can agree and still be wrong.',
     'If we accept this reading, which way would it pull X?',
     'Toward the left. The camera’s X is smaller than the current X. Next we skip ahead to a different part of the drive.'],
    ['How far should the dot move?',
     'Shooter sees #24. Its camera estimate puts X near 3.48 m. The recorded robot estimate is near 3.39 m. The difference is about 9 cm.',
     'Try moving partway across that gap. The slider changes a teaching calculation only. The purple robot and logged numbers stay fixed.',
     'Try 0% and 100%. What does giving the camera reading less trust do?',
     'Less trust gives a smaller change. One third of 9 cm is 3 cm, so X would be about 3.42 m. The real estimator uses timestamps and uncertainty, and can accept many readings.'],
    ['A shift without much wheel travel',
     'In 1.50 s the recorded X moved about 9 cm toward the earlier camera reading. Wheel odometry changed by less than 2 mm between those samples.',
     'That looks like a correction. A sequence of camera readings may have helped. The log does not identify one frame responsible for the shift.',
     'How could changing the mount affect our next chance to correct?',
     'A camera facing a different direction can lose one landmark and gain another. Now jump to driver control and try one proposed mount.'],
    ['Can this mount see #23?',
     'The white arrow is robot forward. The dashed line is an imaginary camera aimed 130° left of that arrow. Its 82° wide view reaches 41° to each side. The diamond marks #23.',
     'Keep the default mount for your first try. Predict whether the turn will put #23 inside the fan. Then choose Moment 11 to check.',
     'Which can you change here, the camera direction or the recorded heading?',
     'Only the model camera changes. The match pose and the real camera reports stay fixed. Switch to the next moment with the same mount.'],
    ['A left turn opens a view',
     'In 0.68 s the robot turned about 31° left and also moved. Shooter now reports #23. Compare the model before and after this turn.',
     'Try Rear. The recorded shooter setting was close to that (−177°). Our fan only tests horizontal angles. Height, obstructions, tag facing and image quality can still prevent a report.',
     'Does putting #23 inside the fan prove our code corrected its pose?',
     'No. The lens might see it, the camera might report it, and Java might accept the estimate. These are three different checks. Use the two recorded rows to defend your answer.']
  ];
  const chapters = ['pose','tags','fusion','placement','review'];
  const first = [1,2,5,10,8];
  const labels = ['Pose','AprilTags','Corrections','Placement','Log review'];
  const chapterOf = n => n < 2 ? 0 : n < 5 ? 1 : n < 10 ? 2 : 3;
  const pairs = [1,3,4,6,8,10];
  let moment = 1, chapter = 0;
  const rad = Math.PI/180;
  // SVG grows down the page. On the field, positive Y and a positive
  // (counterclockwise) turn point the other way.
  const x = m => 54 + 44*m, y = m => 367 - 44*m;
  const translate = p => 'translate('+x(p[0])+' '+y(p[1])+')';
  function mark(id, attrs) {
    for (const [key,value] of Object.entries(attrs)) $(id).setAttribute(key,value);
  }
  function shape(type, attrs, label) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', type);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    if (label) el.textContent=label;
    $('landmarks').append(el);
  }
  // Transform a proposed camera offset from robot coordinates to field
  // coordinates. Bearings wrap at ±180°. Compare against half the lens width.
  function view(f) {
    const [px,py,h] = f.pose, offset = Number($('spot').value);
    const cx = px + offset*Math.cos(h*rad), cy = py + offset*Math.sin(h*rad);
    const direction = h + Number($('yaw').value);
    const bearing = Math.atan2(tags[23][1]-cy,tags[23][0]-cx)/rad;
    const off = Math.abs((bearing-direction+540)%360-180);
    return {cx,cy,direction,off,inside:off<=41};
  }
  function aim() {
    const f=frames[moment-1], camera=view(f);
    const point = angle => x(camera.cx+12*Math.cos(angle*rad))+' '+y(camera.cy+12*Math.sin(angle*rad));
    const start='M'+x(camera.cx)+' '+y(camera.cy);
    mark('fan',{d:start+' L'+point(camera.direction-41)+' L'+point(camera.direction+41)+' Z'});
    mark('axis',{d:start+' L'+point(camera.direction)});
    mark('lens',{cx:x(camera.cx),cy:y(camera.cy)});
    const yaw=Number($('yaw').value);
    put('aim',Math.abs(yaw)+'° '+(yaw===0?'forward':Math.abs(yaw)===180?'rear':yaw>0?'left':'right'));
    const verdict = snapshot => view(snapshot).inside?'in':'out';
    const result = moment===10 ? 'Before the turn · '+verdict(f) :
      'Before · '+verdict(frames[9])+' / After · '+verdict(frames[10]);
    put('prediction',result+'. Now '+deg(camera.off)+' from center. Limit 41°.');
  }
  function draw(f) {
    const [px,py,h]=f.pose;
    const placement=chapter===3;
    mark('robot',{transform:translate(f.pose)+' rotate('+(-h)+')'});
    mark('start-mark',{transform:translate(target)+' rotate('+(-target[2])+')',visibility:moment<=5?'visible':'hidden'});
    mark('start-note',{visibility:moment<=3?'visible':'hidden'});
    mark('measure',{d:moment<=3?'M54 367H'+x(px)+'V'+y(py):''});
    for(const id of ['fan','axis','lens'])mark(id,{visibility:placement?'visible':'hidden'});
    if(placement)aim();
    const wheel=f.wheels && f.wheels.map((value,i)=>frames[4].pose[i]+value-frames[4].wheels[i]);
    mark('wheel',{visibility:wheel && moment>5?'visible':'hidden',transform:wheel?translate(wheel):''});
    const hits=new Set(f.tags.flat());
    $('landmarks').replaceChildren();
    if(placement)hits.add(23);
    for(const id of hits){
      const tx=x(tags[id][0]),ty=y(tags[id][1]);
      if(!placement)shape('line',{x1:x(px),y1:y(py),x2:tx,y2:ty,stroke:'#8edcff','stroke-dasharray':'4 5','stroke-width':2});
      shape('rect',{x:tx-5,y:ty-5,width:10,height:10,fill:placement?'#ffdb8f':'#74d6ff',stroke:'#061e31',transform:placement?'rotate(45 '+tx+' '+ty+')':''});
      // The four closely spaced hub IDs are listed beneath the map.
      if(hits.size<=2||id===32)shape('text',{x:tx+13,y:ty+6,fill:'#fff','font-size':18,'font-weight':700,stroke:'#11293e','stroke-width':4,'paint-order':'stroke'},'#'+id);
    }
    put('extra-key',placement?'Model lens · #23':moment<=5?'Auto target':wheel?'Wheels + gyro':'Reported tags');
    $('extra-key').className=placement?'demo':moment<=5?'plan':wheel?'wheel':'tags';
    put('description','Estimate '+pair(f.pose)+' metres, heading '+deg(h)+'. '+sightings(f)+'.');
  }
  function blend() {
    const f=frames[7], gain=Number($('gain').value);
    const estimate=f.pose[0]+(f.mt2[0]-f.pose[0])*gain/100;
    put('weight',gain+'%');
    put('blended','Example X = '+fixed(estimate)+' m. Recorded X stays '+fixed(f.pose[0])+' m.');
  }
  const tasks={
    1:['Is a sighting the same as a seed?', 'Climber sees #32 in the second row. The estimated X and Y are still near zero.'],
    3:['Which picture includes more landmarks?', 'At 50 s the Hailo camera reports four tags. The dot moved, but we cannot tell which pictures the code used.'],
    4:['What stayed almost the same before auto?', 'Position and heading differ only slightly in the two samples. Many seconds passed between them. We cannot assume the robot stayed still the entire time.'],
    6:['Which camera picked up a tag?', 'Climber reports #22 at the second stop. A report creates a chance for a correction.'],
    8:['Did X change because the robot drove 9 cm?', 'X rose by about 9 cm. The wheel estimate moved less than 2 mm. That suggests a correction. We need an independent measurement to know the true motion.'],
    10:['What changed when the robot turned?', 'The heading increased by 31° and Shooter reported #23. A sighting alone cannot prove that Java accepted an update.']
  };
  function compare() {
    const a=Number($('compare').value), r=frames[a-1], s=frames[a];
    const delta=s.pose[0]-r.pose[0];
    put('difference','Over '+fixed(s.t-r.t)+' s, X changed by '+fixed(delta*100,1)+' cm and heading by '+deg(s.pose[2]-r.pose[2])+'.');
    for(const [id,n] of [['earlier',a],['later',a+1]]){
      put(id,'Moment '+n);
      $(id).setAttribute('aria-pressed',moment===n);
      $(id).onclick=()=>go(n,true);
    }
    const table=$('rows');
    table.replaceChildren();
    for (const n of [a,a+1]){
      const f=frames[n-1],row=document.createElement('button');
      row.type='button';
      row.setAttribute('aria-pressed',n===moment);
      for(const text of [clock(f),'X '+fixed(f.pose[0])+' m','Y '+fixed(f.pose[1])+' m',deg(f.pose[2]),sightings(f)]){
        const cell=document.createElement('span');cell.textContent=text;row.append(cell);
      }
      row.onclick=()=>{go(n,true);$('question').focus({preventScroll:true});$('lab').scrollIntoView();};
      table.append(row);
    }
    const wheelNote=a===8?' The wheel estimate moved '+fixed(1000*Math.hypot(...r.wheels.map((v,i)=>v-s.wheels[i])),1)+' mm between the samples.':'';
    return ['What does the log prove?',
      'A log is a timeline of saved readings. Switch between two rows on the same map. Compare the clock, heading and camera reports.'+wheelNote,
      'Look below the map for both rows. State what changed before trying to explain why.',
      ...tasks[a]];
  }
  function hideViewer(){
    $('frame').replaceChildren();
    $('viewer').hidden=true;
    $('launch').setAttribute('aria-expanded','false');
  }
  function go(n,review=false,move=false,arriving=false){
    moment=n;
    chapter=review?4:chapterOf(n);
    // Keep a shareable place without adding every slider tick to Back.
    // Local file previews can restrict changes to the URL.
    if(!arriving && (location.protocol==='https:' || location.protocol==='http:')){
      history.replaceState(null,'','?moment='+n+'#'+chapters[chapter]);
    }
    if(review){
      const a=Number($('compare').value);
      if(n!==a && n!==a+1)$('compare').value=pairs.find(k=>n===k||n===k+1);
    }
    const f=frames[n-1];
    for (const [i,name] of chapters.entries())$(name).setAttribute('aria-pressed',i===chapter);
    put('phase',n<=4?'Disabled':n<=9?'Autonomous':'Driver control');
    put('time',clock(f));
    put('x',fixed(f.pose[0])+' m');put('y',fixed(f.pose[1])+' m');put('angle',deg(f.pose[2]));
    put('position',n+' / 11');
    put('elapsed',n===1?'First reading':'+'+fixed(f.t-frames[n-2].t)+' s from '+(n-1));
    put('seen',sightings(f));
    $('moment').value=n;
    $('moment').setAttribute('aria-valuetext','Moment '+n+' of 11 at '+clock(f));
    $('trust').hidden=review||n!==8;
    $('mount').hidden=chapter!==3;
    $('evidence').hidden=$('pairs').hidden=!review;
    $('answer').open=false;
    put('topic',labels[chapter]+' · '+(review?'Compare the evidence':'Moment '+n));
    const copy=review?compare():stops[n-1];
    ['question','explain','readout','prompt','reason'].forEach((key,i)=>put(key,copy[i]));
    $('previous').disabled=!review&&n===1;
    put('previous',review?'← Explore this moment':'← Back');
    put('advance',review?'Start again':n===11?'Review the log →':'Moment '+(n+1)+' →');
    hideViewer();
    // Only load the large viewer when requested. Model settings never change
    // which recorded pose it opens. Closing it pauses any independent replay.
    $('separate').href='log-replay.html?run=E11&moment='+n;
    put('launch','Open moment '+n+' here in Log Replay');
    draw(f);
    if(move){
      $('question').focus({preventScroll:true});
      $('lab').scrollIntoView({block:'start'});
    }
  }
  function reset(){
    $('yaw').value=130;$('spot').value='0';$('gain').value=33;blend();
    $('compare').value='8';go(1,false,true);
  }
  function select(i){
    if(i===4){
      $('compare').value=moment===4?'3':moment===5?'4':pairs.find(a=>moment===a||moment===a+1);
      go(moment,true);
    }else go(first[i]);
  }
  chapters.forEach((id,i)=>$(id).onclick=()=>select(i));
  $('previous').onclick=()=>go(chapter===4?moment:moment-1,false,true);
  $('advance').onclick=()=>chapter===4?reset():go(Math.min(11,moment+1),moment===11,true);
  $('moment').oninput=()=>go(Number($('moment').value),chapter===4);
  $('gain').oninput=blend;
  $('spot').onchange=aim;$('yaw').oninput=aim;
  $('forward').onclick=()=>{$('yaw').value=0;aim();};
  $('rear').onclick=()=>{$('yaw').value=180;aim();};
  $('restore').onclick=()=>{$('yaw').value=130;$('spot').value='0';aim();};
  $('compare').onchange=()=>go(Number($('compare').value),true);
  // Load the original activities on demand. Keep the same frames between
  // visits so testing a new plan never discards a mount or resets a slider.
  const tools={
    planner:['camera-choices.html?activity=planner#coverage','Camera placement · 7 plans'],
    sliders:['pose-lab.html?activity=sliders#goal','Pose lab']
  };
  const workshop=$('workshop');
  window.addEventListener('message',event=>{
    if(!workshop.open || event.data!=='close-vision-tool')return;
    const active=workshop.querySelector('iframe:not([hidden])');
    if(active && event.source===active.contentWindow)workshop.close();
  });
  for(const button of $('tools').querySelectorAll('button')){
    button.onclick=()=>{
      const key=button.dataset.tool;
      const [url,title]=tools[key];
      let frame=$(key);
      if(!frame){
        frame=document.createElement('iframe');
        frame.id=key;
        frame.title=title;
        frame.src=url;
        workshop.append(frame);
      }
      for(const other of workshop.querySelectorAll('iframe'))other.hidden=other!==frame;
      put('tool-title',title);
      workshop.showModal();
    };
  }
  $('launch').onclick=()=>{
    if(!$('viewer').hidden){hideViewer();put('launch','Open moment '+moment+' here in Log Replay');return;}
    const iframe=document.createElement('iframe');
    iframe.title='Log Replay v15.1 · Recorded E11 moment '+moment;
    iframe.src=$('separate').href;
    $('frame').replaceChildren(iframe);
    $('viewer').hidden=false;
    put('opened','Replay opened at '+clock(frames[moment-1]));
    $('launch').setAttribute('aria-expanded','true');
    put('launch','Close Log Replay');
    $('close-log').focus({preventScroll:true});$('viewer').scrollIntoView();
  };
  $('close-log').onclick=()=>{
    hideViewer();put('launch','Open moment '+moment+' here in Log Replay');
    $('launch').focus({preventScroll:true});$('lab').scrollIntoView();
  };
  function enter(){
    const idx=chapters.indexOf(location.hash.slice(1));
    const stop=Number(new URLSearchParams(location.search).get('moment'));
    const requested=Number.isInteger(stop)&&stop>=1&&stop<=11 && (idx<0||idx===4||idx===chapterOf(stop));
    const n=requested?stop:first[idx]||1;
    $('compare').value=n===5?'4':pairs.find(a=>n===a||n===a+1);
    go(n,idx===4,false,true);
  }
  blend();
  $('lab').hidden=false;
  enter();
  window.addEventListener('hashchange',enter);
})();
