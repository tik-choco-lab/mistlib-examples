const board = document.getElementById('board-preview');
const piece = board.firstElementChild;
const steps = {
  ArrowLeft: [-0.2, 0],
  ArrowRight: [0.2, 0],
  ArrowUp: [0, -0.2],
  ArrowDown: [0, 0.2],
};

let x = 0.5;
let y = 0.5;

function move(nextX, nextY) {
  x = Math.max(0.1, Math.min(0.9, nextX));
  y = Math.max(0.1, Math.min(0.9, nextY));
  piece.style.left = `${x * 100}%`;
  piece.style.top = `${y * 100}%`;
}

board.addEventListener('click', event => {
  const bounds = board.getBoundingClientRect();
  move((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
});

board.addEventListener('keydown', event => {
  const step = steps[event.key];
  if (!step) return;
  event.preventDefault();
  move(x + step[0], y + step[1]);
});
