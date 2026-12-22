/* === VOID BREACH: ВЫСАДКА НА МАРС, ВХОД В ТЁМНУЮ БАЗУ, ПРЫЖКИ И ОТБРАСЫВАНИЕ === */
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
        } else if (type === "hit") {
            osc.type = "square";
            osc.frequency.setValueAtTime(150, t);
            osc.frequency.exponentialRampToValueAtTime(45, t + 0.15);
            gain.gain.setValueAtTime(0.12, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.16);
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
let indoorAlpha = 0; // 0 = пустыня снаружи, 1 = темнота внутри базы

const player = {
    x: 800, y: 200, r: 19, angle: Math.PI / 2, walkPhase: 0, recoil: 0, muzzleFlash: 0,
    kbX: 0, kbY: 0, hitFlash: 0,
    hp: 100, maxHp: 100, speed: 225, weaponId: "rifle",
    lvl: 1, xp: 0, nextXp: 35,
    fireRate: 0.28, fireTimer: 0,
    ammo: 50, maxAmmo: 50, reloadTimer: 0, reloadTime: 1.25,
    damage: 22, bulletsCount: 1, bulletSpeed: 640,
    pierce: 0
};

let obstacles = [];
let doors = [];
let dataPads = [];
let bullets = [];
let enemyShots = [];
let enemies = [];
let particles = [];
let dustParticles = [];
let spawnTimer = 0;
let bossSpawned = false;

const BASE_TOP_Y = 520; // Граница между марсианской пустыней (y < 520) и базой (y >= 520)

function initDust() {
    dustParticles = [];
    for (let i = 0; i < 65; i++) {
        dustParticles.push({
            x: Math.random() * 1600,
            y: Math.random() * 520,
            vx: 25 + Math.random() * 45,
            vy: 6 + Math.random() * 14,
            r: 1.5 + Math.random() * 2.5,
            alpha: 0.25 + Math.random() * 0.45
        });
    }
}

function buildStationMap() {
    obstacles = [];
    doors = [];
    dataPads = [];
    initDust();

    const T = 40;
    // Границы всей карты 1600 x 1900
    obstacles.push({ x: 0, y: 0, w: 1600, h: T, type: "wall" });
    obstacles.push({ x: 0, y: 1860, w: 1600, h: T, type: "wall" });
    obstacles.push({ x: 0, y: 0, w: T, h: 1900, type: "wall" });
    obstacles.push({ x: 1560, y: 0, w: T, h: 1900, type: "wall" });

    // Внешний бронированный фасад базы на y = 520 с центральным главным шлюзом (x = 710..890)
    obstacles.push({ x: 40, y: BASE_TOP_Y, w: 670, h: 48, type: "wall", outer: true });
    obstacles.push({ x: 890, y: BASE_TOP_Y, w: 670, h: 48, type: "wall", outer: true });
    doors.push({ x: 710, y: BASE_TOP_Y + 6, w: 180, h: 36, horiz: true, openProgress: 0, wasOpen: false, locked: false });

    // Ящики снабжения снаружи у входа в базу
    obstacles.push({ x: 610, y: 440, w: 56, h: 46, type: "crate" });
    obstacles.push({ x: 935, y: 430, w: 62, h: 52, type: "crate" });
    obstacles.push({ x: 460, y: 360, w: 54, h: 36, type: "debris" });
    obstacles.push({ x: 1080, y: 340, w: 54, h: 36, type: "debris" });

    // Внутренние переборки базы (отсек входа -> лаборатория -> реакторный зал)
    obstacles.push({ x: 40, y: 1120, w: 670, h: T, type: "wall", hasSlime: true });
    obstacles.push({ x: 890, y: 1120, w: 670, h: T, type: "wall", hasSlime: true });
    doors.push({ x: 710, y: 1124, w: 180, h: 32, horiz: true, openProgress: 0, wasOpen: false, locked: false });

    obstacles.push({ x: 780, y: 568, w: T, h: 220, type: "wall", hasSlime: true });
    obstacles.push({ x: 780, y: 920, w: T, h: 200, type: "wall" });
    doors.push({ x: 784, y: 788, w: 32, h: 132, horiz: false, openProgress: 0, wasOpen: false, locked: false });

    // Приборные стойки, серверные шкафы и реакторы внутри базы
    obstacles.push({ x: 180, y: 660, w: 90, h: 54, type: "console", hasSlime: true });
    obstacles.push({ x: 310, y: 660, w: 90, h: 54, type: "console" });
    obstacles.push({ x: 1180, y: 660, w: 110, h: 70, type: "reactor", hasSlime: true });
    obstacles.push({ x: 1330, y: 660, w: 90, h: 54, type: "console" });

    // Грузовые ящики и обломки внутри
    obstacles.push({ x: 240, y: 880, w: 64, h: 54, type: "crate" });
    obstacles.push({ x: 320, y: 910, w: 52, h: 48, type: "crate" });
    obstacles.push({ x: 1080, y: 930, w: 64, h: 54, type: "crate" });
    [[540, 740], [980, 760], [380, 1340], [1160, 1360]].forEach(([dx, dy]) => {
        obstacles.push({ x: dx, y: dy, w: 56, h: 38, type: "debris" });
    });

    // Реакторы в нижнем зале Матки улья
    obstacles.push({ x: 260, y: 1480, w: 130, h: 90, type: "reactor", hasSlime: true });
    obstacles.push({ x: 1210, y: 1480, w: 130, h: 90, type: "reactor", hasSlime: true });

    // Взрывные топливные бочки
    [[560, 460], [660, 820], [940, 840], [480, 1280], [1120, 1280], [800, 1520]].forEach(([bx, by]) => {
        obstacles.push({ x: bx, y: by, w: 34, h: 34, type: "barrel" });
    });

    dataPads.push({
        x: 240, y: 760, read: false,
        title: "ЗАПИСКА #01 // ИНЖЕНЕР ВАНС",
        text: "«Периметр пал за десять минут. Они лезут из вентиляционных шахт, всё залито кислотной слизью. Не подпускай крушителей близко!»"
    });
    dataPads.push({
        x: 800, y: 1680, read: false,
        title: "ЗАПИСКА #02 // КАПИТАН КЕЙН",
        text: "«Матка улья обосновалась в главном реакторном зале. Зачисти сектор любой ценой!»"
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
    const dx = cx - closestX, dy = cy - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = r - dist;
        return { x: cx + (dx / dist) * overlap, y: cy + (dy / dist) * overlap, hit: true };
    }
    return { x: cx, y: cy, hit: false };
}

function awardKill(e) {
    kills += 1;
    meta.credits += e.isBoss ? 250 : 8;
    player.xp += e.xp;
    if (player.xp >= player.nextXp) {
        player.xp -= player.nextXp;
        player.lvl += 1;
        player.nextXp = Math.round(player.nextXp * 1.35);
        player.damage = Math.round(player.damage * 1.12);
        player.maxHp += 15;
        player.hp = Math.min(player.maxHp, player.hp + 25);
        playSfx("lvl");
    }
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
        if (Math.hypot(e.x - cx, e.y - cy) < 185) {
            e.hp -= 170;
            if (e.hp <= 0) {
                awardKill(e);
                if (e.isBoss) { enemies.splice(j, 1); finishGame(true); return; }
                enemies.splice(j, 1);
            }
        }
    }
}

function startMission() {
    document.getElementById("mainMenu").classList.add("hidden");
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("battleHud").classList.remove("hidden");

    buildStationMap();
    // Высадка десантника в марсианской пустыне перед входом в базу
    player.x = 800; player.y = 210; player.angle = Math.PI / 2;
    indoorAlpha = 0;
    player.kbX = 0; player.kbY = 0; player.hitFlash = 0;
    player.maxHp = 100; player.hp = 100; player.speed = 225;
    player.lvl = 1; player.xp = 0; player.nextXp = 35;
    player.fireRate = 0.28; player.fireTimer = 0; player.weaponId = "rifle";
    player.ammo = 50; player.maxAmmo = 50; player.reloadTimer = 0;
    player.damage = 22; player.bulletsCount = 1; player.bulletSpeed = 640;
    player.pierce = 0;

    bullets = []; enemyShots = []; enemies = []; particles = [];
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
            x: 800, y: 1560, r: 40, hp: 1500, maxHp: 1500,
            speed: 95, dmg: 26, xp: 150, kind: "boss", isBoss: true,
            angle: 0, shootCd: 2, attackAnim: 0, leaping: 0, leapCd: 4, hitCd: 0
        });
        return;
    }
    const ang = Math.random() * Math.PI * 2;
    const dist = 370 + Math.random() * 130;
    const ex = Math.max(80, Math.min(1520, player.x + Math.cos(ang) * dist));
    const ey = Math.max(360, Math.min(1820, player.y + Math.sin(ang) * dist));

    const roll = Math.random();
    if (roll < 0.52) {
        enemies.push({ x: ex, y: ey, r: 15, hp: 28 + gameTime * 0.3, maxHp: 28, speed: 125, dmg: 12, xp: 8, kind: "stalker", isBoss: false, angle: 0, attackAnim: 0, leaping: 0, leapCd: 1.8 + Math.random() * 2, hitCd: 0 });
    } else if (roll < 0.8) {
        enemies.push({ x: ex, y: ey, r: 17, hp: 38 + gameTime * 0.4, maxHp: 38, speed: 92, dmg: 12, xp: 12, kind: "spitter", isBoss: false, angle: 0, shootCd: 2.5, attackAnim: 0, leaping: 0, hitCd: 0 });
    } else {
        enemies.push({ x: ex, y: ey, r: 24, hp: 85 + gameTime * 0.8, maxHp: 85, speed: 80, dmg: 20, xp: 18, kind: "tank", isBoss: false, angle: 0, attackAnim: 0, leaping: 0, hitCd: 0 });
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
    if (player.y < BASE_TOP_Y) return "ПЕРИМЕТР • ЗОНА ВЫСАДКИ";
    if (player.y < 1120) return "УРОВЕНЬ 1 • ОТСЕК ОБЕСПЕЧЕНИЯ";
    return "УРОВЕНЬ 1 • РЕАКТОРНОЕ ЯДРО";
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
        if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 4);

        // Плавное затемнение при входе в здание базы (y >= 520)
        const targetIndoor = player.y >= BASE_TOP_Y ? 1 : 0;
        indoorAlpha += (targetIndoor - indoorAlpha) * Math.min(1, dt * 3.5);

        // Движение частиц радиоактивной пыли в пустыне
        for (const dp of dustParticles) {
            dp.x += dp.vx * dt;
            dp.y += dp.vy * dt;
            if (dp.x > 1600) dp.x = 0;
            if (dp.y > BASE_TOP_Y) dp.y = 0;
        }

        if (player.reloadTimer > 0) {
            player.reloadTimer -= dt;
            if (player.reloadTimer <= 0) {
                player.reloadTimer = 0;
                player.ammo = player.maxAmmo;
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

        player.x += player.kbX * dt;
        player.y += player.kbY * dt;
        player.kbX *= Math.pow(0.04, dt);
        player.kbY *= Math.pow(0.04, dt);

        for (const d of doors) {
            const dcx = d.x + d.w / 2, dcy = d.y + d.h / 2;
            const near = Math.hypot(player.x - dcx, player.y - dcy) < 130;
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

        for (const obs of obstacles) {
            const res = resolveCircleRect(player.x, player.y, player.r, obs.x, obs.y, obs.w, obs.h);
            player.x = res.x; player.y = res.y;
        }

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

        let nearest = null, minD = 440;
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
            const a = player.angle;
            bullets.push({
                x: player.x + Math.cos(a) * 26, y: player.y + Math.sin(a) * 26,
                vx: Math.cos(a) * player.bulletSpeed, vy: Math.sin(a) * player.bulletSpeed,
                dmg: player.damage, pierce: player.pierce, life: 1.0, hitIds: []
            });
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnTimer = Math.max(0.35, 1.3 - gameTime * 0.008);
            spawnEnemy(false);
        }
        if (player.y > 1250 && !bossSpawned) {
            bossSpawned = true;
            spawnEnemy(true);
        }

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
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 8) {
                    e.hp -= b.dmg;
                    b.hitIds.push(e);
                    spawnParticles(b.x, b.y, "#a3e635", 5);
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

        for (const e of enemies) {
            const distToP = Math.hypot(player.x - e.x, player.y - e.y);
            e.angle = Math.atan2(player.y - e.y, player.x - e.x);
            if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
            if (e.hitCd > 0) e.hitCd = Math.max(0, e.hitCd - dt);

            if (e.kind === "stalker") {
                if (e.leaping > 0) {
                    e.leaping -= dt;
                    e.x += Math.cos(e.leapAngle) * 390 * dt;
                    e.y += Math.sin(e.leapAngle) * 390 * dt;
                } else {
                    e.leapCd -= dt;
                    if (e.leapCd <= 0 && distToP > 110 && distToP < 240) {
                        e.leaping = 0.28; e.leapCd = 3.2; e.leapAngle = e.angle;
                    } else {
                        e.x += Math.cos(e.angle) * e.speed * dt;
                        e.y += Math.sin(e.angle) * e.speed * dt;
                    }
                }
            } else {
                e.x += Math.cos(e.angle) * e.speed * dt;
                e.y += Math.sin(e.angle) * e.speed * dt;
            }

            for (const obs of obstacles) {
                const res = resolveCircleRect(e.x, e.y, e.r, obs.x, obs.y, obs.w, obs.h);
                e.x = res.x; e.y = res.y;
            }

            if (e.kind === "spitter" || e.isBoss) {
                e.shootCd -= dt;
                if (e.shootCd <= 0 && distToP < 380) {
                    e.shootCd = e.isBoss ? 1.8 : 3.2;
                    e.attackAnim = 0.35;
                    enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(e.angle) * 260, vy: Math.sin(e.angle) * 260, life: 1.6 });
                }
            }

            if (distToP < player.r + e.r + 8 && e.hitCd <= 0) {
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

        const mins = String(Math.floor(gameTime / 60)).padStart(2, "0");
        const secs = String(Math.floor(gameTime % 60)).padStart(2, "0");
        document.getElementById("hudTimer").innerText = `${mins}:${secs}`;
        document.getElementById("hudKills").innerText = `💀 ${kills}`;
        document.getElementById("hudLvl").innerText = `УРОВЕНЬ ${player.lvl}`;
        document.getElementById("hudHp").innerText = `HP: ${Math.ceil(player.hp)} / ${player.maxHp}`;
        document.getElementById("hudXpBar").style.width = `${Math.min(100, (player.xp / player.nextXp) * 100)}%`;
        document.getElementById("hudWave").innerText = bossSpawned ? "⚠️ МАТКА УЛЬЯ АКТИВНА!" : getCurrentSectorName();
    }

    const shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 11 : 0;
    const shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 11 : 0;
    const camX = player.x - W / 2 + shakeX;
    const camY = player.y - H / 2 + shakeY;

    ctx.fillStyle = "#1c0b07";
    ctx.fillRect(0, 0, W, H);
    if (window.VoidArt) {
        // 1) Марсианская пустыня снаружи (y = 0..520)
        const marsPat = ctx.createPattern(VoidArt.marsCanvas, "repeat");
        ctx.save();
        ctx.translate(-camX, -camY);
        ctx.fillStyle = marsPat;
        ctx.fillRect(0, 0, 1600, BASE_TOP_Y);

        // 2) Пол заброшенной базы внутри (y = 520..1900)
        const basePat = ctx.createPattern(VoidArt.floorCanvas, "repeat");
        ctx.fillStyle = basePat;
        ctx.fillRect(0, BASE_TOP_Y, 1600, 1900 - BASE_TOP_Y);
        ctx.restore();
    }

    if (window.VoidArt) {
        for (const pad of dataPads) VoidArt.drawDataPad(ctx, pad, camX, camY, gameTime);
        for (const d of doors) VoidArt.drawBlastDoor(ctx, d, camX, camY);
        for (const obs of obstacles) VoidArt.drawObstacle(ctx, obs, camX, camY, gameTime);
    }

    for (const e of enemies) {
        if (window.VoidArt) VoidArt.drawAlien(ctx, e.x - camX, e.y - camY, e, gameTime);
    }

    ctx.fillStyle = "#fbbf24";
    for (const b of bullets) {
        ctx.beginPath(); ctx.arc(b.x - camX, b.y - camY, 4.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#84cc16";
    for (const s of enemyShots) {
        ctx.beginPath(); ctx.arc(s.x - camX, s.y - camY, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Частицы радиоактивной пыли в пустыне
    for (const dp of dustParticles) {
        ctx.globalAlpha = dp.alpha;
        ctx.fillStyle = "#f97316";
        ctx.beginPath(); ctx.arc(dp.x - camX, dp.y - camY, dp.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (gameState !== "menu" && window.VoidArt) {
        const px = player.x - camX, py = player.y - camY;
        VoidArt.drawMarine(ctx, px, py, player.angle, player.walkPhase, player.recoil, player.weaponId, player.reloadTimer / player.reloadTime, player.hitFlash);
        VoidArt.drawLighting(ctx, px, py, player.angle, W, H, player.muzzleFlash, indoorAlpha);

        const mapSize = 86, mx = W - mapSize - 14, my = 68;
        ctx.fillStyle = "rgba(7, 11, 20, 0.82)";
        ctx.fillRect(mx, my, mapSize, mapSize);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, my, mapSize, mapSize);
        ctx.fillStyle = "rgba(249, 115, 22, 0.45)";
        ctx.fillRect(mx, my + (BASE_TOP_Y / 1900) * mapSize, mapSize, 2);
        for (const e of enemies) {
            ctx.fillStyle = e.isBoss ? "#ffcc33" : "#ff3b5c";
            const sz = e.isBoss ? 5 : 2.5;
            ctx.fillRect(mx + (e.x / 1600) * mapSize - sz / 2, my + (e.y / 1900) * mapSize - sz / 2, sz, sz);
        }
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(mx + (player.x / 1600) * mapSize, my + (player.y / 1900) * mapSize, 3.2, 0, Math.PI * 2);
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
