let questions = [];
let currentQuestion = 0;
let score = 0;
let selectedIndex = null;
let quizStartTime = null;
let timeLeft = 15;
let timerInterval = null;

// Create one audio context we reuse for all sounds
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(frequency, startTime, duration, type = "sine", volume = 0.15) {
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.type = type;
  oscillator.frequency.value = frequency;

  gainNode.gain.setValueAtTime(volume, startTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}

// Bright ascending 3-note chime, like a game show "correct!" sound
function playCorrectSound() {
  const now = audioCtx.currentTime;
  playTone(523.25, now, 0.15, "sine");        // C5
  playTone(659.25, now + 0.1, 0.15, "sine");  // E5
  playTone(783.99, now + 0.2, 0.35, "sine");  // G5 (held longer, resolves nicely)
}

// Harsh descending buzzer, like a game show "wrong!" sound
function playWrongSound() {
  const now = audioCtx.currentTime;
  playTone(180, now, 0.25, "sawtooth", 0.2);
  playTone(140, now + 0.15, 0.35, "sawtooth", 0.2);
}

const user = JSON.parse(localStorage.getItem("quizUser"));
if (!user) {
  window.location.href = "login.html";
}

const startScreen = document.getElementById("startScreen");
const welcomeText = document.getElementById("welcomeText");
const diffButtons = document.querySelectorAll(".diff-btn");
const questionEl = document.getElementById("question");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");
const timerText = document.getElementById("timerText");
const quizScreen = document.getElementById("quizScreen");
const resultScreen = document.getElementById("resultScreen");
const continueBtn = document.getElementById("continueBtn");
const tryAgainBtn = document.getElementById("tryAgainBtn");
const profileTab = document.getElementById("profileTab");

const optionButtons = [
  document.getElementById("option0"),
  document.getElementById("option1"),
  document.getElementById("option2"),
  document.getElementById("option3")
];

if (user) {
  welcomeText.textContent = `Welcome, ${user.name}!`;
}

diffButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const difficulty = btn.getAttribute("data-difficulty");
    startScreen.style.display = "none";
    quizScreen.style.display = "block";
    fetchQuestions(difficulty);
  });
});

function fetchQuestions(difficulty) {
  const url = difficulty
    ? `http://localhost:5000/api/questions?difficulty=${difficulty}`
    : 'http://localhost:5000/api/questions';

  fetch(url)
    .then(response => response.json())
    .then(data => {
      questions = data;
      currentQuestion = 0;
      score = 0;
      quizStartTime = Date.now();
      quizScreen.style.display = "block";
      resultScreen.style.display = "none";
      loadQuestion();
    })
    .catch(error => {
      console.error('Error fetching questions:', error);
      questionEl.textContent = "Failed to load questions. Is the server running?";
    });
}

function loadQuestion() {
  selectedIndex = null;
  continueBtn.disabled = true;

  const q = questions[currentQuestion];
  questionEl.textContent = q.questions_text;

  const options = [q.option_a, q.option_b, q.option_c, q.option_d];

  optionButtons.forEach((btn, index) => {
    btn.querySelector(".opt-text").textContent = options[index];
    btn.disabled = false;
    btn.classList.remove("correct", "wrong", "selected");
  });

  progressText.textContent = `QUESTION ${currentQuestion + 1} OF ${questions.length}`;
  progressFill.style.width = `${(currentQuestion / questions.length) * 100}%`;

  startTimer();
}

function startTimer() {
  timeLeft = 15;
  timerText.textContent = `⏱ ${timeLeft}s`;
  timerText.classList.remove("warning");

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    timerText.textContent = `⏱ ${timeLeft}s`;

    if (timeLeft <= 5) timerText.classList.add("warning");

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      selectOption(null);
      revealAnswer();
    }
  }, 1000);
}

function selectOption(index) {
  if (selectedIndex !== null) return;
  selectedIndex = index;

  clearInterval(timerInterval);

  optionButtons.forEach(btn => btn.disabled = true);

  if (index !== null) {
    optionButtons[index].classList.add("selected");
  }

  continueBtn.disabled = false;
}

function revealAnswer() {
  const q = questions[currentQuestion];
  const options = [q.option_a, q.option_b, q.option_c, q.option_d];

  optionButtons.forEach((btn, index) => {
    if (options[index] === q.option_correct) {
      btn.classList.remove("selected");
      btn.classList.add("correct");
    } else if (index === selectedIndex) {
      btn.classList.add("wrong");
    }
  });

  if (selectedIndex !== null && options[selectedIndex] === q.option_correct) {
    score++;
    playCorrectSound();
  } else {
    playWrongSound();
  }

  continueBtn.disabled = false;
}

optionButtons.forEach((btn, index) => {
  btn.addEventListener("click", () => {
    if (selectedIndex !== null) return;
    selectOption(index);
    revealAnswer();
  });
});

continueBtn.addEventListener("click", () => {
  currentQuestion++;
  if (currentQuestion < questions.length) {
    loadQuestion();
  } else {
    showResults();
  }
});

function showResults() {
  progressFill.style.width = "100%";
  quizScreen.style.display = "none";
  resultScreen.style.display = "block";

  fetch('http://localhost:5000/api/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: user.id,
      userName: user.name,
      score: score,
      totalQuestions: questions.length
    })
  }).catch(error => console.error('Error saving score:', error));

  const totalSeconds = Math.floor((Date.now() - quizStartTime) / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  const accuracy = Math.round((score / questions.length) * 100);
  const xp = score * 25;

  document.getElementById("resultTitle").textContent =
    score === questions.length ? "Perfect Score!" : "Great Job!";
  document.getElementById("finalScore").textContent = `${score}/${questions.length}`;
  document.getElementById("timeSpent").textContent = `${minutes}:${seconds}`;
  document.getElementById("accuracy").textContent = `${accuracy}%`;
  document.getElementById("xpGained").textContent = `+${xp} XP`;

  setTimeout(() => {
    document.getElementById("xpFill").style.width = `${Math.min(accuracy, 100)}%`;
  }, 200);
}

tryAgainBtn.addEventListener("click", () => {
  resultScreen.style.display = "none";
  startScreen.style.display = "block";
});

profileTab.addEventListener("click", () => {
  const goLogout = confirm(`Logged in as ${user.name}. Log out?`);
  if (goLogout) {
    localStorage.removeItem("quizUser");
    window.location.href = "login.html";
  }
});