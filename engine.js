/* === VOID BREACH: БОЕВОЙ ДВИЖОК (ЗАБРОШЕННАЯ КОСМИЧЕСКАЯ БАЗА) === */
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
            osc.frequency.setValueAtTime(620, t);
            osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
            gain.gain.setValueAtTime(0.06, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.08);
        } else if (type === "hit") {
            osc.type = "triangle";
            osc.frequency.setValueAtTime(160, t);
            osc.frequency.exponentialRampToValueAtTime(55, t + 0.07);
            gain.gain.setValueAtTime(0.08, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.07);
        } else if (type === "gem") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(880, t);
            osc.frequency.setValueAtTime(1320, t + 0.05);
            gain.gain.setValueAtTime(0.06, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.12);
        } else if (type === "lvl") {
            osc.type = "triangle";
            osc.frequency.setValueAtTime(440, t);
            osc.frequency.setValueAtTime(660, t + 0.1);
            osc.frequency.setValueAtTime(880, t + 0.2);
            gain.gain.setValueAtTime(0.12, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.35);
        }
    } catch (e) {}
}

let meta = JSON.parse(localStorage.getItem("void_breach_meta") || "null") || {
    credits: 0,
    gems: 50,
    sector: 1
};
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
    x: 0, y: 0, r: 16, angle: 0,
    hp: 100, maxHp: 100, speed: 210,
    lvl: 1, xp: 0, nextXp: 25,
    fireRate: 0.32, fireTimer: 0,
    damage: 18, bulletsCount: 1, bulletSpeed: 560,
    pierce: 0, magnet: 95, regen: 0, orbitDrones: 0
};

let bullets = [];
let enemies = [];
let gems = [];
let particles = [];
let spawnTimer = 0;
let bossSpawned = false;

const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };

canvas.addEventListener("pointerdown", (e) => {
    if (gameState !== "play") return;
    if (!joy.active) {
        joy.active = true;
        joy.id = e.pointerId;
        joy.sx = e.clientX;
        joy.sy = e.clientY;
        joy.dx = 0;
        joy.dy = 0;
    }
});

canvas.addEventListener("pointermove", (e) => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const vx = e.clientX - joy.sx;
    const vy = e.clientY - joy.sy;
    const dist = Math.hypot(vx, vy);
    const maxR = 55;
    if (dist > 0) {
        const clamped = Math.min(dist, maxR);
        joy.dx = (vx / dist) * (clamped / maxR);
        joy.dy = (vy / dist) * (clamped / maxR);
    }
});

function endJoy(e) {
    if (joy.active && e.pointerId === joy.id) {
        joy.active = false;
        joy.dx = 0;
        joy.dy = 0;
    }
}
canvas.addEventListener("pointerup", endJoy);
canvas.addEventListener("pointercancel", endJoy);

const SKILL_POOL = [
    { id: "multishot", ico: "🔫", name: "Сдвоенный ствол", desc: "+1 плазменный снаряд за залп", apply: () => { player.bulletsCount += 1; } },
    { id: "firerate", ico: "⚡", name: "Охлаждение плазмы", desc: "+22% к скорости стрельбы", apply: () => { player.fireRate *= 0.78; } },
    { id: "damage", ico: "🔥", name: "Перегрузка ядра", desc: "+30% к урону оружия", apply: () => { player.damage = Math.round(player.damage * 1.3); } },
    { id: "pierce", ico: "💠", name: "Бронебойный луч", desc: "Пули пробивают +1 врага насквозь", apply: () => { player.pierce += 1; } },
    { id: "drone", ico: "🛸", name: "Боевой дрон", desc: "Орбитальный дрон режет врагов вокруг", apply: () => { player.orbitDrones += 1; } },
    { id: "hp", ico: "🛡️", name: "Нано-броня", desc: "+35 макс. HP и полное лечение", apply: () => { player.maxHp += 35; player.hp = player.maxHp; } },
    { id: "speed", ico: "🥾", name: "Реактивные сопла", desc: "+18% скорости бега и магнит", apply: () => { player.speed *= 1.18; player.magnet += 45; } }
];

function startMission() {
    document.getElementById("mainMenu").classList.add("hidden");
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("battleHud").classList.remove("hidden");

    player.x = 0; player.y = 0;
    player.maxHp = 100; player.hp = 100; player.speed = 210;
    player.lvl = 1; player.xp = 0; player.nextXp = 25;
    player.fireRate = 0.32; player.fireTimer = 0;
    player.damage = 18; player.bulletsCount = 1;
    player.pierce = 0; player.magnet = 95; player.orbitDrones = 0;

    bullets = []; enemies = []; gems = []; particles = [];
    gameTime = 0; kills = 0; spawnTimer = 0; bossSpawned = false;
    gameState = "play";
}

function returnToMenu() {
    document.getElementById("endModal").classList.add("hidden");
    document.getElementById("battleHud").classList.add("hidden");
    document.getElementById("mainMenu").classList.remove("hidden");
    gameState = "menu";
}

function triggerLevelUp() {
    gameState = "paused";
    playSfx("lvl");
    const box = document.getElementById("skillChoices");
    const shuffled = [...SKILL_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    box.innerHTML = shuffled.map((s) => `
        <div class="skill-card" onclick="pickSkill('${s.id}')">
            <div class="skill-ico">${s.ico}</div>
            <div class="skill-info">
                <h4>${s.name}</h4>
                <p>${s.desc}</p>
            </div>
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
        const spd = 40 + Math.random() * 140;
        particles.push({
            x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            life: 0.28 + Math.random() * 0.25, maxLife: 0.5, color, r: 2 + Math.random() * 3
        });
    }
}

function spawnEnemy(isBoss) {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.max(W, H) * 0.65 + 40;
    const ex = player.x + Math.cos(ang) * dist;
    const ey = player.y + Math.sin(ang) * dist;

    if (isBoss) {
        enemies.push({
            x: ex, y: ey, r: 34, hp: 950, maxHp: 950,
            speed: 85, dmg: 22, xp: 120, color: "#ff3b5c", isBoss: true
        });
        return;
    }

    const roll = Math.random();
    if (roll < 0.65) {
        enemies.push({
            x: ex, y: ey, r: 13, hp: 24 + gameTime * 0.35, maxHp: 24 + gameTime * 0.35,
            speed: 115 + Math.random() * 25, dmg: 10, xp: 6, color: "#10b981", isBoss: false
        });
    } else {
        enemies.push({
            x: ex, y: ey, r: 20, hp: 65 + gameTime * 0.8, maxHp: 65 + gameTime * 0.8,
            speed: 75, dmg: 16, xp: 15, color: "#a855f7", isBoss: false
        });
    }
}

function finishGame(victory) {
    gameState = "over";
    const reward = kills * 4 + (victory ? 250 : 0);
    meta.credits += reward;
    saveMeta();

    document.getElementById("endIcon").innerText = victory ? "🏆" : "💀";
    document.getElementById("endTitle").innerText = victory ? "СЕКТОР ЗАЧИЩЕН!" : "СИГНАЛ ПОТЕРЯН";
    document.getElementById("endTitle").style.color = victory ? "#ffcc33" : "#ff3b5c";
    document.getElementById("endStats").innerText = `Уничтожено врагов: ${kills} • Уровень: ${player.lvl}`;
    document.getElementById("endReward").innerText = `+${reward.toLocaleString("ru-RU")} 🔩 кредитов`;
    document.getElementById("endModal").classList.remove("hidden");
}

function drawSpaceStationFloor(camX, camY) {
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, W, H);

    const tile = 96;
    const startX = Math.floor(camX / tile) * tile;
    const startY = Math.floor(camY / tile) * tile;

    for (let x = startX; x < camX + W + tile; x += tile) {
        for (let y = startY; y < camY + H + tile; y += tile) {
            const sx = x - camX;
            const sy = y - camY;

            ctx.strokeStyle = "rgba(0, 240, 255, 0.07)";
            ctx.lineWidth = 1;
            ctx.strokeRect(sx + 1, sy + 1, tile - 2, tile - 2);

            const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233));
            if (hash > 0.82) {
                ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
                ctx.fillRect(sx + 18, sy + 18, tile - 36, tile - 36);
                ctx.strokeStyle = "rgba(255, 59, 92, 0.14)";
                ctx.strokeRect(sx + 18, sy + 18, tile - 36, tile - 36);
            }
        }
    }
}

let lastFrame = performance.now();
function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (gameState === "play") {
        gameTime += dt;
        if (shakeTime > 0) shakeTime -= dt;

        player.x += joy.dx * player.speed * dt;
        player.y += joy.dy * player.speed * dt;

        let nearest = null;
        let minD = 420;
        for (const e of enemies) {
            const d = Math.hypot(e.x - player.x, e.y - player.y);
            if (d < minD) { minD = d; nearest = e; }
        }
        if (nearest) {
            player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
        } else if (joy.active && (joy.dx !== 0 || joy.dy !== 0)) {
            player.angle = Math.atan2(joy.dy, joy.dx);
        }

        player.fireTimer -= dt;
        if (player.fireTimer <= 0 && nearest) {
            player.fireTimer = player.fireRate;
            playSfx("shoot");
            const spread = 0.14;
            const startAng = player.angle - ((player.bulletsCount - 1) * spread) / 2;
            for (let i = 0; i < player.bulletsCount; i++) {
                const a = startAng + i * spread;
                bullets.push({
                    x: player.x + Math.cos(a) * 18,
                    y: player.y + Math.sin(a) * 18,
                    vx: Math.cos(a) * player.bulletSpeed,
                    vy: Math.sin(a) * player.bulletSpeed,
                    dmg: player.damage, pierce: player.pierce, life: 1.1, hitIds: []
                });
            }
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnTimer = Math.max(0.22, 1.05 - gameTime * 0.008);
            spawnEnemy(false);
        }
        if (gameTime >= 90 && !bossSpawned) {
            bossSpawned = true;
            spawnEnemy(true);
        }

        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (b.life <= 0) { bullets.splice(i, 1); continue; }

            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.hitIds.includes(e)) continue;
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 5) {
                    e.hp -= b.dmg;
                    b.hitIds.push(e);
                    spawnParticles(b.x, b.y, "#00f0ff", 4);
                    playSfx("hit");
                    if (e.hp <= 0) {
                        kills += 1;
                        gems.push({ x: e.x, y: e.y, xp: e.xp });
                        spawnParticles(e.x, e.y, e.color, e.isBoss ? 25 : 9);
                        if (e.isBoss) {
                            enemies.splice(j, 1);
                            finishGame(true);
                            return;
                        }
                        enemies.splice(j, 1);
                    }
                    if (b.pierce > 0) b.pierce -= 1;
                    else { bullets.splice(i, 1); break; }
                }
            }
        }

        if (player.orbitDrones > 0) {
            for (let d = 0; d < player.orbitDrones; d++) {
                const da = gameTime * 3.5 + (d * (Math.PI * 2 / player.orbitDrones));
                const dx = player.x + Math.cos(da) * 58;
                const dy = player.y + Math.sin(da) * 58;
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const e = enemies[j];
                    if (Math.hypot(dx - e.x, dy - e.y) < e.r + 10) {
                        e.hp -= 45 * dt;
                        if (e.hp <= 0) {
                            kills += 1;
                            gems.push({ x: e.x, y: e.y, xp: e.xp });
                            spawnParticles(e.x, e.y, e.color, 8);
                            enemies.splice(j, 1);
                        }
                    }
                }
            }
        }

        for (const e of enemies) {
            const ang = Math.atan2(player.y - e.y, player.x - e.x);
            e.x += Math.cos(ang) * e.speed * dt;
            e.y += Math.sin(ang) * e.speed * dt;

            if (Math.hypot(player.x - e.x, player.y - e.y) < player.r + e.r) {
                player.hp -= e.dmg * dt;
                shakeTime = 0.08;
                if (player.hp <= 0) {
                    player.hp = 0;
                    finishGame(false);
                    return;
                }
            }
        }

        for (let i = gems.length - 1; i >= 0; i--) {
            const g = gems[i];
            const dist = Math.hypot(player.x - g.x, player.y - g.y);
            if (dist < player.magnet) {
                const a = Math.atan2(player.y - g.y, player.x - g.x);
                g.x += Math.cos(a) * 340 * dt;
                g.y += Math.sin(a) * 340 * dt;
            }
            if (dist < player.r + 10) {
                player.xp += g.xp;
                gems.splice(i, 1);
                playSfx("gem");
                if (player.xp >= player.nextXp) {
                    player.xp -= player.nextXp;
                    player.lvl += 1;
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

        const mins = String(Math.floor(gameTime / 60)).padStart(2, "0");
        const secs = String(Math.floor(gameTime % 60)).padStart(2, "0");
        document.getElementById("hudTimer").innerText = `${mins}:${secs}`;
        document.getElementById("hudKills").innerText = `💀 ${kills}`;
        document.getElementById("hudLvl").innerText = `УРОВЕНЬ ${player.lvl}`;
        document.getElementById("hudHp").innerText = `HP: ${Math.ceil(player.hp)} / ${player.maxHp}`;
        document.getElementById("hudXpBar").style.width = `${Math.min(100, (player.xp / player.nextXp) * 100)}%`;
        document.getElementById("hudWave").innerText = bossSpawned ? "⚠️ БОСС СЕКТОРА!" : `СЕКТОР 01 • ВОЛНА ${Math.floor(gameTime / 20) + 1}`;
    }

    const shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 8 : 0;
    const shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 8 : 0;
    const camX = player.x - W / 2 + shakeX;
    const camY = player.y - H / 2 + shakeY;

    drawSpaceStationFloor(camX, camY);

    for (const g of gems) {
        const sx = g.x - camX, sy = g.y - camY;
        ctx.fillStyle = "#00f0ff";
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 5, sy);
        ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 5, sy);
        ctx.closePath(); ctx.fill();
    }

    for (const e of enemies) {
        const sx = e.x - camX, sy = e.y - camY;
        ctx.fillStyle = e.color;
        ctx.beginPath(); ctx.arc(sx, sy, e.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = e.isBoss ? 3 : 1.5; ctx.stroke();

        if (e.isBoss) {
            ctx.fillStyle = "rgba(0,0,0,0.6)";
            ctx.fillRect(sx - 40, sy - e.r - 14, 80, 7);
            ctx.fillStyle = "#ff3b5c";
            ctx.fillRect(sx - 40, sy - e.r - 14, 80 * (e.hp / e.maxHp), 7);
        }
    }

    ctx.fillStyle = "#00f0ff";
    for (const b of bullets) {
        ctx.beginPath();
        ctx.arc(b.x - camX, b.y - camY, 4.5, 0, Math.PI * 2);
        ctx.fill();
    }

    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (gameState !== "menu") {
        const px = player.x - camX, py = player.y - camY;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(player.angle);
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(0, 0, player.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(4, -7, 8, 14);
        ctx.fillStyle = "#00f0ff";
        ctx.fillRect(10, 3, 14, 5);
        ctx.restore();

        for (let d = 0; d < player.orbitDrones; d++) {
            const da = gameTime * 3.5 + (d * (Math.PI * 2 / player.orbitDrones));
            const dx = px + Math.cos(da) * 58;
            const dy = py + Math.sin(da) * 58;
            ctx.fillStyle = "#ffcc33";
            ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill();
        }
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
