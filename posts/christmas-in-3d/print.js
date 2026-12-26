// The captions follow the video; it only plays while it's on screen.
for (const box of document.querySelectorAll('.film')) {
  const video = box.querySelector('video'), button = box.querySelector('button'), steps = [...box.querySelectorAll('.step')];
  const from = steps.map(s => +s.dataset.from);
  let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false;
  // before it has played, the caption is the one that goes with the poster
  const first = steps.findIndex(s => s.classList.contains('on'));
  const caption = () => {
    const now = video.currentTime || !video.paused ? from.filter(t => video.currentTime >= t).length - 1 : first;
    steps.forEach((s, i) => s.classList.toggle('on', i === now));
  };
  const run = () => {
    if (seen && !stopped) video.play().catch(() => { stopped = true; run(); });
    else video.pause();
    button.textContent = stopped ? 'Play' : 'Pause';
  };
  button.addEventListener('click', () => { stopped = !stopped; run(); });
  for (const event of ['timeupdate', 'play', 'seeked']) video.addEventListener(event, caption);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.45 }).observe(box);
  caption();
}
