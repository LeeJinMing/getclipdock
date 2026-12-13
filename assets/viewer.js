(() => {
  const viewer = document.querySelector('#viewer');
  if (!viewer?.showModal) return;
  const zooms = [...document.querySelectorAll('a.zoom')];
  const image = new Image();
  image.id = 'viewer-image';
  const prev = viewer.querySelector('[data-prev]');
  const next = viewer.querySelector('[data-next]');
  const stage = viewer.querySelector('#viewer-stage');
  const scale = viewer.querySelector('[data-scale]');
  let list, index, origin, drag;
  image.draggable = false;

  function setActual(actual, x = .5, y = .5) {
    stage.classList.toggle('actual', actual);
    scale.firstElementChild.hidden = actual;
    scale.lastElementChild.hidden = !actual;
    const title = actual ? scale.dataset.fit : scale.dataset.enlarge;
    scale.setAttribute('aria-label', title);
    scale.title = title;
    stage.scrollLeft = actual ? x * image.naturalWidth - stage.clientWidth / 2 : 0;
    stage.scrollTop = actual ? y * image.naturalHeight - stage.clientHeight / 2 : 0;
  }
  const isActual = () => stage.classList.contains('actual');
  scale.addEventListener('click', () => {
    setActual(!isActual());
    if (isActual()) stage.focus({preventScroll:true});
  });

  // Phone users pan the native scroll container. Keep arrow keys available for
  // moving through an enlarged image and provide the same gesture with a mouse.
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button === 0 && isActual() && e.target === image)
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:stage.scrollLeft, top:stage.scrollTop};
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId || e.buttons !== 1) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    drag.moved = true;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('panning');
    stage.scrollLeft = drag.left - dx;
    stage.scrollTop = drag.top - dy;
  });
  const clearDrag = () => { stage.classList.remove('panning'); drag = null; };
  stage.addEventListener('pointerup', clearDrag);
  stage.addEventListener('pointercancel', clearDrag);
  stage.addEventListener('lostpointercapture', clearDrag);
  image.addEventListener('click', e => {
    if (!image.naturalWidth) return;
    const b = image.getBoundingClientRect();
    setActual(!isActual(), (e.clientX - b.x) / b.width, (e.clientY - b.y) / b.height);
  });

  function show(n) {
    index = Math.min(Math.max(n, 0), list.length - 1);
    const link = list[index];
    clearDrag();
    setActual(false);
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    if (!image.isConnected) stage.append(image);
    viewer.querySelector('h2').textContent = link.dataset.title;
    viewer.querySelector('p').textContent = [
      list.length > 1 ? (index + 1) + ' / ' + list.length : '',
      link.dataset.note
    ].filter(Boolean).join(' · ');
    prev.hidden = next.hidden = list.length === 1;
    prev.disabled = index === 0;
    next.disabled = index === list.length - 1;
    if (document.activeElement === prev && prev.disabled) next.focus();
    if (document.activeElement === next && next.disabled) prev.focus();
  }

  for (const link of zooms) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (e) => {
      if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      origin = link;
      list = zooms.filter(a => a.dataset.group === origin.dataset.group);
      show(list.indexOf(origin));
      viewer.showModal();
      viewer.querySelector('[data-close]').focus({preventScroll:true});
    });
  }
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  viewer.addEventListener('keydown', (event) => {
    if (isActual() && event.target === stage) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const b = viewer.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom)
      viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    clearDrag();
    image.remove();
    image.removeAttribute('src');
    origin?.focus({preventScroll:true});
  });
})();
