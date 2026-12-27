const SECRET_PASSWORD = "1610";
const START_DATE = new Date("2026-10-16T00:00:00");

const SB_ID = "anfjzemczcnucpztnofx";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFuZmp6ZW1jemNudWNwenRub2Z4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzNzI0MTMsImV4cCI6MjExMzk0ODQxM30.N99NFI_XSQtKmF3_q9vsmrYHWZACwT46tR4iyqCTujs";
const SB_URL = "https://" + [SB_ID, "supabase", "co"].join(".") + "/rest/v1";

const SB_HEADERS = {
    "apikey": SB_KEY,
    "Authorization": "Bearer " + SB_KEY,
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
};

let isCloudOnline = false;
let currentUser = localStorage.getItem("loveApp_user") || null;
let selectedRole = "Дмитрий";
let animTimeout = null;

let petState = {
    hunger: 80,
    love: 80,
    lastUpdated: Date.now()
};

let messages = new Array();

const syncStatus = document.getElementById("sync-status");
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
const roomScene = document.getElementById("room-scene");
const characterSprite = document.getElementById("character-sprite");
const actionBubble = document.getElementById("action-bubble");
const petBtn = document.getElementById("pet-btn");
const feedBtn = document.getElementById("feed-btn");
const bowlBtn = document.getElementById("bowl-btn");
const characterBox = document.getElementById("character-box");

const chatMessages = document.getElementById("chat-messages");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");

async function checkCloud() {
    try {
        const res = await fetch(`${SB_URL}/pet?select=*`, {
            headers: SB_HEADERS,
            cache: "no-store"
        });
        if (res.ok) {
            isCloudOnline = true;
            syncStatus.textContent = "🟢 Облако подключено";
            syncStatus.style.background = "#f0fdf4";
            syncStatus.style.color = "#15803d";
            return true;
        } else {
            syncStatus.textContent = `🔴 Код: ${res.status}`;
            syncStatus.style.background = "#fee2e2";
            syncStatus.style.color = "#991b1b";
        }
    } catch (e) {
        syncStatus.textContent = "🟡 " + e.message;
        syncStatus.style.background = "#fef9c3";
        syncStatus.style.color = "#854d0e";
    }
    isCloudOnline = false;
    return false;
}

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

function updateDaysCounter() {
    const now = new Date();
    const diffTime = now - START_DATE;
    const diffDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
    daysCounter.textContent = `${diffDays} дн.`;
}

function applyTimeDecay(state) {
    const now = Date.now();
    const hoursPassed = (now - (state.lastUpdated || now)) / (1000 * 60 * 60);

    if (hoursPassed > 0.05) {
        const hungerLoss = Math.floor(hoursPassed * 4);
        const loveLoss = Math.floor(hoursPassed * 3);

        if (hungerLoss > 0 || loveLoss > 0) {
            state.hunger = Math.max(0, state.hunger - hungerLoss);
            state.love = Math.max(0, state.love - loveLoss);
            state.lastUpdated = now;
            savePetState(state);
        }
    }
    return state;
}

async function savePetState(state) {
    petState = state;
    updatePetUI();
    if (isCloudOnline) {
        await fetch(`${SB_URL}/pet?id=eq.1`, {
            method: "PATCH",
            headers: SB_HEADERS,
            body: JSON.stringify({
                hunger: petState.hunger,
                love: petState.love,
                last_updated: petState.lastUpdated
            })
        });
    } else {
        localStorage.setItem("loveApp_pet", JSON.stringify(petState));
    }
}

function updatePetUI() {
    hungerVal.textContent = petState.hunger;
    hungerBar.style.width = `${petState.hunger}%`;
    loveVal.textContent = petState.love;
    loveBar.style.width = `${petState.love}%`;

    if (!animTimeout) {
        if (petState.hunger < 25) {
            actionBubble.textContent = "Я очень хочу кушать... 🥺";
        } else if (petState.love < 25) {
            actionBubble.textContent = "Погладьте меня, мне грустно 😢";
        } else {
            actionBubble.textContent = "Привет! Я скучал ❤️";
        }
    }
}

function spawnParticles(emojis) {
    emojis.forEach((emoji, i) => {
        setTimeout(() => {
            const p = document.createElement("div");
            p.className = "floating-particle";
            p.textContent = emoji;
            const offsetX = (Math.random() - 0.5) * 90;
            const driftX = (Math.random() - 0.5) * 60;
            p.style.left = `calc(50% + ${offsetX}px)`;
            p.style.bottom = "170px";
            p.style.setProperty("--dx", `${driftX}px`);
            roomScene.appendChild(p);
            setTimeout(() => p.remove(), 1200);
        }, i * 180);
    });
}

function triggerAnimation(spriteName, animClass, phrase, particles) {
    if (animTimeout) clearTimeout(animTimeout);

    actionBubble.textContent = phrase;
    characterSprite.src = `img/boy/${spriteName}`;
    characterBox.classList.remove("anim-idle", "anim-pet", "anim-eat", "anim-squish");
    void characterBox.offsetWidth;
    characterBox.classList.add(animClass);

    if (particles && particles.length) {
        spawnParticles(particles);
    }

    animTimeout = setTimeout(() => {
        animTimeout = null;
        characterSprite.src = "img/boy/idle.png";
        characterBox.classList.remove("anim-pet", "anim-eat", "anim-squish");
        characterBox.classList.add("anim-idle");
        updatePetUI();
    }, 2600);
}

function petCharacter() {
    const updated = {
        hunger: petState.hunger,
        love: Math.min(100, petState.love + 12),
        lastUpdated: Date.now()
    };
    savePetState(updated);
    triggerAnimation("pet.png", "anim-pet", `${currentUser} гладит меня! Мур ❤️`, ["❤️", "💕", "✨", "❤️"]);
}

function feedCharacter() {
    const updated = {
        hunger: Math.min(100, petState.hunger + 18),
        love: petState.love,
        lastUpdated: Date.now()
    };
    savePetState(updated);
    triggerAnimation("eat.png", "anim-eat", `Ням-ням! Спасибо, ${currentUser} 🍕`, ["🍕", "✨", "😋"]);
}

petBtn.addEventListener("click", petCharacter);
characterBox.addEventListener("click", petCharacter);
feedBtn.addEventListener("click", feedCharacter);
bowlBtn.addEventListener("click", feedCharacter);

function renderChat() {
    const wasAtBottom = chatMessages.scrollHeight - chatMessages.scrollTop <= chatMessages.clientHeight + 50;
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
    if (wasAtBottom) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const newMsg = { sender: currentUser, text: text, time: time };

    chatInput.value = "";
    messages.push(newMsg);
    renderChat();
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (isCloudOnline) {
        const res = await fetch(`${SB_URL}/chat`, {
            method: "POST",
            headers: SB_HEADERS,
            body: JSON.stringify(newMsg)
        });
        if (!res.ok) {
            const errText = await res.text();
            alert("Ошибка отправки: " + res.status + " " + errText);
        }
    } else {
        localStorage.setItem("loveApp_chat", JSON.stringify(messages));
    }
});

async function syncFromCloud() {
    if (!isCloudOnline) {
        await checkCloud();
        if (!isCloudOnline) return;
    }
    try {
        const [petRes, chatRes] = await Promise.all([
            fetch(`${SB_URL}/pet?select=*`, { headers: SB_HEADERS, cache: "no-store" }),
            fetch(`${SB_URL}/chat?select=*&order=id.asc`, { headers: SB_HEADERS, cache: "no-store" })
        ]);

        if (!petRes.ok) throw new Error(`Pet ${petRes.status}`);
        if (!chatRes.ok) throw new Error(`Chat ${chatRes.status}`);

        const petRows = await petRes.json();
        if (petRows && petRows.length > 0) {
            const row = petRows.at(0);
            petState = applyTimeDecay({
                hunger: row.hunger,
                love: row.love,
                lastUpdated: Number(row.last_updated)
            });
            updatePetUI();
        }

        const serverMsgs = await chatRes.json();
        if (Array.isArray(serverMsgs) && serverMsgs.length !== messages.length) {
            messages = serverMsgs;
            renderChat();
        }
    } catch (e) {
        isCloudOnline = false;
        syncStatus.textContent = `🟡 Сбой: ${e.message}`;
    }
}

async function initApp() {
    if (!currentUser) return;
    loginScreen.classList.remove("active");
    mainScreen.classList.add("active");
    currentUserName.textContent = currentUser;

    updateDaysCounter();

    const savedPet = JSON.parse(localStorage.getItem("loveApp_pet"));
    if (savedPet) petState = applyTimeDecay(savedPet);
    updatePetUI();

    messages = JSON.parse(localStorage.getItem("loveApp_chat")) || new Array();
    renderChat();

    await syncFromCloud();
    setInterval(syncFromCloud, 2000);
}

if (currentUser) {
    initApp();
}
