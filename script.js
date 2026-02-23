// Game State
const gameState = {
    health: 100,
    maxHealth: 100,
    score: 0,
    level: 1,
    exp: 0,
    expToNext: 100,
    inventory: [],
    currentLevel: null,
    gameStarted: false,
    bossHealth: 3,
    gameStartTime: null,
    completedLevels: new Set()
};

// Particle System
const particles = [];

// DOM Elements
const loading = document.getElementById("loading");
const progressBar = document.getElementById("progress-bar");
const resolution = document.getElementById("resolution");
const device = document.getElementById("device");
const fps = document.getElementById("fps");
const sections = document.querySelectorAll(".section");
const bossWarning = document.getElementById("boss-warning");

// Game Elements
const healthFill = document.getElementById("health-fill");
const healthText = document.getElementById("health-text");
const expFill = document.getElementById("exp-fill");
const levelText = document.getElementById("level-text");
const scoreElement = document.getElementById("score");
const inventorySlots = document.getElementById("inventory-slots");
const gameModal = document.getElementById("game-modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalActions = document.getElementById("modal-actions");
const logMessages = document.getElementById("log-messages");
const gameOverScreen = document.getElementById("game-over");
const victoryScreen = document.getElementById("victory-screen");

// Performance tracking
let lastScrollTime = 0;
let lastResizeTime = 0;
let unlockedSections = new Set();
let frameCount = 0;
let lastFpsUpdate = 0;

/* ---------------- LOAD EVENT ---------------- */
window.addEventListener("load", () => {
    setTimeout(() => {
        loading.style.opacity = "0";
        setTimeout(() => {
            loading.style.display = "none";
            initializeGame();
        }, 1000);
    }, 1500);
});

/* ---------------- GAME INITIALIZATION ---------------- */
function initializeGame() {
    updateGameHUD();
    updateFPS();
    handleScroll();
    addLogMessage("Welcome to Scroll Quest Adventure!", "exp");
    addLogMessage("Click 'Begin Adventure' to start your journey!", "exp");
}

function startGame() {
    gameState.gameStarted = true;
    gameState.gameStartTime = Date.now();
    addLogMessage("Game started! Good luck, Code Warrior!", "exp");
    closeModal();
    
    // Unlock first level and start it immediately
    unlockLevel(1);
    setTimeout(() => {
        startLevel(1);
    }, 500);
}

function restartGame() {
    gameState.health = 100;
    gameState.score = 0;
    gameState.level = 1;
    gameState.exp = 0;
    gameState.expToNext = 100;
    gameState.inventory = [];
    gameState.currentLevel = null;
    gameState.gameStarted = false;
    gameState.bossHealth = 3;
    gameState.completedLevels.clear();
    
    gameOverScreen.style.display = "none";
    victoryScreen.style.display = "none";
    
    // Reset all sections to locked except hero
    sections.forEach(section => {
        if (!section.classList.contains('hero')) {
            section.classList.add('locked');
            section.classList.remove('unlocked');
        }
    });
    
    unlockedSections.clear();
    updateGameHUD();
    addLogMessage("Game reset. Ready for a new adventure!", "exp");
}

/* ---------------- RESIZE EVENT (THROTTLED) ---------------- */
function throttle(fn, delay) {
    let lastCall = 0;
    return function(...args) {
        const now = Date.now();
        if (now - lastCall >= delay) {
            lastCall = now;
            return fn.apply(this, args);
        }
    };
}

function updateHUD() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    resolution.textContent = `${w} × ${h}`;

    let deviceType = "Desktop";
    if (w < 600) deviceType = "Mobile";
    else if (w < 1024) deviceType = "Tablet";
    
    device.textContent = deviceType;
    device.style.color = w < 600 ? '#ff6b6b' : w < 1024 ? '#ffd93d' : '#00ff88';
}

function updateFPS() {
    frameCount++;
    const now = Date.now();
    
    if (now - lastFpsUpdate >= 1000) {
        fps.textContent = `FPS: ${frameCount}`;
        frameCount = 0;
        lastFpsUpdate = now;
    }
    
    requestAnimationFrame(updateFPS);
}

window.addEventListener("resize", throttle(updateHUD, 200));
updateHUD();

/* ---------------- SCROLL EVENT (THROTTLED) ---------------- */
function handleScroll() {
    const now = Date.now();
    lastScrollTime = now;
    
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    progressBar.style.width = scrollPercent + "%";
    
    if (scrollPercent > 80) {
        progressBar.style.boxShadow = "0 0 20px rgba(0, 255, 136, 0.8)";
    } else {
        progressBar.style.boxShadow = "0 0 10px rgba(0, 255, 136, 0.5)";
    }

    sections.forEach((section, index) => {
        const rect = section.getBoundingClientRect();
        const isVisible = rect.top < window.innerHeight * 0.8 && rect.bottom > 0;
        
        if (isVisible && !unlockedSections.has(section)) {
            unlockedSections.add(section);
            section.classList.add("unlocked");
            section.classList.remove("locked");
            section.style.animationDelay = `${index * 0.1}s`;
        }
    });

    if (scrollPercent >= 70) {
        if (bossWarning.style.display !== "block") {
            bossWarning.style.display = "block";
            bossWarning.style.animation = "warning-pulse 1s infinite";
        }
    } else {
        if (bossWarning.style.display === "block") {
            bossWarning.style.animation = "none";
            setTimeout(() => {
                bossWarning.style.display = "none";
            }, 100);
        }
    }
}

let ticking = false;
function requestTick() {
    if (!ticking) {
        requestAnimationFrame(handleScroll);
        ticking = true;
        setTimeout(() => { ticking = false; }, 100);
    }
}

window.addEventListener("scroll", requestTick);

/* ---------------- GAME MECHANICS ---------------- */
function updateGameHUD() {
    // Update health
    const healthPercent = (gameState.health / gameState.maxHealth) * 100;
    healthFill.style.width = healthPercent + "%";
    healthText.textContent = `${gameState.health}/${gameState.maxHealth}`;
    
    // Update EXP
    const expPercent = (gameState.exp / gameState.expToNext) * 100;
    expFill.style.width = expPercent + "%";
    levelText.textContent = `Level ${gameState.level}`;
    
    // Update score
    scoreElement.textContent = gameState.score;
    
    // Update inventory
    updateInventory();
}

function updateInventory() {
    inventorySlots.innerHTML = '';
    for (let i = 0; i < 6; i++) {
        const slot = document.createElement('div');
        slot.className = 'inventory-slot';
        if (gameState.inventory[i]) {
            slot.textContent = gameState.inventory[i];
            slot.title = gameState.inventory[i];
        }
        inventorySlots.appendChild(slot);
    }
}

function addLogMessage(message, type = 'normal') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `log-message ${type}`;
    messageDiv.textContent = message;
    logMessages.appendChild(messageDiv);
    logMessages.scrollTop = logMessages.scrollHeight;
    
    // Create particle effect for important messages
    if (type === 'exp' || type === 'damage') {
        createParticle(type === 'exp' ? '#ffd93d' : '#ff6b6b');
    }
    
    // Keep only last 10 messages
    while (logMessages.children.length > 10) {
        logMessages.removeChild(logMessages.firstChild);
    }
}

function createParticle(color) {
    const particle = document.createElement('div');
    particle.style.cssText = `
        position: fixed;
        width: 4px;
        height: 4px;
        background: ${color};
        border-radius: 50%;
        pointer-events: none;
        z-index: 9999;
        left: ${Math.random() * window.innerWidth}px;
        top: ${Math.random() * window.innerHeight}px;
        animation: particleFloat 2s ease-out forwards;
    `;
    
    document.body.appendChild(particle);
    
    setTimeout(() => {
        particle.remove();
    }, 2000);
}

function createScreenShake(intensity = 5) {
    document.body.style.animation = `shake ${intensity * 0.1}s`;
    setTimeout(() => {
        document.body.style.animation = '';
    }, intensity * 100);
}

function takeDamage(amount) {
    gameState.health = Math.max(0, gameState.health - amount);
    updateGameHUD();
    addLogMessage(`Taken ${amount} damage!`, 'damage');
    
    if (gameState.health <= 0) {
        gameOver();
    }
}

function heal(amount) {
    gameState.health = Math.min(gameState.maxHealth, gameState.health + amount);
    updateGameHUD();
    addLogMessage(`Healed ${amount} HP!`, 'heal');
}

function addScore(amount) {
    gameState.score += amount;
    updateGameHUD();
    addLogMessage(`+${amount} points!`, 'exp');
}

function addExp(amount) {
    gameState.exp += amount;
    addLogMessage(`+${amount} EXP!`, 'exp');
    
    while (gameState.exp >= gameState.expToNext) {
        gameState.exp -= gameState.expToNext;
        gameState.level++;
        gameState.expToNext = gameState.level * 100;
        gameState.maxHealth += 10;
        gameState.health = gameState.maxHealth;
        addLogMessage(`LEVEL UP! You are now level ${gameState.level}!`, 'exp');
    }
    
    updateGameHUD();
}

function addToInventory(item) {
    if (gameState.inventory.length < 6) {
        gameState.inventory.push(item);
        updateGameHUD();
        addLogMessage(`Added ${item} to inventory!`, 'exp');
    } else {
        addLogMessage("Inventory is full!", 'damage');
    }
}

/* ---------------- LEVEL SYSTEM ---------------- */
function unlockLevel(levelNumber) {
    const levelSection = document.querySelector(`[data-level="${levelNumber}"]`);
    if (levelSection) {
        levelSection.classList.remove('locked');
        levelSection.classList.add('unlocked');
        addLogMessage(`Level ${levelNumber} unlocked!`, 'exp');
    }
}

function startLevel(levelNumber) {
    if (!gameState.gameStarted) {
        addLogMessage("Start the game first!", 'damage');
        return;
    }
    
    if (gameState.currentLevel) {
        addLogMessage("Complete the current level first!", 'damage');
        return;
    }
    
    gameState.currentLevel = levelNumber;
    showModal(`Level ${levelNumber}`, getLevelContent(levelNumber), getLevelActions(levelNumber));
}

function getLevelContent(levelNumber) {
    const levels = {
        1: {
            title: "The Forest of Bugs",
            description: "Click the bugs before they escape! You have 10 seconds.",
            content: createBugGame()
        },
        2: {
            title: "The Async Mountains",
            description: "Solve the async puzzle by clicking in the correct order!",
            content: createAsyncGame()
        },
        3: {
            title: "The Debounce Caves",
            description: "Click the target, but not too fast! Wait for the green light.",
            content: createDebounceGame()
        },
        4: {
            title: "The Callback Waterfall",
            description: "Navigate through the nested callbacks!",
            content: createCallbackGame()
        },
        5: {
            title: "The Promise Bridge",
            description: "Fulfill the promises in the correct order!",
            content: createPromiseGame()
        }
    };
    
    const level = levels[levelNumber];
    return `
        <p>${level.description}</p>
        <div class="level-game-container">
            ${level.content}
        </div>
        <div id="level-status"></div>
    `;
}

function getLevelActions(levelNumber) {
    return `
        <button onclick="closeLevel()" class="game-btn">❌ Exit Level</button>
    `;
}

/* ---------------- LEVEL GAMES ---------------- */
function createBugGame() {
    return `
        <div id="bug-game-area" style="width: 100%; height: 200px; background: rgba(0,0,0,0.2); border-radius: 10px; position: relative; overflow: hidden;">
            <div id="bug-timer" style="text-align: center; font-size: 18px; margin-bottom: 10px;">Time: 10s</div>
            <div id="bug-score" style="text-align: center; font-size: 16px; margin-bottom: 10px;">Bugs: 0/5</div>
        </div>
        <button onclick="startBugGame()" class="game-btn">🐛 Start Bug Hunt</button>
    `;
}

function startBugGame() {
    let bugsCaught = 0;
    let timeLeft = 10;
    const gameArea = document.getElementById('bug-game-area');
    const timerDiv = document.getElementById('bug-timer');
    const scoreDiv = document.getElementById('bug-score');
    
    const timer = setInterval(() => {
        timeLeft--;
        timerDiv.textContent = `Time: ${timeLeft}s`;
        
        if (timeLeft <= 0) {
            clearInterval(timer);
            endBugGame(bugsCaught);
        }
    }, 1000);
    
    const spawnBug = () => {
        if (timeLeft <= 0) return;
        
        const bug = document.createElement('div');
        bug.textContent = '🐛';
        bug.style.cssText = `
            position: absolute;
            font-size: 24px;
            cursor: pointer;
            left: ${Math.random() * 80 + 10}%;
            top: ${Math.random() * 60 + 20}%;
            transition: all 0.3s ease;
        `;
        
        bug.onclick = () => {
            bugsCaught++;
            scoreDiv.textContent = `Bugs: ${bugsCaught}/5`;
            bug.remove();
            addScore(10);
            
            if (bugsCaught >= 5) {
                clearInterval(timer);
                endBugGame(bugsCaught);
            }
        };
        
        gameArea.appendChild(bug);
        
        setTimeout(() => {
            if (bug.parentNode) {
                bug.remove();
            }
        }, 2000);
    };
    
    const bugSpawner = setInterval(spawnBug, 800);
    
    setTimeout(() => {
        clearInterval(bugSpawner);
    }, 10000);
}

function endBugGame(bugsCaught) {
    const statusDiv = document.getElementById('level-status');
    if (bugsCaught >= 5) {
        statusDiv.innerHTML = '<p style="color: #00ff88;">✅ Level Complete! You caught all the bugs!</p>';
        completeLevel(1);
        addScore(100);
        addExp(50);
        addToInventory('🐛');
    } else {
        statusDiv.innerHTML = '<p style="color: #ff6b6b;">❌ Level Failed! Try again!</p>';
        takeDamage(10);
    }
}

function createAsyncGame() {
    return `
        <div id="async-game-area" style="width: 100%; padding: 20px; background: rgba(0,0,0,0.2); border-radius: 10px;">
            <p>Click the buttons in order: 1 → 2 → 3</p>
            <div style="display: flex; gap: 10px; justify-content: center; margin: 20px 0;">
                <button onclick="asyncClick(1)" class="game-btn" style="background: #4ecdc4;">1</button>
                <button onclick="asyncClick(2)" class="game-btn" style="background: #4ecdc4;">2</button>
                <button onclick="asyncClick(3)" class="game-btn" style="background: #4ecdc4;">3</button>
            </div>
            <div id="async-status" style="text-align: center; font-size: 16px;">Click button 1 first</div>
        </div>
    `;
}

let asyncSequence = [];
function asyncClick(num) {
    asyncSequence.push(num);
    const statusDiv = document.getElementById('async-status');
    
    if (asyncSequence.length === 1 && asyncSequence[0] === 1) {
        statusDiv.textContent = "Good! Now click button 2";
    } else if (asyncSequence.length === 2 && asyncSequence[0] === 1 && asyncSequence[1] === 2) {
        statusDiv.textContent = "Almost there! Click button 3";
    } else if (asyncSequence.length === 3 && asyncSequence.join('') === '123') {
        statusDiv.innerHTML = '<p style="color: #00ff88;">✅ Perfect! Async mastered!</p>';
        completeLevel(2);
        addScore(150);
        addExp(75);
        addToInventory('⚡');
    } else {
        statusDiv.innerHTML = '<p style="color: #ff6b6b;">❌ Wrong order! Start over!</p>';
        asyncSequence = [];
        takeDamage(5);
    }
}

function createDebounceGame() {
    return `
        <div id="debounce-game-area" style="width: 100%; padding: 20px; background: rgba(0,0,0,0.2); border-radius: 10px;">
            <p>Wait for GREEN light, then click! Don't click too fast!</p>
            <div id="debounce-light" style="width: 100px; height: 100px; background: #ff6b6b; border-radius: 50%; margin: 20px auto; transition: background 0.3s ease;"></div>
            <button onclick="debounceClick()" class="game-btn">🎯 Click Target</button>
            <div id="debounce-status" style="text-align: center; margin-top: 10px;">Get ready...</div>
        </div>
    `;
}

let debounceGreen = false;
let debounceTimeout;
let debounceInterval;

function startDebounceGame() {
    const light = document.getElementById('debounce-light');
    const status = document.getElementById('debounce-status');
    
    // Start the light changing immediately
    changeLight();
    
    // Change light every 1.5 seconds instead of 2 seconds
    debounceInterval = setInterval(changeLight, 1500);
}

function changeLight() {
    const light = document.getElementById('debounce-light');
    const status = document.getElementById('debounce-status');
    
    debounceGreen = !debounceGreen;
    light.style.background = debounceGreen ? '#00ff88' : '#ff6b6b';
    status.textContent = debounceGreen ? 'CLICK NOW!' : 'Wait for green...';
    
    if (debounceGreen) {
        // Give user 1.5 seconds to click instead of 1.5 seconds
        debounceTimeout = setTimeout(() => {
            debounceGreen = false;
            light.style.background = '#ff6b6b';
            status.textContent = 'Too slow! Try again...';
        }, 1500);
    }
}

function debounceClick() {
    const status = document.getElementById('debounce-status');
    
    if (debounceGreen) {
        clearTimeout(debounceTimeout);
        status.innerHTML = '<p style="color: #00ff88;">✅ Perfect timing!</p>';
        completeLevel(3);
        addScore(200);
        addExp(100);
        addToInventory('⏱️');
    } else {
        status.innerHTML = '<p style="color: #ff6b6b;">❌ Too early! Wait for green!</p>';
        takeDamage(10);
    }
}

function createCallbackGame() {
    return `
        <div id="callback-game-area" style="width: 100%; padding: 20px; background: rgba(0,0,0,0.2); border-radius: 10px;">
            <p>Navigate the callback pyramid!</p>
            <div style="text-align: left; max-width: 300px; margin: 0 auto;">
                <button onclick="callbackNavigate(1)" class="game-btn" style="margin-left: 0px;">→ Start</button><br>
                <button onclick="callbackNavigate(2)" class="game-btn" style="margin-left: 20px;">→ Deeper</button><br>
                <button onclick="callbackNavigate(3)" class="game-btn" style="margin-left: 40px;">→ Deeper</button><br>
                <button onclick="callbackNavigate(4)" class="game-btn" style="margin-left: 60px;">→ Exit</button>
            </div>
            <div id="callback-status" style="text-align: center; margin-top: 20px;">Click Start to begin</div>
        </div>
    `;
}

let callbackStep = 0;
function callbackNavigate(step) {
    const status = document.getElementById('callback-status');
    
    if (step === callbackStep + 1) {
        callbackStep = step;
        
        if (step === 1) status.textContent = "Going deeper...";
        else if (step === 2) status.textContent = "Almost there...";
        else if (step === 3) status.textContent = "One more level...";
        else if (step === 4) {
            status.innerHTML = '<p style="color: #00ff88;">✅ Escaped callback hell!</p>';
            completeLevel(4);
            addScore(250);
            addExp(125);
            addToInventory('🔄');
            callbackStep = 0;
        }
    } else {
        status.innerHTML = '<p style="color: #ff6b6b;">❌ Wrong path! Start over!</p>';
        callbackStep = 0;
        takeDamage(15);
    }
}

function createPromiseGame() {
    return `
        <div id="promise-game-area" style="width: 100%; padding: 20px; background: rgba(0,0,0,0.2); border-radius: 10px;">
            <p>Arrange the promises in the correct order!</p>
            <div id="promise-slots" style="display: flex; gap: 10px; justify-content: center; margin: 20px 0;">
                <div class="promise-slot" data-order="1">📝</div>
                <div class="promise-slot" data-order="2">⏳</div>
                <div class="promise-slot" data-order="3">✅</div>
            </div>
            <div id="promise-options" style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <button onclick="selectPromise('pending')" class="game-btn">Pending</button>
                <button onclick="selectPromise('resolved')" class="game-btn">Resolved</button>
                <button onclick="selectPromise('rejected')" class="game-btn">Rejected</button>
            </div>
            <div id="promise-status" style="text-align: center; margin-top: 20px;">Arrange: Pending → Resolved → Rejected</div>
        </div>
    `;
}

let promiseOrder = [];
function selectPromise(type) {
    promiseOrder.push(type);
    const status = document.getElementById('promise-status');
    
    if (promiseOrder.length === 3) {
        if (promiseOrder.join(',') === 'pending,resolved,rejected') {
            status.innerHTML = '<p style="color: #00ff88;">✅ Promises fulfilled correctly!</p>';
            completeLevel(5);
            addScore(300);
            addExp(150);
            addToInventory('🎯');
        } else {
            status.innerHTML = '<p style="color: #ff6b6b;">❌ Wrong order! Try again!</p>';
            takeDamage(20);
        }
        promiseOrder = [];
    } else {
        status.textContent = `Selected: ${promiseOrder.join(' → ')}`;
    }
}

/* ---------------- BOSS BATTLE ---------------- */
function startBossBattle() {
    if (!gameState.gameStarted) {
        addLogMessage("Start the game first!", 'damage');
        return;
    }
    
    if (gameState.completedLevels.size < 5) {
        addLogMessage("Complete all levels first!", 'damage');
        return;
    }
    
    showModal("Boss Battle", getBossContent(), getBossActions());
}

function getBossContent() {
    return `
        <div style="text-align: center;">
            <h2>🐉 Syntax Error</h2>
            <div id="boss-health-display" style="font-size: 24px; margin: 20px 0;">
                ${'❤️'.repeat(Math.max(0, gameState.bossHealth))}
            </div>
            <p>The ultimate coding challenge awaits!</p>
            <div id="boss-attack" style="margin: 20px 0; padding: 15px; background: rgba(255,0,0,0.1); border-radius: 10px;">
                <p>Choose your attack wisely!</p>
            </div>
        </div>
    `;
}

function getBossActions() {
    return `
        <button onclick="bossAttack('debug')" class="game-btn">🐛 Debug Attack</button>
        <button onclick="bossAttack('optimize')" class="game-btn">⚡ Optimize Attack</button>
        <button onclick="bossAttack('refactor')" class="game-btn">🔄 Refactor Attack</button>
    `;
}

function bossAttack(attackType) {
    const attacks = {
        debug: { damage: 1, success: 0.7 },
        optimize: { damage: 2, success: 0.5 },
        refactor: { damage: 3, success: 0.3 }
    };
    
    const attack = attacks[attackType];
    const success = Math.random() < attack.success;
    
    if (success) {
        gameState.bossHealth -= attack.damage;
        addLogMessage(`Hit! ${attackType} dealt ${attack.damage} damage!`, 'exp');
        
        if (gameState.bossHealth <= 0) {
            victory();
        }
    } else {
        const damageTaken = Math.floor(Math.random() * 20) + 10;
        takeDamage(damageTaken);
        addLogMessage(`Boss counter-attacked for ${damageTaken} damage!`, 'damage');
    }
    
    updateBossDisplay();
}

function updateBossDisplay() {
    const healthDisplay = document.getElementById('boss-health-display');
    if (healthDisplay) {
        healthDisplay.textContent = '❤️'.repeat(Math.max(0, gameState.bossHealth));
    }
}

/* ---------------- GAME COMPLETION ---------------- */
function completeLevel(levelNumber) {
    gameState.completedLevels.add(levelNumber);
    addLogMessage(`Level ${levelNumber} completed!`, 'exp');
    
    // Unlock next level
    if (levelNumber < 5) {
        unlockLevel(levelNumber + 1);
    } else {
        addLogMessage("All levels completed! Ready for the boss battle!", 'exp');
    }
    
    setTimeout(() => {
        closeModal();
        gameState.currentLevel = null;
    }, 2000);
}

function closeLevel() {
    closeModal();
    gameState.currentLevel = null;
    addLogMessage("Level exited.", 'normal');
}

function gameOver() {
    gameOverScreen.style.display = "block";
    document.getElementById('final-score').textContent = gameState.score;
    document.getElementById('final-level').textContent = gameState.level;
    addLogMessage("Game Over! You have been defeated.", 'damage');
}

function victory() {
    const gameTime = Math.floor((Date.now() - gameState.gameStartTime) / 1000);
    const minutes = Math.floor(gameTime / 60);
    const seconds = gameTime % 60;
    
    victoryScreen.style.display = "block";
    document.getElementById('victory-score').textContent = gameState.score;
    document.getElementById('victory-time').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    addLogMessage("Victory! You have conquered the Scroll Quest!", 'exp');
}

/* ---------------- MODAL SYSTEM ---------------- */
function showModal(title, body, actions) {
    modalTitle.textContent = title;
    modalBody.innerHTML = body;
    modalActions.innerHTML = actions;
    gameModal.style.display = "block";
}

function closeModal() {
    gameModal.style.display = "none";
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target === gameModal) {
        closeModal();
    }
}

// Initialize the game
handleScroll();
