// script.js
// requires quizData from questions.js

// === STATE & DATA ===
let currentQuestions = [];
let currentQuestionIndex = 0;
let score = 0;
let wrongAnswers = [];
let userStats = JSON.parse(localStorage.getItem('itpass_stats')) || {
  totalAnswered: 0,
  totalCorrect: 0,
  bookmarks: [], // array of question IDs
  wrongHistory: [], // array of question IDs
  categories: {
    strategy: { answered: 0, correct: 0 },
    management: { answered: 0, correct: 0 },
    technology: { answered: 0, correct: 0 }
  }
};

const categoryLabels = {
  strategy: 'ストラテジ系',
  management: 'マネジメント系',
  technology: 'テクノロジ系',
  all: '全問ランダム',
  wrong: '間違えた問題',
  bookmarked: 'ブックマーク'
};

// === DOM ELEMENTS ===
const views = document.querySelectorAll('.view');
const navLinks = document.querySelectorAll('.nav-link');
const promoBanner = document.getElementById('promo-banner');
const promoCloseBtn = document.getElementById('promo-close');
const hamburger = document.getElementById('hamburger');
const navLinksContainer = document.getElementById('nav-links');

// Quiz View Elements
const qNumEl = document.getElementById('question-number');
const qTextEl = document.getElementById('question-text');
const optionsGrid = document.getElementById('options-grid');
const currentEl = document.getElementById('quiz-current');
const totalEl = document.getElementById('quiz-total');
const progressBarFill = document.getElementById('progress-bar-fill');
const correctCountEl = document.getElementById('quiz-correct-count');
const catBadgeEl = document.getElementById('quiz-category-badge');
const bookmarkBtn = document.getElementById('quiz-bookmark-btn');
const explanationPanel = document.getElementById('explanation-panel');
const explanationText = document.getElementById('explanation-text');
const resultIcon = document.getElementById('result-icon');
const resultText = document.getElementById('result-text');
const nextBtn = document.getElementById('next-btn');

// Result View Elements
const resultScore = document.getElementById('result-score');
const resultTotal = document.getElementById('result-total');
const resultPercent = document.getElementById('result-percent');
const resultGrade = document.getElementById('result-grade');
const rsCorrect = document.getElementById('rs-correct');
const rsWrong = document.getElementById('rs-wrong');
const rsTotal = document.getElementById('rs-total');
const wrongItemsContainer = document.getElementById('wrong-items');
const wrongListSection = document.getElementById('wrong-list');

// === INITIALIZATION ===
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initPromoBanner();
  initStats();
});

// === PROMO BANNER ===
function initPromoBanner() {
  if (localStorage.getItem('promo_closed') === 'true') {
    promoBanner.style.display = 'none';
  }
  promoCloseBtn.addEventListener('click', () => {
    promoBanner.style.display = 'none';
    localStorage.setItem('promo_closed', 'true');
  });
}

// === NAVIGATION ===
function initNavigation() {
  // Navigation Links
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const viewId = link.getAttribute('data-view');
      switchView(viewId);
    });
  });

  // Buttons to Views
  document.getElementById('nav-start-btn').addEventListener('click', () => switchView('categories'));
  document.getElementById('hero-start-btn').addEventListener('click', () => switchView('categories'));
  document.getElementById('hero-categories-btn').addEventListener('click', () => switchView('categories'));
  document.getElementById('random-all-btn').addEventListener('click', () => startQuiz('all', 100));
  
  // Hamburger Menu
  hamburger.addEventListener('click', () => {
    navLinksContainer.style.display = navLinksContainer.style.display === 'flex' ? 'none' : 'flex';
  });

  // Start Quiz Buttons
  document.querySelectorAll('[data-start]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-start');
      let count = 0;
      if (['all', 'strategy', 'management', 'technology'].includes(mode)) {
        count = parseInt(document.getElementById(`count-${mode}`).value, 10);
      }
      startQuiz(mode, count);
    });
  });

  // Quiz View Actions
  document.getElementById('quiz-back').addEventListener('click', () => {
    if(confirm('クイズを中断して戻りますか？進行状況は保存されません。')) {
      switchView('categories');
    }
  });

  bookmarkBtn.addEventListener('click', toggleBookmark);
  nextBtn.addEventListener('click', handleNextQuestion);

  // Result View Actions
  document.getElementById('retry-btn').addEventListener('click', () => {
    // Retry same questions
    resetQuizState();
    loadQuestion();
    switchView('quiz');
  });
  document.getElementById('review-wrong-btn').addEventListener('click', () => {
    if (wrongAnswers.length === 0) return;
    currentQuestions = [...wrongAnswers];
    resetQuizState();
    loadQuestion();
    switchView('quiz');
  });
  document.getElementById('result-home-btn').addEventListener('click', () => switchView('home'));

  // Stats Actions
  document.getElementById('reset-stats-btn').addEventListener('click', () => {
    if(confirm('本当に学習成績をリセットしますか？この操作は取り消せません。')) {
      localStorage.removeItem('itpass_stats');
      location.reload();
    }
  });
}

function switchView(viewId) {
  views.forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${viewId}`).classList.add('active');
  window.scrollTo(0, 0);

  // Update Nav Active State
  navLinks.forEach(link => {
    if (link.getAttribute('data-view') === viewId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  if (viewId === 'stats') {
    updateStatsView();
  }
}

// === QUIZ LOGIC ===
function startQuiz(mode, count) {
  let pool = [];
  if (mode === 'all') {
    pool = [...quizData];
  } else if (['strategy', 'management', 'technology'].includes(mode)) {
    pool = quizData.filter(q => q.category === mode);
  } else if (mode === 'wrong') {
    pool = quizData.filter(q => userStats.wrongHistory.includes(q.id));
    if (pool.length === 0) {
      alert('間違えた問題はまだありません。');
      return;
    }
    count = pool.length; // all wrong
  } else if (mode === 'bookmarked') {
    pool = quizData.filter(q => userStats.bookmarks.includes(q.id));
    if (pool.length === 0) {
      alert('ブックマークした問題はまだありません。');
      return;
    }
    count = pool.length; // all bookmarked
  }

  // Shuffle and pick 'count' questions
  pool = shuffleArray(pool);
  if (count && count < pool.length) {
    pool = pool.slice(0, count);
  }

  currentQuestions = pool;
  resetQuizState();
  loadQuestion();
  switchView('quiz');
}

function resetQuizState() {
  currentQuestionIndex = 0;
  score = 0;
  wrongAnswers = [];
  correctCountEl.textContent = '0';
  totalEl.textContent = currentQuestions.length;
}

function loadQuestion() {
  const q = currentQuestions[currentQuestionIndex];
  
  // Update Header Info
  currentEl.textContent = currentQuestionIndex + 1;
  const progress = ((currentQuestionIndex) / currentQuestions.length) * 100;
  progressBarFill.style.width = `${progress}%`;
  
  // Setup Question Meta
  catBadgeEl.textContent = categoryLabels[q.category] || 'その他';
  
  // Check Bookmark state
  if (userStats.bookmarks.includes(q.id)) {
    bookmarkBtn.classList.add('active');
    bookmarkBtn.style.filter = 'none';
  } else {
    bookmarkBtn.classList.remove('active');
    bookmarkBtn.style.filter = 'grayscale(1)';
  }

  // Render Question
  qNumEl.textContent = currentQuestionIndex + 1;
  qTextEl.textContent = q.question;
  
  // Render Options
  optionsGrid.innerHTML = '';
  explanationPanel.classList.remove('visible');
  
  q.options.forEach((optText, index) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    
    const label = document.createElement('span');
    label.className = 'option-label';
    label.textContent = String.fromCharCode(65 + index); // A, B, C, D
    
    const textNode = document.createTextNode(optText);
    
    btn.appendChild(label);
    btn.appendChild(textNode);
    
    btn.addEventListener('click', () => handleAnswer(index, btn));
    optionsGrid.appendChild(btn);
  });
}

function handleAnswer(selectedIndex, selectedBtn) {
  const q = currentQuestions[currentQuestionIndex];
  const isCorrect = selectedIndex === q.answer;
  
  // Disable all options
  const allBtns = optionsGrid.querySelectorAll('.option-btn');
  allBtns.forEach(b => b.disabled = true);

  // Update Stats
  userStats.totalAnswered++;
  userStats.categories[q.category].answered++;
  
  if (isCorrect) {
    score++;
    correctCountEl.textContent = score;
    selectedBtn.classList.add('correct');
    
    userStats.totalCorrect++;
    userStats.categories[q.category].correct++;
    
    // Remove from wrong history if it was there
    userStats.wrongHistory = userStats.wrongHistory.filter(id => id !== q.id);
    
    // UI Feedback
    resultIcon.textContent = '✓';
    resultIcon.className = 'result-icon correct-icon';
    resultText.textContent = '正解！';
    resultText.className = 'result-text correct-text';
  } else {
    selectedBtn.classList.add('wrong');
    // Highlight correct answer
    allBtns[q.answer].classList.add('correct');
    wrongAnswers.push(q);
    
    // Add to wrong history if not already there
    if (!userStats.wrongHistory.includes(q.id)) {
      userStats.wrongHistory.push(q.id);
    }
    
    // UI Feedback
    resultIcon.textContent = '✕';
    resultIcon.className = 'result-icon wrong-icon';
    resultText.textContent = '不正解...';
    resultText.className = 'result-text wrong-text';
  }

  saveStats();

  // Show Explanation
  explanationText.innerHTML = q.explanation;
  if (currentQuestionIndex === currentQuestions.length - 1) {
    nextBtn.textContent = '結果を見る →';
  } else {
    nextBtn.textContent = '次の問題へ →';
  }
  
  explanationPanel.classList.add('visible');
  // Scroll to explanation
  explanationPanel.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

function handleNextQuestion() {
  currentQuestionIndex++;
  if (currentQuestionIndex < currentQuestions.length) {
    loadQuestion();
    window.scrollTo(0, 0);
  } else {
    showResult();
  }
}

function toggleBookmark() {
  const q = currentQuestions[currentQuestionIndex];
  const index = userStats.bookmarks.indexOf(q.id);
  
  if (index > -1) {
    userStats.bookmarks.splice(index, 1);
    bookmarkBtn.classList.remove('active');
    bookmarkBtn.style.filter = 'grayscale(1)';
  } else {
    userStats.bookmarks.push(q.id);
    bookmarkBtn.classList.add('active');
    bookmarkBtn.style.filter = 'none';
  }
  saveStats();
}

// === RESULT VIEW ===
function showResult() {
  switchView('result');
  const total = currentQuestions.length;
  const percent = Math.round((score / total) * 100);
  
  resultScore.textContent = score;
  resultTotal.textContent = total;
  resultPercent.textContent = percent;
  
  rsCorrect.textContent = score;
  rsWrong.textContent = total - score;
  rsTotal.textContent = total;
  
  // Grade Styling
  if (percent >= 80) {
    resultGrade.textContent = 'S: すばらしい！合格確実レベルです。';
    resultGrade.className = 'result-grade grade-excellent';
  } else if (percent >= 60) {
    resultGrade.textContent = 'A: 合格ライン！さらに精度を高めましょう。';
    resultGrade.className = 'result-grade grade-good';
  } else {
    resultGrade.textContent = 'B: もう一息！苦手分野を復習しましょう。';
    resultGrade.className = 'result-grade grade-fair';
  }

  // Render Wrong Items
  if (wrongAnswers.length > 0) {
    wrongListSection.style.display = 'block';
    wrongItemsContainer.innerHTML = '';
    wrongAnswers.forEach(q => {
      const el = document.createElement('div');
      el.className = 'wrong-item';
      
      const title = document.createElement('div');
      title.className = 'wrong-item-q';
      title.textContent = `Q. ${q.question}`;
      
      const ans = document.createElement('div');
      ans.className = 'wrong-item-correct';
      ans.textContent = `正解: ${q.options[q.answer]}`;
      
      el.appendChild(title);
      el.appendChild(ans);
      wrongItemsContainer.appendChild(el);
    });
  } else {
    wrongListSection.style.display = 'none';
  }
}

// === STATS & STORAGE ===
function saveStats() {
  localStorage.setItem('itpass_stats', JSON.stringify(userStats));
}

function initStats() {
  // initial load handled at top
}

function updateStatsView() {
  const tA = userStats.totalAnswered;
  const tC = userStats.totalCorrect;
  const acc = tA > 0 ? Math.round((tC / tA) * 100) : 0;
  
  document.getElementById('stat-total-answered').textContent = tA;
  document.getElementById('stat-total-correct').textContent = tC;
  document.getElementById('stat-accuracy').textContent = `${acc}%`;
  document.getElementById('stat-bookmarks').textContent = userStats.bookmarks.length;
  
  // Category Rates
  ['strategy', 'management', 'technology'].forEach(cat => {
    const cA = userStats.categories[cat].answered;
    const cC = userStats.categories[cat].correct;
    const cAcc = cA > 0 ? Math.round((cC / cA) * 100) : 0;
    
    const rateEl = document.getElementById(`cs-${cat}-rate`);
    const barEl = document.getElementById(`cs-${cat}-bar`);
    
    if (cA > 0) {
      rateEl.textContent = `${cAcc}%`;
      barEl.style.width = `${cAcc}%`;
    } else {
      rateEl.textContent = '-%';
      barEl.style.width = '0%';
    }
  });
}

// === UTILS ===
function shuffleArray(array) {
  let arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
