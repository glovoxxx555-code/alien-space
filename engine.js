/* === VOID BREACH: ЖИВОЙ МИР, ФИЗИКА ФАУНЫ, 4 ВИДА ОРУЖИЯ, СОХРАНЕНИЯ И НАСТРОЙКИ === */
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let W = window.innerWidth, H = window.innerHeight;
function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
window.addEventListener("resize", resize);
resize();

// Настройки и сохранения
let settings = JSON.parse(localStorage.getItem("vb_settings") || "null") || {
    music: 50, sfx: 80, gfx: "ultra", joyMode: "dynamic"
};
let meta = JSON.parse(localStorage.getItem("void_breach_meta") || "null") || { credits: 0, gems: 50 };

function saveMeta() {
    localStorage.setItem("void_breach_meta", JSON.stringify(meta));
    const mc = document.getElementById("menuCredits");
    const mg = document.getElementById("menuGems");
    if (mc) mc.innerText = meta.credits.toLocaleString("ru-RU");
    if (mg) mg.innerText = meta.gems.toLocaleString("ru-RU");
}
saveMeta();

// Звуковой движок (выстрелы под каждый ствол, рыки зверей, взрывы, шлюзы)
let audioCtx = null;
function playSfx(type) {
    const vol = (settings.sfx || 0) / 100;
    if (vol <= 0.01) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        if (type === "minigun") {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(520, t);
            osc.frequency.exponentialRampToValueAtTime(110, t + 0.07);
            gain.gain.setValueAtTime(0.06 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.07);
        } else if (type === "shotgun") {
            osc.type = "square";
            osc.frequency.setValueAtTime(240, t);
            osc.frequency.exponentialRampToValueAtTime(45, t + 0.22);
            gain.gain.setValueAtTime(0.14 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.22);
        } else if (type === "railgun") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(1400, t);
            osc.frequency.exponentialRampToValueAtTime(180, t + 0.28);
            gain.gain.setValueAtTime(0.12 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.28);
        } else if (type === "flamer") {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(160 + Math.random() * 80, t);
            osc.frequency.linearRampToValueAtTime(90, t + 0.09);
            gain.gain.setValueAtTime(0.04 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.09);
        } else if (type === "roar") {
            // Рык / крик дикого зверя или ксеноморфа
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(140, t);
            osc.frequency.linearRampToValueAtTime(210, t + 0.12);
            osc.frequency.exponentialRampToValueAtTime(55, t + 0.42);
            gain.gain.setValueAtTime(0.11 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.42);
        } else if (type === "door") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(110, t);
            osc.frequency.linearRampToValueAtTime(195, t + 0.25);
            gain.gain.setValueAtTime(0.08 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.28);
        } else if (type === "boom") {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(130, t);
            osc.frequency.exponentialRampToValueAtTime(26, t + 0.38);
            gain.gain.setValueAtTime(0.2 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.38);
        } else if (type === "hit") {
            osc.type = "square";
            osc.frequency.setValueAtTime(150, t);
            osc.frequency.exponentialRampToValueAtTime(45, t + 0.15);
            gain.gain.setValueAtTime(0.12 * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.16);
        }
    } catch (e) {}
}

// Характеристики 4 видов оружия
const WEAPONS = {
    minigun: { name: "ПУЛЕМЁТ", rate: 0.13, dmg: 16, count: 1, spread: 0.08, speed: 680, ammo: 65, reload: 1.4, pierce: 0 },
    shotgun: { name: "ДРОБОВИК", rate: 0.55, dmg: 19, count: 5, spread: 0.28, speed: 560, ammo: 8, reload: 1.3, pierce: 0 },
    railgun: { name: "РЕЛЬСА", rate: 0.75, dmg: 75, count: 1, spread: 0, speed: 950, ammo: 6, reload: 1.5, pierce: 4 },
    flamer:  { name: "ОГНЕМЁТ", rate: 0.07, dmg: 9, count: 2, spread: 0.22, speed: 340, ammo: 90, reload: 1.6, pierce: 1 }
};
const WEAPON_ORDER = ["minigun", "shotgun", "railgun", "flamer"];
let chosenStartWeapon = "minigun";

let gameState = "menu";
let gameTime = 0;
let kills = 0;
let shakeTime = 0;
let indoorAlpha = 0;

const BASE_TOP_Y = 760;  // Вход в заброшенную базу
const HIVE_TOP_Y = 1480; // Заражённый био-сектор Матки улья

const player = {
    x: 900, y: 260, r: 19, angle: Math.PI / 2, walkPhase: 0, recoil: 0, muzzleFlash: 0,
    kbX: 0, kbY: 0, hitFlash: 0,
    hp: 100, maxHp: 100, speed: 230, weaponId: "minigun",
    lvl: 1, xp: 0, nextXp: 40,
    fireTimer: 0, ammo: 65, maxAmmo: 65, reloadTimer: 0
};
let worldObjects = [];
let doors = [];
let bullets = [];
let enemyShots = [];
let enemies = [];
let particles = [];
let spores = [];
let spawnTimer = 0;
let bossSpawned = false;

function initSpores() {
    spores = [];
    for (let i = 0; i < 60; i++) {
        spores.push({
            x: Math.random() * 1800,
            y: Math.random() * BASE_TOP_Y,
            vx: 15 + Math.random() * 25,
            vy: -8 + Math.random() * 16,
            r: 1.5 + Math.random() * 2.2,
            alpha: 0.3 + Math.random() * 0.5
        });
    }
}

function buildWorld() {
    worldObjects = [];
    doors = [];
    enemies = [];
    initSpores();

    const T = 40;
    // Периметр карты 1800 x 2200
    worldObjects.push({ x: 0, y: 0, w: 1800, h: T, solid: true });
    worldObjects.push({ x: 0, y: 2160, w: 1800, h: T, solid: true });
    worldObjects.push({ x: 0, y: 0, w: T, h: 2200, solid: true });
    worldObjects.push({ x: 1760, y: 0, w: T, h: 2200, solid: true });

    // 1. ДРЕВНИЕ РУИНЫ, ДЕРЕВЬЯ И ЯДОВИТЫЕ РАСТЕНИЯ В ДЖУНГЛЯХ (y < 760)
    const jungleLayouts = [
        { x: 240, y: 180, w: 170, h: 150, sheet: "flora", idx: 0, solid: true },
        { x: 1320, y: 170, w: 170, h: 150, sheet: "flora", idx: 4, solid: true },
        { x: 480, y: 340, w: 130, h: 120, sheet: "flora", idx: 1, solid: true },
        { x: 1120, y: 360, w: 130, h: 120, sheet: "flora", idx: 5, solid: true },
        { x: 260, y: 500, w: 150, h: 130, sheet: "flora", idx: 3, solid: true },
        { x: 1360, y: 490, w: 150, h: 130, sheet: "flora", idx: 0, solid: true },
        // Хищные ядовитые коконы и растения (атакуют при приближении и взрываются от выстрелов)
        { x: 680, y: 260, w: 76, h: 82, sheet: "flora", idx: 2, solid: true, toxic: true, hp: 45, cd: 0 },
        { x: 1040, y: 280, w: 76, h: 82, sheet: "flora", idx: 6, solid: true, toxic: true, hp: 45, cd: 0 },
        { x: 640, y: 560, w: 76, h: 82, sheet: "flora", idx: 2, solid: true, toxic: true, hp: 45, cd: 0 },
        { x: 1080, y: 560, w: 76, h: 82, sheet: "flora", idx: 6, solid: true, toxic: true, hp: 45, cd: 0 }
    ];
    jungleLayouts.forEach(o => worldObjects.push({ ...o, hitAnim: 0 }));

    // 2. ДИКАЯ ФАУНА ПЛАНЕТЫ (бродящие звери и летающие птеродактили/медузы)
    const faunaCoords = [
        { x: 560, y: 210, idx: 7, flying: false, speed: 75, dmg: 14 },
        { x: 1220, y: 240, idx: 9, flying: false, speed: 85, dmg: 14 },
        { x: 420, y: 580, idx: 10, flying: false, speed: 95, dmg: 16 },
        { x: 720, y: 420, idx: 8, flying: true, speed: 110, dmg: 8 },
        { x: 1150, y: 440, idx: 11, flying: true, speed: 90, dmg: 8 }
    ];
    faunaCoords.forEach(f => {
        enemies.push({
            x: f.x, y: f.y, r: 22, hp: 65, maxHp: 65,
            speed: f.speed, dmg: f.dmg, xp: 15, kind: "fauna",
            isFauna: true, spriteIdx: f.idx, flying: f.flying,
            angle: Math.random() * Math.PI * 2, wanderTimer: 1 + Math.random() * 2,
            aggro: false, roarCd: 0, attackAnim: 0, leaping: 0, hitCd: 0, kbX: 0, kbY: 0, hitFlash: 0
        });
    });

    // 3. ВНЕШНИЙ ПЕРИМЕТР ЗАБРОШЕННОЙ БАЗЫ (y = 760) И ГЛАВНЫЙ ШЛЮЗ
    worldObjects.push({ x: 40, y: BASE_TOP_Y, w: 770, h: 46, solid: true });
    worldObjects.push({ x: 990, y: BASE_TOP_Y, w: 770, h: 46, solid: true });
    doors.push({ x: 810, y: BASE_TOP_Y + 6, w: 180, h: 34, horiz: true, openProgress: 0, wasOpen: false });

    // Переборки между отсеками базы и заражённым ульем (y = 1480)
    worldObjects.push({ x: 40, y: HIVE_TOP_Y, w: 770, h: 40, solid: true });
    worldObjects.push({ x: 990, y: HIVE_TOP_Y, w: 770, h: 40, solid: true });
    doors.push({ x: 810, y: HIVE_TOP_Y + 4, w: 180, h: 32, horiz: true, openProgress: 0, wasOpen: false });

    // Оборудование, реакторы и ящики внутри базы
    const baseProps = [
        { x: 240, y: 920, w: 130, h: 120, sheet: "base", idx: 1, solid: true },
        { x: 1420, y: 920, w: 130, h: 120, sheet: "base", idx: 1, solid: true },
        { x: 440, y: 1120, w: 160, h: 90, sheet: "base", idx: 2, solid: true },
        { x: 1180, y: 1120, w: 160, h: 90, sheet: "base", idx: 2, solid: true },
        { x: 640, y: 1280, w: 100, h: 80, sheet: "base", idx: 3, solid: true },
        { x: 1060, y: 1280, w: 100, h: 80, sheet: "base", idx: 3, solid: true },
        { x: 340, y: 1680, w: 140, h: 130, sheet: "base", idx: 1, solid: true },
        { x: 1320, y: 1680, w: 140, h: 130, sheet: "base", idx: 1, solid: true }
    ];
    baseProps.forEach(o => worldObjects.push({ ...o, hitAnim: 0 }));

    // Взрывные топливные бочки
    [[580, 980], [1200, 980], [740, 1340], [1040, 1340], [640, 1820], [1160, 1820]].forEach(([bx, by]) => {
        worldObjects.push({ x: bx, y: by, w: 34, h: 34, type: "barrel", solid: true, hp: 25 });
    });
}

// Управление UI: выбор оружия, настройки, слоты сохранения, пауза
window.selectStartWeapon = function(id) {
    chosenStartWeapon = id;
    WEAPON_ORDER.forEach(w => {
        const el = document.getElementById("wp_" + w);
        if (el) el.classList.toggle("active", w === id);
    });
};

window.cycleWeapon = function() {
    const idx = (WEAPON_ORDER.indexOf(player.weaponId) + 1) % WEAPON_ORDER.length;
    equipWeapon(WEAPON_ORDER[idx]);
};

function equipWeapon(id) {
    const w = WEAPONS[id] || WEAPONS.minigun;
    player.weaponId = id;
    player.maxAmmo = w.ammo;
    player.ammo = w.ammo;
    player.reloadTimer = 0;
}

window.openSettings = function() {
    document.getElementById("setMusic").value = settings.music;
    document.getElementById("setSfx").value = settings.sfx;
    document.getElementById("setGfx").value = settings.gfx;
    document.getElementById("setJoy").value = settings.joyMode;
    document.getElementById("settingsModal").classList.remove("hidden");
};
window.updateSettings = function() {
    settings.music = Number(document.getElementById("setMusic").value);
    settings.sfx = Number(document.getElementById("setSfx").value);
    settings.gfx = document.getElementById("setGfx").value;
    settings.joyMode = document.getElementById("setJoy").value;
    localStorage.setItem("vb_settings", JSON.stringify(settings));
};
window.closeSettings = function() { document.getElementById("settingsModal").classList.add("hidden"); };

window.openPauseMenu = function() {
    if (gameState !== "play") return;
    gameState = "paused";
    document.getElementById("pauseModal").classList.remove("hidden");
};
window.resumeGame = function() {
    document.getElementById("pauseModal").classList.add("hidden");
    gameState = "play";
};

window.openSaveModal = function(mode) {
    document.getElementById("saveModalTitle").innerText = mode === "save" ? "💾 СОХРАНИТЬ ИГРУ" : "📂 ЗАГРУЗИТЬ ИГРУ";
    const box = document.getElementById("saveSlotsList");
    let html = "";
    for (let s = 1; s <= 3; s++) {
        const raw = localStorage.getItem("vb_slot_" + s);
        const data = raw ? JSON.parse(raw) : null;
        const info = data ? `Ур.${data.lvl} • ${data.kills} 💀 • ${data.date}` : "Пустой слот";
        const btn = mode === "save"
            ? `<button class="hud-mini-btn" onclick="saveToSlot(${s})">Записать</button>`
            : (data ? `<button class="hud-mini-btn" onclick="loadFromSlot(${s})">Загрузить</button>` : "");
        html += `<div class="slot-card"><div><b>Слот #${s}</b><br><span style="font-size:11px;color:#94a3b8">${info}</span></div>${btn}</div>`;
    }
    box.innerHTML = html;
    document.getElementById("saveModal").classList.remove("hidden");
};
window.closeSaveModal = function() { document.getElementById("saveModal").classList.add("hidden"); };

window.saveToSlot = function(slot) {
    const payload = {
        x: player.x, y: player.y, hp: player.hp, maxHp: player.maxHp,
        lvl: player.lvl, xp: player.xp, nextXp: player.nextXp,
        weaponId: player.weaponId, kills, gameTime,
        date: new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
    };
    localStorage.setItem("vb_slot_" + slot, JSON.stringify(payload));
    openSaveModal("save");
};

window.loadFromSlot = function(slot) {
    const raw = localStorage.getItem("vb_slot_" + slot);
    if (!raw) return;
    const d = JSON.parse(raw);
    closeSaveModal();
    document.getElementById("pauseModal").classList.add("hidden");
    startMission(true, d);
};
const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
canvas.addEventListener("pointerdown", (e) => {
    if (gameState !== "play") return;
    if (!joy.active) {
        joy.active = true; joy.id = e.pointerId;
        if (settings.joyMode === "fixed") {
            joy.sx = 90; joy.sy = H - 95;
        } else {
            joy.sx = e.clientX; joy.sy = e.clientY;
        }
        joy.dx = 0; joy.dy = 0;
    }
});
canvas.addEventListener("pointermove", (e) => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const vx = e.clientX - joy.sx, vy = e.clientY - joy.sy;
    const dist = Math.hypot(vx, vy), maxR = 55;
    if (dist > 0) {
        const clamped = Math.min(dist, maxR);
        joy.dx = (vx / dist) * (clamped / maxR);
        joy.dy = (vy / dist) * (clamped / maxR);
    }
});
function endJoy(e) {
    if (joy.active && e.pointerId === joy.id) { joy.active = false; joy.dx = 0; joy.dy = 0; }
}
canvas.addEventListener("pointerup", endJoy);
canvas.addEventListener("pointercancel", endJoy);

function resolveCircleRect(cx, cy, r, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX, dy = cy - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r) {
        const dist = Math.sqrt(distSq) || 0.001;
        return { x: cx + (dx / dist) * (r - dist), y: cy + (dy / dist) * (r - dist), hit: true };
    }
    return { x: cx, y: cy, hit: false };
}

function spawnParticles(x, y, color, count) {
    const mult = settings.gfx === "low" ? 0.4 : (settings.gfx === "med" ? 0.7 : 1);
    const total = Math.max(2, Math.round(count * mult));
    for (let i = 0; i < total; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 150;
        particles.push({
            x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            life: 0.25 + Math.random() * 0.25, maxLife: 0.5, color, r: 2 + Math.random() * 3
        });
    }
}

function awardKill(e) {
    kills += 1;
    meta.credits += e.isBoss ? 300 : 10;
    player.xp += e.xp || 10;
    if (player.xp >= player.nextXp) {
        player.xp -= player.nextXp;
        player.lvl += 1;
        player.nextXp = Math.round(player.nextXp * 1.35);
        player.maxHp += 15;
        player.hp = Math.min(player.maxHp, player.hp + 25);
        playSfx("door");
    }
}

function explodeObject(index) {
    const obj = worldObjects[index];
    const cx = obj.x + obj.w / 2, cy = obj.y + obj.h / 2;
    const isToxic = obj.toxic;
    worldObjects.splice(index, 1);
    playSfx("boom");
    shakeTime = 0.25;
    spawnParticles(cx, cy, isToxic ? "#84cc16" : "#ff6b6b", 26);
    spawnParticles(cx, cy, "#ffcc33", 16);

    for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (Math.hypot(e.x - cx, e.y - cy) < 175) {
            e.hp -= 150;
            if (e.hp <= 0) {
                awardKill(e);
                if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                enemies.splice(j, 1);
            }
        }
    }
}

function startMission(isLoaded, saveData) {
    document.getElementById("mainMenu").classList.add("hidden");
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("pauseModal").classList.add("hidden");
    document.getElementById("battleHud").classList.remove("hidden");
    document.getElementById("battleBtns").classList.remove("hidden");

    buildWorld();
    bullets = []; enemyShots = []; particles = [];
    spawnTimer = 0; bossSpawned = false;

    if (isLoaded && saveData) {
        player.x = saveData.x; player.y = saveData.y;
        player.hp = saveData.hp; player.maxHp = saveData.maxHp;
        player.lvl = saveData.lvl; player.xp = saveData.xp; player.nextXp = saveData.nextXp;
        kills = saveData.kills || 0; gameTime = saveData.gameTime || 0;
        equipWeapon(saveData.weaponId || "minigun");
    } else {
        player.x = 900; player.y = 140; player.angle = Math.PI / 2;
        player.hp = 100; player.maxHp = 100;
        player.lvl = 1; player.xp = 0; player.nextXp = 40;
        kills = 0; gameTime = 0;
        equipWeapon(chosenStartWeapon);
    }
    indoorAlpha = player.y >= BASE_TOP_Y ? 1 : 0;
    gameState = "play";
}

function returnToMenu() {
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("pauseModal").classList.add("hidden");
    document.getElementById("battleHud").classList.add("hidden");
    document.getElementById("battleBtns").classList.add("hidden");
    document.getElementById("mainMenu").classList.remove("hidden");
    buildWorld();
    gameState = "menu";
}

function spawnEnemy(isBoss) {
    if (isBoss) {
        enemies.push({
            x: 900, y: 1850, r: 42, hp: 1600, maxHp: 1600,
            speed: 95, dmg: 26, xp: 150, kind: "boss", isBoss: true,
            angle: 0, shootCd: 2, attackAnim: 0, leaping: 0, hitCd: 0, kbX: 0, kbY: 0, hitFlash: 0
        });
        return;
    }
    const ang = Math.random() * Math.PI * 2;
    const dist = 380 + Math.random() * 140;
    const ex = Math.max(80, Math.min(1720, player.x + Math.cos(ang) * dist));
    const ey = Math.max(820, Math.min(2100, player.y + Math.sin(ang) * dist));

    const roll = Math.random();
    if (roll < 0.5) {
        enemies.push({ x: ex, y: ey, r: 15, hp: 30 + gameTime * 0.3, maxHp: 30, speed: 128, dmg: 12, xp: 8, kind: "stalker", angle: 0, attackAnim: 0, leaping: 0, leapCd: 2, hitCd: 0, kbX: 0, kbY: 0, hitFlash: 0 });
    } else if (roll < 0.8) {
        enemies.push({ x: ex, y: ey, r: 17, hp: 40 + gameTime * 0.4, maxHp: 40, speed: 94, dmg: 12, xp: 12, kind: "spitter", angle: 0, shootCd: 2.4, attackAnim: 0, leaping: 0, hitCd: 0, kbX: 0, kbY: 0, hitFlash: 0 });
    } else {
        enemies.push({ x: ex, y: ey, r: 24, hp: 90 + gameTime * 0.8, maxHp: 90, speed: 82, dmg: 20, xp: 18, kind: "tank", angle: 0, attackAnim: 0, leaping: 0, hitCd: 0, kbX: 0, kbY: 0, hitFlash: 0 });
    }
}

function finishGame(victory) {
    gameState = "over";
    const reward = kills * 5 + (victory ? 300 : 0);
    meta.credits += reward;
    saveMeta();
    document.getElementById("endIcon").innerText = victory ? "🏆" : "💀";
    document.getElementById("endTitle").innerText = victory ? "СЕКТОР ЗАЧИЩЕН!" : "СИГНАЛ ПОТЕРЯН";
    document.getElementById("endTitle").style.color = victory ? "#ffcc33" : "#ff3b5c";
    document.getElementById("endStats").innerText = `Уничтожено врагов: ${kills} • Уровень: ${player.lvl}`;
    document.getElementById("endReward").innerText = `+${reward.toLocaleString("ru-RU")} 🔩 кредитов`;
    document.getElementById("endModal").classList.remove("hidden");
}

// Запускаем живую сцену сразу при открытии меню
buildWorld();

let lastFrame = performance.now();
function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    gameTime += dt;

    // Обновление спор и живой фауны (работает и в главном меню, и в бою!)
    for (const sp of spores) {
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.x > 1800) sp.x = 0;
        if (sp.y < 0) sp.y = BASE_TOP_Y;
        if (sp.y > BASE_TOP_Y) sp.y = 0;
    }

    if (gameState === "menu") {
        // Живая камера меню облетает джунгли и фасад базы
        player.x = 900 + Math.sin(gameTime * 0.25) * 320;
        player.y = 420 + Math.cos(gameTime * 0.2) * 180;
        for (const e of enemies) {
            if (!e.isFauna) continue;
            e.wanderTimer -= dt;
            if (e.wanderTimer <= 0) {
                e.wanderTimer = 2 + Math.random() * 3;
                e.angle += (Math.random() - 0.5) * 2.2;
            }
            e.x = Math.max(120, Math.min(1680, e.x + Math.cos(e.angle) * e.speed * 0.5 * dt));
            e.y = Math.max(100, Math.min(BASE_TOP_Y - 60, e.y + Math.sin(e.angle) * e.speed * 0.5 * dt));
        }
    }

    if (gameState === "play") {
        if (shakeTime > 0) shakeTime -= dt;
        if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 7);
        if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt * 10);
        if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 4);

        const targetIndoor = player.y >= BASE_TOP_Y ? 1 : 0;
        indoorAlpha += (targetIndoor - indoorAlpha) * Math.min(1, dt * 3.5);

        const wp = WEAPONS[player.weaponId] || WEAPONS.minigun;
        if (player.reloadTimer > 0) {
            player.reloadTimer -= dt;
            if (player.reloadTimer <= 0) {
                player.reloadTimer = 0;
                player.ammo = wp.ammo;
                playSfx("door");
            }
        }

        const moveLen = Math.hypot(joy.dx, joy.dy);
        if (moveLen > 0.05) {
            player.x += joy.dx * player.speed * dt;
            player.y += joy.dy * player.speed * dt;
            player.walkPhase += dt * 14 * moveLen;
        } else {
            player.walkPhase = 0;
        }

        player.x += player.kbX * dt; player.y += player.kbY * dt;
        player.kbX *= Math.pow(0.04, dt); player.kbY *= Math.pow(0.04, dt);

        // Двери и твёрдая физика зданий/растений
        for (const d of doors) {
            const dcx = d.x + d.w / 2, dcy = d.y + d.h / 2;
            const near = Math.hypot(player.x - dcx, player.y - dcy) < 130;
            if (near) {
                d.openProgress = Math.min(1, d.openProgress + dt * 3.5);
                if (!d.wasOpen) { d.wasOpen = true; playSfx("door"); }
            } else {
                d.openProgress = Math.max(0, d.openProgress - dt * 2.5);
                if (d.openProgress === 0) d.wasOpen = false;
            }
            if (d.openProgress < 0.7) {
                const res = resolveCircleRect(player.x, player.y, player.r, d.x, d.y, d.w, d.h);
                player.x = res.x; player.y = res.y;
            }
        }

        for (const obj of worldObjects) {
            if (obj.hitAnim > 0) obj.hitAnim = Math.max(0, obj.hitAnim - dt);
            if (obj.solid) {
                const res = resolveCircleRect(player.x, player.y, player.r, obj.x, obj.y, obj.w, obj.h);
                player.x = res.x; player.y = res.y;
            }
            // Хищные ядовитые растения плюются спорами при приближении игрока
            if (obj.toxic) {
                obj.cd = (obj.cd || 0) - dt;
                const ocx = obj.x + obj.w / 2, ocy = obj.y + obj.h / 2;
                if (obj.cd <= 0 && Math.hypot(player.x - ocx, player.y - ocy) < 230) {
                    obj.cd = 2.6;
                    obj.hitAnim = 0.25;
                    const ang = Math.atan2(player.y - ocy, player.x - ocx);
                    enemyShots.push({ x: ocx, y: ocy, vx: Math.cos(ang) * 210, vy: Math.sin(ang) * 210, life: 1.4 });
                }
            }
        }

        // Автоприцел по врагам и агрессивной фауне
        let nearest = null, minD = 440;
        for (const e of enemies) {
            if (e.isFauna && !e.aggro) continue;
            const d = Math.hypot(e.x - player.x, e.y - player.y);
            if (d < minD) { minD = d; nearest = e; }
        }
        if (nearest) player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
        else if (moveLen > 0.05) player.angle = Math.atan2(joy.dy, joy.dx);

        // Стрельба из выбранного ствола
        player.fireTimer -= dt;
        if (player.fireTimer <= 0 && nearest && player.reloadTimer <= 0) {
            player.fireTimer = wp.rate;
            player.recoil = 1; player.muzzleFlash = 1;
            player.ammo -= 1;
            if (player.ammo <= 0) player.reloadTimer = wp.reload;
            playSfx(player.weaponId);

            const startAng = player.angle - ((wp.count - 1) * wp.spread) / 2;
            for (let i = 0; i < wp.count; i++) {
                const a = startAng + i * wp.spread + (Math.random() - 0.5) * 0.04;
                bullets.push({
                    x: player.x + Math.cos(a) * 26, y: player.y + Math.sin(a) * 26,
                    vx: Math.cos(a) * wp.speed, vy: Math.sin(a) * wp.speed,
                    dmg: wp.dmg + (player.lvl - 1) * 3, pierce: wp.pierce,
                    life: player.weaponId === "flamer" ? 0.35 : 0.9,
                    kind: player.weaponId, hitIds: []
                });
            }
        }

        // Спавн ксеноморфов внутри базы
        if (player.y >= BASE_TOP_Y - 80) {
            spawnTimer -= dt;
            if (spawnTimer <= 0) {
                spawnTimer = Math.max(0.38, 1.35 - gameTime * 0.006);
                spawnEnemy(false);
            }
        }
        if (player.y > HIVE_TOP_Y + 80 && !bossSpawned) {
            bossSpawned = true;
            spawnEnemy(true);
        }

        // Полёт снарядов и попадания
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
            if (b.life <= 0) { bullets.splice(i, 1); continue; }

            let hitObj = false;
            for (let k = worldObjects.length - 1; k >= 0; k--) {
                const obj = worldObjects[k];
                if (!obj.solid) continue;
                if (b.x > obj.x && b.x < obj.x + obj.w && b.y > obj.y && b.y < obj.y + obj.h) {
                    spawnParticles(b.x, b.y, "#ffcc33", 4);
                    obj.hitAnim = 0.15;
                    if (obj.hp !== undefined) {
                        obj.hp -= b.dmg;
                        if (obj.hp <= 0) explodeObject(k);
                    }
                    hitObj = true; break;
                }
            }
            if (hitObj) { bullets.splice(i, 1); continue; }

            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.hitIds.includes(e)) continue;
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 10) {
                    e.hp -= b.dmg;
                    e.hitFlash = 1;
                    b.hitIds.push(e);

                    // При попадании зверь рычит, злится и отскакивает назад
                    if (e.isFauna && !e.aggro) { e.aggro = true; playSfx("roar"); }
                    const push = b.kind === "shotgun" ? 240 : 90;
                    const ang = Math.atan2(b.vy, b.vx);
                    e.kbX = Math.cos(ang) * push;
                    e.kbY = Math.sin(ang) * push;

                    spawnParticles(b.x, b.y, b.kind === "flamer" ? "#f97316" : "#a3e635", 4);
                    if (e.hp <= 0) {
                        awardKill(e);
                        spawnParticles(e.x, e.y, "#65a30d", e.isBoss ? 30 : 12);
                        if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                        enemies.splice(j, 1);
                    }
                    if (b.pierce > 0) b.pierce -= 1;
                    else { bullets.splice(i, 1); break; }
                }
            }
        }

        // ИИ животных и ксеноморфов (патруль, рык, выпад и отбрасывание)
        for (const e of enemies) {
            const distToP = Math.hypot(player.x - e.x, player.y - e.y);
            if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
            if (e.hitCd > 0) e.hitCd = Math.max(0, e.hitCd - dt);
            if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
            if (e.roarCd > 0) e.roarCd = Math.max(0, e.roarCd - dt);

            e.x += (e.kbX || 0) * dt; e.y += (e.kbY || 0) * dt;
            e.kbX = (e.kbX || 0) * Math.pow(0.03, dt);
            e.kbY = (e.kbY || 0) * Math.pow(0.03, dt);

            if (e.isFauna && !e.aggro) {
                // Дикий зверь патрулирует и рычит, если подойти близко
                if (!e.flying && distToP < 170) {
                    e.aggro = true;
                    if (e.roarCd <= 0) { playSfx("roar"); e.roarCd = 4; }
                } else {
                    e.wanderTimer -= dt;
                    if (e.wanderTimer <= 0) { e.wanderTimer = 2 + Math.random() * 3; e.angle += (Math.random() - 0.5) * 2; }
                    e.x += Math.cos(e.angle) * e.speed * 0.5 * dt;
                    e.y += Math.sin(e.angle) * e.speed * 0.5 * dt;
                }
            } else {
                e.angle = Math.atan2(player.y - e.y, player.x - e.x);
                if (e.roarCd <= 0 && distToP < 250 && Math.random() < 0.02) { playSfx("roar"); e.roarCd = 5; }

                if (e.kind === "stalker" || (e.isFauna && !e.flying)) {
                    if (e.leaping > 0) {
                        e.leaping -= dt;
                        e.x += Math.cos(e.leapAngle) * 380 * dt;
                        e.y += Math.sin(e.leapAngle) * 380 * dt;
                    } else {
                        e.leapCd = (e.leapCd || 2) - dt;
                        if (e.leapCd <= 0 && distToP > 110 && distToP < 230) {
                            e.leaping = 0.26; e.leapCd = 3.2; e.leapAngle = e.angle;
                            playSfx("roar");
                        } else {
                            e.x += Math.cos(e.angle) * e.speed * dt;
                            e.y += Math.sin(e.angle) * e.speed * dt;
                        }
                    }
                } else {
                    e.x += Math.cos(e.angle) * e.speed * dt;
                    e.y += Math.sin(e.angle) * e.speed * dt;
                }
            }

            if (!e.flying) {
                for (const obj of worldObjects) {
                    if (!obj.solid) continue;
                    const res = resolveCircleRect(e.x, e.y, e.r, obj.x, obj.y, obj.w, obj.h);
                    e.x = res.x; e.y = res.y;
                }
            }

            if (e.kind === "spitter" || e.isBoss) {
                e.shootCd -= dt;
                if (e.shootCd <= 0 && distToP < 380) {
                    e.shootCd = e.isBoss ? 1.8 : 3.2;
                    e.attackAnim = 0.35;
                    enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(e.angle) * 260, vy: Math.sin(e.angle) * 260, life: 1.6 });
                }
            }

            if (!e.flying && distToP < player.r + e.r + 8 && e.hitCd <= 0) {
                e.attackAnim = 0.32; e.hitCd = 0.85;
                player.hp -= e.dmg; player.hitFlash = 1;
                shakeTime = 0.16; playSfx("hit");
                const pushForce = e.isBoss ? 520 : (e.kind === "tank" ? 440 : 280);
                player.kbX = Math.cos(e.angle) * pushForce;
                player.kbY = Math.sin(e.angle) * pushForce;
                spawnParticles(player.x, player.y, "#ff3b5c", 10);
                if (player.hp <= 0) { player.hp = 0; finishGame(false); return; }
            }
        }

        for (let i = enemyShots.length - 1; i >= 0; i--) {
            const s = enemyShots[i];
            s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
            if (s.life <= 0) { enemyShots.splice(i, 1); continue; }
            if (Math.hypot(s.x - player.x, s.y - player.y) < player.r + 6) {
                player.hp -= 12; player.hitFlash = 0.7; shakeTime = 0.1; playSfx("hit");
                enemyShots.splice(i, 1);
                if (player.hp <= 0) { player.hp = 0; finishGame(false); return; }
            }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
            if (p.life <= 0) particles.splice(i, 1);
        }

        // HUD
        const mins = String(Math.floor(gameTime / 60)).padStart(2, "0");
        const secs = String(Math.floor(gameTime % 60)).padStart(2, "0");
        document.getElementById("hudTimer").innerText = `${mins}:${secs}`;
        document.getElementById("hudKills").innerText = `💀 ${kills}`;
        document.getElementById("hudLvl").innerText = `УР.${player.lvl} • ${wp.name}`;
                document.getElementById("hudHp").innerText = `HP: ${Math.ceil(player.hp)} / ${player.maxHp}`;
        document.getElementById("hudXpBar").style.width = `${Math.min(100, (player.xp / player.nextXp) * 100)}%`;
        document.getElementById("hudWave").innerText = bossSpawned ? "⚠️ МАТКА УЛЬЯ!" : (player.y < BASE_TOP_Y ? "ДЖУНГЛИ • ПЕРИМЕТР" : (player.y < HIVE_TOP_Y ? "БАЗА • ОТСЕК 01" : "ЛОГОВО УЛЬЯ"));
    }

    // ОТРИСОВКА КАДРА
    const shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 11 : 0;
    const shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 11 : 0;
    const camX = player.x - W / 2 + shakeX;
    const camY = player.y - H / 2 + shakeY;

    ctx.fillStyle = "#080c0a";
    ctx.fillRect(0, 0, W, H);

    if (window.VoidArt) {
        VoidArt.drawWorldFloor(ctx, camX, camY, W, H, BASE_TOP_Y, HIVE_TOP_Y);
        for (const d of doors) VoidArt.drawBlastDoor(ctx, d, camX, camY);
        for (const obj of worldObjects) VoidArt.drawWorldObject(ctx, obj, camX, camY, gameTime);
        for (const e of enemies) if (!e.flying) VoidArt.drawCreature(ctx, e.x - camX, e.y - camY, e, gameTime);
    }

    for (const b of bullets) {
        ctx.fillStyle = b.kind === "railgun" ? "#c084fc" : (b.kind === "flamer" ? "#f97316" : (b.kind === "shotgun" ? "#38bdf8" : "#fbbf24"));
        ctx.beginPath(); ctx.arc(b.x - camX, b.y - camY, b.kind === "flamer" ? 7 : 4.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#84cc16";
    for (const s of enemyShots) {
        ctx.beginPath(); ctx.arc(s.x - camX, s.y - camY, 6, 0, Math.PI * 2); ctx.fill();
    }

    for (const sp of spores) {
        ctx.globalAlpha = sp.alpha;
        ctx.fillStyle = "#a7f3d0";
        ctx.beginPath(); ctx.arc(sp.x - camX, sp.y - camY, sp.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (gameState !== "menu" && window.VoidArt) {
        const px = player.x - camX, py = player.y - camY;
        const wp = WEAPONS[player.weaponId] || WEAPONS.minigun;
        VoidArt.drawMarine(ctx, px, py, player.angle, player.walkPhase, player.recoil, player.weaponId, player.reloadTimer / wp.reload, player.hitFlash);
        for (const e of enemies) if (e.flying) VoidArt.drawCreature(ctx, e.x - camX, e.y - camY, e, gameTime);
        VoidArt.drawLighting(ctx, px, py, player.angle, W, H, player.muzzleFlash, indoorAlpha, settings.gfx);
    } else if (window.VoidArt) {
        for (const e of enemies) if (e.flying) VoidArt.drawCreature(ctx, e.x - camX, e.y - camY, e, gameTime);
        VoidArt.drawLighting(ctx, W / 2, H / 2, 0, W, H, 0, 0, settings.gfx);
    }

    if (joy.active && gameState === "play") {
        ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(joy.sx, joy.sy, 55, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "rgba(0, 240, 255, 0.55)";
        ctx.beginPath(); ctx.arc(joy.sx + joy.dx * 55, joy.sy + joy.dy * 55, 22, 0, Math.PI * 2); ctx.fill();
    }

    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
