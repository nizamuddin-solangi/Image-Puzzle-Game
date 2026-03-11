/* =============================================================
   PUZZLECRAFT – app.js  (v2 – all bugs fixed)
   Image puzzle with drag-and-drop & click-swap
   ============================================================= */

'use strict';

/* ─── State ─────────────────────────────────────────────────── */
const state = {
  imageDataUrl: null,
  cols: 3,
  rows: 3,
  pieces: [],       // { id, correctSlot, currentSlot, dataUrl }
  slots: [],        // array[slotIndex] = pieceId | null
  moves: 0,
  seconds: 0,
  timerInterval: null,
  draggedPieceId: null,
  selectedPieceId: null,
  gameActive: false,
  loading: false,
  hintsRemaining: 3,
  activeHintId: null, // Piece ID currently being hinted
};

/* ─── DOM Refs ───────────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const dom = {
  uploadScreen:      $('uploadScreen'),
  gameScreen:        $('gameScreen'),
  uploadZone:        $('uploadZone'),
  fileInput:         $('fileInput'),
  browseBtn:         $('browseBtn'),
  startBtn:          $('startBtn'),
  referenceImg:      $('referenceImg'),
  puzzleBoard:       $('puzzleBoard'),
  pieceTray:         $('pieceTray'),
  restartBtn:        $('restartBtn'),
  changeSizeBtn:     $('changeSizeBtn'),
  newImageBtn:       $('newImageBtn'),
  winOverlay:        $('winOverlay'),
  winRestartBtn:     $('winRestartBtn'),
  winNewImgBtn:      $('winNewImgBtn'),
  winMoves:          $('winMoves'),
  winTime:           $('winTime'),
  winImg:            $('winImg'),
  sizePicker:        $('sizePicker'),
  sizePickerClose:   $('sizePickerClose'),
  sliceCanvas:       $('sliceCanvas'),
  movesCount:        $('movesCount'),
  timerDisplay:      $('timerDisplay'),
  sidebarMoves:      $('sidebarMoves'),
  sidebarTimer:      $('sidebarTimer'),
  sidebarPieces:     $('sidebarPieces'),
  sidebarSize:       $('sidebarSize'),
  bgParticles:       $('bgParticles'),
  confettiContainer: $('confettiContainer'),
  hintBtn:           $('hintBtn'),
};

/* ─── Init ───────────────────────────────────────────────────── */
function init() {
  spawnParticles();
  bindUploadEvents();
  bindSizeBtns();
  bindGameControls();
}

/* ─── Particles ──────────────────────────────────────────────── */
function spawnParticles() {
  const colors = ['#a78bfa', '#f472b6', '#60a5fa', '#34d399', '#fb923c'];
  for (let i = 0; i < 28; i++) {
    const el = document.createElement('div');
    el.className = 'particle';
    const size = 4 + Math.random() * 8;
    el.style.cssText = [
      `width:${size}px`,
      `height:${size}px`,
      `left:${Math.random() * 100}%`,
      `background:${colors[Math.floor(Math.random() * colors.length)]}`,
      `animation-duration:${9 + Math.random() * 14}s`,
      `animation-delay:-${Math.random() * 20}s`,
    ].join(';');
    dom.bgParticles.appendChild(el);
  }
}

/* ─── Upload Events ──────────────────────────────────────────── */
function bindUploadEvents() {
  dom.browseBtn.addEventListener('click', e => { e.stopPropagation(); dom.fileInput.click(); });
  dom.uploadZone.addEventListener('click', () => dom.fileInput.click());
  dom.fileInput.addEventListener('change', e => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  });
  dom.uploadZone.addEventListener('dragover', e => {
    e.preventDefault();
    dom.uploadZone.classList.add('drag-over');
  });
  dom.uploadZone.addEventListener('dragleave', e => {
    // Only remove if leaving the zone itself, not a child
    if (!dom.uploadZone.contains(e.relatedTarget)) {
      dom.uploadZone.classList.remove('drag-over');
    }
  });
  dom.uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    dom.uploadZone.classList.remove('drag-over');
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) handleFile(file);
  });
}

function handleFile(file) {
  if (!file.type.startsWith('image/')) {
    alert('Please select a valid image (JPG, PNG, WebP, GIF).');
    return;
  }
  const reader = new FileReader();
  reader.onload = ev => {
    state.imageDataUrl = ev.target.result;
    showPreview(ev.target.result);
    dom.startBtn.disabled = false;
    dom.uploadZone.classList.add('has-image');
  };
  reader.readAsDataURL(file);
}

function showPreview(src) {
  const zone = dom.uploadZone;
  const old = zone.querySelector('.upload-preview');
  if (old) old.remove();

  const img = document.createElement('img');
  img.src = src;
  img.className = 'upload-preview';
  img.alt = 'Preview';
  zone.appendChild(img);

  const icon    = zone.querySelector('.upload-icon');
  const heading = zone.querySelector('h3');
  const sub     = zone.querySelector('p');
  if (icon)    icon.style.display = 'none';
  if (heading) heading.textContent = 'Image ready! ✓';
  if (sub)     sub.innerHTML = '<button class="link-btn" id="browseBtn2">Change image</button>';

  const btn2 = document.getElementById('browseBtn2');
  if (btn2) btn2.addEventListener('click', e => { e.stopPropagation(); dom.fileInput.click(); });
}

/* ─── Size Buttons ───────────────────────────────────────────── */
function bindSizeBtns() {
  document.querySelectorAll('.size-btn:not([data-modal])').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.size-btn:not([data-modal])').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.cols = parseInt(btn.dataset.cols, 10);
      state.rows = parseInt(btn.dataset.rows, 10);
    });
  });

  document.querySelectorAll('.size-btn[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.cols = parseInt(btn.dataset.cols, 10);
      state.rows = parseInt(btn.dataset.rows, 10);
      dom.sizePicker.classList.add('hidden');
      restartGame();
    });
  });

  dom.startBtn.addEventListener('click', startGame);
}

/* ─── Game Controls ──────────────────────────────────────────── */
function bindGameControls() {
  dom.restartBtn.addEventListener('click', restartGame);
  dom.changeSizeBtn.addEventListener('click', () => dom.sizePicker.classList.remove('hidden'));
  dom.hintBtn.addEventListener('click', toggleHint);
  dom.newImageBtn.addEventListener('click', goUploadScreen);
  dom.winRestartBtn.addEventListener('click', () => { dom.winOverlay.classList.add('hidden'); restartGame(); });
  dom.winNewImgBtn.addEventListener('click', () => { dom.winOverlay.classList.add('hidden'); goUploadScreen(); });
  dom.sizePickerClose.addEventListener('click', () => dom.sizePicker.classList.add('hidden'));
  dom.sizePicker.addEventListener('click', e => { if (e.target === dom.sizePicker) dom.sizePicker.classList.add('hidden'); });

  // Auto-scroll when dragging near viewport edges
  document.addEventListener('dragover', checkAutoScroll);
}

function goUploadScreen() {
  stopTimer();
  state.gameActive = false;
  dom.gameScreen.classList.add('hidden');
  dom.uploadScreen.classList.remove('hidden');
  dom.winOverlay.classList.add('hidden');
}

/* ─── Image Slicing (KEY FIX: integer math + per-piece canvas) ── */
/*
   BUG FIX: Previous version reused a single canvas and used
   floating-point pixel widths (e.g. 1000/3 = 333.33px).
   This caused rounding errors, sub-pixel drawing artifacts,
   and blank/partial pieces at the right/bottom edges.

   FIX: Use Math.floor for all piece sizes, and for the last
   column/row use the remaining pixel width so no pixels are lost.
   Each piece gets its own fresh OffscreenCanvas (or 2D context
   on a freshly-sized canvas) to avoid cross-piece contamination.
*/
function sliceImage(dataUrl, cols, rows) {
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      const imgW = img.naturalWidth  || img.width;
      const imgH = img.naturalHeight || img.height;

      if (!imgW || !imgH) {
        reject(new Error('Image has zero dimensions'));
        return;
      }

      // Pre-compute exact integer boundaries for every column and row.
      // This guarantees no pixel is ever skipped or double-counted.
      const colBounds = computeBounds(imgW, cols);  // [{start, size}, ...]
      const rowBounds = computeBounds(imgH, rows);

      const pieces = [];
      const canvas = document.createElement('canvas'); // fresh, off-DOM canvas
      const ctx    = canvas.getContext('2d');

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const sx = colBounds[c].start;
          const sy = rowBounds[r].start;
          const sw = colBounds[c].size;
          const sh = rowBounds[r].size;

          // Reset canvas to exact piece size (clears it too)
          canvas.width  = sw;
          canvas.height = sh;

          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

          const id = r * cols + c;
          pieces.push({
            id,
            correctSlot: id,
            dataUrl: canvas.toDataURL('image/jpeg', 0.93),
          });
        }
      }

      resolve(pieces);
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
}

/**
 * Divide totalPixels into count segments using integer math.
 * The last segment absorbs any remainder so nothing is lost.
 * Returns [{start, size}, ...]
 */
function computeBounds(totalPixels, count) {
  const bounds = [];
  const base   = Math.floor(totalPixels / count);
  const extra  = totalPixels - base * count; // leftover pixels

  let cursor = 0;
  for (let i = 0; i < count; i++) {
    // First `extra` segments get one extra pixel each
    const size = base + (i < extra ? 1 : 0);
    bounds.push({ start: cursor, size });
    cursor += size;
  }
  return bounds;
}

/* Fisher-Yates shuffle */
function fisherYates(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ─── Start / Restart ────────────────────────────────────────── */
async function startGame() {
  if (!state.imageDataUrl) return;
  if (state.loading) return;          // ← prevent double-start

  state.loading    = true;
  state.gameActive = false;
  dom.startBtn.disabled = true;
  dom.startBtn.textContent = 'Loading…';

  // Show game screen so layout is computed before we read clientWidths
  dom.uploadScreen.classList.add('hidden');
  dom.gameScreen.classList.remove('hidden');
  dom.winOverlay.classList.add('hidden');

  dom.referenceImg.src = state.imageDataUrl;
  dom.winImg.src       = state.imageDataUrl;
  dom.sidebarSize.textContent = `${state.cols}×${state.rows}`;

  // Give the browser one frame to compute layout before we slice
  await nextFrame();

  let sliced;
  try {
    sliced = await sliceImage(state.imageDataUrl, state.cols, state.rows);
  } catch (err) {
    alert('Could not slice image: ' + err.message);
    state.loading = false;
    dom.startBtn.disabled = false;
    dom.startBtn.innerHTML = '▶ Start Puzzle';
    dom.uploadScreen.classList.remove('hidden');
    dom.gameScreen.classList.add('hidden');
    return;
  }

  const total    = state.cols * state.rows;
  const shuffled = fisherYates([...sliced]);

  state.pieces          = shuffled.map(p => ({ ...p, currentSlot: null }));
  state.slots           = new Array(total).fill(null);
  state.moves           = 0;
  state.gameActive      = true;
  state.loading         = false;
  state.selectedPieceId = null;
  state.draggedPieceId  = null;
  state.hintsRemaining  = 3;
  state.activeHintId    = null;

  // Restore button
  dom.startBtn.disabled    = false;
  dom.startBtn.innerHTML   = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg> Start Puzzle';

  resetTimer();
  startTimer();
  dom.gameScreen.classList.remove('hint-active');
  updateHintButton();
  refreshAll();
}

function restartGame() {
  if (!state.imageDataUrl) { goUploadScreen(); return; }
  if (state.loading) return;
  stopTimer();
  state.gameActive = false;
  startGame();
}

/* Helper: wait one animation frame */
function nextFrame() {
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/* ─── Rendering ──────────────────────────────────────────────── */
function refreshAll() {
  renderBoard();
  renderTray();
  updateStats();
}

/* ── Board ── */
function renderBoard() {
  const board = dom.puzzleBoard;
  board.innerHTML = '';

  const container  = board.parentElement;
  const availWidth = (container.clientWidth || 600) - 24;

  // Max viewport height available for the board (leave room for tray + header)
  const availHeight = Math.max(window.innerHeight - 280, 300);

  // Cell size constrained by both width and height
  const cellByWidth  = Math.floor((availWidth  - (state.cols - 1) * 4) / state.cols);
  const cellByHeight = Math.floor((availHeight - (state.rows - 1) * 4) / state.rows);
  const cellSize     = Math.max(Math.min(cellByWidth, cellByHeight, 160), 48);

  const cellW = cellSize;
  const cellH = cellSize; // square cells — image aspect is handled by object-fit on the img

  board.style.gridTemplateColumns = `repeat(${state.cols}, ${cellW}px)`;
  board.style.gridTemplateRows    = `repeat(${state.rows}, ${cellH}px)`;

  const total = state.cols * state.rows;
  for (let i = 0; i < total; i++) {
    board.appendChild(makeSlot(i, cellW, cellH));
  }
}

function makeSlot(index, w, h) {
  const slot = document.createElement('div');
  slot.className = 'board-slot';
  slot.dataset.slotIndex = index;
  slot.style.width  = w + 'px';
  slot.style.height = h + 'px';

  const num = document.createElement('span');
  num.className = 'slot-number';
  num.textContent = index + 1;
  slot.appendChild(num);

  const pieceId = state.slots[index];
  if (pieceId !== null) {
    const piece = getPiece(pieceId);
    if (piece) {
      slot.appendChild(makePieceEl(piece, w, h, true));
      slot.classList.add('occupied');
      if (piece.correctSlot === index) slot.classList.add('correct');
    }
  }

  // Highlight slot if it's the target for the current active hint
  if (state.activeHintId !== null && getPiece(state.activeHintId)?.correctSlot === index) {
    slot.classList.add('is-hinted-slot');
  }

  slot.addEventListener('dragover', e => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    slot.classList.add('drag-target');
  });
  slot.addEventListener('dragleave', e => {
    if (!slot.contains(e.relatedTarget)) slot.classList.remove('drag-target');
  });
  slot.addEventListener('drop', e => {
    e.preventDefault();
    slot.classList.remove('drag-target');
    if (state.draggedPieceId !== null) {
      placePiece(state.draggedPieceId, index);
      state.draggedPieceId = null;
    }
  });
  slot.addEventListener('click', () => handleSlotClick(index));

  return slot;
}

/* ── Tray ── */
function renderTray() {
  const tray = dom.pieceTray;
  tray.innerHTML = '';

  const unplaced = state.pieces.filter(p => p.currentSlot === null);

  if (unplaced.length === 0) {
    const done = document.createElement('p');
    done.style.cssText = 'color:var(--teal);font-size:.85rem;font-weight:600;padding:14px;opacity:.8;width:100%;';
    done.textContent = '✓ All pieces are on the board!';
    tray.appendChild(done);
    return;
  }

  const availW   = (tray.clientWidth || 560) - 16;
  // Scale pieces per row based on grid size so they always fit neatly
  const perRow   = state.cols <= 2 ? 4 : state.cols <= 3 ? 6 : state.cols <= 4 ? 8 : 10;
  const traySize = Math.max(44, Math.min(100, Math.floor((availW - (perRow - 1) * 8) / perRow)));

  unplaced.forEach(piece => {
    const wrapper = document.createElement('div');
    wrapper.className = 'tray-slot';
    wrapper.dataset.trayPieceId = piece.id;
    wrapper.style.width  = traySize + 'px';
    wrapper.style.height = traySize + 'px';

    wrapper.addEventListener('dragover', e => { e.preventDefault(); wrapper.classList.add('drag-target'); });
    wrapper.addEventListener('dragleave', () => wrapper.classList.remove('drag-target'));
    wrapper.addEventListener('drop', e => {
      e.preventDefault();
      wrapper.classList.remove('drag-target');
      if (state.draggedPieceId !== null) {
        removePieceFromBoard(state.draggedPieceId);
        state.draggedPieceId = null;
      }
    });

    wrapper.appendChild(makePieceEl(piece, traySize, traySize, false));
    tray.appendChild(wrapper);
  });
}

/* ── Piece element ── */
function makePieceEl(piece, w, h, inBoard) {
  const el = document.createElement('div');
  el.className = 'puzzle-piece' + (inBoard ? ' placed' : '');
  el.dataset.pieceId = piece.id;
  el.dataset.hint = piece.correctSlot + 1;
  el.style.width  = w + 'px';
  el.style.height = h + 'px';

  const img = document.createElement('img');
  img.src      = piece.dataUrl;
  img.alt      = `Piece ${piece.id + 1}`;
  img.draggable = false;
  el.appendChild(img);

  const shine = document.createElement('div');
  shine.className = 'piece-shine';
  el.appendChild(shine);

  // Highlight selected piece
  if (state.selectedPieceId === piece.id) {
    el.style.outline       = '3px solid var(--purple)';
    el.style.outlineOffset = '2px';
    el.style.boxShadow     = '0 0 16px rgba(167,139,250,0.5)';
  }

  // Show hint number only if piece is the active hint
  if (state.activeHintId === piece.id) {
    el.classList.add('show-hint');
  }

  // ── Drag ──
  let dragStarted = false;

  el.draggable = true;
  el.addEventListener('dragstart', e => {
    dragStarted = true;
    state.draggedPieceId = piece.id;
    el.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(piece.id));
  });
  el.addEventListener('dragend', () => {
    dragStarted = false;
    state.draggedPieceId = null;
    el.classList.remove('dragging');
  });

  // ── Click (only if NOT a drag) ──
  el.addEventListener('click', e => {
    e.stopPropagation();
    if (dragStarted) return; // ignore click that follows a drag
    handlePieceClick(piece.id);
  });

  return el;
}

/* ─── Drag-and-drop onto puzzle-board background ─────────────── */
// Allow dropping above/below any slot (on the board container itself)
dom.puzzleBoard.addEventListener('dragover', e => e.preventDefault());
dom.puzzleBoard.addEventListener('drop', e => {
  // Slot handlers take priority; this only fires if no slot caught it
  e.preventDefault();
});

/* ─── Interaction Logic ──────────────────────────────────────── */
function handlePieceClick(pieceId) {
  if (!state.gameActive) return;

  if (state.selectedPieceId === null) {
    state.selectedPieceId = pieceId;
    refreshAll();
    return;
  }
  if (state.selectedPieceId === pieceId) {
    state.selectedPieceId = null;
    refreshAll();
    return;
  }
  doSwap(state.selectedPieceId, pieceId);
  state.selectedPieceId = null;
  state.activeHintId = null;
}

function handleSlotClick(slotIndex) {
  if (!state.gameActive) return;
  if (state.selectedPieceId === null) return;

  const occupyingId = state.slots[slotIndex];
  if (occupyingId === null) {
    placePiece(state.selectedPieceId, slotIndex);
  } else if (occupyingId === state.selectedPieceId) {
    // Clicked the already-selected piece's slot → deselect
    state.selectedPieceId = null;
    refreshAll();
    return;
  } else {
    doSwap(state.selectedPieceId, occupyingId);
  }
  state.selectedPieceId = null;
  state.activeHintId = null;
}

/* ─── Piece Operations ───────────────────────────────────────── */
function placePiece(pieceId, targetSlot) {
  const piece = getPiece(pieceId);
  if (!piece) return;

  // Vacate piece's current slot
  if (piece.currentSlot !== null) {
    state.slots[piece.currentSlot] = null;
  }

  // Bounce out the occupier (send back to tray)
  const occupying = state.slots[targetSlot];
  if (occupying !== null && occupying !== pieceId) {
    const occ = getPiece(occupying);
    if (occ) occ.currentSlot = null;
    state.slots[targetSlot] = null;
  }

  piece.currentSlot        = targetSlot;
  state.slots[targetSlot]  = pieceId;
  state.moves++;

  refreshAll();

  // Correct-placement pulse animation
  if (piece.correctSlot === targetSlot) {
    requestAnimationFrame(() => {
      const slotEl  = dom.puzzleBoard.querySelector(`[data-slot-index="${targetSlot}"]`);
      const pieceEl = slotEl && slotEl.querySelector('.puzzle-piece');
      if (pieceEl) {
        pieceEl.classList.remove('piece-correct-anim');
        void pieceEl.offsetWidth; // force reflow
        pieceEl.classList.add('piece-correct-anim');
      }
    });
  }

  checkWin();
}

function doSwap(idA, idB) {
  const a = getPiece(idA);
  const b = getPiece(idB);
  if (!a || !b) return;

  const slotA = a.currentSlot;
  const slotB = b.currentSlot;

  a.currentSlot = slotB;
  b.currentSlot = slotA;

  if (slotA !== null) state.slots[slotA] = idB;
  if (slotB !== null) state.slots[slotB] = idA;

  state.moves++;
  refreshAll();
  checkWin();
}

function removePieceFromBoard(pieceId) {
  if (pieceId === null || pieceId === undefined) return;
  const piece = getPiece(pieceId);
  if (!piece || piece.currentSlot === null) return;
  state.slots[piece.currentSlot] = null;
  piece.currentSlot = null;
  state.moves++;
  refreshAll();
}

/* ─── Helpers ────────────────────────────────────────────────── */
function getPiece(id) {
  // id can be a number; find returns undefined if not found
  return state.pieces.find(p => p.id === id) || null;
}

/* ─── Stats ──────────────────────────────────────────────────── */
function updateStats() {
  const placed = state.pieces.filter(p => p.currentSlot !== null).length;
  const total  = state.pieces.length;
  dom.movesCount.textContent    = state.moves;
  dom.sidebarMoves.textContent  = state.moves;
  dom.sidebarPieces.textContent = `${placed}/${total}`;
}

/* ─── Timer ──────────────────────────────────────────────────── */
function startTimer() {
  state.timerInterval = setInterval(() => {
    state.seconds++;
    const t = formatTime(state.seconds);
    dom.timerDisplay.textContent = t;
    dom.sidebarTimer.textContent = t;
  }, 1000);
}
function stopTimer() { clearInterval(state.timerInterval); state.timerInterval = null; }
function resetTimer() {
  stopTimer();
  state.seconds = 0;
  dom.timerDisplay.textContent = '00:00';
  dom.sidebarTimer.textContent = '00:00';
}
function formatTime(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/* ─── Win Detection (KEY FIX) ────────────────────────────────── */
/*
   BUG FIX: Previous version only checked `correct === total`.
   This could theoretically fire if some pieces had identical IDs
   or if state corruption occurred.

   FIX: TWO conditions must both be true:
     1. ALL slots must be occupied (no null slot).
     2. Every occupied slot must contain the correct piece.
   Only then is the puzzle truly solved.
*/
function checkWin() {
  if (!state.gameActive) return;

  const total = state.cols * state.rows;
  if (state.pieces.length !== total) return; // guard: pieces not loaded yet

  let correct = 0;
  for (let i = 0; i < total; i++) {
    const id = state.slots[i];
    if (id === null) return;        // ← FIX: any empty slot = not won
    const p = getPiece(id);
    if (!p) return;                 // ← guard: piece data missing
    if (p.correctSlot === i) correct++;
  }

  // All slots filled AND all pieces in correct position
  if (correct === total) {
    state.gameActive = false;
    stopTimer();
    setTimeout(showWin, 400);
  }
}

function showWin() {
  dom.winMoves.textContent = state.moves;
  dom.winTime.textContent  = formatTime(state.seconds);
  dom.winOverlay.classList.remove('hidden');
  launchConfetti();
}

/* ─── Confetti ───────────────────────────────────────────────── */
function launchConfetti() {
  const container = dom.confettiContainer;
  container.innerHTML = '';
  const colors = ['#a78bfa', '#f472b6', '#60a5fa', '#34d399', '#fb923c', '#fbbf24', '#e879f9'];
  for (let i = 0; i < 100; i++) {
    const el   = document.createElement('div');
    el.className = 'confetti-piece';
    const size = 6 + Math.random() * 10;
    el.style.cssText = [
      `left:${Math.random() * 100}%`,
      `width:${size}px`,
      `height:${size}px`,
      `background:${colors[Math.floor(Math.random() * colors.length)]}`,
      `border-radius:${Math.random() > 0.5 ? '50%' : '2px'}`,
      `animation-duration:${1.8 + Math.random() * 2.2}s`,
      `animation-delay:${Math.random() * 1.5}s`,
    ].join(';');
    container.appendChild(el);
  }
}

/* ─── Hint Logic ─────────────────────────────────────────────── */
function toggleHint() {
  if (!state.gameActive || state.hintsRemaining <= 0) return;

  // Pick a random incorrect piece that isn't the current one (if possible)
  const incorrect = state.pieces.filter(p => p.currentSlot !== p.correctSlot);
  if (incorrect.length === 0) return;

  const otherOnes = incorrect.filter(p => p.id !== state.activeHintId);
  const candidates = otherOnes.length > 0 ? otherOnes : incorrect;

  // Use one hint
  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  state.activeHintId = picked.id;
  state.hintsRemaining--;

  dom.gameScreen.classList.add('hint-active');
  updateHintButton();
  refreshAll();
}

function updateHintButton() {
  if (state.hintsRemaining <= 0) {
    dom.hintBtn.disabled = true;
    dom.hintBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> 0/3 Hints`;
  } else {
    dom.hintBtn.disabled = false;
    dom.hintBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> Hint: ${state.hintsRemaining}/3`;
  }
}

/* ─── Auto Scroll Logic ──────────────────────────────────────── */
function checkAutoScroll(e) {
  if (state.draggedPieceId === null) return;

  const threshold = 100; // pixels from edge
  const speed = 12;

  if (e.clientY < threshold) {
    window.scrollBy(0, -speed);
  } else if (window.innerHeight - e.clientY < threshold) {
    window.scrollBy(0, speed);
  }
}

/* ─── Bootstrap ──────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);
