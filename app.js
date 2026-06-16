// Game State
let currentState = {
    subject: 'numeracy',
    grade: 1,
    score: 0,
    streak: 0,
    currentQuestion: null
};

// DOM Elements
const subjectScreen = document.getElementById('subject-screen');
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const memeOverlay = document.getElementById('meme-overlay');

const subjectTitle = document.getElementById('subject-title');
const scoreDisplay = document.getElementById('score-display');
const streakDisplay = document.getElementById('streak-display');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const mentorSpeech = document.getElementById('mentor-speech');
const mentorAvatar = document.getElementById('mentor-avatar');
const memeText = document.getElementById('meme-text');

// Memes & Catchphrases
const winMemes = [
    "Let him cook! 🔥",
    "Dattebayo! 🦊",
    "Sheesh! 🥶",
    "Bro is a genius 💀",
    "It's over 9000! ⚡",
    "Sigma Grindset 🗿",
    "W Rizz! 👑"
];

// Mentors
const mentors = [
    { avatar: "🦊", defaultSpeech: "Believe it! Let's solve this!" },
    { avatar: "🧑‍🎤", defaultSpeech: "What's up guys, let's win 10,000 points!" },
    { avatar: "🥷", defaultSpeech: "Stay stealthy, find the logic." },
    { avatar: "🐉", defaultSpeech: "Your power level is rising!" }
];

// Event Listeners
document.querySelectorAll('#subject-screen .btn-grade').forEach(btn => {
    btn.addEventListener('click', (e) => {
        currentState.subject = e.target.dataset.subject;
        subjectTitle.innerText = currentState.subject.toUpperCase();
        subjectTitle.dataset.text = currentState.subject.toUpperCase();
        
        subjectScreen.classList.add('hidden');
        startScreen.classList.remove('hidden');
    });
});

document.getElementById('btn-back-subject').addEventListener('click', () => {
    startScreen.classList.add('hidden');
    subjectScreen.classList.remove('hidden');
});

document.querySelectorAll('#start-screen .btn-grade').forEach(btn => {
    btn.addEventListener('click', (e) => {
        currentState.grade = parseInt(e.target.dataset.grade);
        startGame();
    });
});

document.getElementById('btn-quit').addEventListener('click', () => {
    gameScreen.classList.add('hidden');
    subjectScreen.classList.remove('hidden');
});

document.getElementById('btn-continue').addEventListener('click', () => {
    memeOverlay.classList.add('hidden');
    generateQuestion();
});

function startGame() {
    currentState.score = 0;
    currentState.streak = 0;
    updateStats();
    
    const mentor = mentors[Math.floor(Math.random() * mentors.length)];
    mentorAvatar.innerText = mentor.avatar;
    mentorSpeech.innerText = mentor.defaultSpeech;

    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    generateQuestion();
}

function updateStats() {
    scoreDisplay.innerText = `Score: ${currentState.score}`;
    streakDisplay.innerText = `🔥 Streak: ${currentState.streak}`;
}

// Question Generation router
function generateQuestion() {
    let q;
    if (currentState.subject === 'numeracy') {
        switch(currentState.grade) {
            case 1: q = generateNumGrade1(); break;
            case 2: q = generateNumGrade2(); break;
            case 3: q = generateNumGrade3(); break;
            case 4: q = generateNumGrade4(); break;
            case 5: q = generateNumGrade5(); break;
            default: q = generateNumGrade1();
        }
    } else {
        switch(currentState.grade) {
            case 1: q = generateLitGrade1(); break;
            case 2: q = generateLitGrade2(); break;
            case 3: q = generateLitGrade3(); break;
            case 4: q = generateLitGrade4(); break;
            case 5: q = generateLitGrade5(); break;
            default: q = generateLitGrade1();
        }
    }
    
    currentState.currentQuestion = q;
    displayQuestion(q);
}

// ================= NUMERACY =================
function generateNumGrade1() {
    const names = ["MrBeast", "Naruto", "Speed", "Ninja"];
    const name = names[Math.floor(Math.random() * names.length)];
    const start = Math.floor(Math.random() * 5) + 3;
    const given = Math.floor(Math.random() * 2) + 1;
    const ans = start - given;
    const text = `${name} has ${start} burgers. He gives you ${given}. How many are left?`;
    return createQuestionObj(text, ans, [ans, ans+1, ans-1, ans+2]);
}

function generateNumGrade2() {
    const start = Math.floor(Math.random() * 5) + 2;
    const step = Math.floor(Math.random() * 3) + 2;
    const seq = [start, start+step, start+step*2, start+step*3];
    const ans = start+step*4;
    const text = `Find the next number: ${seq.join(", ")}, ?`;
    return createQuestionObj(text, ans, [ans, ans-1, ans+step, ans+2]);
}

function generateNumGrade3() {
    const a = Math.floor(Math.random() * 5) + 2;
    const b = Math.floor(Math.random() * 5) + 2;
    const ans = a * b;
    const text = `Make this true: ${a} [ ? ] ${b} = ${ans}`;
    return createQuestionObj(text, 'x', ['+', '-', 'x', '÷'], true);
}

function generateNumGrade4() {
    const clonesNeeded = 16; 
    const alreadyHas = Math.floor(Math.random() * 3) + 2;
    const perSign = 2;
    const target = (Math.floor(Math.random() * 4) + 3) * perSign;
    const total = target + alreadyHas;
    const finalAns = target / perSign;
    const text = `Naruto needs ${total} shadow clones. He has ${alreadyHas}. Each hand sign makes ${perSign}. How many more hand signs?`;
    return createQuestionObj(text, finalAns, [finalAns, finalAns+1, finalAns-1, finalAns+2]);
}

function generateNumGrade5() {
    const a = Math.floor(Math.random() * 5) + 2;
    const b = Math.floor(Math.random() * 4) + 2;
    const c = Math.floor(Math.random() * 3) + 2;
    const ans = a + (b * c);
    const fakeAns = (a + b) * c;
    const text = `Defeat the boss using PEMDAS: ${a} + ${b} x ${c} = ?`;
    return createQuestionObj(text, ans, [ans, fakeAns, ans+c, fakeAns-b]);
}

// ================= LITERACY =================
function generateLitGrade1() {
    const words = [
        { w: "C_T (Meow)", ans: "A", wrong: ["E", "O", "I"] },
        { w: "D_G (Bark)", ans: "O", wrong: ["A", "E", "U"] },
        { w: "S_N (Bright)", ans: "U", wrong: ["A", "I", "E"] },
        { w: "B_G (Huge)", ans: "I", wrong: ["A", "E", "U"] }
    ];
    const q = words[Math.floor(Math.random() * words.length)];
    const text = `Find the missing letter for: ${q.w}`;
    return createQuestionObj(text, q.ans, [q.ans, ...q.wrong], true);
}

function generateLitGrade2() {
    const pairs = [
        { q: "Which word rhymes with 'NINJA'?", ans: "Ginja", wrong: ["Turtle", "Sword", "Naruto"] },
        { q: "Which word rhymes with 'COOK'?", ans: "Book", wrong: ["Food", "Chef", "Pan"] },
        { q: "Which is the opposite of 'FAST'?", ans: "Slow", wrong: ["Quick", "Speed", "Run"] }
    ];
    const q = pairs[Math.floor(Math.random() * pairs.length)];
    return createQuestionObj(q.q, q.ans, [q.ans, ...q.wrong], true);
}

function generateLitGrade3() {
    const analogies = [
        { q: "Hot is to Cold as Up is to...?", ans: "Down", wrong: ["Sky", "High", "Fly"] },
        { q: "Naruto is to Ninja as MrBeast is to...?", ans: "YouTuber", wrong: ["Teacher", "Chef", "Gamer"] },
        { q: "Eye is to See as Ear is to...?", ans: "Hear", wrong: ["Listen", "Sound", "Loud"] }
    ];
    const q = analogies[Math.floor(Math.random() * analogies.length)];
    return createQuestionObj(q.q, q.ans, [q.ans, ...q.wrong], true);
}

function generateLitGrade4() {
    const questions = [
        { q: "If IShowSpeed says a game is 'HILARIOUS', the game is...?", ans: "Very Funny", wrong: ["Scary", "Boring", "Difficult"] },
        { q: "Identify the VERB: 'Goku flies incredibly fast.'", ans: "flies", wrong: ["Goku", "incredibly", "fast"] },
        { q: "What does 'EXHAUSTED' mean?", ans: "Very Tired", wrong: ["Angry", "Happy", "Hungry"] }
    ];
    const q = questions[Math.floor(Math.random() * questions.length)];
    return createQuestionObj(q.q, q.ans, [q.ans, ...q.wrong], true);
}

function generateLitGrade5() {
    const readings = [
        { 
            t: "Read: 'The team was losing by 20 points, but their captain refused to give up. He rallied them with an epic speech.' What is the captain's main trait?",
            ans: "Determined", wrong: ["Lazy", "Scared", "Angry"]
        },
        { 
            t: "Read: 'Despite the pouring rain, she smiled, knowing her plants would thrive.' What can we infer?",
            ans: "She likes gardening", wrong: ["She hates rain", "She is cold", "She wants to go inside"]
        },
        { 
            t: "Choose the correct spelling:",
            ans: "Definitely", wrong: ["Definatly", "Definately", "Definitly"]
        }
    ];
    const q = readings[Math.floor(Math.random() * readings.length)];
    return createQuestionObj(q.t, q.ans, [q.ans, ...q.wrong], true);
}

// Helper
function createQuestionObj(text, correctAns, optionsArray, isExactOptions = false) {
    let opts = [...new Set(optionsArray)];
    if (!isExactOptions) {
        while(opts.length < 4) {
            let num = correctAns + Math.floor(Math.random() * 5) - 2;
            if (!opts.includes(num)) opts.push(num);
        }
        opts = opts.slice(0, 4);
    }
    opts.sort(() => Math.random() - 0.5);
    return { text, correct: correctAns.toString(), options: opts.map(o => o.toString()) };
}

function displayQuestion(q) {
    questionText.innerText = q.text;
    optionsContainer.innerHTML = '';
    
    q.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'btn-option';
        btn.innerText = opt;
        btn.addEventListener('click', () => handleAnswer(btn, opt, q.correct));
        optionsContainer.appendChild(btn);
    });
}

function handleAnswer(btn, selected, correct) {
    document.querySelectorAll('.btn-option').forEach(b => b.disabled = true);
    
    if (selected === correct) {
        btn.classList.add('correct');
        currentState.score += 10 + (currentState.streak * 2);
        currentState.streak += 1;
        mentorSpeech.innerText = "Good job! Keep it up!";
        updateStats();
        
        setTimeout(() => {
            if (currentState.streak > 0 && currentState.streak % 3 === 0) {
                showMeme();
            } else {
                generateQuestion();
            }
        }, 1000);
    } else {
        btn.classList.add('wrong');
        currentState.streak = 0;
        mentorSpeech.innerText = "Oops! Try again, don't give up!";
        updateStats();
        
        document.querySelectorAll('.btn-option').forEach(b => {
            if (b.innerText === correct) b.classList.add('correct');
        });
        
        setTimeout(() => {
            generateQuestion();
        }, 2000);
    }
}

function showMeme() {
    const meme = winMemes[Math.floor(Math.random() * winMemes.length)];
    memeText.innerText = meme;
    memeOverlay.classList.remove('hidden');
}
