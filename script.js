
/* =============================================================
   PUZZLECRAFT – app.js
   Image puzzle with drag-and-drop & click-swap
   Grids: 2x2, 3x3, 4x4, 5x5
   Features: hints, give up, win/loss overlays
   ============================================================= */

'use strict';

/* ─── State ─────────────────────────────────────────────────── */
const state = {
  imageDataUrl:    null,
  cols:            3,
  rows:            3,
  pieces:          [],   // { id, correctSlot, currentSlot, dataUrl }
  slots:           [],   // array[slotIndex] = pieceId | null
  moves:           0,
  seconds:         0,
  timerInterval:   null,
  draggedPieceId:  null,
  selectedPieceId: null,
  gameActive:      false,
  loading:         false,
  hintsRemaining:  3,
  activeHintId:    null,
};

/* ─── DOM Refs (populated in init after DOMContentLoaded) ────── */
const $ = id => document.getElementById(id);
const dom = {};

/* ─── Bootstrap ──────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);

/* ─── Init ───────────────────────────────────────────────────── */
function init() {
  Object.assign(dom, {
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
    hintBtn:           $('hintBtn'),
    giveUpBtn:         $('giveUpBtn'),
    newImageBtn:       $('newImageBtn'),
    winOverlay:        $('winOverlay'),
    winRestartBtn:     $('winRestartBtn'),
    winNewImgBtn:      $('winNewImgBtn'),
    winMoves:          $('winMoves'),
    winTime:           $('winTime'),
    winImg:            $('winImg'),
    lossOverlay:       $('lossOverlay'),
    lossRestartBtn:    $('lossRestartBtn'),
    lossNewImgBtn:     $('lossNewImgBtn'),
    lossMoves:         $('lossMoves'),
    lossTime:          $('lossTime'),
    lossImg:           $('lossImg'),
    sizePicker:        $('sizePicker'),
    sizePickerClose:   $('sizePickerClose'),
    movesCount:        $('movesCount'),
    timerDisplay:      $('timerDisplay'),
    sidebarMoves:      $('sidebarMoves'),
    sidebarTimer:      $('sidebarTimer'),
    sidebarPieces:     $('sidebarPieces'),
    sidebarSize:       $('sidebarSize'),
    bgParticles:       $('bgParticles'),
    confettiContainer: $('confettiContainer'),
  });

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
      'width:'  + size + 'px',
      'height:' + size + 'px',
      'left:'   + (Math.random() * 100) + '%',
      'background:' + colors[Math.floor(Math.random() * colors.length)],
      'animation-duration:' + (9 + Math.random() * 14) + 's',
      'animation-delay:-'   + (Math.random() * 20) + 's',
    ].join(';');
    dom.bgParticles.appendChild(el);
  }
}

/* ─── Upload Events ──────────────────────────────────────────── */
function bindUploadEvents() {
  dom.browseBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    dom.fileInput.click();
  });
  dom.uploadZone.addEventListener('click', function() {
    dom.fileInput.click();
  });
  dom.fileInput.addEventListener('change', function(e) {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  });
  dom.uploadZone.addEventListener('dragover', function(e) {
    e.preventDefault();
    dom.uploadZone.classList.add('drag-over');
  });
  dom.uploadZone.addEventListener('dragleave', function(e) {
    if (!dom.uploadZone.contains(e.relatedTarget)) {
      dom.uploadZone.classList.remove('drag-over');
    }
  });
  dom.uploadZone.addEventListener('drop', function(e) {
    e.preventDefault();
    dom.uploadZone.classList.remove('drag-over');
    var file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) handleFile(file);
  });
}

function handleFile(file) {
  if (!file.type.startsWith('image/')) {
    alert('Please select a valid image (JPG, PNG, WebP, GIF).');
    return;
  }
  var reader = new FileReader();
  reader.onload = function(ev) {
    state.imageDataUrl = ev.target.result;
    showPreview(ev.target.result);
    dom.startBtn.disabled = false;
    dom.uploadZone.classList.add('has-image');
  };
  reader.readAsDataURL(file);
}

function showPreview(src) {
  var zone = dom.uploadZone;
  var old = zone.querySelector('.upload-preview');
  if (old) old.remove();

  var img = document.createElement('img');
  img.src = src;
  img.className = 'upload-preview';
  img.alt = 'Preview';
  zone.appendChild(img);

  var icon    = zone.querySelector('.upload-icon');
  var heading = zone.querySelector('h3');
  var sub     = zone.querySelector('p');
  if (icon)    icon.style.display = 'none';
  if (heading) heading.textContent = 'Image ready! \u2713';
  if (sub)     sub.innerHTML = '<button class="link-btn" id="browseBtn2">Change image</button>';

  var btn2 = document.getElementById('browseBtn2');
  if (btn2) {
    btn2.addEventListener('click', function(e) {
      e.stopPropagation();
      dom.fileInput.click();
    });
  }
}

/* ─── Size Buttons ───────────────────────────────────────────── */
function bindSizeBtns() {
  document.querySelectorAll('.size-btn:not([data-modal])').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.size-btn:not([data-modal])').forEach(function(b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      state.cols = parseInt(btn.dataset.cols, 10);
      state.rows = parseInt(btn.dataset.rows, 10);
    });
  });

  document.querySelectorAll('.size-btn[data-modal]').forEach(function(btn) {
    btn.addEventListener('click', function() {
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
  dom.changeSizeBtn.addEventListener('click', function() {
    dom.sizePicker.classList.remove('hidden');
  });
  dom.hintBtn.addEventListener('click', toggleHint);
  dom.giveUpBtn.addEventListener('click', giveUp);
  dom.newImageBtn.addEventListener('click', goUploadScreen);

  dom.winRestartBtn.addEventListener('click', function() {
    dom.winOverlay.classList.add('hidden');
    restartGame();
  });
  dom.winNewImgBtn.addEventListener('click', function() {
    dom.winOverlay.classList.add('hidden');
    goUploadScreen();
  });

  dom.lossRestartBtn.addEventListener('click', function() {
    dom.lossOverlay.classList.add('hidden');
    restartGame();
  });
  dom.lossNewImgBtn.addEventListener('click', function() {
    dom.lossOverlay.classList.add('hidden');
    goUploadScreen();
  });

  dom.sizePickerClose.addEventListener('click', function() {
    dom.sizePicker.classList.add('hidden');
  });
  dom.sizePicker.addEventListener('click', function(e) {
    if (e.target === dom.sizePicker) dom.sizePicker.classList.add('hidden');
  });

  dom.puzzleBoard.addEventListener('mouseup', function() {
    // dropped on board but not on a slot — cancel drag
    if (state.draggedPieceId !== null) endMouseDrag();
  });

  document.addEventListener('mousemove', checkAutoScroll);
}

/* ─── Navigation ─────────────────────────────────────────────── */
function goUploadScreen() {
  stopTimer();
  state.gameActive = false;
  dom.gameScreen.classList.add('hidden');
  dom.uploadScreen.classList.remove('hidden');
  dom.winOverlay.classList.add('hidden');
  dom.lossOverlay.classList.add('hidden');
}

/* ─── Give Up ────────────────────────────────────────────────── */
function giveUp() {
  if (!state.gameActive) return;

  stopTimer();
  state.gameActive      = false;
  state.selectedPieceId = null;
  state.activeHintId    = null;

  // Kill any active mouse drag immediately
  endMouseDrag();
  dom.lossTime.textContent  = formatTime(state.seconds);
  dom.lossImg.src           = state.imageDataUrl;
  dom.lossOverlay.classList.remove('hidden');

  // Place every piece into its correct slot in state
  for (var i = 0; i < state.slots.length; i++) {
    state.slots[i] = null;
  }
  state.pieces.forEach(function(piece) {
    piece.currentSlot = piece.correctSlot;
    state.slots[piece.correctSlot] = piece.id;
  });

  // Re-render behind the overlay so puzzle shows solved when dismissed
  refreshAll();
}

/* ─── Image Slicing ──────────────────────────────────────────── */
function sliceImage(dataUrl, cols, rows) {
  return new Promise(function(resolve, reject) {
    var img = new Image();

    img.onload = function() {
      var imgW = img.naturalWidth  || img.width;
      var imgH = img.naturalHeight || img.height;

      if (!imgW || !imgH) {
        reject(new Error('Image has zero dimensions'));
        return;
      }

      var colBounds = computeBounds(imgW, cols);
      var rowBounds = computeBounds(imgH, rows);

      var pieces = [];
      var canvas = document.createElement('canvas');
      var ctx    = canvas.getContext('2d');

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var sx = colBounds[c].start;
          var sy = rowBounds[r].start;
          var sw = colBounds[c].size;
          var sh = rowBounds[r].size;

          canvas.width  = sw;
          canvas.height = sh;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

          var id = r * cols + c;
          pieces.push({
            id:          id,
            correctSlot: id,
            dataUrl:     canvas.toDataURL('image/jpeg', 0.93),
          });
        }
      }

      resolve(pieces);
    };

    img.onerror = function() { reject(new Error('Failed to load image')); };
    img.src = dataUrl;
  });
}

function computeBounds(totalPixels, count) {
  var bounds = [];
  var base   = Math.floor(totalPixels / count);
  var extra  = totalPixels - base * count;
  var cursor = 0;
  for (var i = 0; i < count; i++) {
    var size = base + (i < extra ? 1 : 0);
    bounds.push({ start: cursor, size: size });
    cursor += size;
  }
  return bounds;
}

function fisherYates(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

/* ─── Start / Restart ────────────────────────────────────────── */
function startGame() {
  if (!state.imageDataUrl) return;
  if (state.loading) return;

  state.loading    = true;
  state.gameActive = false;
  dom.startBtn.disabled    = true;
  dom.startBtn.textContent = 'Loading\u2026';

  dom.uploadScreen.classList.add('hidden');
  dom.gameScreen.classList.remove('hidden');
  dom.winOverlay.classList.add('hidden');
  dom.lossOverlay.classList.add('hidden');

  dom.referenceImg.src        = state.imageDataUrl;
  dom.winImg.src              = state.imageDataUrl;
  dom.sidebarSize.textContent = state.cols + '\u00d7' + state.rows;

  nextFrame().then(function() {
    return sliceImage(state.imageDataUrl, state.cols, state.rows);
  }).then(function(sliced) {
    var total    = state.cols * state.rows;
    var shuffled = fisherYates(sliced.slice());

    state.pieces          = shuffled.map(function(p) { return Object.assign({}, p, { currentSlot: null }); });
    state.slots           = new Array(total).fill(null);
    state.moves           = 0;
    state.gameActive      = true;
    state.loading         = false;
    state.selectedPieceId = null;
    state.draggedPieceId  = null;
    state.hintsRemaining  = 3;
    state.activeHintId    = null;

    dom.startBtn.disabled  = false;
    dom.startBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg> Start Puzzle';

    resetTimer();
    startTimer();
    dom.gameScreen.classList.remove('hint-active');
    updateHintButton();
    refreshAll();

  }).catch(function(err) {
    alert('Could not slice image: ' + err.message);
    state.loading = false;
    dom.startBtn.disabled  = false;
    dom.startBtn.innerHTML = '\u25b6 Start Puzzle';
    dom.uploadScreen.classList.remove('hidden');
    dom.gameScreen.classList.add('hidden');
  });
}

function restartGame() {
  if (!state.imageDataUrl) { goUploadScreen(); return; }
  if (state.loading) return;
  stopTimer();
  state.gameActive = false;
  startGame();
}

function nextFrame() {
  return new Promise(function(resolve) {
    requestAnimationFrame(function() {
      requestAnimationFrame(resolve);
    });
  });
}

/* ─── Rendering ──────────────────────────────────────────────── */
function refreshAll() {
  renderBoard();
  renderTray();
  updateStats();
}

function renderBoard() {
  var board = dom.puzzleBoard;
  board.innerHTML = '';

  var container   = board.parentElement;
  var availWidth  = (container.clientWidth || 600) - 24;
  var availHeight = Math.max(window.innerHeight - 280, 300);

  var cellByWidth  = Math.floor((availWidth  - (state.cols - 1) * 4) / state.cols);
  var cellByHeight = Math.floor((availHeight - (state.rows - 1) * 4) / state.rows);
  var cellSize     = Math.max(Math.min(cellByWidth, cellByHeight, 160), 48);

  board.style.gridTemplateColumns = 'repeat(' + state.cols + ', ' + cellSize + 'px)';
  board.style.gridTemplateRows    = 'repeat(' + state.rows + ', ' + cellSize + 'px)';

  var total = state.cols * state.rows;
  for (var i = 0; i < total; i++) {
    board.appendChild(makeSlot(i, cellSize, cellSize));
  }
}

function makeSlot(index, w, h) {
  var slot = document.createElement('div');
  slot.className = 'board-slot';
  slot.dataset.slotIndex = index;
  slot.style.width  = w + 'px';
  slot.style.height = h + 'px';

  var num = document.createElement('span');
  num.className = 'slot-number';
  num.textContent = index + 1;
  slot.appendChild(num);

  var pieceId = state.slots[index];
  if (pieceId !== null) {
    var piece = getPiece(pieceId);
    if (piece) {
      slot.appendChild(makePieceEl(piece, w, h, true));
      slot.classList.add('occupied');
      if (piece.correctSlot === index) slot.classList.add('correct');
    }
  }

  if (state.activeHintId !== null) {
    var hintPiece = getPiece(state.activeHintId);
    if (hintPiece && hintPiece.correctSlot === index) {
      slot.classList.add('is-hinted-slot');
    }
  }

  slot.addEventListener('mouseenter', function() {
    if (state.draggedPieceId !== null) slot.classList.add('drag-target');
  });
  slot.addEventListener('mouseleave', function() {
    slot.classList.remove('drag-target');
  });
  slot.addEventListener('mouseup', function() {
    slot.classList.remove('drag-target');
    if (state.draggedPieceId !== null) {
      placePiece(state.draggedPieceId, index);
      endMouseDrag();
    }
  });
  slot.addEventListener('click', function() { handleSlotClick(index); });

  return slot;
}

function renderTray() {
  var tray = dom.pieceTray;
  tray.innerHTML = '';

  var unplaced = state.pieces.filter(function(p) { return p.currentSlot === null; });

  if (unplaced.length === 0) {
    var done = document.createElement('p');
    done.style.cssText = 'color:var(--teal);font-size:.85rem;font-weight:600;padding:14px;opacity:.8;width:100%;';
    done.textContent = '\u2713 All pieces are on the board!';
    tray.appendChild(done);
    return;
  }

  var availW   = (tray.clientWidth || 560) - 16;
  var perRow   = state.cols <= 2 ? 4 : state.cols <= 3 ? 6 : state.cols <= 4 ? 8 : 10;
  var traySize = Math.max(44, Math.min(100, Math.floor((availW - (perRow - 1) * 8) / perRow)));

  unplaced.forEach(function(piece) {
    var wrapper = document.createElement('div');
    wrapper.className = 'tray-slot';
    wrapper.dataset.trayPieceId = piece.id;
    wrapper.style.width  = traySize + 'px';
    wrapper.style.height = traySize + 'px';

    wrapper.addEventListener('mouseenter', function() {
      if (state.draggedPieceId !== null) wrapper.classList.add('drag-target');
    });
    wrapper.addEventListener('mouseleave', function() {
      wrapper.classList.remove('drag-target');
    });
    wrapper.addEventListener('mouseup', function() {
      wrapper.classList.remove('drag-target');
      if (state.draggedPieceId !== null) {
        removePieceFromBoard(state.draggedPieceId);
        endMouseDrag();
      }
    });

    wrapper.appendChild(makePieceEl(piece, traySize, traySize, false));
    tray.appendChild(wrapper);
  });
}

/* ─── Mouse Drag State ───────────────────────────────────────── */
var mouseDrag = {
  active:    false,
  pieceId:   null,
  clone:     null,
  offsetX:   0,
  offsetY:   0,
  moved:     false,
};

function startMouseDrag(pieceId, e, sourceEl) {
  if (!state.gameActive) return;
  mouseDrag.active  = true;
  mouseDrag.pieceId = pieceId;
  mouseDrag.moved   = false;
  state.draggedPieceId = pieceId;

  // Build a visual clone that follows the cursor
  var clone = sourceEl.cloneNode(true);
  clone.style.position   = 'fixed';
  clone.style.zIndex     = '99999';
  clone.style.pointerEvents = 'none';
  clone.style.opacity    = '0.85';
  clone.style.transform  = 'scale(1.08)';
  clone.style.transition = 'none';
  clone.style.margin     = '0';
  clone.style.left       = (e.clientX - sourceEl.offsetWidth / 2)  + 'px';
  clone.style.top        = (e.clientY - sourceEl.offsetHeight / 2) + 'px';
  clone.style.width      = sourceEl.offsetWidth  + 'px';
  clone.style.height     = sourceEl.offsetHeight + 'px';
  document.body.appendChild(clone);
  mouseDrag.clone   = clone;
  mouseDrag.offsetX = sourceEl.offsetWidth  / 2;
  mouseDrag.offsetY = sourceEl.offsetHeight / 2;

  sourceEl.style.opacity = '0.3';
  mouseDrag.sourceEl = sourceEl;

  document.addEventListener('mousemove', onMouseDragMove);
  document.addEventListener('mouseup',   onMouseDragUp);
}

function onMouseDragMove(e) {
  if (!mouseDrag.active) return;
  mouseDrag.moved = true;
  mouseDrag.clone.style.left = (e.clientX - mouseDrag.offsetX) + 'px';
  mouseDrag.clone.style.top  = (e.clientY - mouseDrag.offsetY) + 'px';
  // auto scroll
  var speed = 12, threshold = 100;
  if (e.clientY < threshold) window.scrollBy(0, -speed);
  else if (window.innerHeight - e.clientY < threshold) window.scrollBy(0, speed);
}

function onMouseDragUp(e) {
  if (!mouseDrag.active) return;
  // If dropped on nothing — no slot/tray caught it — just cancel
  endMouseDrag();
}

function endMouseDrag() {
  document.removeEventListener('mousemove', onMouseDragMove);
  document.removeEventListener('mouseup',   onMouseDragUp);
  if (mouseDrag.clone && mouseDrag.clone.parentNode) {
    mouseDrag.clone.parentNode.removeChild(mouseDrag.clone);
  }
  if (mouseDrag.sourceEl) mouseDrag.sourceEl.style.opacity = '';
  mouseDrag.active    = false;
  mouseDrag.pieceId   = null;
  mouseDrag.clone     = null;
  mouseDrag.sourceEl  = null;
  state.draggedPieceId = null;
}

function makePieceEl(piece, w, h, inBoard) {
  var el = document.createElement('div');
  el.className   = 'puzzle-piece' + (inBoard ? ' placed' : '');
  el.dataset.pieceId = piece.id;
  el.dataset.hint    = piece.correctSlot + 1;
  el.style.width     = w + 'px';
  el.style.height    = h + 'px';

  var img = document.createElement('img');
  img.src       = piece.dataUrl;
  img.alt       = 'Piece ' + (piece.id + 1);
  img.draggable = false;
  img.style.userSelect = 'none';
  img.style.pointerEvents = 'none';
  el.appendChild(img);

  var shine = document.createElement('div');
  shine.className = 'piece-shine';
  el.appendChild(shine);

  if (state.selectedPieceId === piece.id) {
    el.style.outline       = '3px solid var(--purple)';
    el.style.outlineOffset = '2px';
    el.style.boxShadow     = '0 0 16px rgba(167,139,250,0.5)';
  }

  if (state.activeHintId === piece.id) {
    el.classList.add('show-hint');
  }

  el.style.cursor = 'grab';
  el.style.userSelect = 'none';

  el.addEventListener('mousedown', function(e) {
    e.preventDefault();
    startMouseDrag(piece.id, e, el);
  });

  el.addEventListener('click', function(e) {
    e.stopPropagation();
    if (mouseDrag.moved) return; // was a drag, not a click
    handlePieceClick(piece.id);
  });

  return el;
}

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
  state.activeHintId    = null;
}

function handleSlotClick(slotIndex) {
  if (!state.gameActive) return;
  if (state.selectedPieceId === null) return;

  var occupyingId = state.slots[slotIndex];
  if (occupyingId === null) {
    placePiece(state.selectedPieceId, slotIndex);
  } else if (occupyingId === state.selectedPieceId) {
    state.selectedPieceId = null;
    refreshAll();
    return;
  } else {
    doSwap(state.selectedPieceId, occupyingId);
  }
  state.selectedPieceId = null;
  state.activeHintId    = null;
}

/* ─── Piece Operations ───────────────────────────────────────── */
function placePiece(pieceId, targetSlot) {
  var piece = getPiece(pieceId);
  if (!piece) return;

  if (piece.currentSlot !== null) {
    state.slots[piece.currentSlot] = null;
  }

  var occupying = state.slots[targetSlot];
  if (occupying !== null && occupying !== pieceId) {
    var occ = getPiece(occupying);
    if (occ) occ.currentSlot = null;
    state.slots[targetSlot] = null;
  }

  piece.currentSlot       = targetSlot;
  state.slots[targetSlot] = pieceId;
  state.moves++;

  refreshAll();

  if (piece.correctSlot === targetSlot) {
    requestAnimationFrame(function() {
      var slotEl  = dom.puzzleBoard.querySelector('[data-slot-index="' + targetSlot + '"]');
      var pieceEl = slotEl && slotEl.querySelector('.puzzle-piece');
      if (pieceEl) {
        pieceEl.classList.remove('piece-correct-anim');
        void pieceEl.offsetWidth;
        pieceEl.classList.add('piece-correct-anim');
      }
    });
  }

  checkWin();
}

function doSwap(idA, idB) {
  var a = getPiece(idA);
  var b = getPiece(idB);
  if (!a || !b) return;

  var slotA = a.currentSlot;
  var slotB = b.currentSlot;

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
  var piece = getPiece(pieceId);
  if (!piece || piece.currentSlot === null) return;
  state.slots[piece.currentSlot] = null;
  piece.currentSlot = null;
  state.moves++;
  refreshAll();
}

function getPiece(id) {
  for (var i = 0; i < state.pieces.length; i++) {
    if (state.pieces[i].id === id) return state.pieces[i];
  }
  return null;
}

/* ─── Stats ──────────────────────────────────────────────────── */
function updateStats() {
  var placed = 0;
  state.pieces.forEach(function(p) { if (p.currentSlot !== null) placed++; });
  var total = state.pieces.length;
  dom.movesCount.textContent    = state.moves;
  dom.sidebarMoves.textContent  = state.moves;
  dom.sidebarPieces.textContent = placed + '/' + total;
}

/* ─── Timer ──────────────────────────────────────────────────── */
function startTimer() {
  state.timerInterval = setInterval(function() {
    state.seconds++;
    var t = formatTime(state.seconds);
    dom.timerDisplay.textContent = t;
    dom.sidebarTimer.textContent = t;
  }, 1000);
}

function stopTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = null;
}

function resetTimer() {
  stopTimer();
  state.seconds = 0;
  dom.timerDisplay.textContent = '00:00';
  dom.sidebarTimer.textContent = '00:00';
}

function formatTime(secs) {
  var m = String(Math.floor(secs / 60)).padStart(2, '0');
  var s = String(secs % 60).padStart(2, '0');
  return m + ':' + s;
}

/* ─── Win Detection ──────────────────────────────────────────── */
function checkWin() {
  if (!state.gameActive) return;

  var total = state.cols * state.rows;
  if (state.pieces.length !== total) return;

  var correct = 0;
  for (var i = 0; i < total; i++) {
    var id = state.slots[i];
    if (id === null) return;
    var p = getPiece(id);
    if (!p) return;
    if (p.correctSlot === i) correct++;
  }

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
  var container = dom.confettiContainer;
  container.innerHTML = '';
  var colors = ['#a78bfa', '#f472b6', '#60a5fa', '#34d399', '#fb923c', '#fbbf24', '#e879f9'];
  for (var i = 0; i < 100; i++) {
    var el   = document.createElement('div');
    el.className = 'confetti-piece';
    var size = 6 + Math.random() * 10;
    el.style.cssText = [
      'left:'   + (Math.random() * 100) + '%',
      'width:'  + size + 'px',
      'height:' + size + 'px',
      'background:' + colors[Math.floor(Math.random() * colors.length)],
      'border-radius:' + (Math.random() > 0.5 ? '50%' : '2px'),
      'animation-duration:' + (1.8 + Math.random() * 2.2) + 's',
      'animation-delay:'    + (Math.random() * 1.5) + 's',
    ].join(';');
    container.appendChild(el);
  }
}

/* ─── Hint Logic ─────────────────────────────────────────────── */
function toggleHint() {
  if (!state.gameActive || state.hintsRemaining <= 0) return;

  var incorrect = state.pieces.filter(function(p) { return p.currentSlot !== p.correctSlot; });
  if (incorrect.length === 0) return;

  var otherOnes  = incorrect.filter(function(p) { return p.id !== state.activeHintId; });
  var candidates = otherOnes.length > 0 ? otherOnes : incorrect;
  var picked     = candidates[Math.floor(Math.random() * candidates.length)];

  state.activeHintId = picked.id;
  state.hintsRemaining--;

  dom.gameScreen.classList.add('hint-active');
  updateHintButton();
  refreshAll();
}

function updateHintButton() {
  if (state.hintsRemaining <= 0) {
    dom.hintBtn.disabled = true;
    dom.hintBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> 0/3 Hints';
  } else {
    dom.hintBtn.disabled = false;
    dom.hintBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> Hint: ' + state.hintsRemaining + '/3';
  }
}

/* ─── Auto Scroll ────────────────────────────────────────────── */
function checkAutoScroll(e) {
  if (!mouseDrag.active) return;
  var threshold = 100;
  var speed = 12;
  if (e.clientY < threshold) {
    window.scrollBy(0, -speed);
  } else if (window.innerHeight - e.clientY < threshold) {
    window.scrollBy(0, speed);
  }
}

