const home = document.querySelector('.exercise-section');
const game = document.querySelector('.game-screen');
const result = document.querySelector('.result-screen');
const memoryScreen = document.querySelector('.memory-screen');
const wordsScreen = document.querySelector('.words-screen');
const changeScreen = document.querySelector('.change-screen');
const lettersScreen = document.querySelector('.letters-screen');
const guessWordScreen = document.querySelector('.guess-word-screen');
const pairsScreen = document.querySelector('.pairs-screen');
const oddScreen = document.querySelector('.odd-screen');
const categoryScreen = document.querySelector('.category-screen');
const sequenceScreen = document.querySelector('.sequence-screen');
const timeScreen = document.querySelector('.time-screen');
const historyScreen = document.querySelector('.history-screen');
const achievementsScreen = document.querySelector('.achievements-screen');
const activeExerciseTitle = document.querySelector('#active-exercise-title');
const homeBrand = document.querySelector('#home-brand');
const exerciseBack = document.querySelector('#exercise-back');
const exerciseHeaderStatus = document.querySelector('#exercise-header-status');
const headerProgressFill = document.querySelector('#header-progress-fill');
const headerProgressText = document.querySelector('#header-progress-text');
const headerErrors = document.querySelector('#header-errors');
const homeScore = document.querySelector('#home-score');
const homeScoreValue = document.querySelector('#home-score-value');
const homeScoreMedal = document.querySelector('#home-score-medal');
const achievementToast = document.querySelector('#achievement-toast');
const equation = document.querySelector('.equation');
const answers = document.querySelector('#answers');
const feedback = document.querySelector('#answer-feedback');
const questionNumber = document.querySelector('#question-number');
const mistakesNumber = document.querySelector('#mistakes-number');
const progressBar = document.querySelector('#progress-bar');
const TOTAL_QUESTIONS = 10;
let questions = [];
let currentQuestion = 0;
let mistakes = 0;
let advanceTimer;
let activeExercise = 'count';
let memoryRound = 0;
let memoryMistakes = 0;
let wordsRound = 0;
let wordsMistakes = 0;
let memorySequence = [];
let wordsSequence = [];
let changeRound = 0;
let changeMistakes = 0;
let changeSequence = [];
let lettersRound = 0;
let lettersMistakes = 0;
let lettersSequence = [];
let pairsRound = 0;
let pairsMistakes = 0;
let pairsSequence = [];
let selectedPairCards = [];
let matchedPairs = 0;
let pairsLocked = false;
let oddRound = 0, oddMistakes = 0, oddSequence = [], oddHadMistake = false;
let pairsPreview = false;
let activeSession;
let sessionWriteQueue = Promise.resolve();
let countRoundHadMistake = false;
let memoryRoundHadMistake = false;
let wordsRoundHadMistake = false;
let changeRoundHadMistake = false;
let lettersRoundHadMistake = false;
let guessWordRound = 0;
let guessWordMistakes = 0;
let guessWordSequence = [];
let guessWordMissingIndex = 0;
let guessWordRoundHadMistake = false;
let pairsRoundHadMistake = false;
let categoryRound = 0, categoryMistakes = 0, categorySequence = [], categoryRoundHadMistake = false;
let sequenceRound = 0, sequenceMistakes = 0, sequenceItems = [], sequenceRoundHadMistake = false;
let timeRound = 0, timeMistakes = 0, timeItems = [], timeRoundHadMistake = false;

const medals = [
  [50, 'Первый шаг', '🌱'], [100, 'Добрый старт', '⭐'], [150, 'Внимательный', '🔎'], [200, 'Уверенный', '🏅'],
  [300, 'Знаток', '🧠'], [400, 'Искатель', '🧭'], [500, 'Мастер дня', '🌞'],
  [750, 'Серебряный ум', '🥈'], [1000, 'Золотой ум', '🥇'],
  [1500, 'Хранитель памяти', '🦉'], [2000, 'Чемпион привычки', '🏆'], [2500, 'Мудрый советчик', '📚'],
  [3000, 'Звезда', '🌟'], [3500, 'Сила мысли', '💎'], [4000, 'Большая победа', '🎖️'],
  [4500, 'Настоящий мастер', '👑'], [5000, 'Легенда', '🚀'],
  [6000, 'Лунный первопроходец', '🌙'], [7000, 'Покоритель планет', '🪐'],
  [8000, 'Звёздный капитан', '🧑‍🚀'], [9000, 'Мудрец галактики', '🌌'],
  [10000, 'Легенда Вселенной', '✨']
];
const achievementStorageKey = 'agiliko-achievements-v1';
let achievementToastTimer;
let isAchievementsView = false;
const firstTryPoints = { memory: 2, change: 2, 'guess-word': 2, sequence: 2 };
let soundContext;

function getCurrentMedalProgress() {
  const index = medals.findIndex(([points]) => achievements.points < points);
  const medalIndex = index === -1 ? medals.length - 1 : index;
  const previousThreshold = index <= 0 ? 0 : medals[index - 1][0];
  const requiredPoints = medals[medalIndex][0];
  const progress = index === -1 ? 1 : Math.max(0, Math.min(1, (achievements.points - previousThreshold) / (requiredPoints - previousThreshold)));
  return { medalIndex, progress };
}

function prepareSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  soundContext ||= new AudioContext();
  if (soundContext.state === 'suspended') soundContext.resume().catch(() => {});
  return soundContext;
}

function playSound(notes) {
  const context = prepareSound();
  if (!context) return;
  const start = context.currentTime + .03;
  notes.forEach(([frequency, offset, duration]) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(.11, start + offset + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, start + offset + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start + offset); oscillator.stop(start + offset + duration + .03);
  });
}

function playCompletionSound() { playSound([[523.25, 0, .22], [659.25, .1, .26], [783.99, .2, .42]]); }
function playMedalSound() { playSound([[523.25, 0, .16], [659.25, .09, .18], [783.99, .18, .22], [1046.5, .28, .55]]); }

function loadAchievements() {
  try {
    return { points: 0, correct: 0, errors: 0, ...JSON.parse(localStorage.getItem(achievementStorageKey) || '{}') };
  } catch {
    return { points: 0, correct: 0, errors: 0 };
  }
}

let achievements = loadAchievements();

function renderAchievementSummary() {
  const { medalIndex, progress } = getCurrentMedalProgress();
  const currentMedal = medals[medalIndex];
  homeScoreValue.textContent = `${achievements.points} баллов`;
  homeScoreMedal.textContent = currentMedal[2];
  homeScoreMedal.hidden = false;
  homeScoreMedal.style.setProperty('--medal-progress', `${Math.round(progress * 100)}%`);
  homeScoreMedal.classList.toggle('is-pending', progress === 0);
  homeScore.setAttribute('aria-label', `Ваши баллы: ${achievements.points}. Открыть награды`);
}

function showAchievementToast(medal) {
  achievementToast.innerHTML = `<span aria-hidden="true">${medal[2]}</span><div><b>Новая награда!</b><br>${medal[1]} — ${medal[0]} баллов</div>`;
  achievementToast.hidden = false;
  playMedalSound();
  window.clearTimeout(achievementToastTimer);
  achievementToastTimer = window.setTimeout(() => { achievementToast.hidden = true; }, 5000);
}

function recordAchievement(isCorrect, points = 1) {
  const previousPoints = achievements.points;
  achievements = {
    ...achievements,
    points: achievements.points + (isCorrect ? points : -1),
    correct: achievements.correct + (isCorrect ? 1 : 0),
    errors: achievements.errors + (isCorrect ? 0 : 1)
  };
  localStorage.setItem(achievementStorageKey, JSON.stringify(achievements));
  renderAchievementSummary();
  const unlockedMedal = medals.find(([points]) => previousPoints < points && achievements.points >= points);
  if (unlockedMedal) showAchievementToast(unlockedMedal);
}

function recordRoundResult(hadMistake) {
  if (!hadMistake) recordAchievement(true, firstTryPoints[activeExercise] || 1);
}

function showAchievements() {
  window.clearTimeout(advanceTimer);
  abandonActiveSession();
  isAchievementsView = true;
  activeExerciseTitle.textContent = 'Ваши награды';
  activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; guessWordScreen.hidden = true; pairsScreen.hidden = true; oddScreen.hidden = true; categoryScreen.hidden = true; sequenceScreen.hidden = true; timeScreen.hidden = true; historyScreen.hidden = true; achievementsScreen.hidden = false;
  document.querySelector('.topbar').classList.add('is-achievements');
  renderAchievementSummary();
  const grid = document.querySelector('#medals-grid');
  const { medalIndex, progress } = getCurrentMedalProgress();
  grid.innerHTML = medals.map(([points, title, icon], index) => {
    const unlocked = achievements.points >= points;
    const isProgressing = index === medalIndex && progress > 0 && progress < 1;
    return `<article class="medal${unlocked ? ' is-unlocked' : ''}${isProgressing ? ' is-progressing' : ''}"${isProgressing ? ` style="--medal-progress: ${Math.round(progress * 100)}%"` : ''}><span class="medal-icon" aria-hidden="true">${icon}</span><h2>${title}</h2><p>${unlocked ? 'Получена' : `${points} баллов`}</p></article>`;
  }).join('');
}

const countProgress = ['#question-number', '#mistakes-number', '#progress-bar'];
const topbarProgressSources = {
  count: countProgress, 'simple-count': countProgress,
  memory: ['#memory-round', '#memory-mistakes', '#memory-progress'],
  words: ['#words-round', '#words-mistakes', '#words-progress'], change: ['#change-round', '#change-mistakes', '#change-progress'],
  letters: ['#letters-round', '#letters-mistakes', '#letters-progress'], 'guess-word': ['#guess-word-round', '#guess-word-mistakes', '#guess-word-progress'],
  pairs: ['#pairs-round', '#pairs-mistakes', '#pairs-progress'], odd: ['#odd-round', '#odd-mistakes', '#odd-progress'],
  category: ['#category-round', '#category-mistakes', '#category-progress'], sequence: ['#sequence-round', '#sequence-mistakes', '#sequence-progress'],
  time: ['#time-round', '#time-mistakes', '#time-progress']
};

function syncExerciseTopbar() {
  const isExercise = !activeExerciseTitle.hidden && !isAchievementsView;
  const isActivityView = isExercise || isAchievementsView;
  homeBrand.hidden = isActivityView; exerciseBack.hidden = !isActivityView; exerciseHeaderStatus.hidden = !isExercise;
  document.querySelector('.profile-button').hidden = isActivityView;
  homeScore.hidden = isExercise;
  if (!isExercise || !topbarProgressSources[activeExercise]) return;
  const [roundSelector, mistakesSelector, progressSelector] = topbarProgressSources[activeExercise];
  const round = document.querySelector(roundSelector).textContent;
  const mistakes = document.querySelector(mistakesSelector).textContent;
  const progress = document.querySelector(progressSelector).style.width || '0%';
  headerProgressText.textContent = `${round}/10`; headerProgressFill.style.width = progress === '0%' ? '0' : `calc(${progress} + 2px)`;
  headerErrors.textContent = mistakes; headerErrors.setAttribute('aria-label', `Ошибок: ${mistakes}`);
}

const historyDatabase = new Promise((resolve, reject) => {
  const request = indexedDB.open('agiliko-history', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('sessions', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function renderExerciseFrequency() {
  const cards = [...document.querySelectorAll('.exercise-card[data-exercise]')];
  cards.forEach(card => {
    let indicator = card.querySelector('.card-frequency');
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = 'card-frequency';
      indicator.setAttribute('aria-hidden', 'true');
      indicator.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
      card.append(indicator);
    }
  });

  try {
    await sessionWriteQueue;
    const db = await historyDatabase;
    const sessions = await new Promise((resolve, reject) => {
      const request = db.transaction('sessions', 'readonly').objectStore('sessions').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const totals = sessions.reduce((counts, session) => {
      if (session.status === 'completed' || session.status === undefined) {
        counts[session.exercise] = (counts[session.exercise] || 0) + 1;
      }
      return counts;
    }, {});
    const maximum = Math.max(0, ...Object.values(totals));

    cards.forEach(card => {
      const title = card.querySelector('.card-title').textContent.trim();
      const count = totals[title] || 0;
      const frequency = maximum === 0 ? 0 : count / maximum;
      const level = maximum === 0 ? 0 : Math.max(1, Math.ceil(frequency * 6));
      const saturation = 35 + Math.round(frequency * 20);
      const lightness = 47 - Math.round(frequency * 14);
      card.style.setProperty('--frequency-fill', `hsl(171 ${saturation}% ${lightness}%)`);
      card.querySelectorAll('.card-frequency i').forEach((segment, index) => {
        segment.classList.toggle('is-filled', index < level);
      });
      const frequencyText = count === 0 ? 'ещё не проходили' : `частота занятий: ${level} из 6`;
      card.setAttribute('aria-label', `${title}, ${frequencyText}`);
    });
  } catch {
    // The exercise selection remains available even if the local history cannot be read.
  }
}

function saveSessionSnapshot(session) {
  const snapshot = { ...session };
  sessionWriteQueue = sessionWriteQueue.then(async () => {
    const db = await historyDatabase;
    await new Promise((resolve, reject) => {
      const transaction = db.transaction('sessions', 'readwrite');
      transaction.objectStore('sessions').put(snapshot);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });
  return sessionWriteQueue;
}

function beginSession(exercise) {
  const now = new Date().toISOString();
  activeSession = { id: crypto.randomUUID(), exercise, total: TOTAL_QUESTIONS, completed: 0, successful: 0, mistakes: 0, startedAt: now, completedAt: now, status: 'in_progress' };
  return saveSessionSnapshot(activeSession);
}

function updateActiveSession(completed, successful, mistakes) {
  if (!activeSession) return Promise.resolve();
  activeSession = { ...activeSession, completed, successful, mistakes, completedAt: new Date().toISOString() };
  return saveSessionSnapshot(activeSession);
}

function closeSession(status, completed, successful, mistakes) {
  if (!activeSession) return;
  const session = { ...activeSession, completed, successful, mistakes, status, completedAt: new Date().toISOString() };
  activeSession = undefined;
  if (status === 'completed') playCompletionSound();
  return saveSessionSnapshot(session);
}

function abandonActiveSession() {
  if (!activeSession) return;
  const progress = activeExercise === 'time' ? timeRound : activeExercise === 'category' ? categoryRound : activeExercise === 'sequence' ? sequenceRound : activeExercise === 'odd' ? oddRound : activeExercise === 'memory' ? memoryRound : activeExercise === 'words' ? wordsRound : activeExercise === 'change' ? changeRound : activeExercise === 'letters' ? lettersRound : activeExercise === 'guess-word' ? guessWordRound : activeExercise === 'pairs' ? pairsRound : currentQuestion;
  const errors = activeExercise === 'time' ? timeMistakes : activeExercise === 'category' ? categoryMistakes : activeExercise === 'sequence' ? sequenceMistakes : activeExercise === 'odd' ? oddMistakes : activeExercise === 'memory' ? memoryMistakes : activeExercise === 'words' ? wordsMistakes : activeExercise === 'change' ? changeMistakes : activeExercise === 'letters' ? lettersMistakes : activeExercise === 'guess-word' ? guessWordMistakes : activeExercise === 'pairs' ? pairsMistakes : mistakes;
  return closeSession('abandoned', progress, activeSession.successful, errors);
}

async function showHistory() {
  window.clearTimeout(advanceTimer);
  isAchievementsView = false;
  document.querySelector('.topbar').classList.remove('is-achievements');
  activeExerciseTitle.hidden = true;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; guessWordScreen.hidden = true; pairsScreen.hidden = true; oddScreen.hidden = true; categoryScreen.hidden = true; sequenceScreen.hidden = true; timeScreen.hidden = true; achievementsScreen.hidden = true; historyScreen.hidden = false;
  homeScore.hidden = true; document.querySelector('.profile-button').hidden = true;
  await sessionWriteQueue;
  const db = await historyDatabase;
  const request = db.transaction('sessions', 'readonly').objectStore('sessions').getAll();
  request.onsuccess = () => {
    const sessions = request.result.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const list = document.querySelector('#history-list'); const empty = document.querySelector('#history-empty');
    list.innerHTML = ''; empty.hidden = sessions.length !== 0;
    sessions.forEach(session => {
      const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(session.completedAt || session.startedAt));
      const item = document.createElement('article'); item.className = 'history-item';
      const status = session.status !== 'completed' && session.status !== undefined ? '<em>Не завершено</em>' : '';
      const completed = session.completed ?? session.successful;
      item.innerHTML = `<div><h2>${session.exercise} ${status}</h2><p>${date}</p></div><div class="history-stats"><span><b>${completed} из ${session.total}</b> пройдено</span><span><b>${session.successful}</b> успешно</span><span><b>${session.mistakes}</b> ошибок</span></div>`;
      list.append(item);
    });
  };
}
const memoryPictures = [
  { icon: '🍎', name: 'яблоко' }, { icon: '🔑', name: 'ключ' }, { icon: '☕', name: 'чашка' },
  { icon: '🌼', name: 'цветок' }, { icon: '⌚', name: 'часы' }, { icon: '☂️', name: 'зонт' },
  { icon: '🐈', name: 'кошка' }, { icon: '🚲', name: 'велосипед' }, { icon: '📘', name: 'книга' },
  { icon: '🥖', name: 'хлеб' }, { icon: '👓', name: 'очки' }, { icon: '⚽', name: 'мяч' },
  { icon: '🍌', name: 'банан' }, { icon: '🍓', name: 'клубника' }, { icon: '🥕', name: 'морковь' },
  { icon: '🧤', name: 'перчатка' }, { icon: '🧢', name: 'кепка' }, { icon: '🧦', name: 'носок' },
  { icon: '🪥', name: 'зубная щётка' }, { icon: '🕯️', name: 'свеча' }, { icon: '🧸', name: 'игрушка' },
  { icon: '🎈', name: 'шарик' }, { icon: '🎁', name: 'подарок' }, { icon: '🧩', name: 'пазл' },
  { icon: '🪴', name: 'растение' }, { icon: '🍽️', name: 'тарелка' }, { icon: '🧼', name: 'мыло' },
  { icon: '🧳', name: 'чемодан' }, { icon: '📞', name: 'телефон' }, { icon: '🔔', name: 'звонок' },
  { icon: '🍐', name: 'груша' }, { icon: '🍊', name: 'апельсин' }, { icon: '🍋', name: 'лимон' },
  { icon: '🍇', name: 'виноград' }, { icon: '🍉', name: 'арбуз' }, { icon: '🍒', name: 'вишня' },
  { icon: '🍍', name: 'ананас' }, { icon: '🍅', name: 'помидор' }, { icon: '🥔', name: 'картофель' },
  { icon: '🥒', name: 'огурец' }, { icon: '🧅', name: 'лук' }, { icon: '🧄', name: 'чеснок' },
  { icon: '🌽', name: 'кукуруза' }, { icon: '🥬', name: 'капуста' }, { icon: '🥦', name: 'брокколи' },
  { icon: '🫑', name: 'перец' }, { icon: '🥄', name: 'ложка' }, { icon: '🍴', name: 'вилка' },
  { icon: '🔪', name: 'нож' }, { icon: '🫖', name: 'чайник' }, { icon: '🥛', name: 'молоко' },
  { icon: '📷', name: 'фотоаппарат' }, { icon: '💡', name: 'лампа' }, { icon: '🔦', name: 'фонарик' },
  { icon: '🪞', name: 'зеркало' }, { icon: '🛏️', name: 'кровать' }, { icon: '🪑', name: 'стул' },
  { icon: '🛋️', name: 'диван' }, { icon: '🚪', name: 'дверь' }, { icon: '🪟', name: 'окно' },
  { icon: '🧹', name: 'метла' }, { icon: '🪣', name: 'ведро' }, { icon: '🧺', name: 'корзина' },
  { icon: '🧻', name: 'бумага' }, { icon: '🧽', name: 'губка' }, { icon: '👕', name: 'футболка' },
  { icon: '👖', name: 'брюки' }, { icon: '👗', name: 'платье' }, { icon: '👒', name: 'шляпа' },
  { icon: '👟', name: 'кроссовки' }, { icon: '👢', name: 'сапоги' }, { icon: '👜', name: 'сумка' },
  { icon: '🎒', name: 'рюкзак' }, { icon: '🧣', name: 'шарф' }, { icon: '👔', name: 'галстук' },
  { icon: '🔨', name: 'молоток' }, { icon: '🪚', name: 'пила' }, { icon: '🪛', name: 'отвёртка' },
  { icon: '🪜', name: 'лестница' }, { icon: '✂️', name: 'ножницы' }, { icon: '🖊️', name: 'ручка' },
  { icon: '📏', name: 'линейка' }, { icon: '🔒', name: 'замок' }, { icon: '✏️', name: 'карандаш' },
  { icon: '📎', name: 'скрепка' }, { icon: '🚗', name: 'машина' }, { icon: '🚌', name: 'автобус' },
  { icon: '🚕', name: 'такси' }, { icon: '🚂', name: 'поезд' }, { icon: '🚢', name: 'корабль' },
  { icon: '🚜', name: 'трактор' }, { icon: '🚚', name: 'грузовик' }, { icon: '🛴', name: 'самокат' },
  { icon: '🎸', name: 'гитара' }, { icon: '🎹', name: 'пианино' }, { icon: '🥁', name: 'барабан' },
  { icon: '🎻', name: 'скрипка' }, { icon: '🔋', name: 'батарейка' }, { icon: '🧭', name: 'компас' },
  { icon: '🍑', name: 'персик' }, { icon: '🥝', name: 'киви' }, { icon: '🥥', name: 'кокос' },
  { icon: '🍆', name: 'баклажан' }, { icon: '🎃', name: 'тыква' }, { icon: '🍄', name: 'гриб' },
  { icon: '🥚', name: 'яйцо' }, { icon: '🧀', name: 'сыр' }, { icon: '🧈', name: 'масло' },
  { icon: '🥞', name: 'блины' }, { icon: '🥐', name: 'круассан' }, { icon: '🥨', name: 'крендель' },
  { icon: '🍯', name: 'мёд' }, { icon: '🍫', name: 'шоколад' }, { icon: '🍬', name: 'конфета' },
  { icon: '🍪', name: 'печенье' }, { icon: '🎂', name: 'торт' }, { icon: '🍦', name: 'мороженое' },
  { icon: '🍕', name: 'пицца' }, { icon: '🥪', name: 'бутерброд' }, { icon: '🥗', name: 'салат' },
  { icon: '🥜', name: 'арахис' }, { icon: '🧂', name: 'соль' }, { icon: '🍿', name: 'попкорн' },
  { icon: '🐕', name: 'собака' }, { icon: '🐇', name: 'кролик' }, { icon: '🐿️', name: 'белка' },
  { icon: '🐘', name: 'слон' }, { icon: '🦒', name: 'жираф' }, { icon: '🦓', name: 'зебра' },
  { icon: '🐪', name: 'верблюд' }, { icon: '🦔', name: 'ёж' }, { icon: '🐢', name: 'черепаха' },
  { icon: '🐄', name: 'корова' }, { icon: '🐎', name: 'лошадь' }, { icon: '🐖', name: 'свинья' },
  { icon: '🐑', name: 'овца' }, { icon: '🐐', name: 'коза' }, { icon: '🐓', name: 'петух' },
  { icon: '🦆', name: 'утка' }, { icon: '🦢', name: 'лебедь' }, { icon: '🦉', name: 'сова' },
  { icon: '🐧', name: 'пингвин' }, { icon: '🦜', name: 'попугай' }, { icon: '🦚', name: 'павлин' },
  { icon: '🐬', name: 'дельфин' }, { icon: '🐳', name: 'кит' }, { icon: '🐙', name: 'осьминог' },
  { icon: '🦀', name: 'краб' }, { icon: '🐌', name: 'улитка' }, { icon: '🐸', name: 'лягушка' },
  { icon: '🦋', name: 'бабочка' }, { icon: '🐝', name: 'пчела' }, { icon: '🐜', name: 'муравей' },
  { icon: '🦊', name: 'лиса' }, { icon: '🦁', name: 'лев' }, { icon: '🐼', name: 'панда' },
  { icon: '🌵', name: 'кактус' }, { icon: '🌴', name: 'пальма' }, { icon: '🌲', name: 'ель' },
  { icon: '🍁', name: 'лист' }, { icon: '🌰', name: 'каштан' }, { icon: '🌾', name: 'колос' },
  { icon: '☀️', name: 'солнце' }, { icon: '🌙', name: 'луна' }, { icon: '🌈', name: 'радуга' },
  { icon: '❄️', name: 'снежинка' }, { icon: '☁️', name: 'облако' }, { icon: '⛄', name: 'снеговик' },
  { icon: '✈️', name: 'самолёт' }, { icon: '🚁', name: 'вертолёт' }, { icon: '🚀', name: 'ракета' },
  { icon: '🛶', name: 'лодка' }, { icon: '🏍️', name: 'мотоцикл' }, { icon: '🚦', name: 'светофор' },
  { icon: '⚓', name: 'якорь' }, { icon: '🛷', name: 'санки' }, { icon: '⛸️', name: 'конёк' },
  { icon: '🎿', name: 'лыжи' }, { icon: '🎯', name: 'мишень' }, { icon: '🏓', name: 'ракетка' },
  { icon: '🎺', name: 'труба' }, { icon: '🎷', name: 'саксофон' }, { icon: '🎤', name: 'микрофон' },
  { icon: '🎧', name: 'наушники' }, { icon: '📻', name: 'радио' }, { icon: '📺', name: 'телевизор' },
  { icon: '💻', name: 'ноутбук' }, { icon: '🖨️', name: 'принтер' }, { icon: '💿', name: 'диск' },
  { icon: '🖌️', name: 'кисть' }, { icon: '🎨', name: 'палитра' }, { icon: '✉️', name: 'конверт' },
  { icon: '📦', name: 'коробка' }, { icon: '📅', name: 'календарь' }, { icon: '🧵', name: 'нитки' },
  { icon: '🧶', name: 'клубок' }, { icon: '🧷', name: 'булавка' }, { icon: '💍', name: 'кольцо' },
  { icon: '👑', name: 'корона' }, { icon: '🏆', name: 'кубок' }
];
let rememberedPictures = [];

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function createNewSequence(storageKey, count) {
  let sequence = shuffle(memoryPictures).slice(0, count);
  const previous = localStorage.getItem(storageKey);
  let signature = sequence.map(item => item.name).join('|');
  while (signature === previous) {
    sequence = shuffle(memoryPictures).slice(0, count);
    signature = sequence.map(item => item.name).join('|');
  }
  localStorage.setItem(storageKey, signature);
  return sequence;
}

function createQuestion(operation) {
  let left, right, answer, symbol;
  if (operation === 'add') {
    // В примере может быть только одно двузначное число.
    left = random(5, 39); right = random(2, 9); answer = left + right; symbol = '+';
  } else if (operation === 'subtract') {
    left = random(18, 70); right = random(3, 9); answer = left - right; symbol = '−';
  } else if (operation === 'multiply') {
    left = random(2, 10); right = random(2, 10); answer = left * right; symbol = '×';
  } else {
    right = random(2, 10); answer = random(2, 10); left = right * answer; symbol = '÷';
  }
  const alternatives = new Set([answer]);
  while (alternatives.size < 4) {
    const shift = random(1, Math.max(3, Math.round(answer * .35))) * (Math.random() < .5 ? -1 : 1);
    const option = answer + shift;
    if (option > 0) alternatives.add(option);
  }
  return { text: `${left} ${symbol} ${right}`, answer, options: shuffle([...alternatives]) };
}

function createExercise() {
  const operations = shuffle(['add', 'subtract', 'multiply', 'divide', 'add', 'subtract', 'multiply', 'divide', 'add', 'subtract']);
  return operations.map(createQuestion);
}

function createSimpleExercise() {
  const sums = [], differences = [];
  for (let left = 1; left <= 10; left++) {
    for (let right = 1; right <= left; right++) {
      if (left + right <= 10) sums.push({ text: `${left} + ${right}`, answer: left + right });
      differences.push({ text: `${left} − ${right}`, answer: left - right });
    }
  }
  const half = Math.floor(TOTAL_QUESTIONS / 2);
  const selected = [...shuffle(sums).slice(0, half), ...shuffle(differences).slice(0, TOTAL_QUESTIONS - half)];
  const numbers = Array.from({ length: 11 }, (_, index) => index);
  return shuffle(selected).map(({ text, answer }) => {
    const distractors = shuffle(numbers.filter(number => number !== answer)).slice(0, 3);
    return { text, answer, options: shuffle([answer, ...distractors]) };
  });
}

async function showHome() {
  window.clearTimeout(advanceTimer);
  await abandonActiveSession();
  isAchievementsView = false;
  document.querySelector('.topbar').classList.remove('is-achievements');
  activeExerciseTitle.hidden = true;
  game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; guessWordScreen.hidden = true; pairsScreen.hidden = true; oddScreen.hidden = true; categoryScreen.hidden = true; sequenceScreen.hidden = true; timeScreen.hidden = true; historyScreen.hidden = true; achievementsScreen.hidden = true; home.hidden = false;
  homeScore.hidden = false; document.querySelector('.profile-button').hidden = false; renderAchievementSummary();
  renderExerciseFrequency();
}

function startExercise(exercise) {
  window.clearTimeout(advanceTimer);
  activeExercise = exercise;
  const simple = exercise === 'simple-count';
  activeExerciseTitle.textContent = simple ? 'Простой счёт' : 'Быстрый счёт';
  questions = simple ? createSimpleExercise() : createExercise();
  currentQuestion = 0; mistakes = 0; countRoundHadMistake = false;
  activeExerciseTitle.hidden = false;
  beginSession(activeExerciseTitle.textContent);
  home.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; game.hidden = false;
  renderQuestion();
}

function renderQuestion() {
  countRoundHadMistake = false;
  const question = questions[currentQuestion];
  equation.textContent = question.text;
  questionNumber.textContent = currentQuestion + 1;
  mistakesNumber.textContent = mistakes;
  progressBar.style.width = `${(currentQuestion / TOTAL_QUESTIONS) * 100}%`;
  feedback.textContent = '';
  feedback.className = 'answer-feedback';
  answers.innerHTML = '';
  answers.classList.remove('is-answered');
  question.options.forEach(option => {
    const button = document.createElement('button');
    button.className = 'answer-button'; button.type = 'button'; button.textContent = option;
    button.addEventListener('click', () => chooseAnswer(button, option));
    answers.append(button);
  });
}

function chooseAnswer(button, option) {
  const question = questions[currentQuestion];
  if (option !== question.answer) {
    if (!button.classList.contains('is-wrong')) mistakes += 1;
    button.classList.add('is-wrong'); button.disabled = true;
    mistakesNumber.textContent = mistakes;
    feedback.textContent = 'Неверно. Попробуйте ещё раз.';
    feedback.className = 'answer-feedback is-wrong';
    countRoundHadMistake = true;
    recordAchievement(false);
    updateActiveSession(currentQuestion, activeSession.successful, mistakes);
    return;
  }
  answers.querySelectorAll('button').forEach(item => item.disabled = true);
  answers.classList.add('is-answered');
  button.classList.add('is-correct');
  recordRoundResult(countRoundHadMistake);
  feedback.textContent = 'Верно! Отличная работа.';
  feedback.className = 'answer-feedback is-correct';
  progressBar.style.width = `${((currentQuestion + 1) / TOTAL_QUESTIONS) * 100}%`;
  updateActiveSession(currentQuestion + 1, activeSession.successful + (countRoundHadMistake ? 0 : 1), mistakes);
  advanceTimer = window.setTimeout(() => {
    currentQuestion += 1;
    currentQuestion === TOTAL_QUESTIONS ? finishExercise() : renderQuestion();
  }, 1300);
}

function finishExercise() {
  game.hidden = true; result.hidden = false;
  closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, mistakes);
  const flawless = mistakes === 0;
  document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = flawless
    ? 'Вы решили все 10 примеров без ошибок. Так держать!'
    : 'Вы дошли до конца — это уже отличный результат.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS;
  document.querySelector('#result-mistakes-number').textContent = mistakes;
}

document.querySelector('[data-exercise="fast-count"]')?.addEventListener('click', () => startExercise('count'));
document.querySelector('[data-exercise="simple-count"]')?.addEventListener('click', () => startExercise('simple-count'));
function startMemoryExercise() {
  window.clearTimeout(advanceTimer);
  activeExercise = 'memory';
  memoryRoundHadMistake = false;
  if (!memoryScreen.hidden && memoryRound === TOTAL_QUESTIONS) {
    finishMemoryExercise();
    return;
  }
  activeExerciseTitle.textContent = 'Предметы и порядок';
  activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; memoryScreen.hidden = false;
  rememberedPictures = memorySequence.slice(memoryRound * 3, memoryRound * 3 + 3);
  const memoryItems = document.querySelector('#memory-items');
  memoryItems.classList.remove('is-hidden');
  memoryItems.innerHTML = rememberedPictures.map((item, index) => `<div class="memory-picture"><i>${index + 1}</i><span>${item.icon}</span><b>${item.name}</b></div>`).join('');
  document.querySelector('#memory-ready').hidden = false;
  document.querySelector('#memory-question').hidden = true;
  document.querySelector('#memory-title').textContent = 'Запомните эти картинки';
  document.querySelector('.memory-instruction').hidden = false;
  document.querySelector('#memory-round').textContent = memoryRound + 1;
  document.querySelector('#memory-mistakes').textContent = memoryMistakes;
  document.querySelector('#memory-progress').style.width = `${(memoryRound / TOTAL_QUESTIONS) * 100}%`;
}

function askMemoryQuestion() {
  const options = shuffle([
    ...rememberedPictures,
    ...shuffle(memoryPictures.filter(item => !rememberedPictures.includes(item))).slice(0, 9)
  ]);
  document.querySelector('#memory-items').classList.add('is-hidden');
  document.querySelector('#memory-ready').hidden = true;
  document.querySelector('#memory-question').hidden = false;
  document.querySelector('#memory-title').textContent = 'Выберите предметы по порядку';
  document.querySelector('.memory-instruction').hidden = true;
  const list = document.querySelector('#memory-options');
  const feedback = document.querySelector('#memory-feedback');
  const selection = [];
  feedback.textContent = ''; feedback.className = 'answer-feedback';
  list.classList.remove('is-answered');
  list.innerHTML = '';
  options.forEach(item => {
    const button = document.createElement('button');
    button.className = 'memory-option'; button.type = 'button';
    button.innerHTML = `<span>${item.icon}</span><b>${item.name}</b>`;
    button.addEventListener('click', () => {
      if (button.disabled || selection.length === 3) return;
      const expected = rememberedPictures[selection.length];
      selection.push(item); button.classList.add('is-selected');
      button.insertAdjacentHTML('beforeend', `<i class="selection-order">${selection.length}</i>`);
      if (item !== expected) {
        list.querySelectorAll('button').forEach(choice => choice.disabled = true);
        button.classList.remove('is-selected'); button.classList.add('is-wrong');
        memoryMistakes += 1; document.querySelector('#memory-mistakes').textContent = memoryMistakes;
        memoryRoundHadMistake = true;
        recordAchievement(false);
        updateActiveSession(memoryRound, activeSession.successful, memoryMistakes);
        feedback.textContent = 'Неверно. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong';
        advanceTimer = window.setTimeout(askMemoryQuestion, 1800);
        return;
      }
      button.classList.add('is-correct');
      if (selection.length !== 3) return;
      list.querySelectorAll('button').forEach(choice => choice.disabled = true);
      list.classList.add('is-answered');
      recordRoundResult(memoryRoundHadMistake);
      feedback.textContent = 'Верно! Отличная память.'; feedback.className = 'answer-feedback is-correct';
      document.querySelector('#memory-progress').style.width = `${((memoryRound + 1) / TOTAL_QUESTIONS) * 100}%`;
      updateActiveSession(memoryRound + 1, activeSession.successful + (memoryRoundHadMistake ? 0 : 1), memoryMistakes);
      advanceTimer = window.setTimeout(() => { memoryRound += 1; memoryRound === TOTAL_QUESTIONS ? finishMemoryExercise() : startMemoryExercise(); }, 1500);
    });
    list.append(button);
  });
}
function beginMemoryExercise() { memoryRound = 0; memoryMistakes = 0; memorySequence = createNewSequence('agiliko-memory-order', TOTAL_QUESTIONS * 3); beginSession('Предметы и порядок'); startMemoryExercise(); }
function finishMemoryExercise() {
  memoryScreen.hidden = true; result.hidden = false;
  closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, memoryMistakes);
  const flawless = memoryMistakes === 0;
  document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = flawless ? 'Вы запомнили все 10 наборов без ошибок. Так держать!' : 'Вы прошли все 10 заданий на память.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS;
  document.querySelector('#result-mistakes-number').textContent = memoryMistakes;
}
document.querySelector('[data-exercise="memory"]')?.addEventListener('click', beginMemoryExercise);
document.querySelector('#memory-ready')?.addEventListener('click', askMemoryQuestion);
function beginWordsExercise() { wordsRound = 0; wordsMistakes = 0; wordsSequence = createNewSequence('agiliko-words-order', TOTAL_QUESTIONS); beginSession('Отгадай предмет'); startWordsRound(); }
function startWordsRound() {
  activeExercise = 'words'; activeExerciseTitle.textContent = 'Отгадай предмет'; activeExerciseTitle.hidden = false;
  wordsRoundHadMistake = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; wordsScreen.hidden = false;
  const item = wordsSequence[wordsRound];
  const options = shuffle([item, ...shuffle(memoryPictures.filter(other => other !== item)).slice(0, 5)]);
  document.querySelector('#words-round').textContent = wordsRound + 1;
  document.querySelector('#words-mistakes').textContent = wordsMistakes;
  document.querySelector('#words-progress').style.width = `${(wordsRound / TOTAL_QUESTIONS) * 100}%`;
  document.querySelector('#word-picture').innerHTML = `<span>${item.icon}</span>`;
  const list = document.querySelector('#word-options'); const feedback = document.querySelector('#words-feedback');
  feedback.textContent = ''; feedback.className = 'answer-feedback'; list.classList.remove('is-answered'); list.innerHTML = '';
  options.forEach(option => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'word-option'; button.textContent = option.name;
    button.addEventListener('click', () => {
      if (option !== item) {
        button.disabled = true; button.classList.add('is-wrong'); wordsMistakes += 1;
        document.querySelector('#words-mistakes').textContent = wordsMistakes;
        wordsRoundHadMistake = true;
        recordAchievement(false);
        updateActiveSession(wordsRound, activeSession.successful, wordsMistakes);
        feedback.textContent = 'Неверно. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong'; return;
      }
      list.querySelectorAll('button').forEach(choice => choice.disabled = true); list.classList.add('is-answered'); button.classList.add('is-correct');
      recordRoundResult(wordsRoundHadMistake);
      feedback.textContent = 'Верно! Отличная работа.'; feedback.className = 'answer-feedback is-correct';
      document.querySelector('#words-progress').style.width = `${((wordsRound + 1) / TOTAL_QUESTIONS) * 100}%`;
      updateActiveSession(wordsRound + 1, activeSession.successful + (wordsRoundHadMistake ? 0 : 1), wordsMistakes);
      advanceTimer = window.setTimeout(() => { wordsRound += 1; wordsRound === TOTAL_QUESTIONS ? finishWordsExercise() : startWordsRound(); }, 1300);
    });
    list.append(button);
  });
}
function finishWordsExercise() {
  wordsScreen.hidden = true; result.hidden = false;
  closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, wordsMistakes);
  const flawless = wordsMistakes === 0;
  document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = flawless ? 'Вы правильно назвали все 10 предметов. Так держать!' : 'Вы прошли все 10 заданий со словами.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS;
  document.querySelector('#result-mistakes-number').textContent = wordsMistakes;
}
document.querySelector('[data-exercise="words"]')?.addEventListener('click', beginWordsExercise);
function createChangeQuestion() {
  const paid = [100, 200, 500][random(0, 2)];
  const prices = paid === 100 ? [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80] : paid === 200 ? [70, 80, 90, 110, 120, 130, 140, 150, 160, 170] : [150, 200, 250, 300, 350, 400, 450];
  const price = prices[random(0, prices.length - 1)]; const answer = paid - price;
  const values = new Set([answer]);
  while (values.size < 4) { const value = answer + random(-30, 30); if (value >= 0 && value !== answer) values.add(value); }
  return { paid, price, answer, options: shuffle([...values]) };
}
function createChangeSequence() {
  const sequence = []; const used = new Set();
  while (sequence.length < TOTAL_QUESTIONS) {
    const question = createChangeQuestion();
    const key = `${question.price}-${question.paid}`;
    if (!used.has(key)) { used.add(key); sequence.push(question); }
  }
  return sequence;
}
function beginChangeExercise() { changeRound = 0; changeMistakes = 0; changeSequence = createChangeSequence(); beginSession('Сдача в магазине'); startChangeRound(); }
function startChangeRound() {
  activeExercise = 'change'; activeExerciseTitle.textContent = 'Сдача в магазине'; activeExerciseTitle.hidden = false;
  changeRoundHadMistake = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; lettersScreen.hidden = true; changeScreen.hidden = false;
  const question = changeSequence[changeRound];
  document.querySelector('#change-round').textContent = changeRound + 1; document.querySelector('#change-mistakes').textContent = changeMistakes;
  document.querySelector('#change-progress').style.width = `${(changeRound / TOTAL_QUESTIONS) * 100}%`;
  document.querySelector('#change-story').innerHTML = `<p>Покупка стоит <strong>${question.price} ₽</strong></p><p>Вы заплатили <strong>${question.paid} ₽</strong></p>`;
  const list = document.querySelector('#change-options'); const feedback = document.querySelector('#change-feedback'); list.innerHTML = ''; list.classList.remove('is-answered'); feedback.textContent = ''; feedback.className = 'answer-feedback';
  question.options.forEach(option => { const button = document.createElement('button'); button.className = 'change-option'; button.type = 'button'; button.textContent = `${option} ₽`; button.addEventListener('click', () => {
    if (option !== question.answer) { button.disabled = true; button.classList.add('is-wrong'); changeMistakes += 1; document.querySelector('#change-mistakes').textContent = changeMistakes; feedback.textContent = 'Неверно. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong'; changeRoundHadMistake = true; recordAchievement(false); updateActiveSession(changeRound, activeSession.successful, changeMistakes); return; }
    list.querySelectorAll('button').forEach(item => item.disabled = true); list.classList.add('is-answered'); button.classList.add('is-correct'); recordRoundResult(changeRoundHadMistake); feedback.textContent = 'Верно! Отличная работа.'; feedback.className = 'answer-feedback is-correct'; document.querySelector('#change-progress').style.width = `${((changeRound + 1) / TOTAL_QUESTIONS) * 100}%`; updateActiveSession(changeRound + 1, activeSession.successful + (changeRoundHadMistake ? 0 : 1), changeMistakes); advanceTimer = window.setTimeout(() => { changeRound += 1; changeRound === TOTAL_QUESTIONS ? finishChangeExercise() : startChangeRound(); }, 1300);
  }); list.append(button); });
}
function finishChangeExercise() { changeScreen.hidden = true; result.hidden = false; closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, changeMistakes); const flawless = changeMistakes === 0; document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!'; document.querySelector('#result-description').textContent = flawless ? 'Вы правильно посчитали всю сдачу. Так держать!' : 'Вы прошли 10 заданий со сдачей.'; document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS; document.querySelector('#result-mistakes-number').textContent = changeMistakes; }
document.querySelector('[data-exercise="change"]')?.addEventListener('click', beginChangeExercise);

const letterExamples = [
  ['кирпичный д_м', 'о'], ['фруктовый с_д', 'а'], ['сосновый л_с', 'е'], ['обеденный ст_л', 'о'], ['домашний к_т', 'о'],
  ['хл_б', 'е'], ['горячий ч_й', 'а'], ['воздушный ш_р', 'а'], ['дверной кл_ч', 'ю'], ['каменный м_ст', 'о'],
  ['кн_га', 'и'], ['широкая рек_', 'а'], ['л_мпа', 'а'], ['пушистая к_шка', 'о'], ['начальная шк_ла', 'о'],
  ['дор_га', 'о'], ['чайная ч_шка', 'а'], ['с_мка', 'у'], ['снежная з_ма', 'и'], ['лунная н_чь', 'о'],
  ['синее м_ре', 'о'], ['пшеничное п_ле', 'о'], ['открытое окн_', 'о'], ['ябл_ко', 'о'], ['д_рево', 'е'],
  ['кр_сло', 'е'], ['с_лнце', 'о'], ['_зеро', 'о'], ['летнее пл_тье', 'а'], ['заказное письм_', 'о'],
  ['тум_н', 'а'], ['северный в_тер', 'е'], ['первый сн_г', 'е'], ['весенний д_ждь', 'о'], ['крепкий мор_з', 'о'],
  ['далёкий гр_м', 'о'], ['грозовая т_ча', 'у'], ['р_дуга', 'а'], ['_блако', 'о'], ['мет_ль', 'е'],
  ['чистое н_бо', 'е'], ['полная лун_', 'а'], ['далёкая звезд_', 'а'], ['утренняя зар_', 'я'], ['алый зак_т', 'а'],
  ['в_чер', 'е'], ['тихое _тро', 'у'], ['п_лдень', 'о'], ['ясный д_нь', 'е'], ['рассв_т', 'е'],
  ['зелёный л_г', 'у'], ['крутой б_рег', 'е'], ['горный руч_й', 'е'], ['морская волн_', 'а'], ['глубокий пр_д', 'у'],
  ['песчаный пл_ж', 'я'], ['_стров', 'о'], ['высокая гор_', 'а'], ['троп_нка', 'и'], ['чистый родн_к', 'и'],
  ['белая бер_за', 'ё'], ['могучий д_б', 'у'], ['стройная сосн_', 'а'], ['плакучая _ва', 'и'], ['ряб_на', 'и'],
  ['душистая л_па', 'и'], ['раскидистый кл_н', 'ё'], ['колючая _ль', 'е'], ['с_рень', 'и'], ['ос_на', 'и'],
  ['алая р_за', 'о'], ['ром_шка', 'а'], ['тюльп_н', 'а'], ['л_ндыш', 'а'], ['синий васил_к', 'ё'],
  ['пышный пи_н', 'о'], ['алый м_к', 'а'], ['фи_лка', 'а'], ['подсн_жник', 'е'], ['подс_лнух', 'о'],
  ['гр_ша', 'у'], ['сладкая сл_ва', 'и'], ['кислая в_шня', 'и'], ['п_рсик', 'е'], ['абрик_с', 'о'],
  ['виногр_д', 'а'], ['полосатый арб_з', 'у'], ['сладкая д_ня', 'ы'], ['лим_н', 'о'], ['апельс_н', 'и'],
  ['мал_на', 'и'], ['клубн_ка', 'и'], ['чёрная смор_дина', 'о'], ['кислая кл_ква', 'ю'], ['черн_ка', 'и'],
  ['бан_н', 'а'], ['анан_с', 'а'], ['мандар_н', 'и'], ['гр_нат', 'а'], ['землян_ка', 'и'],
  ['огур_ц', 'е'], ['помид_р', 'о'], ['морк_вь', 'о'], ['молодая карт_шка', 'о'], ['кап_ста', 'у'],
  ['т_ква', 'ы'], ['сладкий п_рец', 'е'], ['укр_п', 'о'], ['чесн_к', 'о'], ['зелёный гор_х', 'о'],
  ['горячий с_п', 'у'], ['густой б_рщ', 'о'], ['манная к_ша', 'а'], ['свежее молок_', 'о'], ['смет_на', 'а'],
  ['твор_г', 'о'], ['твёрдый с_р', 'ы'], ['сливочное м_сло', 'а'], ['куриное яйц_', 'о'], ['котл_та', 'е'],
  ['яблочный пир_г', 'о'], ['б_лочка', 'у'], ['тонкий бл_н', 'и'], ['шоколадный т_рт', 'о'], ['ягодное вар_нье', 'е'],
  ['липовый м_д', 'ё'], ['овсяное печ_нье', 'е'], ['конф_та', 'е'], ['горький шокол_д', 'а'], ['комп_т', 'о'],
  ['стак_н', 'а'], ['тар_лка', 'е'], ['столовая л_жка', 'о'], ['серебряная в_лка', 'и'], ['острый н_ж', 'о'],
  ['кастр_ля', 'ю'], ['чугунная сковород_', 'а'], ['ч_йник', 'а'], ['фарфоровое бл_дце', 'ю'], ['глиняный кувш_н', 'и'],
  ['к_мната', 'о'], ['к_хня', 'у'], ['входная дв_рь', 'е'], ['потол_к', 'о'], ['кирпичная стен_', 'а'],
  ['открытый балк_н', 'о'], ['л_стница', 'е'], ['просторный дв_р', 'о'], ['деревянный заб_р', 'о'], ['новая кр_ша', 'ы'],
  ['книжный шк_ф', 'а'], ['див_н', 'а'], ['широкая кров_ть', 'а'], ['кухонный ст_л', 'у'], ['пуховая под_шка', 'у'],
  ['оде_ло', 'я'], ['шерстяной ков_р', 'ё'], ['белая ск_терть', 'а'], ['з_ркало', 'е'], ['хрустальная в_за', 'а'],
  ['тёплая ш_пка', 'а'], ['зимнее пальт_', 'о'], ['мягкий ш_рф', 'а'], ['белая руб_шка', 'а'], ['длинная _бка', 'ю'],
  ['к_ртка', 'у'], ['пуховый плат_к', 'о'], ['вязаный св_тер', 'и'], ['кожаный рем_нь', 'е'], ['г_лстук', 'а'],
  ['резиновые сапог_', 'и'], ['удобные т_фли', 'у'], ['тёплые н_ски', 'о'], ['домашние т_почки', 'а'], ['в_режки', 'а'],
  ['перч_тки', 'а'], ['соломенная шл_па', 'я'], ['кост_м', 'ю'], ['бл_зка', 'у'], ['спортивные бр_ки', 'ю'],
  ['острая игл_', 'а'], ['прочная н_тка', 'и'], ['п_говица', 'у'], ['н_жницы', 'о'], ['мягкая пр_жа', 'я'],
  ['клуб_к', 'о'], ['полот_нце', 'е'], ['душистое м_ло', 'ы'], ['зубная щ_тка', 'ё'], ['расч_ска', 'ё'],
  ['верная соб_ка', 'а'], ['щен_к', 'о'], ['л_шадь', 'о'], ['кор_ва', 'о'], ['белая коз_', 'а'],
  ['белая овц_', 'а'], ['кр_лик', 'о'], ['порос_нок', 'ё'], ['тел_нок', 'ё'], ['упрямый ос_л', 'ё'],
  ['бурый медв_дь', 'е'], ['рыжая лис_', 'а'], ['серый в_лк', 'о'], ['белый з_яц', 'а'], ['шустрая б_лка', 'е'],
  ['колючий _жик', 'ё'], ['полосатый т_гр', 'и'], ['индийский сл_н', 'о'], ['жир_ф', 'а'], ['вербл_д', 'ю'],
  ['белый л_бедь', 'е'], ['серый г_сь', 'у'], ['дикая _тка', 'у'], ['голосистый пет_х', 'у'], ['пёстрая к_рица', 'у'],
  ['мудрая сов_', 'а'], ['вороб_й', 'е'], ['сизый г_лубь', 'о'], ['чёрная вор_на', 'о'], ['син_ца', 'и'],
  ['б_бочка', 'а'], ['медоносная пчел_', 'а'], ['мурав_й', 'е'], ['зелёный кузн_чик', 'е'], ['голубая стрекоз_', 'а'],
  ['золотая р_бка', 'ы'], ['дельф_н', 'и'], ['синий к_т', 'и'], ['череп_ха', 'а'], ['ляг_шка', 'у'],
  ['авт_бус', 'о'], ['трамв_й', 'а'], ['скорый п_езд', 'о'], ['ваг_н', 'о'], ['легковая маш_на', 'и'],
  ['грузов_к', 'и'], ['велосип_д', 'е'], ['самол_т', 'ё'], ['кор_бль', 'а'], ['вёсельная л_дка', 'о'],
  ['тихая _лица', 'у'], ['главная пл_щадь', 'о'], ['городской п_рк', 'а'], ['те_тр', 'а'], ['муз_й', 'е'],
  ['книжный магаз_н', 'и'], ['вокз_л', 'а'], ['остан_вка', 'о'], ['светоф_р', 'о'], ['б_шня', 'а'],
  ['каранд_ш', 'а'], ['шариковая р_чка', 'у'], ['тетр_дь', 'а'], ['чистый л_ст', 'и'], ['лин_йка', 'е'],
  ['цветная бум_га', 'а'], ['малярная к_сть', 'и'], ['яркая кр_ска', 'а'], ['альб_м', 'о'], ['портф_ль', 'е'],
  ['утренняя газ_та', 'е'], ['свежий журн_л', 'а'], ['конв_рт', 'е'], ['откр_тка', 'ы'], ['календ_рь', 'а'],
  ['телеф_н', 'о'], ['телев_зор', 'и'], ['карманный фон_рь', 'а'], ['буд_льник', 'и'], ['восковая свеч_', 'а'],
  ['молот_к', 'о'], ['острая пил_', 'а'], ['длинный гв_здь', 'о'], ['лоп_та', 'а'], ['садовые гр_бли', 'а'],
  ['полное ведр_', 'о'], ['садовая л_йка', 'е'], ['плетёная корз_на', 'и'], ['новая метл_', 'а'], ['мягкая г_бка', 'у'],
  ['любимая п_сня', 'е'], ['мел_дия', 'о'], ['весёлый т_нец', 'а'], ['гит_ра', 'а'], ['скр_пка', 'и'],
  ['бараб_н', 'а'], ['фл_йта', 'е'], ['чёрный ро_ль', 'я'], ['русская гарм_нь', 'о'], ['колок_л', 'о'],
  ['футбольный м_ч', 'я'], ['фигурные коньк_', 'и'], ['беговые л_жи', 'ы'], ['детские с_нки', 'а'], ['к_кла', 'у'],
  ['игр_шка', 'у'], ['под_рок', 'а'], ['семейный пр_здник', 'а'], ['бук_т', 'е'], ['добрая ск_зка', 'а']
].map(([text, answer]) => ({ text, answer }));

const answerLetters = [...'аеёиоуыэюя'];

function createLetterOptions({ text, answer }) {
  // У слов с одинаковым пропуском (ст_л, к_т) исключаем оба подходящих варианта.
  const mask = text.split(' ').pop();
  const excluded = new Set(letterExamples
    .filter(example => example.text.split(' ').pop() === mask)
    .map(example => example.answer));
  if (answer === 'ё') excluded.add('е');
  if (answer === 'е') excluded.add('ё');
  const alternatives = shuffle(answerLetters.filter(letter => !excluded.has(letter)));
  return shuffle([answer, ...alternatives.slice(0, 3)]);
}

function createLetterSequence() {
  const previous = JSON.parse(localStorage.getItem('agiliko-letters-previous') || '[]');
  const available = letterExamples.filter(({ text }) =>
    !previous.some(last => last === text || last.endsWith(' ' + text))
  );
  const sequence = shuffle(available.length >= TOTAL_QUESTIONS ? available : letterExamples).slice(0, TOTAL_QUESTIONS);
  localStorage.setItem('agiliko-letters-previous', JSON.stringify(sequence.map(question => question.text)));
  return sequence;
}

function beginLettersExercise() {
  lettersRound = 0; lettersMistakes = 0; lettersRoundHadMistake = false;
  lettersSequence = createLetterSequence();
  beginSession('Вставь букву');
  startLettersRound();
}

function startLettersRound() {
  activeExercise = 'letters'; lettersRoundHadMistake = false;
  activeExerciseTitle.textContent = 'Вставь букву'; activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = false;
  const question = lettersSequence[lettersRound];
  document.querySelector('#letters-round').textContent = lettersRound + 1;
  document.querySelector('#letters-mistakes').textContent = lettersMistakes;
  document.querySelector('#letters-progress').style.width = `${(lettersRound / TOTAL_QUESTIONS) * 100}%`;
  document.querySelector('#letters-word').textContent = question.text;
  const list = document.querySelector('#letters-options'); const feedback = document.querySelector('#letters-feedback');
  list.innerHTML = ''; list.classList.remove('is-answered'); feedback.textContent = ''; feedback.className = 'answer-feedback';
  createLetterOptions(question).forEach(option => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'letter-option'; button.textContent = option;
    button.addEventListener('click', () => {
      if (option !== question.answer) {
        button.disabled = true; button.classList.add('is-wrong'); lettersMistakes += 1; lettersRoundHadMistake = true;
        recordAchievement(false);
        document.querySelector('#letters-mistakes').textContent = lettersMistakes;
        feedback.textContent = 'Неверно. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong';
        updateActiveSession(lettersRound, activeSession.successful, lettersMistakes);
        return;
      }
      list.querySelectorAll('button').forEach(item => item.disabled = true); list.classList.add('is-answered'); button.classList.add('is-correct');
      recordRoundResult(lettersRoundHadMistake);
      feedback.textContent = 'Верно! Отличная работа.'; feedback.className = 'answer-feedback is-correct';
      document.querySelector('#letters-progress').style.width = `${((lettersRound + 1) / TOTAL_QUESTIONS) * 100}%`;
      updateActiveSession(lettersRound + 1, activeSession.successful + (lettersRoundHadMistake ? 0 : 1), lettersMistakes);
      advanceTimer = window.setTimeout(() => { lettersRound += 1; lettersRound === TOTAL_QUESTIONS ? finishLettersExercise() : startLettersRound(); }, 1300);
    });
    list.append(button);
  });
}

function finishLettersExercise() {
  lettersScreen.hidden = true; result.hidden = false;
  closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, lettersMistakes);
  const flawless = lettersMistakes === 0;
  document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = flawless ? 'Вы правильно вставили все буквы. Так держать!' : 'Вы прошли 10 заданий со словами.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS;
  document.querySelector('#result-mistakes-number').textContent = lettersMistakes;
}

document.querySelector('[data-exercise="letters"]')?.addEventListener('click', beginLettersExercise);

const guessWordExamples = `
скрипка гитара флейта гармонь балалайка аккорд кларнет тромбон струна смычок
клавиша романс припев куплет октава ансамбль дирижёр репетиция пластинка эстрада
частушка пляска кадриль партер антракт кулисы костюм гримёр режиссёр актриса
премьера кинотеатр сценарий эпизод сериал диктор студия камера кассета проектор
палитра мольберт полотно мозаика гравюра поэзия повесть обложка страница сборник
издание печать отрывок легенда притча запятая кавычки скобки строка ударение
азбука алфавит диктант ученица перемена отметка ластик портфель чертёж экзамен
диплом лекция институт колледж кружок занятие учёный открытие вселенная затмение
сияние горизонт восток экватор материк континент пролив лагуна прибой пучина
глубина отмель песчаник ледник вулкан кратер ущелье перевал равнина пустыня
тундра тропики джунгли курган оползень просека дубрава березняк сосняк перелесок
чащоба лесник охотник лесничий валежник прохлада гололёд пороша заморозки осадки
ливень ураган росинка зарница раскат сквозняк ненастье акация каштан кипарис
эвкалипт платан жимолость боярышник барбарис бамбук кувшинка мимоза лаванда гиацинт
петуния шалфей полынь крапива пшеница солома сенокос пастбище борозда коровник
комбайн сеялка мельник хлебороб агроном пастух телега борона секатор парник
саженец ограда терраса турист привал бурундук полёвка суслик тушканчик куница
соболь горностай буйвол овчарка пудель спаниель бульдог пантера львица тигрица
горилла павиан ленивец дикобраз игуана гадюка улитка лягушка тритон червяк
светлячок богомол москит скарабей пингвин глухарь рябчик куропатка беркут ястреб
малиновка жаворонок коршун медуза кашалот белуга палтус камбала минтай скумбрия
сардина горбуша икринка плавник клешня жемчужина водоросли бисквит лепёшка пломбир
эскимо пудинг ириска леденец тянучка конфитюр начинка глазурь коржик выпечка
компот кисель лимонад напиток брынза самовар заварка бульон солянка подлива
тушёнка тефтели голубцы закуска паштет гарнир вермишель спагетти отруби приправа
имбирь кориандр куркума паприка маринад рассол консервы помело грейпфрут нектарин
авокадо арахис цукини спаржа артишок мухомор боровик сыроежка поганка груздь
грибник лукошко полдник застолье банкет кофейня фонарь плафон прибор дымоход
заслонка потолок плинтус линолеум плитка побелка отделка раствор щебень бревно
фанера сверло рубанок зубило ножовка киянка верстак стремянка пружина поршень
катушка стекло хрусталь пластик гранит базальт металл латунь бронза никель
бирюза изумруд сапфир бриллиант ожерелье серёжки кольцо запонки украшение платок
пиджак передник дублёнка ветровка ушанка капюшон галстук накидка сорочка валенки
галоши босоножки кроссовки мокасины стелька подмётка бахилы гольфы колготки бархат
кружево вельвет фланель вязание вышивка стежок лоскут заплата полоска узелок
бахрома оборка бусина булавка складка люлька колыбель спинка сиденье скамья
лавочка сервиз блюдце солонка перечница салатник кофейник противень подставка венчик
воронка решето бочонок копилка флакон пузырёк пробка крышка плавки парилка
бритва румяна причёска косичка площадка здание высотка небоскрёб усадьба особняк
хижина дворец часовня церковь колонна статуя бульвар развязка фабрика комбинат
контора кабинет приёмная отделение ярмарка продукты скидка купюра копейка платёж
торговля бандероль индекс штемпель почтамт подпись паровоз тамбур перрон платформа
проводник носильщик разъезд переезд мотоцикл скутер фургон лимузин бампер тормоз
педаль прицеп асфальт разворот проезд путник пешеход развилка виадук эстакада
пароход теплоход ледокол шлюпка крейсер палуба пристань штурман водолаз кабина
парашют экипаж бадминтон волейбол баскетбол защита эстафета прыжок борьба гимнаст
лыжник биатлон курорт доверие доброта участие радушие согласие верность нежность
терпение уважение честность отвага храбрость бодрость объятие восторг веселье счастье
желание карнавал хлопушка серпантин конфетти гулянье невеста молодёжь родители детство
зрелость традиция обычай удилище резинка приманка протока заводь камыши песчанка
`.trim().split(/\s+/);
const guessWordAlphabet = ['а', 'б', 'в', 'г', 'д', 'е', 'и', 'к', 'л', 'м', 'н', 'о', 'п', 'р', 'с', 'т', 'у', 'ч', 'ш', 'я'];

function createGuessWordSequence() {
  return shuffle(guessWordExamples).slice(0, TOTAL_QUESTIONS).map(word => {
    const uniqueLettersCount = new Set([...word]).size;
    const missingCount = Math.min(word.length >= 8 ? 4 : 3, uniqueLettersCount);
    const missing = selectMissingLetters(word, missingCount);
    const requiredLetters = missing.map(index => word[index]);
    const distractors = shuffle(guessWordAlphabet.filter(letter => !requiredLetters.includes(letter))).slice(0, 2);
    return { word, missing, requiredLetters, options: shuffle([...new Set([...requiredLetters, ...distractors])]) };
  });
}

function selectMissingLetters(word, count) {
  const letters = [...word];
  const positions = letters.map((letter, index) => letters.indexOf(letter) === index ? index : null).filter(index => index !== null);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const missing = shuffle(positions).slice(0, count).sort((a, b) => a - b);
    if (!missing.some((position, index) => index > 1 && position === missing[index - 1] + 1 && position === missing[index - 2] + 2)) return missing;
  }
  return shuffle(positions).slice(0, count).sort((a, b) => a - b);
}

function beginGuessWordExercise() {
  guessWordRound = 0; guessWordMistakes = 0; guessWordRoundHadMistake = false;
  guessWordSequence = createGuessWordSequence(); beginSession('Угадай слово'); startGuessWordRound();
}

function startGuessWordRound() {
  activeExercise = 'guess-word'; guessWordMissingIndex = 0; guessWordRoundHadMistake = false;
  activeExerciseTitle.textContent = 'Угадай слово'; activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; pairsScreen.hidden = true; oddScreen.hidden = true; guessWordScreen.hidden = false;
  const question = guessWordSequence[guessWordRound];
  document.querySelector('#guess-word-round').textContent = guessWordRound + 1;
  document.querySelector('#guess-word-mistakes').textContent = guessWordMistakes;
  document.querySelector('#guess-word-progress').style.width = `${(guessWordRound / TOTAL_QUESTIONS) * 100}%`;
  document.querySelector('#guess-word-feedback').textContent = '';
  renderGuessWordSlots(question);
  const list = document.querySelector('#guess-word-options'); list.innerHTML = '';
  question.options.forEach(letter => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'guess-letter-option'; button.textContent = letter;
    button.addEventListener('click', () => chooseGuessWordLetter(button, letter)); list.append(button);
  });
}

function renderGuessWordSlots(question) {
  const activePosition = question.missing[guessWordMissingIndex];
  const slots = document.querySelector('#word-slots');
  const wordLength = [...question.word].length;
  const size = wordLength <= 6 ? ['128px', '142px', '88px'] : wordLength === 7 ? ['112px', '130px', '78px'] : wordLength === 8 ? ['98px', '118px', '70px'] : ['86px', '108px', '64px'];
  slots.style.setProperty('--slot-size', size[0]);
  slots.style.setProperty('--slot-height', size[1]);
  slots.style.setProperty('--slot-font-size', size[2]);
  slots.innerHTML = [...question.word].map((letter, index) => {
    const missingIndex = question.missing.indexOf(index);
    const isFilled = missingIndex !== -1 && missingIndex < guessWordMissingIndex;
    const state = index === activePosition ? ' is-empty is-active' : missingIndex !== -1 && !isFilled ? ' is-empty' : '';
    return `<span class="word-slot${state}">${isFilled || missingIndex === -1 ? letter : ''}</span>`;
  }).join('');
}

function chooseGuessWordLetter(button, letter) {
  if (button.disabled) return;
  const question = guessWordSequence[guessWordRound]; const expected = question.requiredLetters[guessWordMissingIndex];
  const feedback = document.querySelector('#guess-word-feedback');
  if (letter !== expected) {
    button.classList.add('is-wrong'); guessWordMistakes += 1; guessWordRoundHadMistake = true;
    recordAchievement(false);
    document.querySelector('#guess-word-mistakes').textContent = guessWordMistakes;
    feedback.textContent = 'Эта буква не подходит. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong';
    updateActiveSession(guessWordRound, activeSession.successful, guessWordMistakes); return;
  }
  button.disabled = true; button.classList.add('is-correct', 'is-used'); guessWordMissingIndex += 1; renderGuessWordSlots(question);
  if (guessWordMissingIndex < question.missing.length) {
    document.querySelectorAll('#guess-word-options button').forEach(item => {
      item.disabled = false;
      item.classList.remove('is-wrong', 'is-correct', 'is-used');
    });
    feedback.textContent = 'Верно! Теперь заполните выделенную клетку.'; feedback.className = 'answer-feedback is-correct'; return;
  }
  document.querySelectorAll('#guess-word-options button').forEach(item => item.disabled = true);
  recordRoundResult(guessWordRoundHadMistake);
  feedback.textContent = 'Слово угадано! Отличная работа.'; feedback.className = 'answer-feedback is-correct';
  document.querySelector('#guess-word-progress').style.width = `${((guessWordRound + 1) / TOTAL_QUESTIONS) * 100}%`;
  updateActiveSession(guessWordRound + 1, activeSession.successful + (guessWordRoundHadMistake ? 0 : 1), guessWordMistakes);
  advanceTimer = window.setTimeout(() => { guessWordRound += 1; guessWordRound === TOTAL_QUESTIONS ? finishGuessWordExercise() : startGuessWordRound(); }, 1400);
}

function finishGuessWordExercise() {
  guessWordScreen.hidden = true; result.hidden = false; closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, guessWordMistakes);
  const flawless = guessWordMistakes === 0;
  document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = flawless ? 'Вы угадали все слова без ошибок. Так держать!' : 'Вы прошли все задания со словами.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS; document.querySelector('#result-mistakes-number').textContent = guessWordMistakes;
}

document.querySelector('[data-exercise="guess-word"]')?.addEventListener('click', beginGuessWordExercise);

function beginPairsExercise() {
  pairsRound = 0; pairsMistakes = 0; pairsRoundHadMistake = false;
  pairsSequence = createNewSequence('agiliko-pairs-order', TOTAL_QUESTIONS * 3);
  beginSession('Найди пару');
  startPairsRound();
}

function startPairsRound() {
  activeExercise = 'pairs'; pairsRoundHadMistake = false; selectedPairCards = []; matchedPairs = 0; pairsLocked = false; pairsPreview = true;
  activeExerciseTitle.textContent = 'Найди пару'; activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; pairsScreen.hidden = false;
  document.querySelector('#pairs-round').textContent = pairsRound + 1;
  document.querySelector('#pairs-mistakes').textContent = pairsMistakes;
  document.querySelector('#pairs-progress').style.width = `${(pairsRound / TOTAL_QUESTIONS) * 100}%`;
  const pictures = pairsSequence.slice(pairsRound * 3, pairsRound * 3 + 3);
  const deck = shuffle([...pictures, ...pictures]);
  const grid = document.querySelector('#pairs-grid'); const feedback = document.querySelector('#pairs-feedback');
  document.querySelector('#pairs-status').textContent = 'Запомните, где находятся предметы';
  document.querySelector('#pairs-ready').hidden = false;
  grid.innerHTML = ''; feedback.textContent = ''; feedback.className = 'answer-feedback';
  deck.forEach((picture, index) => {
    const card = document.createElement('button'); card.type = 'button'; card.className = 'pair-card is-open';
    card.dataset.pair = picture.name; card.dataset.index = index; card.innerHTML = `<span>${picture.icon}</span>`;
    card.addEventListener('click', () => choosePairCard(card));
    grid.append(card);
  });
}

function choosePairCard(card) {
  if (pairsPreview || pairsLocked || !card.classList.contains('is-covered')) return;
  card.classList.remove('is-covered'); card.classList.add('is-open'); selectedPairCards.push(card);
  if (selectedPairCards.length !== 2) return;
  pairsLocked = true;
  const [first, second] = selectedPairCards;
  const feedback = document.querySelector('#pairs-feedback');
  if (first.dataset.pair === second.dataset.pair) {
    first.classList.add('is-correct'); second.classList.add('is-correct'); matchedPairs += 1; selectedPairCards = [];
    const remaining = 3 - matchedPairs;
    document.querySelector('#pairs-status').textContent = `Найдено: ${matchedPairs} из 3. Осталось: ${remaining}`;
    feedback.textContent = remaining ? 'Пара найдена. Найдите следующую.' : 'Все пары найдены!'; feedback.className = 'answer-feedback is-correct';
    advanceTimer = window.setTimeout(() => {
      pairsLocked = false;
      if (matchedPairs !== 3) return;
      recordRoundResult(pairsRoundHadMistake);
      document.querySelector('#pairs-progress').style.width = `${((pairsRound + 1) / TOTAL_QUESTIONS) * 100}%`;
      updateActiveSession(pairsRound + 1, activeSession.successful + (pairsRoundHadMistake ? 0 : 1), pairsMistakes);
      advanceTimer = window.setTimeout(() => { pairsRound += 1; pairsRound === TOTAL_QUESTIONS ? finishPairsExercise() : startPairsRound(); }, 1100);
    }, 500);
    return;
  }
  first.classList.add('is-wrong'); second.classList.add('is-wrong'); pairsMistakes += 1; pairsRoundHadMistake = true;
  recordAchievement(false);
  document.querySelector('#pairs-mistakes').textContent = pairsMistakes;
  feedback.textContent = 'Это не пара. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong';
  updateActiveSession(pairsRound, activeSession.successful, pairsMistakes);
  advanceTimer = window.setTimeout(() => { first.className = 'pair-card is-covered'; second.className = 'pair-card is-covered'; selectedPairCards = []; pairsLocked = false; }, 1250);
}

function beginPairsSearch() {
  pairsPreview = false;
  document.querySelector('#pairs-ready').hidden = true;
  document.querySelector('#pairs-status').textContent = 'Найдено: 0 из 3. Осталось: 3';
  document.querySelectorAll('#pairs-grid .pair-card').forEach(card => { card.className = 'pair-card is-covered'; });
}

function finishPairsExercise() {
  pairsScreen.hidden = true; result.hidden = false;
  closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, pairsMistakes);
  const flawless = pairsMistakes === 0;
  document.querySelector('#result-title').textContent = flawless ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = flawless ? 'Вы нашли все пары без ошибок. Так держать!' : 'Вы нашли пары во всех 10 заданиях.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS;
  document.querySelector('#result-mistakes-number').textContent = pairsMistakes;
}

document.querySelector('[data-exercise="pairs"]')?.addEventListener('click', beginPairsExercise);
const oddQuestions = [
  ['🍎','🍐','🍌','🚗'], ['🐈','🐕','🐇','📘'], ['☕','🍽️','🥄','⚽'], ['🌷','🌹','🌻','⌚'], ['🧤','🧦','🧢','🚲'], ['🥖','🧀','🍓','🔑'], ['📞','💻','📺','🥕'], ['🪥','🧼','🧴','🎈'], ['🚕','🚌','🚲','🍎'], ['🛏️','🪑','🛋️','☂️']
].map(items => ({ items, answer: items[3] }));
function beginOddExercise() { oddRound = 0; oddMistakes = 0; oddSequence = shuffle(oddQuestions); beginSession('Лишний предмет'); startOddRound(); }
function startOddRound() { activeExercise = 'odd'; oddHadMistake = false; home.hidden = true; result.hidden = true; oddScreen.hidden = false; activeExerciseTitle.textContent = 'Лишний предмет'; activeExerciseTitle.hidden = false; const q = oddSequence[oddRound]; document.querySelector('#odd-round').textContent = oddRound + 1; document.querySelector('#odd-mistakes').textContent = oddMistakes; document.querySelector('#odd-progress').style.width = `${oddRound * 10}%`; const list = document.querySelector('#odd-options'); list.innerHTML = ''; list.classList.remove('is-answered'); document.querySelector('#odd-feedback').textContent = ''; shuffle(q.items).forEach(item => { const b = document.createElement('button'); b.className = 'letter-option'; b.textContent = item; b.onclick = () => { if (item !== q.answer) { b.disabled = true; b.classList.add('is-wrong'); oddMistakes++; oddHadMistake = true; recordAchievement(false); document.querySelector('#odd-mistakes').textContent = oddMistakes; document.querySelector('#odd-feedback').textContent = 'Неверно. Попробуйте ещё раз.'; updateActiveSession(oddRound, activeSession.successful, oddMistakes); return; } list.querySelectorAll('button').forEach(x => x.disabled = true); list.classList.add('is-answered'); b.classList.add('is-correct'); recordRoundResult(oddHadMistake); document.querySelector('#odd-feedback').textContent = 'Верно!'; updateActiveSession(oddRound + 1, activeSession.successful + (oddHadMistake ? 0 : 1), oddMistakes); advanceTimer = setTimeout(() => { oddRound++; oddRound === 10 ? finishOdd() : startOddRound(); }, 1300); }; list.append(b); }); }
function finishOdd() { oddScreen.hidden = true; result.hidden = false; closeSession('completed', 10, activeSession.successful, oddMistakes); document.querySelector('#result-title').textContent = 'Упражнение пройдено!'; document.querySelector('#result-description').textContent = 'Вы нашли лишние предметы.'; document.querySelector('#result-correct-number').textContent = 10; document.querySelector('#result-mistakes-number').textContent = oddMistakes; }
document.querySelector('[data-exercise="odd"]')?.addEventListener('click', beginOddExercise);

// Внутри каждой темы категории не пересекаются: из соседних берём неверные ответы.
const categoryTopics = [
  [
    ['Фрукты', ['апельсин', 'персик', 'абрикос', 'мандарин', 'ананас', 'киви', 'хурма', 'манго', 'нектарин', 'грейпфрут']],
    ['Крупы', ['гречка', 'пшено', 'рис', 'манка', 'перловка', 'булгур', 'овсянка', 'ячневая крупа', 'кукурузная крупа', 'кускус']],
    ['Молочные продукты', ['молоко', 'кефир', 'сметана', 'творог', 'сыр', 'ряженка', 'сливки', 'простокваша', 'йогурт', 'варенец']],
    ['Овощи', ['редис', 'кабачок', 'баклажан', 'репа', 'редька', 'картофель', 'патиссон', 'брокколи', 'тыква', 'спаржа']],
    ['Пряности', ['корица', 'гвоздика', 'ваниль', 'кардамон', 'тмин', 'имбирь', 'куркума', 'кориандр', 'шафран', 'мускатный орех']]
  ],
  [
    ['Птицы', ['журавль', 'лебедь', 'орёл', 'сова', 'дятел', 'аист', 'ворона', 'сорока', 'снегирь', 'кукушка']],
    ['Насекомые', ['бабочка', 'муравей', 'пчела', 'комар', 'кузнечик', 'стрекоза', 'шмель', 'оса', 'сверчок', 'божья коровка']],
    ['Рыбы', ['судак', 'карп', 'треска', 'сельдь', 'камбала', 'сом', 'налим', 'осётр', 'горбуша', 'скумбрия']],
    ['Млекопитающие', ['слон', 'жираф', 'медведь', 'белка', 'ёж', 'тигр', 'волк', 'лиса', 'зебра', 'верблюд']],
    ['Рептилии', ['крокодил', 'черепаха', 'ящерица', 'уж', 'гадюка', 'удав', 'кобра', 'питон', 'игуана', 'хамелеон']]
  ],
  [
    ['Деревья', ['ель', 'осина', 'тополь', 'ясень', 'вяз', 'бук', 'пихта', 'кедр', 'лиственница', 'кипарис']],
    ['Цветы', ['астра', 'георгин', 'гладиолус', 'нарцисс', 'ирис', 'лилия', 'флокс', 'петуния', 'хризантема', 'бархатцы']],
    ['Грибы', ['боровик', 'подосиновик', 'маслёнок', 'сыроежка', 'мухомор', 'шампиньон', 'груздь', 'рыжик', 'опёнок', 'подберёзовик']],
    ['Ягоды', ['брусника', 'клюква', 'ежевика', 'земляника', 'голубика', 'морошка', 'крыжовник', 'облепиха', 'костяника', 'жимолость']],
    ['Садовый инвентарь', ['секатор', 'лейка', 'тяпка', 'мотыга', 'садовые ножницы', 'вилы', 'тачка', 'газонокосилка', 'садовый шланг', 'кусторез']]
  ],
  [
    ['Мебель', ['стул', 'табурет', 'комод', 'тумбочка', 'сервант', 'буфет', 'стеллаж', 'скамья', 'кушетка', 'этажерка']],
    ['Ручные инструменты', ['рубанок', 'зубило', 'напильник', 'ножовка', 'кусачки', 'плоскогубцы', 'гаечный ключ', 'топор', 'стамеска', 'шило']],
    ['Бытовая техника', ['миксер', 'блендер', 'тостер', 'фен', 'кофеварка', 'мясорубка', 'микроволновка', 'мультиварка', 'вентилятор', 'соковыжималка']],
    ['Домашний текстиль', ['простыня', 'наволочка', 'скатерть', 'полотенце', 'покрывало', 'плед', 'штора', 'пододеяльник', 'тюль', 'занавеска']],
    ['Части дома', ['крыша', 'фундамент', 'стена', 'потолок', 'балкон', 'крыльцо', 'чердак', 'подвал', 'лестница', 'дымоход']]
  ],
  [
    ['Города России', ['Суздаль', 'Томск', 'Самара', 'Курск', 'Омск', 'Смоленск', 'Воронеж', 'Иркутск', 'Волгоград', 'Ярославль']],
    ['Горные вершины', ['Эльбрус', 'Эверест', 'Казбек', 'Монблан', 'Килиманджаро', 'Арарат', 'Белуха', 'Фудзияма', 'Маттерхорн', 'Этна']],
    ['Страны', ['Италия', 'Франция', 'Китай', 'Индия', 'Бразилия', 'Япония', 'Канада', 'Египет', 'Испания', 'Германия']],
    ['Столицы Европы', ['Париж', 'Рим', 'Берлин', 'Мадрид', 'Лондон', 'Вена', 'Прага', 'Варшава', 'Афины', 'Лиссабон']],
    ['Острова', ['Сахалин', 'Суматра', 'Гренландия', 'Крит', 'Тасмания', 'Сицилия', 'Корсика', 'Бали', 'Хоккайдо', 'Сардиния']]
  ],
  [
    ['Обувь', ['сапоги', 'туфли', 'кроссовки', 'валенки', 'сандалии', 'тапочки', 'босоножки', 'галоши', 'кеды', 'мокасины']],
    ['Головные уборы', ['шляпа', 'кепка', 'панама', 'берет', 'ушанка', 'фуражка', 'тюбетейка', 'цилиндр', 'бейсболка', 'чалма']],
    ['Верхняя одежда', ['куртка', 'плащ', 'шуба', 'дублёнка', 'пуховик', 'ветровка', 'тулуп', 'полушубок', 'шинель', 'дождевик']],
    ['Украшения', ['кольцо', 'серьги', 'браслет', 'ожерелье', 'брошь', 'бусы', 'кулон', 'подвеска', 'цепочка', 'диадема']],
    ['Всё для шитья', ['иголка', 'нитки', 'напёрсток', 'булавка', 'ножницы', 'выкройка', 'швейная машина', 'шпулька', 'портновский мел', 'катушка']]
  ],
  [
    ['Музыкальные инструменты', ['скрипка', 'рояль', 'гитара', 'флейта', 'барабан', 'труба', 'арфа', 'баян', 'саксофон', 'балалайка']],
    ['Виды спорта', ['футбол', 'хоккей', 'баскетбол', 'волейбол', 'теннис', 'биатлон', 'плавание', 'бокс', 'гимнастика', 'фехтование']],
    ['Танцы', ['вальс', 'танго', 'полька', 'мазурка', 'самба', 'кадриль', 'румба', 'фокстрот', 'чарльстон', 'лезгинка']],
    ['Литературные жанры', ['роман', 'повесть', 'рассказ', 'басня', 'сказка', 'былина', 'поэма', 'сонет', 'очерк', 'новелла']],
    ['Для рисования', ['акварель', 'гуашь', 'кисть', 'пастель', 'фломастер', 'мольберт', 'палитра', 'мелки', 'уголь', 'холст']]
  ],
  [
    ['Водный транспорт', ['пароход', 'катер', 'лодка', 'яхта', 'теплоход', 'паром', 'баржа', 'ледокол', 'плот', 'парусник']],
    ['Воздушный транспорт', ['вертолёт', 'дирижабль', 'планёр', 'воздушный шар', 'аэростат', 'дельтаплан', 'грузовой самолёт', 'параплан', 'авиалайнер', 'биплан']],
    ['Наземный транспорт', ['троллейбус', 'автомобиль', 'велосипед', 'мотоцикл', 'грузовик', 'самокат', 'тягач', 'фургон', 'сани', 'карета']],
    ['Детали автомобиля', ['руль', 'бампер', 'капот', 'педаль', 'фара', 'бензобак', 'глушитель', 'спидометр', 'колесо', 'шина']],
    ['Городские здания', ['театр', 'школа', 'больница', 'библиотека', 'музей', 'кинотеатр', 'гостиница', 'вокзал', 'почтамт', 'цирк']]
  ],
  [
    ['Профессии', ['пекарь', 'инженер', 'лётчик', 'парикмахер', 'портной', 'кассир', 'переводчик', 'продавец', 'фотограф', 'шахтёр']],
    ['Родственники', ['мама', 'отец', 'дочь', 'сын', 'бабушка', 'дедушка', 'сестра', 'брат', 'тётя', 'племянник']],
    ['Части тела', ['плечо', 'локоть', 'колено', 'ладонь', 'палец', 'спина', 'голова', 'шея', 'пятка', 'запястье']],
    ['Чувства', ['радость', 'грусть', 'любовь', 'удивление', 'восторг', 'нежность', 'гордость', 'благодарность', 'восхищение', 'волнение']],
    ['Языки мира', ['русский', 'французский', 'испанский', 'китайский', 'японский', 'итальянский', 'английский', 'немецкий', 'греческий', 'арабский']]
  ],
  [
    ['Месяцы', ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь']],
    ['Цвета', ['красный', 'синий', 'зелёный', 'белый', 'чёрный', 'жёлтый', 'оранжевый', 'фиолетовый', 'розовый', 'голубой']],
    ['Металлы', ['золото', 'серебро', 'медь', 'железо', 'алюминий', 'олово', 'свинец', 'платина', 'никель', 'цинк']],
    ['Явления погоды', ['дождь', 'снег', 'град', 'туман', 'гроза', 'метель', 'ливень', 'ураган', 'гололёд', 'ветер']],
    ['Меры длины', ['метр', 'километр', 'сантиметр', 'миллиметр', 'дециметр', 'верста', 'аршин', 'дюйм', 'фут', 'миля']]
  ]
];

function createCategoryExercise() {
  const previous = new Set(JSON.parse(localStorage.getItem('agiliko-category-previous') || '[]'));
  const selected = shuffle(categoryTopics).slice(0, TOTAL_QUESTIONS).map(topic => {
    const categoryIndex = random(0, topic.length - 1);
    const [title, words] = topic[categoryIndex];
    const others = topic.filter((_, index) => index !== categoryIndex);
    others.splice(random(0, others.length - 1), 1);
    const available = words.filter(word => !previous.has(word));
    const answer = available[random(0, available.length - 1)];
    const distractors = others.map(([, choices]) => choices[random(0, choices.length - 1)]);
    return { title, answer, options: [answer, ...distractors] };
  });
  localStorage.setItem('agiliko-category-previous', JSON.stringify(selected.map(question => question.answer)));
  return selected;
}

const sequenceQuestions = createSequenceQuestionBank();

function createSequenceQuestionBank() {
  const questions = [];
  const addCycle = (items, fallback, count = items.length) => {
    for (let index = 0; index < count; index += 1) {
      const answer = items[(index + 3) % items.length];
      const options = [answer, items[(index + 4) % items.length], items[(index + 5) % items.length], fallback];
      questions.push({ pattern: `${items[index % items.length]} · ${items[(index + 1) % items.length]} · ${items[(index + 2) % items.length]} · ?`, options: [...new Set(options)], answer });
    }
  };
  const addNumbers = (start, step, count) => {
    for (let index = 0; index < count; index += 1) {
      const first = start + index * Math.abs(step) * 4;
      const answer = first + step * 3;
      questions.push({ pattern: `${first} · ${first + step} · ${first + step * 2} · ?`, options: shuffle([answer, answer + step, answer - step, answer + step * 2]), answer });
    }
  };

  addCycle(['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'], 'Январь');
  addCycle(['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'], 'Понедельник');
  addCycle(['Весна', 'Лето', 'Осень', 'Зима'], 'Ночь');
  addCycle(['Утро', 'День', 'Вечер', 'Ночь'], 'Весна');
  addNumbers(1, 1, 10);
  addNumbers(2, 2, 10);
  addNumbers(1, 2, 10);
  addNumbers(20, -2, 10);
  addNumbers(3, 3, 8);
  addNumbers(5, 5, 8);
  addCycle(['Круг', 'Квадрат', 'Треугольник'], 'Линия', 8);
  addCycle(['Красный', 'Жёлтый', 'Зелёный'], 'Синий', 5);
  addCycle(['Завтрак', 'Обед', 'Ужин', 'Сон'], 'Прогулка', 4);

  return questions.map((question, index) => ({ ...question, id: `sequence-${index + 1}` }));
}

function createSequenceExercise() {
  const previousIds = JSON.parse(localStorage.getItem('agiliko-sequence-previous') || '[]');
  const available = sequenceQuestions.filter(question => !previousIds.includes(question.id));
  const selected = shuffle(available.length >= TOTAL_QUESTIONS ? available : sequenceQuestions).slice(0, TOTAL_QUESTIONS);
  localStorage.setItem('agiliko-sequence-previous', JSON.stringify(selected.map(question => question.id)));
  return selected;
}

function beginChoiceExercise(kind) {
  const isCategory = kind === 'category';
  if (isCategory) { categoryRound = 0; categoryMistakes = 0; categorySequence = createCategoryExercise(); beginSession('Слово по категории'); }
  else { sequenceRound = 0; sequenceMistakes = 0; sequenceItems = createSequenceExercise(); beginSession('Что дальше?'); }
  startChoiceRound(kind);
}

function startChoiceRound(kind) {
  const isCategory = kind === 'category';
  activeExercise = kind;
  if (isCategory) categoryRoundHadMistake = false; else sequenceRoundHadMistake = false;
  const round = isCategory ? categoryRound : sequenceRound;
  const errors = isCategory ? categoryMistakes : sequenceMistakes;
  const question = isCategory ? categorySequence[round] : sequenceItems[round];
  const prefix = isCategory ? 'category' : 'sequence';
  activeExerciseTitle.textContent = isCategory ? 'Слово по категории' : 'Что дальше?'; activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; guessWordScreen.hidden = true; pairsScreen.hidden = true; oddScreen.hidden = true; categoryScreen.hidden = !isCategory; sequenceScreen.hidden = isCategory; historyScreen.hidden = true;
  document.querySelector(`#${prefix}-round`).textContent = round + 1;
  document.querySelector(`#${prefix}-mistakes`).textContent = errors;
  document.querySelector(`#${prefix}-progress`).style.width = `${(round / TOTAL_QUESTIONS) * 100}%`;
  const title = document.querySelector(`#${prefix}-title`);
  title.textContent = isCategory ? question.title : question.pattern;
  if (!isCategory) title.innerHTML = question.pattern.replaceAll('·', '<span class="sequence-separator">•</span>');
  const list = document.querySelector(`#${prefix}-options`); const message = document.querySelector(`#${prefix}-feedback`);
  list.innerHTML = ''; list.classList.remove('is-answered'); message.textContent = ''; message.className = 'answer-feedback';
  shuffle(question.options).forEach(option => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'category-option'; button.textContent = option;
    button.addEventListener('click', () => chooseChoiceAnswer(kind, button, option)); list.append(button);
  });
}

function chooseChoiceAnswer(kind, button, option) {
  const isCategory = kind === 'category'; const round = isCategory ? categoryRound : sequenceRound;
  const question = isCategory ? categorySequence[round] : sequenceItems[round]; const prefix = isCategory ? 'category' : 'sequence';
  const list = document.querySelector(`#${prefix}-options`); const message = document.querySelector(`#${prefix}-feedback`);
  if (option !== question.answer) {
    button.disabled = true; button.classList.add('is-wrong');
    if (isCategory) { categoryMistakes += 1; categoryRoundHadMistake = true; } else { sequenceMistakes += 1; sequenceRoundHadMistake = true; }
    recordAchievement(false);
    const errors = isCategory ? categoryMistakes : sequenceMistakes; document.querySelector(`#${prefix}-mistakes`).textContent = errors;
    message.textContent = 'Пока неверно. Попробуйте ещё раз.'; message.className = 'answer-feedback is-wrong'; updateActiveSession(round, activeSession.successful, errors); return;
  }
  list.querySelectorAll('button').forEach(item => item.disabled = true); list.classList.add('is-answered'); button.classList.add('is-correct');
  const hadMistake = isCategory ? categoryRoundHadMistake : sequenceRoundHadMistake; const errors = isCategory ? categoryMistakes : sequenceMistakes;
  recordRoundResult(hadMistake);
  message.textContent = 'Верно! Отличная работа.'; message.className = 'answer-feedback is-correct'; document.querySelector(`#${prefix}-progress`).style.width = `${((round + 1) / TOTAL_QUESTIONS) * 100}%`;
  updateActiveSession(round + 1, activeSession.successful + (hadMistake ? 0 : 1), errors);
  advanceTimer = window.setTimeout(() => { if (isCategory) categoryRound += 1; else sequenceRound += 1; (isCategory ? categoryRound : sequenceRound) === TOTAL_QUESTIONS ? finishChoiceExercise(kind) : startChoiceRound(kind); }, 1300);
}

function finishChoiceExercise(kind) {
  const isCategory = kind === 'category'; const errors = isCategory ? categoryMistakes : sequenceMistakes;
  categoryScreen.hidden = true; sequenceScreen.hidden = true; result.hidden = false;
  closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, errors);
  document.querySelector('#result-title').textContent = errors === 0 ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = isCategory ? 'Вы нашли слова из всех категорий.' : 'Вы продолжили все последовательности.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS; document.querySelector('#result-mistakes-number').textContent = errors;
}

document.querySelector('[data-exercise="category"]')?.addEventListener('click', () => beginChoiceExercise('category'));
document.querySelector('[data-exercise="sequence"]')?.addEventListener('click', () => beginChoiceExercise('sequence'));

const timeQuestions = Array.from({ length: 120 }, (_, index) => {
  const hour = (index % 12) + 1;
  const minute = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55][Math.floor(index / 12)];
  return { id: `${hour}-${minute}`, hour, minute };
});

function createTimeExercise() {
  const previousIds = JSON.parse(localStorage.getItem('agiliko-time-previous') || '[]');
  const available = timeQuestions.filter(question => !previousIds.includes(question.id));
  const selected = shuffle(available.length >= TOTAL_QUESTIONS ? available : timeQuestions).slice(0, TOTAL_QUESTIONS);
  localStorage.setItem('agiliko-time-previous', JSON.stringify(selected.map(question => question.id)));
  return selected;
}

function createTimeOptions(question) {
  const nearby = [
    { hour: question.hour % 12 + 1, minute: question.minute },
    { hour: (question.hour + 10) % 12 + 1, minute: question.minute },
    { hour: question.hour, minute: (question.minute + 15) % 60 },
    { hour: question.hour, minute: (question.minute + 45) % 60 }
  ];
  const options = [{ ...question }, ...nearby];
  const unique = options.filter((option, index, list) => list.findIndex(item => item.hour === option.hour && item.minute === option.minute) === index);
  while (unique.length < 3) {
    const extra = shuffle(timeQuestions.filter(item => item.id !== question.id && !unique.some(option => option.hour === item.hour && option.minute === item.minute)))[0];
    unique.push(extra);
  }
  return shuffle(unique.slice(0, 3));
}

function clockSvg(hour, minute) {
  const point = (angle, length) => {
    const radians = (angle - 90) * Math.PI / 180;
    return [150 + Math.cos(radians) * length, 150 + Math.sin(radians) * length];
  };
  const minuteHand = point(minute * 6, 88); const hourHand = point((hour % 12) * 30 + minute * .5, 59);
  const ticks = Array.from({ length: 12 }, (_, index) => {
    const [x1, y1] = point(index * 30, 112); const [x2, y2] = point(index * 30, 100);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
  }).join('');
  return `<svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="128" class="clock-face"/><g class="clock-ticks">${ticks}</g><text x="150" y="76">12</text><text x="224" y="158">3</text><text x="150" y="224">6</text><text x="76" y="158">9</text><line x1="150" y1="150" x2="${hourHand[0]}" y2="${hourHand[1]}" class="clock-hour"/><line x1="150" y1="150" x2="${minuteHand[0]}" y2="${minuteHand[1]}" class="clock-minute"/><circle cx="150" cy="150" r="9" class="clock-center"/></svg>`;
}

function beginTimeExercise() {
  timeRound = 0; timeMistakes = 0; timeRoundHadMistake = false; timeItems = createTimeExercise(); beginSession('Который час?'); startTimeRound();
}

function startTimeRound() {
  activeExercise = 'time'; timeRoundHadMistake = false;
  activeExerciseTitle.textContent = 'Который час?'; activeExerciseTitle.hidden = false;
  home.hidden = true; game.hidden = true; result.hidden = true; memoryScreen.hidden = true; wordsScreen.hidden = true; changeScreen.hidden = true; lettersScreen.hidden = true; guessWordScreen.hidden = true; pairsScreen.hidden = true; oddScreen.hidden = true; categoryScreen.hidden = true; sequenceScreen.hidden = true; historyScreen.hidden = true; achievementsScreen.hidden = true; timeScreen.hidden = false;
  const question = timeItems[timeRound];
  document.querySelector('#time-round').textContent = timeRound + 1; document.querySelector('#time-mistakes').textContent = timeMistakes; document.querySelector('#time-progress').style.width = `${(timeRound / TOTAL_QUESTIONS) * 100}%`;
  document.querySelector('#digital-time').textContent = `${String(question.hour).padStart(2, '0')}:${String(question.minute).padStart(2, '0')}`;
  const list = document.querySelector('#time-options'); const feedback = document.querySelector('#time-feedback');
  list.innerHTML = ''; list.classList.remove('is-answered'); feedback.textContent = ''; feedback.className = 'answer-feedback';
  createTimeOptions(question).forEach(option => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'clock-option'; button.innerHTML = clockSvg(option.hour, option.minute); button.setAttribute('aria-label', `Часы показывают ${String(option.hour).padStart(2, '0')}:${String(option.minute).padStart(2, '0')}`);
    button.addEventListener('click', () => chooseTimeAnswer(button, option)); list.append(button);
  });
}

function chooseTimeAnswer(button, option) {
  const question = timeItems[timeRound]; const list = document.querySelector('#time-options'); const feedback = document.querySelector('#time-feedback');
  if (option.hour !== question.hour || option.minute !== question.minute) {
    button.disabled = true; button.classList.add('is-wrong'); timeMistakes += 1; timeRoundHadMistake = true; recordAchievement(false);
    document.querySelector('#time-mistakes').textContent = timeMistakes; feedback.textContent = 'Эти часы показывают другое время. Попробуйте ещё раз.'; feedback.className = 'answer-feedback is-wrong'; updateActiveSession(timeRound, activeSession.successful, timeMistakes); return;
  }
  list.querySelectorAll('button').forEach(item => item.disabled = true); list.classList.add('is-answered'); button.classList.add('is-correct'); recordRoundResult(timeRoundHadMistake);
  feedback.textContent = 'Верно! Отличная работа.'; feedback.className = 'answer-feedback is-correct'; document.querySelector('#time-progress').style.width = `${((timeRound + 1) / TOTAL_QUESTIONS) * 100}%`;
  updateActiveSession(timeRound + 1, activeSession.successful + (timeRoundHadMistake ? 0 : 1), timeMistakes);
  advanceTimer = window.setTimeout(() => { timeRound += 1; timeRound === TOTAL_QUESTIONS ? finishTimeExercise() : startTimeRound(); }, 1300);
}

function finishTimeExercise() {
  timeScreen.hidden = true; result.hidden = false; closeSession('completed', TOTAL_QUESTIONS, activeSession.successful, timeMistakes);
  document.querySelector('#result-title').textContent = timeMistakes === 0 ? 'Прекрасно!' : 'Упражнение пройдено!';
  document.querySelector('#result-description').textContent = 'Вы определили время на часах.';
  document.querySelector('#result-correct-number').textContent = TOTAL_QUESTIONS; document.querySelector('#result-mistakes-number').textContent = timeMistakes;
}

document.querySelector('[data-exercise="time"]')?.addEventListener('click', beginTimeExercise);
document.querySelector('#pairs-ready')?.addEventListener('click', beginPairsSearch);
document.querySelectorAll('[data-exercise]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.exercise !== 'guess-word') guessWordScreen.hidden = true;
}));
document.querySelectorAll('[data-action="home"]').forEach(button => button.addEventListener('click', showHome));
document.querySelector('[data-action="history"]')?.addEventListener('click', async () => { await abandonActiveSession(); showHistory(); });
homeScore?.addEventListener('click', showAchievements);
document.addEventListener('pointerdown', prepareSound, { once: true });
document.querySelector('[data-action="restart"]')?.addEventListener('click', () => activeExercise === 'time' ? beginTimeExercise() : activeExercise === 'category' ? beginChoiceExercise('category') : activeExercise === 'sequence' ? beginChoiceExercise('sequence') : activeExercise === 'odd' ? beginOddExercise() : activeExercise === 'memory' ? beginMemoryExercise() : activeExercise === 'words' ? beginWordsExercise() : activeExercise === 'change' ? beginChangeExercise() : activeExercise === 'letters' ? beginLettersExercise() : activeExercise === 'guess-word' ? beginGuessWordExercise() : activeExercise === 'pairs' ? beginPairsExercise() : startExercise(activeExercise));

const topbarObserver = new MutationObserver(syncExerciseTopbar);
topbarObserver.observe(activeExerciseTitle, { attributes: true, attributeFilter: ['hidden'] });
Object.values(topbarProgressSources).flat().forEach(selector => {
  const element = document.querySelector(selector);
  topbarObserver.observe(element, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style'] });
});
syncExerciseTopbar();
renderAchievementSummary();
renderExerciseFrequency();

window.addEventListener('load', () => {
  window.requestAnimationFrame(() => document.querySelector('#app-loader')?.classList.add('is-hidden'));
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}
