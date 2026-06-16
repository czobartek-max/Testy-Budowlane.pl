let questions = [];
let currentQuestion = 0;
let score = 0;
let userAnswers = [];

/* =========================================
   QUIZ
   ========================================= */

function startQuiz(category) {
    if (typeof allQuestions === 'undefined') {
        alert("Błąd: Baza pytań nie została załadowana.");
        return;
    }
    questions = allQuestions.filter(q => q.category === category);
    if (questions.length === 0) return alert("Brak pytań w tej kategorii.");

    // Ukrywamy menu główne oraz kalkulator
    document.querySelector(".menu").style.display = "none";
    const kalkulator = document.getElementById("kalkulatorSekcja");
    if (kalkulator) kalkulator.style.display = "none";

    // Pokazujemy wybór poziomu zaawansowania
    document.getElementById("levelSelection").style.display = "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function selectLevel(level) {
    questions = questions.filter(q => q.level === level);
    if (questions.length === 0) {
        alert("Brak pytań o tym poziomie.");
        location.reload();
        return;
    }
    currentQuestion = 0; score = 0;
    userAnswers = new Array(questions.length).fill(null);

    document.getElementById("levelSelection").style.display = "none";

    const kalkulator = document.getElementById("kalkulatorSekcja");
    if (kalkulator) kalkulator.style.display = "none";

    document.getElementById("quizContainer").style.display = "block";
    loadQuestion();
    updateProgress();
}

function loadQuestion() {
    const q = questions[currentQuestion];
    document.getElementById("counter").innerText = `Pytanie ${currentQuestion + 1}/${questions.length}`;
    document.getElementById("question").innerText = q.question;
    const container = document.getElementById("answers");
    container.innerHTML = "";

    q.answers.forEach((ans, idx) => {
        const btn = document.createElement("button");
        btn.innerText = ans;
        btn.className = "answer-btn";
        if (userAnswers[currentQuestion] === idx) btn.classList.add("selected");
        btn.onclick = () => selectAnswer(idx);
        container.appendChild(btn);
    });

    if (document.getElementById("prevBtn")) {
        document.getElementById("prevBtn").style.display = currentQuestion === 0 ? "none" : "inline-block";
    }

    updateProgress();
}

function selectAnswer(index) {
    userAnswers[currentQuestion] = index;
    const buttons = document.querySelectorAll(".answer-btn");
    buttons.forEach((btn, i) => {
        if (i === index) btn.classList.add("selected");
        else btn.classList.remove("selected");
    });
}

function prevQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        loadQuestion();
    }
}

function nextQuestion() {
    if (userAnswers[currentQuestion] === null) return alert("Zaznacz odpowiedź!");

    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        loadQuestion();
    } else {
        score = 0;
        questions.forEach((q, i) => {
            if (userAnswers[i] === q.correct) score++;
        });
        const pct = Math.round((score / questions.length) * 100);
        const passed = pct >= 75;

        document.getElementById("quizContainer").innerHTML = `
            <div class="results-box">
                <h2>Koniec testu!</h2>
                <h3>${passed
                    ? "<span style='color:#10b981;'>ZDANY! 🎉</span>"
                    : "<span style='color:#ef4444;'>NIEZDANY ❌</span>"}</h3>
                <p class="result-score" data-target="${pct}">0%</p>
                <p class="result-msg">
                    Poprawne odpowiedzi: <strong>${score}/${questions.length}</strong>
                </p>
                <button onclick="location.reload()" class="btn-restart">↩ Powrót do menu</button>
            </div>
        `;

        animateValue(document.querySelector(".result-score"), 0, pct, 1200);
    }
}

function updateProgress() {
    const fill = document.getElementById("progressFill");
    if (!fill) return;
    if (!questions.length) {
        fill.style.width = "0%";
        return;
    }
    const progress = ((currentQuestion + (userAnswers[currentQuestion] !== null ? 1 : 0)) / questions.length) * 100;
    fill.style.width = `${progress}%`;
}

function animateValue(element, start, end, duration) {
    if (!element) return;
    const startTime = performance.now();
    function step(now) {
        const elapsed = now - startTime;
        const fraction = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - fraction, 3);
        const current = Math.round(start + (end - start) * ease);
        element.textContent = `${current}%`;
        if (fraction < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

/* =========================================
   KALKULATOR STATYCZNY
   ========================================= */

function switchSchema() {
    const type = document.getElementById("structuralType").value;
    const divH = document.getElementById("divH");
    const lblL = document.getElementById("lblL");
    if (type === "rama") {
        divH.style.display = "block";
        lblL.innerText = "Długość rygla ramy L (m):";
    } else {
        divH.style.display = "none";
        lblL.innerText = "Długość belki L (m):";
    }
}

let chartInstanceN = null;
let chartInstanceV = null;
let chartInstanceM = null;

function obliczKonstrukcje() {
    const type = document.getElementById("structuralType").value;
    const L = parseFloat(document.getElementById('beamL').value);
    const P_y = parseFloat(document.getElementById('forcePy').value);
    const xP = parseFloat(document.getElementById('forceX').value);
    const P_x = parseFloat(document.getElementById('forcePx').value);

    const frameHInput = document.getElementById('frameH');
    const H = frameHInput ? parseFloat(frameHInput.value) : 3;

    if (isNaN(L) || L <= 0 || xP > L) {
        alert("Błąd: Odległość x siły nie może przekraczać gabarytu L elementu!");
        return;
    }

    let HA = 0, VA = 0, VB = 0, MA = 0;
    let labels = [];
    let dataN = [];
    let dataV = [];
    let dataM = [];

    const krok = 0.2;

    if (type === "belka") {
        // BELKA WOLNOPODPARTA
        HA = -P_x;
        VB = (P_y * xP) / L;
        VA = P_y - VB;
        MA = 0;

        document.getElementById("containerVB").style.display = "block";
        document.getElementById("containerMA").style.display = "none";

        for (let i = 0; i <= L; i = parseFloat((i + krok).toFixed(2))) {
            labels.push(i.toFixed(1) + "m");
            dataN.push(i < xP ? -HA : 0);
            dataV.push(i < xP ? VA : -VB);
            dataM.push(i <= xP ? VA * i : VB * (L - i));
        }
    }
    else if (type === "wspornik") {
        // WSPORNIK
        HA = -P_x;
        VA = P_y;
        VB = 0;
        MA = P_y * xP;

        document.getElementById("containerVB").style.display = "none";
        document.getElementById("containerMA").style.display = "block";

        for (let i = 0; i <= L; i = parseFloat((i + krok).toFixed(2))) {
            labels.push(i.toFixed(1) + "m");
            dataN.push(i < xP ? -HA : 0);
            dataV.push(i < xP ? VA : 0);
            dataM.push(i <= xP ? VA * (xP - i) : 0);
        }
    }
    else if (type === "rama") {
        // RAMA L-KSZTAŁTNA
        HA = -P_x;
        VA = P_y;
        VB = 0;
        MA = (P_y * xP) + (P_x * H);

        document.getElementById("containerVB").style.display = "none";
        document.getElementById("containerMA").style.display = "block";

        for (let j = 0; j <= H; j = parseFloat((j + krok).toFixed(2))) {
            labels.push("Słup " + j.toFixed(1) + "m");
            dataN.push(-VA);
            dataV.push(-HA);
            dataM.push(MA - (-HA * j));
        }

        for (let i = 0; i <= L; i = parseFloat((i + krok).toFixed(2))) {
            labels.push("Rygiel " + i.toFixed(1) + "m");
            dataN.push(0);
            dataV.push(i < xP ? VA : 0);
            dataM.push(i <= xP ? VA * (xP - i) : 0);
        }
    }

    document.getElementById('resHA').innerText = HA.toFixed(2);
    document.getElementById('resVA').innerText = VA.toFixed(2);
    if (document.getElementById('resVB')) document.getElementById('resVB').innerText = VB.toFixed(2);
    if (document.getElementById('resMA')) document.getElementById('resMA').innerText = MA.toFixed(2);

    document.getElementById('mechanikaWyniki').style.display = 'block';
    document.getElementById('chartsContainer').style.display = 'flex';

    chartInstanceN = buildChart(document.getElementById('chartN').getContext('2d'), chartInstanceN, labels, dataN, 'Siły Normalne N (kN)', '#f59e0b', 'rgba(245, 158, 11, 0.12)', true, false);
    chartInstanceV = buildChart(document.getElementById('chartV').getContext('2d'), chartInstanceV, labels, dataV, 'Siły Tnące V (kN)', '#ef4444', 'rgba(239, 68, 68, 0.12)', true, false);
    chartInstanceM = buildChart(document.getElementById('chartM').getContext('2d'), chartInstanceM, labels, dataM, 'Momenty Gnące M (kNm)', '#10b981', 'rgba(16, 185, 129, 0.12)', false, true);
}

function buildChart(ctx, oldInstance, labels, data, labelText, color, fill, isStepped, reverseY) {
    if (oldInstance && typeof oldInstance.destroy === 'function') {
        oldInstance.destroy();
    }
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: labelText,
                data: data,
                borderColor: color,
                backgroundColor: fill,
                borderWidth: 2,
                stepped: isStepped,
                fill: true,
                pointRadius: 0,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    reverse: reverseY,
                    grid: { color: 'rgba(51, 65, 85, 0.5)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', maxTicksLimit: 12, font: { size: 9 } }
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#f8fafc' }
                }
            },
            interaction: {
                mode: 'index',
                intersect: false
            }
        }
    });
}

/* =========================================
   INICJALIZACJA
   ========================================= */

document.addEventListener('DOMContentLoaded', () => {
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // Upewniamy się, że na starcie kalkulator jest widoczny
    const calc = document.getElementById('kalkulatorSekcja');
    if (calc) calc.style.display = 'block';
});
