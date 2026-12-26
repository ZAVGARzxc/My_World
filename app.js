// --- НАСТРОЙКИ ---
const SECRET_PASSWORD = "1610"; // Общий пароль для входа
const START_DATE = new Date("2026-10-16T00:00:00"); // 16 октября 2026

// ВСТАВЬ СЮДА ССЫЛКУ НА ТВОЮ БАЗУ FIREBASE (см. инструкцию в ответе)
// Пока оставишь пустой — будет работать локально на одном устройстве
const FIREBASE_DB_URL = "https://me-world-342d8-default-rtdb.firebaseio.com/"; 

// --- ИНИЦИАЛИЗАЦИЯ СИНХРОНИЗАЦИИ ---
let db = null;
const syncStatus = document.getElementById("sync-status");

if (FIREBASE_DB_URL && typeof firebase !== "undefined") {
    firebase.initializeApp({ databaseURL: FIREBASE_DB_URL });
    db = firebase.database();
    syncStatus.textContent = "🟢 Облако подключено";
} else {
    syncStatus.textContent = "🟡 Локальный режим";
    syncStatus.style.background = "#fef9c3";
    syncStatus.style.color = "#854d0e";
}

// --- СОСТОЯНИЕ ---
let currentUser = localStorage.getItem("loveApp_user") || null;
let selectedRole = "Дмитрий";

let petState = {
    hunger: 80,
    love: 80,
    lastUpdated: Date.now()
};

let messages = [];

// --- ЭЛЕМЕНТЫ DOM ---
const loginScreen = document.getElementById("login-screen");
const mainScreen = document.getElementById("main-screen");
const roleBtns = document.querySelectorAll(".role-btn");
const passwordInput = document.getElementById("password-input");
const loginBtn = document.getElementById("login-btn");
const loginError = document.getElementById("login-error");
const logoutBtn = document.getElementById("logout-btn");
const currentUserName = document.getElementById("current-user-name");

const daysCounter = document.getElementById("days-counter");
const hungerVal = document.getElementById("hunger-val");
const hungerBar = document.getElementById("hunger-bar");
const loveVal = document.getElementById("love-val");
const loveBar = document.getElementById("love-bar");
const characterSprite = document.getElementById("character-sprite");
const actionBubble = document.getElementById("action-bubble");
const petBtn = document.getElementById("pet-btn");
const feedBtn = document.getElementById("feed-btn");
const bowlBtn = document.getElementById("bowl-btn");
const characterBox = document.getElementById("character-box");

const chatMessages = document.getElementById("chat-messages");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");

// --- ВХОД И ВЫХОД ---
roleBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        roleBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedRole = btn.dataset.user;
    });
});

loginBtn.addEventListener("click", () => {
    if (passwordInput.value === SECRET_PASSWORD) {
        currentUser = selectedRole;
        localStorage.setItem("loveApp_user", currentUser);
        loginError.textContent = "";
        passwordInput.value = "";
        initApp();
    } else {
        loginError.textContent = "Неверный пароль!";
    }
});

logoutBtn.addEventListener("click", () => {
    currentUser = null;
    localStorage.removeItem("loveApp_user");
    mainScreen.classList.remove("active");
    loginScreen.classList.add("active");
});

// --- СЧЁТЧИК ДНЕЙ ---
function updateDaysCounter() {
    const now = new Date();
    const diffTime = now - START_DATE;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    daysCounter.textContent = `${diffDays} дн.`;
}

// --- ЛОГИКА ГОЛОДАНИЯ В РЕАЛЬНОМ ВРЕМЕНИ ---
function applyTimeDecay(state) {
    const now = Date.now();
    const hoursPassed = (now - (state.lastUpdated || now)) / (1000 * 60 * 60);
    
    if (hoursPassed > 0.05) { // Пересчитываем, если прошло больше 3 минут
        const hungerLoss = Math.floor(hoursPassed * 4); // -4% сытости в час
        const loveLoss = Math.floor(hoursPassed * 3);   // -3% ласки в час
        
        if (hungerLoss > 0 || loveLoss > 0) {
            state.hunger = Math.max(0, state.hunger - hungerLoss);
            state.love = Math.max(0, state.love - loveLoss);
            state.lastUpdated = now;
            savePetState(state);
        }
    }
    return state;
}

function savePetState(state) {
    petState = state;
    if (db) {
        db.ref("pet").set(petState);
    } else {
        localStorage.setItem("loveApp_pet", JSON.stringify(petState));
        updatePetUI();
    }
}

function updatePetUI() {
    hungerVal.textContent = petState.hunger;
    hungerBar.style.width = `${petState.hunger}%`;
    loveVal.textContent = petState.love;
    loveBar.style.width = `${petState.love}%`;

    // Меняем фразу в зависимости от состояния, если не идёт анимация
    if (petState.hunger < 25) {
        actionBubble.textContent = "Я очень хочу кушать... 🥺";
    } else if (petState.love < 25) {
        actionBubble.textContent = "Погладьте меня, мне грустно 😢";
    }
}

function triggerAnimation(spriteName, phrase) {
    actionBubble.textContent = phrase;
    characterSprite.src = `img/${spriteName}`;
    
    setTimeout(() => {
        characterSprite.src = "img/boy_idle.png";
        updatePetUI();
    }, 2500);
}

function petCharacter() {
    const updated = {
        hunger: petState.hunger,
        love: Math.min(100, petState.love + 12),
        lastUpdated: Date.now()
    };
    savePetState(updated);
    triggerAnimation("boy_pet.png", `${currentUser} гладит меня! Мур ❤️`);
}

function feedCharacter() {
    const updated = {
        hunger: Math.min(100, petState.hunger + 18),
        love: petState.love,
        lastUpdated: Date.now()
    };
    savePetState(updated);
    triggerAnimation("boy_eat.png", `Ням-ням! Спасибо, ${currentUser} 🍕`);
}

petBtn.addEventListener("click", petCharacter);
characterBox.addEventListener("click", petCharacter);
feedBtn.addEventListener("click", feedCharacter);
bowlBtn.addEventListener("click", feedCharacter);

// --- ЧАТ ---
function renderChat() {
    chatMessages.innerHTML = "";
    messages.forEach(msg => {
        const div = document.createElement("div");
        const isMine = msg.sender === currentUser;
        div.className = `msg ${isMine ? "mine" : "theirs"}`;
        div.innerHTML = `
            <div class="msg-meta">${msg.sender} • ${msg.time}</div>
            <div>${msg.text}</div>
        `;
        chatMessages.appendChild(div);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const newMsg = { sender: currentUser, text: text, time: time };

    if (db) {
        db.ref("chat").push(newMsg);
    } else {
        messages.push(newMsg);
        localStorage.setItem("loveApp_chat", JSON.stringify(messages));
        renderChat();
    }

    chatInput.value = "";
});

// --- ЗАПУСК И ПОДПИСКА НА ОБЛАКО ---
function initApp() {
    if (!currentUser) return;
    loginScreen.classList.remove("active");
    mainScreen.classList.add("active");
    currentUserName.textContent = currentUser;
    
    updateDaysCounter();

    if (db) {
        // Слушаем изменения персонажа в реальном времени
        db.ref("pet").on("value", (snapshot) => {
            const data = snapshot.val();
            if (data) {
                petState = applyTimeDecay(data);
                updatePetUI();
            } else {
                savePetState(petState);
            }
        });

        // Слушаем новые сообщения в реальном времени
        db.ref("chat").limitToLast(50).on("value", (snapshot) => {
            const data = snapshot.val();
            messages = data ? Object.values(data) : [];
            renderChat();
        });
    } else {
        const savedPet = JSON.parse(localStorage.getItem("loveApp_pet"));
        if (savedPet) petState = applyTimeDecay(savedPet);
        updatePetUI();

        messages = JSON.parse(localStorage.getItem("loveApp_chat")) || [
            { sender: "Дмитрий", text: "Привет! Сделал нашу комнату ❤️", time: "22:00" }
        ];
        renderChat();
    }

    // Проверяем голод каждую минуту, пока вкладка открыта
    setInterval(() => {
        petState = applyTimeDecay(petState);
        updatePetUI();
    }, 60000);
}

if (currentUser) {
    initApp();
}
