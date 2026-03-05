// ===== STATE =====
const STORAGE_KEY = 'flashcards_v2';

const DECK_ICONS = ['📚', '🧠', '🔬', '🌍', '💡', '🎯', '🏛️', '🧮', '🎨', '🌱'];

const defaultData = {
  decks: [
    {
      id: 'd1', name: 'JavaScript Basics', icon: '💡',
      cards: [
        { id: 'c1', front: 'What is a closure?', back: 'A closure is a function that retains access to its outer (enclosing) scope even after that scope has returned.' },
        { id: 'c2', front: 'What does "hoisting" mean?', back: 'Hoisting is JavaScript\'s behavior of moving variable and function declarations to the top of their scope before execution.' },
        { id: 'c3', front: 'Difference between == and ===?', back: '== checks value equality with type coercion. === checks value AND type equality without coercion.' },
        { id: 'c4', front: 'What is a Promise?', back: 'A Promise is an object representing the eventual completion or failure of an asynchronous operation, with .then() and .catch() handlers.' },
        { id: 'c5', front: 'What is the event loop?', back: 'The event loop is a mechanism that continuously checks the call stack and task queues, allowing JavaScript to perform non-blocking operations despite being single-threaded.' },
      ]
    },
    {
      id: 'd2', name: 'World Capitals', icon: '🌍',
      cards: [
        { id: 'c6',  front: 'Capital of Japan?',    back: 'Tokyo' },
        { id: 'c7',  front: 'Capital of Brazil?',   back: 'Brasília' },
        { id: 'c8',  front: 'Capital of Egypt?',    back: 'Cairo' },
        { id: 'c9',  front: 'Capital of Canada?',   back: 'Ottawa' },
        { id: 'c10', front: 'Capital of Australia?',back: 'Canberra' },
      ]
    },
    {
      id: 'd3', name: 'Science Facts', icon: '🔬',
      cards: [
        { id: 'c11', front: 'What is the speed of light?', back: 'Approximately 299,792,458 metres per second (≈ 3 × 10⁸ m/s) in a vacuum.' },
        { id: 'c12', front: 'What is DNA?', back: 'Deoxyribonucleic acid — a molecule that carries genetic information for development, functioning, growth and reproduction of all known organisms.' },
        { id: 'c13', front: 'What planet is closest to the Sun?', back: 'Mercury' },
      ]
    }
  ]
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(defaultData));
  } catch { return JSON.parse(JSON.stringify(defaultData)); }
}

function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

const state = loadData();

// Session state
let session = {
  deckId: null,
  cards: [],
  index: 0,
  flipped: false,
  ratings: { again: 0, hard: 0, good: 0, easy: 0 }
};

// ===== ELEMENTS =====
const $ = id => document.getElementById(id);
const deckSection   = document.querySelector('.deck-section');
const studyArea     = $('study-area');
const deckListEl    = $('deck-list');
const flashcard     = $('flashcard');
const cardFront     = $('card-front-text');
const cardBack      = $('card-back-text');
const progressBar   = $('progress-bar');
const progressLabel = $('progress-label');
const deckTitleLbl  = $('deck-title');
const ratingArea    = $('rating-area');
const sessionComplete = $('session-complete');

// ===== RENDER DECK LIST =====
function renderDecks() {
  deckListEl.innerHTML = '';
  if (!state.decks.length) {
    deckListEl.innerHTML = `<div class="empty-state">
      <div class="empty-state-icon">🗂️</div>
      <p>No decks yet. Create one to get started!</p>
    </div>`;
    return;
  }
  state.decks.forEach(deck => {
    const card = document.createElement('div');
    card.className = 'deck-card';
    const total = deck.cards.length;
    card.innerHTML = `
      <span class="deck-card-icon">${deck.icon}</span>
      <div class="deck-card-name">${escHtml(deck.name)}</div>
      <div class="deck-card-meta">${total} card${total !== 1 ? 's' : ''}</div>
      <div class="deck-card-bar"><div class="deck-card-bar-fill" style="width:${total ? 100 : 0}%"></div></div>
    `;
    card.addEventListener('click', () => startSession(deck.id));
    deckListEl.appendChild(card);
  });
}

// ===== SESSION =====
function startSession(deckId) {
  const deck = state.decks.find(d => d.id === deckId);
  if (!deck || !deck.cards.length) {
    alert('This deck has no cards yet. Add some cards first!');
    return;
  }
  session.deckId = deckId;
  session.cards  = [...deck.cards];
  session.index  = 0;
  session.flipped = false;
  session.ratings = { again: 0, hard: 0, good: 0, easy: 0 };

  deckTitleLbl.textContent = deck.name;
  deckSection.classList.add('hidden');
  studyArea.classList.remove('hidden');
  sessionComplete.classList.add('hidden');
  ratingArea.classList.add('hidden');
  flashcard.classList.remove('flipped');

  showCard();
}

function showCard() {
  const card = session.cards[session.index];
  session.flipped = false;
  flashcard.classList.remove('flipped');
  ratingArea.classList.add('hidden');

  cardFront.textContent = card.front;
  cardBack.textContent  = card.back;

  const total = session.cards.length;
  const current = session.index + 1;
  progressLabel.textContent = `${current} / ${total}`;
  progressBar.style.width = `${(current / total) * 100}%`;

  $('btn-prev').disabled = session.index === 0;
}

function flipCard() {
  session.flipped = !session.flipped;
  flashcard.classList.toggle('flipped', session.flipped);
  if (session.flipped) {
    ratingArea.classList.remove('hidden');
  } else {
    ratingArea.classList.add('hidden');
  }
}

function nextCard() {
  if (session.index < session.cards.length - 1) {
    session.index++;
    showCard();
  } else {
    showComplete();
  }
}

function prevCard() {
  if (session.index > 0) {
    session.index--;
    showCard();
  }
}

function showComplete() {
  const total = session.cards.length;
  const r = session.ratings;
  $('complete-count').textContent = total;

  const statsGrid = $('stats-grid');
  statsGrid.innerHTML = `
    <div class="stat-item"><div class="stat-num" style="color:var(--red)">${r.again}</div><div class="stat-label">Again</div></div>
    <div class="stat-item"><div class="stat-num" style="color:var(--orange)">${r.hard}</div><div class="stat-label">Hard</div></div>
    <div class="stat-item"><div class="stat-num" style="color:var(--yellow)">${r.good}</div><div class="stat-label">Good</div></div>
    <div class="stat-item"><div class="stat-num" style="color:var(--green)">${r.easy}</div><div class="stat-label">Easy</div></div>
  `;
  sessionComplete.classList.remove('hidden');
}

function backToDecks() {
  studyArea.classList.add('hidden');
  sessionComplete.classList.add('hidden');
  deckSection.classList.remove('hidden');
  renderDecks();
}

// ===== MANAGE DECKS MODAL =====
function openManageDecks() {
  renderManageList();
  $('modal-decks').classList.remove('hidden');
  $('new-deck-name').focus();
}

function closeManageDecks() { $('modal-decks').classList.add('hidden'); renderDecks(); }

function renderManageList() {
  const list = $('deck-manage-list');
  list.innerHTML = '';
  if (!state.decks.length) {
    list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:16px">No decks yet.</p>';
    return;
  }
  state.decks.forEach(deck => {
    const item = document.createElement('div');
    item.className = 'deck-manage-item';
    item.innerHTML = `
      <div class="deck-manage-info">
        <span class="deck-manage-name">${escHtml(deck.icon)} ${escHtml(deck.name)}</span>
        <span class="deck-manage-meta">${deck.cards.length} card${deck.cards.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="deck-manage-actions">
        <button class="btn-icon danger" data-id="${deck.id}" title="Delete deck">🗑️ Delete</button>
      </div>
    `;
    item.querySelector('[data-id]').addEventListener('click', () => deleteDeck(deck.id));
    list.appendChild(item);
  });
}

function addDeck() {
  const input = $('new-deck-name');
  const name = input.value.trim();
  if (!name) { input.focus(); return; }
  const icon = DECK_ICONS[Math.floor(Math.random() * DECK_ICONS.length)];
  state.decks.push({ id: uid(), name, icon, cards: [] });
  saveData();
  input.value = '';
  renderManageList();
  populateDeckSelect();
}

function deleteDeck(id) {
  if (!confirm('Delete this deck and all its cards?')) return;
  state.decks = state.decks.filter(d => d.id !== id);
  saveData();
  renderManageList();
  populateDeckSelect();
}

// ===== ADD CARD MODAL =====
function openAddCard() {
  $('modal-title').textContent = 'Add New Card';
  $('card-front').value = '';
  $('card-back').value  = '';
  populateDeckSelect();
  $('modal-card').classList.remove('hidden');
  $('card-front').focus();
}

function closeAddCard() { $('modal-card').classList.add('hidden'); }

function populateDeckSelect() {
  const sel = $('card-deck');
  sel.innerHTML = '';
  if (!state.decks.length) {
    sel.innerHTML = '<option disabled selected>No decks — create one first</option>';
    return;
  }
  state.decks.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id; opt.textContent = `${d.icon} ${d.name}`;
    sel.appendChild(opt);
  });
  // pre-select current study deck
  if (session.deckId) sel.value = session.deckId;
}

function saveCard() {
  const deckId = $('card-deck').value;
  const front  = $('card-front').value.trim();
  const back   = $('card-back').value.trim();
  if (!front || !back) { alert('Please fill in both sides of the card.'); return; }
  const deck = state.decks.find(d => d.id === deckId);
  if (!deck) { alert('Select a deck first.'); return; }
  deck.cards.push({ id: uid(), front, back });
  saveData();
  closeAddCard();
  renderDecks();
}

// ===== SHUFFLE =====
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ===== UTILS =====
function uid() { return Math.random().toString(36).slice(2, 10); }
function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== EVENT LISTENERS =====

// Flip on card click
flashcard.addEventListener('click', flipCard);

// Rating buttons
document.querySelectorAll('.rating-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const r = btn.dataset.rating;
    session.ratings[r]++;
    nextCard();
  });
});

// Navigation
$('btn-next').addEventListener('click', nextCard);
$('btn-prev').addEventListener('click', prevCard);
$('btn-back').addEventListener('click', backToDecks);
$('btn-back2').addEventListener('click', backToDecks);

// Shuffle
$('btn-shuffle').addEventListener('click', () => {
  shuffle(session.cards);
  session.index = 0;
  showCard();
});

// Restart
$('btn-restart').addEventListener('click', () => {
  sessionComplete.classList.add('hidden');
  startSession(session.deckId);
});

// Add card
$('btn-add').addEventListener('click', openAddCard);
$('btn-save-card').addEventListener('click', saveCard);
$('btn-close-modal').addEventListener('click', closeAddCard);
$('btn-cancel-modal').addEventListener('click', closeAddCard);

// Manage decks
$('btn-manage').addEventListener('click', openManageDecks);
$('btn-close-decks').addEventListener('click', closeManageDecks);
$('btn-add-deck').addEventListener('click', addDeck);
$('new-deck-name').addEventListener('keydown', e => { if (e.key === 'Enter') addDeck(); });

// Close modals on overlay click
$('modal-card').addEventListener('click', e => { if (e.target === $('modal-card')) closeAddCard(); });
$('modal-decks').addEventListener('click', e => { if (e.target === $('modal-decks')) closeManageDecks(); });

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if ($('modal-card').classList.contains('hidden') && $('modal-decks').classList.contains('hidden')) {
    if (studyArea.classList.contains('hidden')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipCard(); }
    if (e.key === 'ArrowRight') nextCard();
    if (e.key === 'ArrowLeft')  prevCard();
    if (e.key === '1') document.querySelector('[data-rating="again"]')?.click();
    if (e.key === '2') document.querySelector('[data-rating="hard"]')?.click();
    if (e.key === '3') document.querySelector('[data-rating="good"]')?.click();
    if (e.key === '4') document.querySelector('[data-rating="easy"]')?.click();
  }
});

// ===== INIT =====
renderDecks();
