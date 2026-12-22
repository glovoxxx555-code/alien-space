/* === VOID BREACH: ДВИЖОК БОЛЬШОЙ КОСМИЧЕСКОЙ БАЗЫ С ДВЕРЬМИ, ЗАПИСКАМИ, ПЕРЕЗАРЯДКОЙ И БОССОМ === */
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let W = window.innerWidth;
let H = window.innerHeight;
function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

let audioCtx = null;
function playSfx(type) {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        if (type === "shoot") {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(640, t);
            osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
            gain.gain.setValueAtTime(0.05, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.08);
        } else if (type === "door") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(110, t);
            osc.frequency.linearRampToValueAtTime(190, t + 0.25);
            gain.gain.setValueAtTime(0.07, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.28);
        } else if (type === "boom") {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(120, t);
            osc.frequency.exponentialRampToValueAtTime(28, t + 0.35);
            gain.gain.setValueAtTime(0.18, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.35);
        } else if (type === "gem") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(880, t);
            osc.frequency.setValueAtTime(1320, t + 0.05);
            gain.gain.setValueAtTime(0.05, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.12);
        } else if (type === "lvl") {
            osc.type = "triangle";
            osc.frequency.setValueAtTime(440, t);
            osc.frequency.setValueAtTime(880, t + 0.2);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.32);
        }
    } catch (e) {}
}

let meta = JSON.parse(localStorage.getItem("void_breach_meta") || "null") || { credits: 0, gems: 50, sector: 1 };
function saveMeta() {
    localStorage.setItem("void_breach_meta", JSON.stringify(meta));
    document.getElementById("menuCredits").innerText = meta.credits.toLocaleString("ru-RU");
    document.getElementById("menuGems").innerText = meta.gems.toLocaleString("ru-RU");
}
saveMeta();

let gameState = "menu";
let gameTime = 0;
let kills = 0;
let shakeTime = 0;

const player = {
    x: 350, y: 350, r: 17, angle: 0, walkPhase: 0, recoil: 0, muzzleFlash: 0,
    hp: 100, maxHp: 100, speed: 220, weaponId: "rifle",
    lvl: 1, xp: 0, nextXp: 25,
    fireRate: 0.3, fireTimer: 0,
    ammo: 45, maxAmmo: 45, reloadTimer: 0, reloadTime: 1.3,
    damage: 20, bulletsCount: 1, bulletSpeed: 600,
    pierce: 0, magnet: 105, orbitDrones: 0
};

let obstacles = [];
let doors = [];
let dataPads = [];
let stains = [];
let bullets = [];
let enemyShots = [];
let enemies = [];
let gems = [];
let particles = [];
let spawnTimer = 0;
let bossSpawned = false;

function buildStationMap() {
    obstacles = [];
    doors = [];
    dataPads = [];
    stains = [];

    const T = 40;
    obstacles.push({ x: 0, y: 0, w: 1600, h: T, type: "wall" });
    obstacles.push({ x: 0, y: 1560, w: 1600, h: T, type: "wall" });
    obstacles.push({ x: 0, y: 0, w: T, h: 1600, type: "wall" });
    obstacles.push({ x: 1560, y: 0, w: T, h: 1600, type: "wall" });

    obstacles.push({ x: 780, y: 40, w: T, h: 290, type: "wall" });
    obstacles.push({ x: 780, y: 470, w: T, h: 660, type: "wall" });
    obstacles.push({ x: 780, y: 1270, w: T, h: 290, type: "wall" });

    obstacles.push({ x: 40, y: 780, w: 290, h: T, type: "wall" });
    obstacles.push({ x: 470, y: 780, w: 660, h: T, type: "wall" });
    obstacles.push({ x: 1270, y: 780, w: 290, h: T, type: "wall" });

    doors.push({ x: 784, y: 330, w: 32, h: 140, horiz: false, openProgress: 0, wasOpen: false, locked: false });
    doors.push({ x: 784, y: 1130, w: 32, h: 140, horiz: false, openProgress: 0, wasOpen: false, locked: false });
    doors.push({ x: 330, y: 784, w: 140, h: 32, horiz: true, openProgress: 0, wasOpen: false, locked: false });
    doors.push({ x: 1130, y: 784, w: 140, h: 32, horiz: true, openProgress: 0, wasOpen: false, locked: false });

    obstacles.push({ x: 220, y: 220, w: 110, h: 70, type: "reactor" });
    obstacles.push({ x: 520, y: 500, w: 110, h: 70, type: "reactor" });
    obstacles.push({ x: 1020, y: 250, w: 130, h: 80, type: "reactor" });
    obstacles.push({ x: 1250, y: 480, w: 90, h: 120, type: "wall" });
    obstacles.push({ x: 240, y: 1050, w: 120, h: 80, type: "reactor" });
    obstacles.push({ x: 500, y: 1280, w: 120, h: 70, type: "wall" });
    obstacles.push({ x: 1120, y: 1120, w: 140, h: 140, type: "reactor" });

    const barrelCoords = [[450, 260], [630, 390], [950, 410], [1180, 340], [390, 950], [620, 1180], [980, 1200], [1340, 1020]];
    barrelCoords.forEach(([bx, by]) => {
        obstacles.push({ x: bx, y: by, w: 34, h: 34, type: "barrel" });
    });

    dataPads.push({
        x: 640, y: 180, read: false,
        title: "ЗАПИСКА #01 // ИНЖЕНЕР ВАНС",
        text: "«Шлюз в восточном крыле заклинило. Они лезут прямо из вентиляционных шахт. Если кто-то найдёт этот планшет — берите плазменный дробовик и не подпускайте плевунов близко!»"
    });
    dataPads.push({
        x: 1380, y: 220, read: false,
        title: "ЗАПИСКА #02 // ДОКТОР АРИЯ",
        text: "«Образец X-9 вырвался из крио-капсулы. Стреляйте по красным топливным бочкам рядом с гнездом — детонация мгновенно сносит целый выводок.»"
    });
    dataPads.push({
        x: 200, y: 1380, read: false,
        title: "ЗАПИСКА #03 // КАПИТАН КЕЙН",
        text: "«Матка улья обосновалась в юго-восточном реакторном зале. Я оставил в твоём модуле координаты арсенала. Зачисти станцию любой ценой.»"
    });
}

const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
canvas.addEventListener("pointerdown", (e) => {
    if (gameState !== "play") return;
    if (!joy.active) {
        joy.active = true; joy.id = e.pointerId;
        joy.sx = e.clientX; joy.sy = e.clientY; joy.dx = 0; joy.dy = 0;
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
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = r - dist;
        return { x: cx + (dx / dist) * overlap, y: cy + (dy / dist) * overlap, hit: true };
    }
    return { x: cx, y: cy, hit: false };
}

function explodeBarrel(bIndex) {
    const b = obstacles[bIndex];
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    obstacles.splice(bIndex, 1);
    playSfx("boom");
    shakeTime = 0.25;
    spawnParticles(cx, cy, "#ff6b6b", 28);
    spawnParticles(cx, cy, "#ffcc33", 20);

    for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (Math.hypot(e.x - cx, e.y - cy) < 175) {
            e.hp -= 160;
            if (e.hp <= 0) {
                kills += 1;
                gems.push({ x: e.x, y: e.y, xp: e.xp });
                stains.push({ x: e.x, y: e.y, r: e.r * 1.1, col: "rgba(16, 185, 129, 0.22)" });
                if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                enemies.splice(j, 1);
            }
        }
    }
}

const SKILL_POOL = [
    { id: "shotgun", ico: "💥", name: "Плазменный дробовик", desc: "Веерный залп из 4 мощных зарядов", apply: () => { player.weaponId = "shotgun"; player.bulletsCount = Math.max(4, player.bulletsCount + 2); player.fireRate = 0.45; } },
    { id: "laser", ico: "🔮", name: "Рельсовая пушка", desc: "Сверхбыстрые лучи, пробивают 2 врагов", apply: () => { player.weaponId = "laser"; player.pierce += 2; player.bulletSpeed = 820; player.damage = Math.round(player.damage * 1.25); } },
    { id: "firerate", ico: "⚡", name: "Охлаждение ствола", desc: "+25% к скорострельности", apply: () => { player.fireRate *= 0.75; } },
    { id: "damage", ico: "🔥", name: "Перегрузка ядра", desc: "+35% к урону оружия", apply: () => { player.damage = Math.round(player.damage * 1.35); } },
    { id: "drone", ico: "🛸", name: "Орбитальный дрон", desc: "Дрон-резак кружит вокруг скафандра", apply: () => { player.orbitDrones += 1; } },
    { id: "hp", ico: "🛡️", name: "Усиление экзоброни", desc: "+40 макс. HP и полное лечение", apply: () => { player.maxHp += 40; player.hp = player.maxHp; } }
];

function startMission() {
    document.getElementById("mainMenu").classList.add("hidden");
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("battleHud").classList.remove("hidden");

    buildStationMap();
    player.x = 380; player.y = 380;
    player.maxHp = 100; player.hp = 100; player.speed = 220;
    player.lvl = 1; player.xp = 0; player.nextXp = 25;
    player.fireRate = 0.3; player.fireTimer = 0; player.weaponId = "rifle";
    player.ammo = 45; player.maxAmmo = 45; player.reloadTimer = 0;
    player.damage = 20; player.bulletsCount = 1; player.bulletSpeed = 600;
    player.pierce = 0; player.magnet = 105; player.orbitDrones = 0;

    bullets = []; enemyShots = []; enemies = []; gems = []; particles = [];
    gameTime = 0; kills = 0; spawnTimer = 0; bossSpawned = false;
    gameState = "play";
}

function returnToMenu() {
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("battleHud").classList.add("hidden");
    document.getElementById("mainMenu").classList.remove("hidden");
    gameState = "menu";
}

window.closeLore = function() {
    document.getElementById("loreModal").classList.add("hidden");
    meta.credits += 50;
    saveMeta();
    gameState = "play";
};

function triggerLevelUp() {
    gameState = "paused";
    playSfx("lvl");
    const box = document.getElementById("skillChoices");
    const shuffled = [...SKILL_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    box.innerHTML = shuffled.map((s) => `
        <div class="skill-card" onclick="pickSkill('${s.id}')">
            <div class="skill-ico">${s.ico}</div>
            <div class="skill-info"><h4>${s.name}</h4><p>${s.desc}</p></div>
        </div>
    `).join("");
    document.getElementById("levelUpModal").classList.remove("hidden");
}

window.pickSkill = function(id) {
    const sk = SKILL_POOL.find(s => s.id === id);
    if (sk) sk.apply();
    document.getElementById("levelUpModal").classList.add("hidden");
    gameState = "play";
};

function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 150;
        particles.push({
            x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            life: 0.25 + Math.random() * 0.25, maxLife: 0.5, color, r: 2 + Math.random() * 3
        });
    }
}

function spawnEnemy(isBoss) {
    if (isBoss) {
        enemies.push({
            x: 1320, y: 1320, r: 38, hp: 1400, maxHp: 1400,
            speed: 95, dmg: 24, xp: 150, kind: "boss", isBoss: true, angle: 0, shootCd: 2, attackAnim: 0
        });
        return;
    }
    const ang = Math.random() * Math.PI * 2;
    const dist = 360 + Math.random() * 140;
    const ex = Math.max(80, Math.min(1520, player.x + Math.cos(ang) * dist));
    const ey = Math.max(80, Math.min(1520, player.y + Math.sin(ang) * dist));

    const roll = Math.random();
    if (roll < 0.52) {
        enemies.push({ x: ex, y: ey, r: 14, hp: 25 + gameTime * 0.3, maxHp: 25, speed: 125, dmg: 10, xp: 6, kind: "stalker", isBoss: false, angle: 0, attackAnim: 0 });
    } else if (roll < 0.8) {
        enemies.push({ x: ex, y: ey, r: 16, hp: 36 + gameTime * 0.4, maxHp: 36, speed: 92, dmg: 12, xp: 10, kind: "spitter", isBoss: false, angle: 0, shootCd: 2.5, attackAnim: 0 });
    } else {
        enemies.push({ x: ex, y: ey, r: 22, hp: 80 + gameTime * 0.8, maxHp: 80, speed: 78, dmg: 18, xp: 16, kind: "tank", isBoss: false, angle: 0, attackAnim: 0 });
    }
}

function finishGame(victory) {
    gameState = "over";
    const reward = kills * 5 + (victory ? 300 : 0);
    meta.credits += reward;
    saveMeta();

    document.getElementById("endIcon").innerText = victory ? "🏆" : "💀";
    document.getElementById("endTitle").innerText = victory ? "СТАНЦИЯ ЗАЧИЩЕНА!" : "СИГНАЛ ПОТЕРЯН";
    document.getElementById("endTitle").style.color = victory ? "#ffcc33" : "#ff3b5c";
    document.getElementById("endStats").innerText = `Уничтожено ксеноморфов: ${kills} • Уровень: ${player.lvl}`;
    document.getElementById("endReward").innerText = `+${reward.toLocaleString("ru-RU")} 🔩 кредитов`;
    document.getElementById("endModal").classList.remove("hidden");
}

function getCurrentSectorName() {
    if (player.x < 800 && player.y < 800) return "ОТСЕК 01 • ШЛЮЗОВОЙ ДОК";
    if (player.x >= 800 && player.y < 800) return "ОТСЕК 02 • БИО-ЛАБОРАТОРИЯ";
    if (player.x < 800 && player.y >= 800) return "ОТСЕК 03 • ЖИЛОЙ МОДУЛЬ";
    return "ОТСЕК 04 • РЕАКТОРНЫЙ ЗАЛ";
}

let lastFrame = performance.now();
function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (gameState === "play") {
        gameTime += dt;
        if (shakeTime > 0) shakeTime -= dt;
        if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 6);
        if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt * 10);

        // Перезарядка пулемёта
        if (player.reloadTimer > 0) {
            player.reloadTimer -= dt;
            if (player.reloadTimer <= 0) {
                player.reloadTimer = 0;
                player.ammo = player.maxAmmo;
                playSfx("door");
            }
        }

        // Движение десантника + анимация шага
        const moveLen = Math.hypot(joy.dx, joy.dy);
        if (moveLen > 0.05) {
            player.x += joy.dx * player.speed * dt;
            player.y += joy.dy * player.speed * dt;
            player.walkPhase += dt * 14 * moveLen;
        } else {
            player.walkPhase = 0;
        }

        // Автоматическое открытие раздвижных шлюзов-дверей
        for (const d of doors) {
            const dcx = d.x + d.w / 2, dcy = d.y + d.h / 2;
            const near = Math.hypot(player.x - dcx, player.y - dcy) < 115;
            if (near && !d.locked) {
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

        // Столкновения игрока со стенами
        for (const obs of obstacles) {
            const res = resolveCircleRect(player.x, player.y, player.r, obs.x, obs.y, obs.w, obs.h);
            player.x = res.x; player.y = res.y;
        }

        // Подбор секретных дата-падов
        for (const pad of dataPads) {
            if (!pad.read && Math.hypot(player.x - pad.x, player.y - pad.y) < 34) {
                pad.read = true;
                joy.active = false; joy.dx = 0; joy.dy = 0;
                gameState = "paused";
                playSfx("lvl");
                document.getElementById("loreTitle").innerText = pad.title;
                document.getElementById("loreText").innerText = pad.text;
                document.getElementById("loreModal").classList.remove("hidden");
                break;
            }
        }

        // Автоприцел и стрельба
        let nearest = null, minD = 430;
        for (const e of enemies) {
            const d = Math.hypot(e.x - player.x, e.y - player.y);
            if (d < minD) { minD = d; nearest = e; }
        }
        if (nearest) player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
        else if (moveLen > 0.05) player.angle = Math.atan2(joy.dy, joy.dx);

        player.fireTimer -= dt;
        if (player.fireTimer <= 0 && nearest && player.reloadTimer <= 0) {
            player.fireTimer = player.fireRate;
            player.recoil = 1;
            player.muzzleFlash = 1;
            player.ammo -= 1;
            if (player.ammo <= 0) player.reloadTimer = player.reloadTime;
            playSfx("shoot");
            const spread = player.weaponId === "shotgun" ? 0.16 : 0.11;
            const startAng = player.angle - ((player.bulletsCount - 1) * spread) / 2;
            for (let i = 0; i < player.bulletsCount; i++) {
                const a = startAng + i * spread;
                bullets.push({
                    x: player.x + Math.cos(a) * 24, y: player.y + Math.sin(a) * 24,
                    vx: Math.cos(a) * player.bulletSpeed, vy: Math.sin(a) * player.bulletSpeed,
                    dmg: player.damage, pierce: player.pierce, life: 1.0, hitIds: []
                });
            }
        }

        // Спавн волн и босса
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnTimer = Math.max(0.28, 1.15 - gameTime * 0.008);
            spawnEnemy(false);
        }
        if ((gameTime >= 75 || (player.x > 900 && player.y > 900)) && !bossSpawned) {
            bossSpawned = true;
            spawnEnemy(true);
        }

        // Полёт пуль
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
            if (b.life <= 0) { bullets.splice(i, 1); continue; }

            let hitWall = false;
            for (let k = obstacles.length - 1; k >= 0; k--) {
                const obs = obstacles[k];
                if (b.x > obs.x && b.x < obs.x + obs.w && b.y > obs.y && b.y < obs.y + obs.h) {
                    spawnParticles(b.x, b.y, "#ffcc33", 5);
                    if (obs.type === "barrel") explodeBarrel(k);
                    hitWall = true;
                    break;
                }
            }
            if (hitWall) { bullets.splice(i, 1); continue; }

            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.hitIds.includes(e)) continue;
                                if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 6) {
                    e.hp -= b.dmg;
                    b.hitIds.push(e);
                    spawnParticles(b.x, b.y, "#00f0ff", 4);
                    if (e.hp <= 0) {
                        kills += 1;
                        gems.push({ x: e.x, y: e.y, xp: e.xp });
                        stains.push({ x: e.x, y: e.y, r: e.r * 1.1, col: "rgba(16, 185, 129, 0.22)" });
                        if (stains.length > 45) stains.shift();
                        spawnParticles(e.x, e.y, "#34d399", e.isBoss ? 30 : 10);
                        if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                        enemies.splice(j, 1);
                    }
                    if (b.pierce > 0) b.pierce -= 1;
                    else { bullets.splice(i, 1); break; }
                }
            }
        }

        // Враги, анимации атак, плевки и столкновения
        for (const e of enemies) {
            e.angle = Math.atan2(player.y - e.y, player.x - e.x);
            if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
            if (Math.hypot(player.x - e.x, player.y - e.y) < player.r + e.r + 18) e.attackAnim = 0.25;

            e.x += Math.cos(e.angle) * e.speed * dt;
            e.y += Math.sin(e.angle) * e.speed * dt;

            for (const obs of obstacles) {
                const res = resolveCircleRect(e.x, e.y, e.r, obs.x, obs.y, obs.w, obs.h);
                e.x = res.x; e.y = res.y;
            }

            if (e.kind === "spitter" || e.isBoss) {
                e.shootCd -= dt;
                if (e.shootCd <= 0 && Math.hypot(player.x - e.x, player.y - e.y) < 380) {
                    e.shootCd = e.isBoss ? 1.8 : 3.2;
                    e.attackAnim = 0.35;
                    enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(e.angle) * 260, vy: Math.sin(e.angle) * 260, life: 1.6 });
                }
            }

            if (Math.hypot(player.x - e.x, player.y - e.y) < player.r + e.r) {
                player.hp -= e.dmg * dt;
                shakeTime = 0.08;
                if (player.hp <= 0) { player.hp = 0; finishGame(false); return; }
            }
        }

        // Кислотные снаряды плевунов
        for (let i = enemyShots.length - 1; i >= 0; i--) {
            const s = enemyShots[i];
            s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
            if (s.life <= 0) { enemyShots.splice(i, 1); continue; }
            if (Math.hypot(s.x - player.x, s.y - player.y) < player.r + 6) {
                player.hp -= 12;
                shakeTime = 0.1;
                enemyShots.splice(i, 1);
                if (player.hp <= 0) { player.hp = 0; finishGame(false); return; }
            }
        }

        // Орбитальные дроны
        for (let d = 0; d < player.orbitDrones; d++) {
            const da = gameTime * 3.8 + (d * (Math.PI * 2 / player.orbitDrones));
            const dx = player.x + Math.cos(da) * 62, dy = player.y + Math.sin(da) * 62;
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (Math.hypot(dx - e.x, dy - e.y) < e.r + 10) {
                    e.hp -= 50 * dt;
                    if (e.hp <= 0) {
                        kills += 1; gems.push({ x: e.x, y: e.y, xp: e.xp });
                        if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                        enemies.splice(j, 1);
                    }
                }
            }
        }

        // Сбор кристаллов опыта
        for (let i = gems.length - 1; i >= 0; i--) {
            const g = gems[i];
            const dist = Math.hypot(player.x - g.x, player.y - g.y);
            if (dist < player.magnet) {
                const a = Math.atan2(player.y - g.y, player.x - g.x);
                g.x += Math.cos(a) * 360 * dt; g.y += Math.sin(a) * 360 * dt;
            }
            if (dist < player.r + 10) {
                player.xp += g.xp; gems.splice(i, 1); playSfx("gem");
                if (player.xp >= player.nextXp) {
                    player.xp -= player.nextXp; player.lvl += 1;
                    player.nextXp = Math.round(player.nextXp * 1.35);
                    triggerLevelUp();
                }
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
        document.getElementById("hudLvl").innerText = `УРОВЕНЬ ${player.lvl}`;
        document.getElementById("hudHp").innerText = `HP: ${Math.ceil(player.hp)} / ${player.maxHp}`;
        document.getElementById("hudXpBar").style.width = `${Math.min(100, (player.xp / player.nextXp) * 100)}%`;
        document.getElementById("hudWave").innerText = bossSpawned ? "⚠️ МАТКА УЛЬЯ АКТИВНА!" : getCurrentSectorName();
    }

    // ОТРИСОВКА КАДРА
    const shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 9 : 0;
    const shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 9 : 0;
    const camX = player.x - W / 2 + shakeX;
    const camY = player.y - H / 2 + shakeY;

    ctx.fillStyle = "#050811";
    ctx.fillRect(0, 0, W, H);
    if (window.VoidArt) {
        const pat = ctx.createPattern(VoidArt.floorCanvas, "repeat");
        ctx.save();
        ctx.translate(-camX, -camY);
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, 1600, 1600);
        ctx.restore();
    }

    for (const s of stains) {
        ctx.fillStyle = s.col;
        ctx.beginPath(); ctx.arc(s.x - camX, s.y - camY, s.r, 0, Math.PI * 2); ctx.fill();
    }

    if (window.VoidArt) {
        for (const pad of dataPads) VoidArt.drawDataPad(ctx, pad, camX, camY, gameTime);
    }

    for (const g of gems) {
        const sx = g.x - camX, sy = g.y - camY;
        ctx.fillStyle = "#00f0ff";
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 5, sy);
        ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 5, sy);
        ctx.closePath(); ctx.fill();
    }

    if (window.VoidArt) {
        for (const d of doors) VoidArt.drawBlastDoor(ctx, d, camX, camY);
        for (const obs of obstacles) VoidArt.drawObstacle(ctx, obs, camX, camY);
    }

    for (const e of enemies) {
        if (window.VoidArt) VoidArt.drawAlien(ctx, e.x - camX, e.y - camY, e, gameTime);
    }

    ctx.fillStyle = player.weaponId === "laser" ? "#c084fc" : (player.weaponId === "shotgun" ? "#fbbf24" : "#00f0ff");
    for (const b of bullets) {
        ctx.beginPath(); ctx.arc(b.x - camX, b.y - camY, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#84cc16";
    for (const s of enemyShots) {
        ctx.beginPath(); ctx.arc(s.x - camX, s.y - camY, 6, 0, Math.PI * 2); ctx.fill();
    }

    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (gameState !== "menu" && window.VoidArt) {
        const px = player.x - camX, py = player.y - camY;
        VoidArt.drawMarine(ctx, px, py, player.angle, player.walkPhase, player.recoil, player.weaponId, player.reloadTimer / player.reloadTime);

        for (let d = 0; d < player.orbitDrones; d++) {
            const da = gameTime * 3.8 + (d * (Math.PI * 2 / player.orbitDrones));
            ctx.fillStyle = "#ffcc33";
            ctx.beginPath(); ctx.arc(px + Math.cos(da) * 62, py + Math.sin(da) * 62, 7, 0, Math.PI * 2); ctx.fill();
        }

        VoidArt.drawLighting(ctx, px, py, player.angle, W, H, player.muzzleFlash);

        // Мини-радар станции
        const mapSize = 86, mx = W - mapSize - 14, my = 68;
        ctx.fillStyle = "rgba(7, 11, 20, 0.82)";
        ctx.fillRect(mx, my, mapSize, mapSize);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, my, mapSize, mapSize);
        ctx.fillStyle = "rgba(148, 163, 184, 0.4)";
        ctx.fillRect(mx + mapSize / 2 - 1, my, 2, mapSize);
        ctx.fillRect(mx, my + mapSize / 2 - 1, mapSize, 2);
        for (const pad of dataPads) {
            if (!pad.read) {
                ctx.fillStyle = "#00f0ff";
                ctx.fillRect(mx + (pad.x / 1600) * mapSize - 2, my + (pad.y / 1600) * mapSize - 2, 4, 4);
            }
        }
        for (const e of enemies) {
            ctx.fillStyle = e.isBoss ? "#ffcc33" : "#ff3b5c";
            const sz = e.isBoss ? 5 : 2.5;
            ctx.fillRect(mx + (e.x / 1600) * mapSize - sz / 2, my + (e.y / 1600) * mapSize - sz / 2, sz, sz);
        }
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(mx + (player.x / 1600) * mapSize, my + (player.y / 1600) * mapSize, 3.2, 0, Math.PI * 2);
        ctx.fill();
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
