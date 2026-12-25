// Illustrations that run on this page only. Nothing here talks to the house.
function demo(id, render) {
  const box = document.getElementById(id);
  const slider = box.querySelector('input');
  const update = () => {
    const [label, verdict] = render(Number(slider.value), box);
    box.querySelector('output').textContent = label;
    slider.setAttribute('aria-valuetext', label);
    box.querySelector('.verdict').textContent = verdict;
  };
  slider.addEventListener('input', update);
  update();
}

// The frame the living-room AC gets, as built by native_backend/mitsubishi_ir.py.
const frame = [0x23, 0xcb, 0x26, 0x01, 0x00, 0x20, 0x18, 0x07, 0x36, 0x4b, 0, 0, 0, 0, 0, 0, 0];
const hex = n => n.toString(16).padStart(2, '0').toUpperCase();
demo('ac-frame', (degrees, box) => {
  const bytes = frame.slice();
  bytes[7] = degrees - 16;
  const sum = bytes.reduce((a, b) => a + b, 0) % 256;
  box.querySelectorAll('.bytes span').forEach((cell, i) => { cell.textContent = hex(i < 17 ? bytes[i] : sum); });
  return [degrees + '°', `${degrees} − 16 = ${degrees - 16}, so byte 8 is ${hex(degrees - 16)}. The check at the end is ${hex(sum)}.`];
});

demo('pi-demo', (minutes, box) => {
  const now = 1.2 * 0.3;
  const memory = 0.08 * 0.3 * minutes / 5;
  const score = now + memory;
  box.querySelector('.memory').textContent = memory.toFixed(3);
  box.querySelector('.score i + i').style.width = memory / 0.6 * 100 + '%';
  return [minutes + ' min', score.toFixed(3) + (score >= 0.5 ? ', so ask for 25°' : ', so stay at 26°')];
});

// comfort_score(26.2, humidity, 32) from native_backend/fan_assist.py, in steps of 5%.
const comfort = [0.316, 0.357, 0.398, 0.439, 0.480, 0.521, 0.562, 0.603, 0.644];
demo('fan-demo', (humidity, box) => {
  const score = comfort[(humidity - 45) / 5];
  const stage = [0.2, 0.4, 0.6].filter(start => score >= start).length;
  const cells = box.querySelectorAll('.stages span');
  cells.forEach((cell, i) => cell.classList.toggle('on', i === stage));
  return [humidity + '%', `Comfort score +${score.toFixed(3)}, so ${cells[stage].textContent.toLowerCase()}`];
});
