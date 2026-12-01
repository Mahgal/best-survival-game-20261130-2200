// Keyboard and mouse, gathered into one small object the loop polls.
// Presses are queued once and consumed, so a held key never repeats an
// action the player meant once.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 640,
    mouseY: 360,
    clicked: false,
    clickX: 0,
    clickY: 0,
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', () => {
    input.clicked = true;
    input.clickX = input.mouseX;
    input.clickY = input.mouseY;
  });

  input.axis = function axis() {
    let x = 0;
    let y = 0;
    if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
    if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  };

  input.consume = function consume() {
    const pressed = new Set(input.pressed);
    const clicked = input.clicked;
    input.pressed.clear();
    input.clicked = false;
    return { pressed, clicked };
  };

  return input;
}
