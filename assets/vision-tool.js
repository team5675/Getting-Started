// Keep the original controls and teaching notes when the one-page lab
// opens an activity. Normal course visits keep the entire lesson.
(() => {
  if (window.self === window.top) return;
  const key = new URLSearchParams(location.search).get('activity');
  const focus = key === 'planner' && document.getElementById('coverage');
  const sliders = key === 'sliders' && document.getElementById('a-svg');
  if (!focus && !sliders) return;
  // A key pressed inside the activity does not bubble up to the outer
  // dialog. Send only a close request, including for local file previews.
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !event.defaultPrevented){
      window.parent.postMessage('close-vision-tool',location.protocol==='file:'?'*':location.origin);
    }
  });
  // Leave the rest of the page in the DOM. The placement controls share
  // settings and simulated failures with the camera guide.
  const hide = selector => {
    document.querySelectorAll(selector).forEach(el => el.style.display = 'none');
  };
  hide('.site-nav,.skip-link,.section-index,.reading-progress,.page-footer');
  if (focus) {
    hide('main > :not(#coverage), #coverage > p:has(a[href^="vision-lab"])');
  } else {
    hide('main > header, main > .lesson-trail');
  }
})();
