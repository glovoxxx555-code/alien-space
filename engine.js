/* === VOID BREACH 3D: ФИЗИКА, ПОКАДРОВАЯ АНИМАЦИЯ 5 СПРАЙТ-ЛИСТОВ, 4 ОРУЖИЯ И ЗВУКИ === */
let W = window.innerWidth, H = window.innerHeight;
window.addEventListener("resize", () => { W = window.innerWidth; H = window.innerHeight; });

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
            osc.type = "sawtooth"; osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(110, t + 0.07);
            gain.gain.setValueAtTime(0.06 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.07);
        } else if (type === "shotgun") {
            osc.type = "square"; osc.frequency.setValueAtTime(240, t); osc.frequency.exponentialRampToValueAtTime(45, t + 0.22);
            gain.gain.setValueAtTime(0.14 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.22);
        } else if (type === "railgun") {
            osc.type = "sine"; osc.frequency.setValueAtTime(1400, t); osc.frequency.exponentialRampToValueAtTime(180, t + 0.28);
            gain.gain.setValueAtTime(0.12 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.28);
        } else if (type === "flamer") {
            osc.type = "sawtooth"; osc.frequency.setValueAtTime(160 + Math.random() * 80, t); osc.frequency.linearRampToValueAtTime(90, t + 0.09);
            gain.gain.setValueAtTime(0.04 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.09);
        } else if (type === "roar") {
            osc.type = "sawtooth"; osc.frequency.setValueAtTime(140, t); osc.frequency.linearRampToValueAtTime(210, t + 0.12); osc.frequency.exponentialRampToValueAtTime(55, t + 0.42);
            gain.gain.setValueAtTime(0.11 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.42);
        } else if (type === "door") {
            osc.type = "sine"; osc.frequency.setValueAtTime(110, t); osc.frequency.linearRampToValueAtTime(195, t + 0.25);
            gain.gain.setValueAtTime(0.08 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.28);
        } else if (type === "boom") {
            osc.type = "sawtooth"; osc.frequency.setValueAtTime(130, t); osc.frequency.exponentialRampToValueAtTime(26, t + 0.38);
            gain.gain.setValueAtTime(0.2 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.38);
        } else if (type === "hit") {
            osc.type = "square"; osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(45, t + 0.15);
            gain.gain.setValueAtTime(0.12 * vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
            osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.16);
        }
    } catch (e) {}
}

const WEAPONS = {
    minigun: { name: "ПУЛЕМЁТ", rate: 0.13, dmg: 16, count: 1, spread: 0.08, speed: 68, ammo: 65, reload: 1.4, pierce: 0, color: 0xfbbf24 },
    shotgun: { name: "ДРОБОВИК", rate: 0.55, dmg: 19, count: 5, spread: 0.28, speed: 56, ammo: 8, reload: 1.3, pierce: 0, color: 0x38bdf8 },
    railgun: { name: "РЕЛЬСА", rate: 0.75, dmg: 75, count: 1, spread: 0, speed: 95, ammo: 6, reload: 1.5, pierce: 4, color: 0xc084fc },
    flamer:  { name: "ОГНЕМЁТ", rate: 0.07, dmg: 9, count: 2, spread: 0.22, speed: 34, ammo: 90, reload: 1.6, pierce: 1, color: 0xf97316 }
};
const WEAPON_ORDER = ["minigun", "shotgun", "railgun", "flamer"];
let chosenStartWeapon = "minigun";

let gameState = "menu";
let gameTime = 0;
let kills = 0;
let shakeTime = 0;
let indoorAlpha = 0;

// Координаты 3D-мира: ширина 180, длина 220 (1 юнит = 10 пикселей)
const BASE_TOP_Z = 76;
const HIVE_TOP_Z = 148;

const player = {
    x: 90, z: 22, vx: 0, vz: 0, r: 1.6, angle: Math.PI / 2, walkPhase: 0,
    muzzleFlash: 0, kbX: 0, kbZ: 0, hitFlash: 0, mesh: null,
    hp: 100, maxHp: 100, speed: 22, weaponId: "minigun",
    lvl: 1, xp: 0, nextXp: 40,
    fireTimer: 0, ammo: 65, maxAmmo: 65, reloadTimer: 0
};

let worldObjects = [];
let doors = [];
let bullets = [];
let enemyShots = [];
let enemies = [];
let particles = [];
let spawnTimer = 0;
let bossSpawned = false;

const bulletGeo = new THREE.SphereGeometry(0.42, 8, 8);
const shotGeo = new THREE.SphereGeometry(0.55, 8, 8);
const shotMat = new THREE.MeshBasicMaterial({ color: 0x84cc16 });
const partGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);

function clear3DEntities() {
    if (!window.VoidArt) return;
    if (player.mesh) { VoidArt.scene.remove(player.mesh); player.mesh = null; }
    for (const e of enemies) if (e.mesh) VoidArt.scene.remove(e.mesh);
    while (VoidArt.fxGroup.children.length > 0) VoidArt.fxGroup.remove(VoidArt.fxGroup.children[0]);
    bullets = []; enemyShots = []; enemies = []; particles = [];
}

function buildWorld() {
    clear3DEntities();
    worldObjects = [];
    doors = [];

    const T = 4;
    worldObjects.push({ x: 0, y: 0, w: 180, h: T, solid: true });
    worldObjects.push({ x: 0, y: 216, w: 180, h: T, solid: true });
    worldObjects.push({ x: 0, y: 0, w: T, h: 220, solid: true });
    worldObjects.push({ x: 176, y: 0, w: T, h: 220, solid: true });

    // Объёмные 3D-деревья и 3D-скалы в джунглях (z < 76)
    const jungleItems = [
        { x: 26, y: 20, w: 5, h: 5, kind: "tree", solid: true },
        { x: 144, y: 18, w: 5, h: 5, kind: "tree", solid: true },
        { x: 48, y: 38, w: 5, h: 5, kind: "tree", solid: true },
        { x: 122, y: 40, w: 5, h: 5, kind: "tree", solid: true },
        { x: 24, y: 56, w: 5, h: 5, kind: "tree", solid: true },
        { x: 146, y: 54, w: 5, h: 5, kind: "tree", solid: true },
        { x: 64, y: 28, w: 5, h: 5, kind: "rock", solid: true },
        { x: 110, y: 30, w: 5, h: 5, kind: "rock", solid: true },
        { x: 60, y: 58, w: 6, h: 5, kind: "rock", solid: true },
        { x: 114, y: 58, w: 6, h: 5, kind: "rock", solid: true }
    ];
    jungleItems.forEach(o => worldObjects.push(o));

    // Фасад базы и раздвижные 3D-ворота (z = 76 и z = 148)
    worldObjects.push({ x: 4, y: BASE_TOP_Z, w: 77, h: 4.5, solid: true, outer: true });
    worldObjects.push({ x: 99, y: BASE_TOP_Z, w: 77, h: 4.5, solid: true, outer: true });
    doors.push({ x: 81, y: BASE_TOP_Z + 0.5, w: 18, h: 3.5, openProgress: 0, wasOpen: false });

    worldObjects.push({ x: 4, y: HIVE_TOP_Z, w: 77, h: 4, solid: true });
    worldObjects.push({ x: 99, y: HIVE_TOP_Z, w: 77, h: 4, solid: true });
    doors.push({ x: 81, y: HIVE_TOP_Z + 0.4, w: 18, h: 3.2, openProgress: 0, wasOpen: false });

    // 3D-реакторы, переборки и взрывные красные бочки внутри базы
    worldObjects.push({ x: 26, y: 94, w: 11, h: 8, kind: "reactor", solid: true });
    worldObjects.push({ x: 142, y: 94, w: 11, h: 8, kind: "reactor", solid: true });
    worldObjects.push({ x: 46, y: 116, w: 18, h: 4, solid: true });
    worldObjects.push({ x: 116, y: 116, w: 18, h: 4, solid: true });
    worldObjects.push({ x: 34, y: 170, w: 12, h: 9, kind: "reactor", solid: true });
    worldObjects.push({ x: 134, y: 170, w: 12, h: 9, kind: "reactor", solid: true });

    [[58, 98], [120, 98], [74, 134], [104, 134], [64, 182], [116, 182]].forEach(([bx, bz]) => {
        worldObjects.push({ x: bx, y: bz, w: 3, h: 3, kind: "barrel", solid: true, hp: 25 });
    });

    if (window.VoidArt) {
        VoidArt.build3DWorld(worldObjects, doors, BASE_TOP_Z, HIVE_TOP_Z);
        if (gameState !== "menu") {
            player.mesh = VoidArt.createActorMesh("marine", 7.2);
        }
    }

    // Спавним живую фауну в джунглях (звери beast_anim.png и летающие ящеры flyer_anim.png)
    const faunaList = [
        { x: 56, z: 22, key: "beast", flying: false, speed: 8, dmg: 14 },
        { x: 122, z: 24, key: "beast", flying: false, speed: 9, dmg: 14 },
        { x: 42, z: 58, key: "beast", flying: false, speed: 9.5, dmg: 16 },
        { x: 72, z: 40, key: "flyer", flying: true, speed: 11, dmg: 8 },
        { x: 115, z: 42, key: "flyer", flying: true, speed: 9.5, dmg: 8 }
    ];
    faunaList.forEach(f => {
        const mesh = window.VoidArt ? VoidArt.createActorMesh(f.key, f.flying ? 7.5 : 6.8) : null;
        enemies.push({
            x: f.x, z: f.z, r: 2.0, hp: 65, maxHp: 65,
            speed: f.speed, dmg: f.dmg, xp: 15, kind: f.key,
            isFauna: true, flying: f.flying, mesh,
            angle: Math.random() * Math.PI * 2, wanderTimer: 1 + Math.random() * 2,
            aggro: false, roarCd: 0, attackAnim: 0, leaping: 0, hitCd: 0, kbX: 0, kbZ: 0, hitFlash: 0
        });
    });
}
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
    player.weaponId = id; player.maxAmmo = w.ammo; player.ammo = w.ammo; player.reloadTimer = 0;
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
        x: player.x, z: player.z, hp: player.hp, maxHp: player.maxHp,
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

const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dz: 0 };
const gameCanvas = document.getElementById("gameCanvas");
gameCanvas.addEventListener("pointerdown", (e) => {
    if (gameState !== "play") return;
    if (!joy.active) {
        joy.active = true; joy.id = e.pointerId;
        if (settings.joyMode === "fixed") { joy.sx = 90; joy.sy = H - 95; }
        else { joy.sx = e.clientX; joy.sy = e.clientY; }
        joy.dx = 0; joy.dz = 0;
    }
});
gameCanvas.addEventListener("pointermove", (e) => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const vx = e.clientX - joy.sx, vy = e.clientY - joy.sy;
    const dist = Math.hypot(vx, vy), maxR = 55;
    if (dist > 0) {
        const clamped = Math.min(dist, maxR);
        joy.dx = (vx / dist) * (clamped / maxR);
        joy.dz = (vy / dist) * (clamped / maxR);
    }
});
function endJoy(e) {
    if (joy.active && e.pointerId === joy.id) { joy.active = false; joy.dx = 0; joy.dz = 0; }
}
gameCanvas.addEventListener("pointerup", endJoy);
gameCanvas.addEventListener("pointercancel", endJoy);

function resolveCircleRect(cx, cz, r, rx, rz, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestZ = Math.max(rz, Math.min(cz, rz + rh));
    const dx = cx - closestX, dz = cz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < r * r) {
        const dist = Math.sqrt(distSq) || 0.001;
        return { x: cx + (dx / dist) * (r - dist), z: cz + (dz / dist) * (r - dist), hit: true };
    }
    return { x: cx, z: cz, hit: false };
}

function spawn3DParticles(x, z, hexColor, count) {
    if (!window.VoidArt) return;
    const mult = settings.gfx === "low" ? 0.4 : (settings.gfx === "med" ? 0.7 : 1);
    const total = Math.max(2, Math.round(count * mult));
    const mat = new THREE.MeshBasicMaterial({ color: hexColor });
    for (let i = 0; i < total; i++) {
        const mesh = new THREE.Mesh(partGeo, mat);
        mesh.position.set(x, 1.5, z);
        VoidArt.fxGroup.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 6 + Math.random() * 16;
        particles.push({
            mesh, vx: Math.cos(ang) * spd, vy: 5 + Math.random() * 10, vz: Math.sin(ang) * spd,
            life: 0.35 + Math.random() * 0.25
        });
    }
}

function awardKill(e) {
    kills += 1;
    meta.credits += e.isBoss ? 300 : 10;
    player.xp += e.xp || 10;
    if (player.xp >= player.nextXp) {
        player.xp -= player.nextXp; player.lvl += 1;
        player.nextXp = Math.round(player.nextXp * 1.35);
        player.maxHp += 15; player.hp = Math.min(player.maxHp, player.hp + 25);
        playSfx("door");
    }
}

function explodeBarrel(index) {
    const obj = worldObjects[index];
    const cx = obj.x + obj.w / 2, cz = obj.y + obj.h / 2;
    if (obj.mesh && window.VoidArt) VoidArt.scene.remove(obj.mesh);
    worldObjects.splice(index, 1);
    playSfx("boom"); shakeTime = 0.25;
    spawn3DParticles(cx, cz, 0xff5533, 22);
    spawn3DParticles(cx, cz, 0xffcc33, 14);

    for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (Math.hypot(e.x - cx, e.z - cz) < 18) {
            e.hp -= 160;
            if (e.hp <= 0) {
                awardKill(e);
                if (e.mesh && window.VoidArt) VoidArt.scene.remove(e.mesh);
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

    gameState = "play";
    buildWorld();
    spawnTimer = 0; bossSpawned = false;

    if (isLoaded && saveData) {
        player.x = saveData.x; player.z = saveData.z;
        player.hp = saveData.hp; player.maxHp = saveData.maxHp;
        player.lvl = saveData.lvl; player.xp = saveData.xp; player.nextXp = saveData.nextXp;
        kills = saveData.kills || 0; gameTime = saveData.gameTime || 0;
        equipWeapon(saveData.weaponId || "minigun");
    } else {
        player.x = 90; player.z = 16; player.vx = 0; player.vz = 0; player.angle = Math.PI / 2;
        player.hp = 100; player.maxHp = 100; player.lvl = 1; player.xp = 0; player.nextXp = 40;
        kills = 0; gameTime = 0;
        equipWeapon(chosenStartWeapon);
    }
    indoorAlpha = player.z >= BASE_TOP_Z ? 1 : 0;
}

function returnToMenu() {
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("pauseModal").classList.add("hidden");
    document.getElementById("battleHud").classList.add("hidden");
    document.getElementById("battleBtns").classList.add("hidden");
    document.getElementById("mainMenu").classList.remove("hidden");
    gameState = "menu";
    buildWorld();
}

function spawnEnemy(isBoss) {
    if (isBoss) {
        const mesh = window.VoidArt ? VoidArt.createActorMesh("tank", 13.5) : null;
        enemies.push({
            x: 90, z: 185, r: 4.0, hp: 1600, maxHp: 1600,
            speed: 9.5, dmg: 26, xp: 150, kind: "tank", isBoss: true, mesh,
            angle: 0, attackAnim: 0, leaping: 0, hitCd: 0, kbX: 0, kbZ: 0, hitFlash: 0
        });
        return;
    }
    const ang = Math.random() * Math.PI * 2;
    const dist = 36 + Math.random() * 14;
    const ex = Math.max(10, Math.min(170, player.x + Math.cos(ang) * dist));
    const ez = Math.max(BASE_TOP_Z + 10, Math.min(208, player.z + Math.sin(ang) * dist));

    const isTank = Math.random() > 0.68;
    const key = isTank ? "tank" : "stalker";
    const mesh = window.VoidArt ? VoidArt.createActorMesh(key, isTank ? 8.2 : 6.4) : null;
    enemies.push({
        x: ex, z: ez, r: isTank ? 2.4 : 1.6,
        hp: (isTank ? 95 : 32) + gameTime * 0.4, maxHp: isTank ? 95 : 32,
        speed: isTank ? 8.2 : 12.5, dmg: isTank ? 20 : 12, xp: isTank ? 18 : 10,
        kind: key, mesh, angle: 0, attackAnim: 0, leaping: 0, leapCd: 2, hitCd: 0, kbX: 0, kbZ: 0, hitFlash: 0
    });
}

function finishGame(victory) {
    gameState = "over";
    const reward = kills * 5 + (victory ? 300 : 0);
    meta.credits += reward; saveMeta();
    document.getElementById("endIcon").innerText = victory ? "🏆" : "💀";
    document.getElementById("endTitle").innerText = victory ? "СЕКТОР ЗАЧИЩЕН!" : "СИГНАЛ ПОТЕРЯН";
    document.getElementById("endTitle").style.color = victory ? "#ffcc33" : "#ff3b5c";
    document.getElementById("endStats").innerText = `Уничтожено врагов: ${kills} • Уровень: ${player.lvl}`;
    document.getElementById("endReward").innerText = `+${reward.toLocaleString("ru-RU")} 🔩 кредитов`;
    document.getElementById("endModal").classList.remove("hidden");
}

buildWorld();

let lastFrame = performance.now();
function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    gameTime += dt;

    if (gameState === "menu") {
        player.x = 90 + Math.sin(gameTime * 0.22) * 28;
        player.z = 42 + Math.cos(gameTime * 0.18) * 14;
        for (const e of enemies) {
            if (!e.isFauna) continue;
            e.wanderTimer -= dt;
            if (e.wanderTimer <= 0) { e.wanderTimer = 2 + Math.random() * 3; e.angle += (Math.random() - 0.5) * 2; }
            e.x = Math.max(10, Math.min(170, e.x + Math.cos(e.angle) * e.speed * 0.45 * dt));
            e.z = Math.max(10, Math.min(BASE_TOP_Z - 6, e.z + Math.sin(e.angle) * e.speed * 0.45 * dt));
            if (e.mesh && window.VoidArt) {
                const fIdx = Math.floor(gameTime * (e.flying ? 8 : 6)) % 4;
                VoidArt.updateActorVisual(e.mesh, e.x, e.z, e.flying ? 4.5 + Math.sin(gameTime * 3) * 0.6 : 0, Math.cos(e.angle) < 0, fIdx, 0);
            }
        }
    }

    if (gameState === "play") {
        if (shakeTime > 0) shakeTime -= dt;
        if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt * 12);
        if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 4);

        const targetIndoor = player.z >= BASE_TOP_Z ? 1 : 0;
        indoorAlpha += (targetIndoor - indoorAlpha) * Math.min(1, dt * 3.5);

        const wp = WEAPONS[player.weaponId] || WEAPONS.minigun;
        if (player.reloadTimer > 0) {
            player.reloadTimer -= dt;
            if (player.reloadTimer <= 0) { player.reloadTimer = 0; player.ammo = wp.ammo; playSfx("door"); }
        }

        const accel = Math.min(1, dt * 12);
        player.vx += (joy.dx * player.speed - player.vx) * accel;
        player.vz += (joy.dz * player.speed - player.vz) * accel;
        player.x += (player.vx + player.kbX) * dt;
        player.z += (player.vz + player.kbZ) * dt;
        player.kbX *= Math.pow(0.04, dt); player.kbZ *= Math.pow(0.04, dt);

        const curSpeed = Math.hypot(player.vx, player.vz);
        if (curSpeed > 1.5) player.walkPhase += dt * 11;
        else player.walkPhase = 0;

        // Раздвижные 3D-ворота гермошлюзов
        for (const d of doors) {
            const dcx = d.x + d.w / 2, dcz = d.y + d.h / 2;
            const near = Math.hypot(player.x - dcx, player.z - dcz) < 13;
            if (near) {
                d.openProgress = Math.min(1, d.openProgress + dt * 3.5);
                if (!d.wasOpen) { d.wasOpen = true; playSfx("door"); }
            } else {
                d.openProgress = Math.max(0, d.openProgress - dt * 2.5);
                if (d.openProgress === 0) d.wasOpen = false;
            }
            if (d.leftWing && d.rightWing) {
                const slide = d.openProgress * (d.w * 0.45);
                d.leftWing.position.x = -d.w / 4 - slide;
                d.rightWing.position.x = d.w / 4 + slide;
            }
            if (d.openProgress < 0.7) {
                const res = resolveCircleRect(player.x, player.z, player.r, d.x, d.y, d.w, d.h);
                player.x = res.x; player.z = res.z;
            }
        }

        for (const obj of worldObjects) {
            if (obj.solid) {
                const res = resolveCircleRect(player.x, player.z, player.r, obj.x, obj.y, obj.w, obj.h);
                player.x = res.x; player.z = res.z;
            }
        }

        let nearest = null, minD = 42;
        for (const e of enemies) {
            if (e.isFauna && !e.aggro) continue;
            const d = Math.hypot(e.x - player.x, e.z - player.z);
            if (d < minD) { minD = d; nearest = e; }
        }
        if (nearest) player.angle = Math.atan2(nearest.z - player.z, nearest.x - player.x);
        else if (curSpeed > 2) player.angle = Math.atan2(player.vz, player.vx);

        player.fireTimer -= dt;
        if (player.fireTimer <= 0 && nearest && player.reloadTimer <= 0 && window.VoidArt) {
            player.fireTimer = wp.rate; player.muzzleFlash = 1;
            player.ammo -= 1;
            if (player.ammo <= 0) player.reloadTimer = wp.reload;
            playSfx(player.weaponId);

            const bMat = new THREE.MeshBasicMaterial({ color: wp.color });
            const startAng = player.angle - ((wp.count - 1) * wp.spread) / 2;
            for (let i = 0; i < wp.count; i++) {
                const a = startAng + i * wp.spread + (Math.random() - 0.5) * 0.04;
                const bMesh = new THREE.Mesh(bulletGeo, bMat);
                bMesh.position.set(player.x + Math.cos(a) * 2.2, 2.6, player.z + Math.sin(a) * 2.2);
                VoidArt.fxGroup.add(bMesh);
                bullets.push({
                    mesh: bMesh, vx: Math.cos(a) * wp.speed, vz: Math.sin(a) * wp.speed,
                    dmg: wp.dmg + (player.lvl - 1) * 3, pierce: wp.pierce,
                    life: player.weaponId === "flamer" ? 0.35 : 0.9, kind: player.weaponId, hitIds: []
                });
            }
        }

        // Обновляем 3D-спрайт десантника (кадр 0 = стойка, 1-2 = бег, 3 = выстрел с вспышкой)
        if (player.mesh && window.VoidArt) {
            let pFrame = 0;
            if (player.muzzleFlash > 0.3) pFrame = 3;
            else if (curSpeed > 1.5) pFrame = 1 + (Math.floor(player.walkPhase) % 2);
            VoidArt.updateActorVisual(player.mesh, player.x, player.z, 0, Math.cos(player.angle) < 0, pFrame, player.hitFlash);
        }

        if (player.z >= BASE_TOP_Z - 6) {
            spawnTimer -= dt;
            if (spawnTimer <= 0) { spawnTimer = Math.max(0.45, 1.45 - gameTime * 0.006); spawnEnemy(false); }
        }
        if (player.z > HIVE_TOP_Z + 8 && !bossSpawned) { bossSpawned = true; spawnEnemy(true); }

        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.mesh.position.x += b.vx * dt; b.mesh.position.z += b.vz * dt; b.life -= dt;
            if (b.life <= 0) { VoidArt.fxGroup.remove(b.mesh); bullets.splice(i, 1); continue; }

            let hitObj = false;
            const bx = b.mesh.position.x, bz = b.mesh.position.z;
            for (let k = worldObjects.length - 1; k >= 0; k--) {
                const obj = worldObjects[k];
                if (!obj.solid) continue;
                if (bx > obj.x && bx < obj.x + obj.w && bz > obj.y && bz < obj.y + obj.h) {
                    spawn3DParticles(bx, bz, 0xffcc33, 4);
                    if (obj.hp !== undefined) { obj.hp -= b.dmg; if (obj.hp <= 0) explodeBarrel(k); }
                    hitObj = true; break;
                }
            }
            if (hitObj) { VoidArt.fxGroup.remove(b.mesh); bullets.splice(i, 1); continue; }

            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.hitIds.includes(e)) continue;
                if (Math.hypot(bx - e.x, bz - e.z) < e.r + 1.2) {
                    e.hp -= b.dmg; e.hitFlash = 1; b.hitIds.push(e);
                    if (e.isFauna && !e.aggro) { e.aggro = true; playSfx("roar"); }
                    const push = b.kind === "shotgun" ? 22 : 8;
                    const ang = Math.atan2(b.vz, b.vx);
                    e.kbX = Math.cos(ang) * push; e.kbZ = Math.sin(ang) * push;
                    spawn3DParticles(bx, bz, b.kind === "flamer" ? 0xf97316 : 0xa3e635, 4);
                    if (e.hp <= 0) {
                        awardKill(e);
                        spawn3DParticles(e.x, e.z, 0x65a30d, e.isBoss ? 25 : 10);
                        if (e.mesh && window.VoidArt) VoidArt.scene.remove(e.mesh);
                        if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                        enemies.splice(j, 1);
                    }
                    if (b.pierce > 0) b.pierce -= 1;
                    else { VoidArt.fxGroup.remove(b.mesh); bullets.splice(i, 1); break; }
                }
            }
        }

        for (const e of enemies) {
            const distToP = Math.hypot(player.x - e.x, player.z - e.z);
            if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
            if (e.hitCd > 0) e.hitCd = Math.max(0, e.hitCd - dt);
            if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
            if (e.roarCd > 0) e.roarCd = Math.max(0, e.roarCd - dt);

            e.x += (e.kbX || 0) * dt; e.z += (e.kbZ || 0) * dt;
            e.kbX = (e.kbX || 0) * Math.pow(0.03, dt); e.kbZ = (e.kbZ || 0) * Math.pow(0.03, dt);

            if (e.isFauna && !e.aggro) {
                if (!e.flying && distToP < 18) {
                    e.aggro = true;
                    if (e.roarCd <= 0) { playSfx("roar"); e.roarCd = 4; }
                } else {
                    e.wanderTimer -= dt;
                    if (e.wanderTimer <= 0) { e.wanderTimer = 2 + Math.random() * 3; e.angle += (Math.random() - 0.5) * 2; }
                    e.x += Math.cos(e.angle) * e.speed * 0.45 * dt;
                    e.z += Math.sin(e.angle) * e.speed * 0.45 * dt;
                }
            } else {
                e.angle = Math.atan2(player.z - e.z, player.x - e.x);
                if (e.roarCd <= 0 && distToP < 24 && Math.random() < 0.02) { playSfx("roar"); e.roarCd = 5; }
                if (e.kind === "stalker" || (e.isFauna && !e.flying)) {
                    if (e.leaping > 0) {
                        e.leaping -= dt;
                        e.x += Math.cos(e.leapAngle) * 34 * dt;
                        e.z += Math.sin(e.leapAngle) * 34 * dt;
                    } else {
                                              e.leapCd = (e.leapCd || 2) - dt;
                        if (e.leapCd <= 0 && distToP > 11 && distToP < 22) {
                            e.leaping = 0.25; e.leapCd = 3.2; e.leapAngle = e.angle; playSfx("roar");
                        } else {
                            e.x += Math.cos(e.angle) * e.speed * dt; e.z += Math.sin(e.angle) * e.speed * dt;
                        }
                    }
                } else {
                    e.x += Math.cos(e.angle) * e.speed * dt; e.z += Math.sin(e.angle) * e.speed * dt;
                }
            }

            if (e.isFauna) {
                e.x = Math.max(7, Math.min(173, e.x));
                e.z = Math.max(7, Math.min(BASE_TOP_Z - 4, e.z));
            } else {
                e.x = Math.max(7, Math.min(173, e.x));
                e.z = Math.max(BASE_TOP_Z + 6, Math.min(213, e.z));
            }

            if (!e.flying) {
                for (const obj of worldObjects) {
                    if (!obj.solid) continue;
                    const res = resolveCircleRect(e.x, e.z, e.r, obj.x, obj.y, obj.w, obj.h);
                    e.x = res.x; e.z = res.z;
                }
            }

            if (!e.flying && distToP < player.r + e.r + 0.8 && e.hitCd <= 0) {
                e.attackAnim = 0.35; e.hitCd = 0.85;
                player.hp -= e.dmg; player.hitFlash = 1; shakeTime = 0.16; playSfx("hit");
                const pushForce = e.isBoss ? 48 : (e.kind === "tank" ? 40 : 25);
                player.kbX = Math.cos(e.angle) * pushForce; player.kbZ = Math.sin(e.angle) * pushForce;
                spawn3DParticles(player.x, player.z, 0xff3b5c, 8);
                if (player.hp <= 0) { player.hp = 0; finishGame(false); return; }
            }

            if (e.mesh && window.VoidArt) {
                let frameIdx = Math.floor(gameTime * (e.flying ? 8 : 7)) % 2;
                if (e.flying) frameIdx = Math.floor(gameTime * 8) % 4;
                else if (e.attackAnim > 0) frameIdx = 3;
                else if (e.leaping > 0) frameIdx = 2;
                const yOff = e.flying ? 4.5 + Math.sin(gameTime * 3 + e.x) * 0.6 : (e.leaping > 0 ? 1.8 : 0);
                VoidArt.updateActorVisual(e.mesh, e.x, e.z, yOff, Math.cos(e.angle) < 0, frameIdx, e.hitFlash);
            }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.vy -= 25 * dt;
            p.life -= dt;
            if (p.life <= 0) { VoidArt.fxGroup.remove(p.mesh); particles.splice(i, 1); }
        }

        const mins = String(Math.floor(gameTime / 60)).padStart(2, "0");
        const secs = String(Math.floor(gameTime % 60)).padStart(2, "0");
        document.getElementById("hudTimer").innerText = `${mins}:${secs}`;
        document.getElementById("hudKills").innerText = `💀 ${kills}`;
        document.getElementById("hudLvl").innerText = `УР.${player.lvl} • ${wp.name}`;
        document.getElementById("hudHp").innerText = `HP: ${Math.ceil(player.hp)} / ${player.maxHp}`;
        document.getElementById("hudXpBar").style.width = `${Math.min(100, (player.xp / player.nextXp) * 100)}%`;
        document.getElementById("hudWave").innerText = bossSpawned ? "⚠️ МАТКА УЛЬЯ!" : (player.z < BASE_TOP_Z ? "ДЖУНГЛИ • ПЕРИМЕТР" : (player.z < HIVE_TOP_Z ? "БАЗА • ОТСЕК 01" : "ЛОГОВО УЛЬЯ"));
    }

    if (window.VoidArt) {
        const sx = shakeTime > 0 ? (Math.random() - 0.5) * 0.8 : 0;
        const sz = shakeTime > 0 ? (Math.random() - 0.5) * 0.8 : 0;
        VoidArt.syncCameraAndLight(player.x + sx, player.z + sz, indoorAlpha, player.muzzleFlash, settings.gfx);
    }

    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
