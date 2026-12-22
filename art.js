/* === VOID BREACH: МАРС, ФАСАД БАЗЫ, ИНТЕРЬЕР СО СЛИЗЬЮ, ЯЩИКИ, ПРИБОРЫ И СПРАЙТЫ === */
window.VoidArt = (function() {
    const SPRITES = {};
    function loadSpriteSheet(key, src, cols) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = function() {
            const w = img.naturalWidth, h = img.naturalHeight;
            const off = document.createElement("canvas");
            off.width = w; off.height = h;
            const octx = off.getContext("2d");
            octx.drawImage(img, 0, 0);

            const imgData = octx.getImageData(0, 0, w, h);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
                if (d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230) d[i + 3] = 0;
            }
            octx.putImageData(imgData, 0, 0);

            const fw = Math.floor(w / cols);
            const frames = [];
            for (let c = 0; c < cols; c++) {
                const fc = document.createElement("canvas");
                fc.width = fw; fc.height = h;
                fc.getContext("2d").drawImage(off, c * fw, 0, fw, h, 0, 0, fw, h);
                frames.push(fc);
            }
            SPRITES[key] = { ready: true, frames, fw, fh: h };
        };
        img.src = src;
    }

    loadSpriteSheet("marine", "marine.png", 3);
    loadSpriteSheet("stalker", "stalker.png", 3);
    loadSpriteSheet("spitter", "spitter.png", 3);
    loadSpriteSheet("tank", "tank.png", 3);
    loadSpriteSheet("boss", "boss.png", 3);

    // 1A. Текстура марсианской пустыни снаружи (256x256)
    const marsCanvas = document.createElement("canvas");
    marsCanvas.width = 256; marsCanvas.height = 256;
    const mctx = marsCanvas.getContext("2d");
    mctx.fillStyle = "#3b1810";
    mctx.fillRect(0, 0, 256, 256);

    // Песчаные барханы, кратеры и камни
    mctx.fillStyle = "#4a1f14";
    mctx.beginPath(); mctx.ellipse(70, 60, 48, 22, 0.2, 0, Math.PI * 2); mctx.fill();
    mctx.beginPath(); mctx.ellipse(190, 180, 55, 25, -0.15, 0, Math.PI * 2); mctx.fill();
    mctx.fillStyle = "#29100a";
    mctx.beginPath(); mctx.arc(175, 65, 22, 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = "#5c2719"; mctx.lineWidth = 2; mctx.stroke();
    mctx.beginPath(); mctx.arc(55, 195, 16, 0, Math.PI * 2); mctx.fill(); mctx.stroke();

    // Мелкая галька и трещины почвы
    mctx.fillStyle = "#1f0b07";
    [[30,40],[110,95],[210,120],[90,220],[145,150],[225,35]].forEach(([rx, ry]) => {
        mctx.beginPath(); mctx.arc(rx, ry, 3.5, 0, Math.PI * 2); mctx.fill();
    });

    // 1B. Текстура изношенного, заблёванного и поросшего слизью пола базы (256x256)
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 256; floorCanvas.height = 256;
    const fctx = floorCanvas.getContext("2d");
    fctx.fillStyle = "#0e131d";
    fctx.fillRect(0, 0, 256, 256);

    fctx.strokeStyle = "#1c2536";
    fctx.lineWidth = 3;
    fctx.strokeRect(1, 1, 126, 126); fctx.strokeRect(129, 1, 126, 126);
    fctx.strokeRect(1, 129, 126, 126); fctx.strokeRect(129, 129, 126, 126);

    // Ржавчина и копоть на плитах
    fctx.fillStyle = "rgba(45, 22, 14, 0.38)";
    fctx.fillRect(14, 18, 95, 42);
    fctx.fillStyle = "rgba(3, 6, 12, 0.65)";
    fctx.beginPath(); fctx.ellipse(190, 190, 34, 20, -0.3, 0, Math.PI * 2); fctx.fill();

    // Напольная тех-решётка
    fctx.fillStyle = "#05070c";
    fctx.fillRect(148, 20, 88, 84);
    fctx.strokeStyle = "#334155"; fctx.lineWidth = 2; fctx.strokeRect(148, 20, 88, 84);
    fctx.fillStyle = "#1e293b";
    for (let y = 26; y < 100; y += 9) fctx.fillRect(152, y, 80, 4);

    // Органика улья: высохшие жёлто-зелёные пятна слизи и био-наросты на полу
    fctx.fillStyle = "rgba(101, 163, 13, 0.22)";
    fctx.beginPath(); fctx.ellipse(68, 185, 36, 22, 0.4, 0, Math.PI * 2); fctx.fill();
    fctx.fillStyle = "rgba(163, 230, 53, 0.16)";
    fctx.beginPath(); fctx.ellipse(64, 182, 18, 10, 0.2, 0, Math.PI * 2); fctx.fill();
    fctx.strokeStyle = "#365314"; fctx.lineWidth = 2;
    fctx.beginPath(); fctx.moveTo(45, 195); fctx.quadraticCurveTo(70, 170, 95, 192); fctx.stroke();

    // Заклёпки
    fctx.fillStyle = "#334155";
    [[10,10],[118,10],[10,118],[118,118],[138,138],[246,138],[138,246],[246,246]].forEach(([bx, by]) => {
        fctx.beginPath(); fctx.arc(bx, by, 2.2, 0, Math.PI * 2); fctx.fill();
    });
    // 2. Объекты базы: внешний фасад, ящики, приборы, реакторы, наросты и капающая слизь
    function drawObstacle(ctx, obs, camX, camY, time) {
        const x = obs.x - camX, y = obs.y - camY;
        ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
        ctx.fillRect(x + 8, y + 12, obs.w, obs.h);

        if (obs.type === "barrel") {
            const cx = x + obs.w / 2, cy = y + obs.h / 2, r = obs.w / 2;
            const grad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, r);
            grad.addColorStop(0, "#ff7b7b"); grad.addColorStop(0.65, "#dc2626"); grad.addColorStop(1, "#7f1d1d");
            ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = "#ffcc33"; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
            return;
        }

        if (obs.type === "crate") {
            // Военные грузовые контейнеры и ящики снабжения
            ctx.fillStyle = "#293548";
            ctx.fillRect(x, y, obs.w, obs.h);
            ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, obs.w - 2, obs.h - 2);
            ctx.strokeStyle = "#475569";
            ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + obs.w - 4, y + obs.h - 4); ctx.stroke();
            ctx.fillStyle = "#d97706";
            ctx.fillRect(x + 6, y + obs.h / 2 - 3, obs.w - 12, 6);
            return;
        }

        if (obs.type === "console") {
            // Приборные стойки, серверные шкафы и генераторы с мигающими индикаторами
            ctx.fillStyle = "#162032";
            ctx.fillRect(x, y, obs.w, obs.h);
            ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.8;
            ctx.strokeRect(x + 1, y + 1, obs.w - 2, obs.h - 2);
            const blink = Math.sin((time || 0) * 7 + obs.x) > 0;
            ctx.fillStyle = blink ? "#22c55e" : "#064e3b";
            ctx.fillRect(x + 8, y + 8, 8, 8);
            ctx.fillStyle = !blink ? "#ef4444" : "#7f1d1d";
            ctx.fillRect(x + 20, y + 8, 8, 8);
            ctx.fillStyle = "#0284c7";
            ctx.fillRect(x + 8, y + 22, obs.w - 16, obs.h - 30);
            return;
        }

        if (obs.type === "debris") {
            // Разрушенные обломки стен и био-коконы улья
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.moveTo(x + 4, y + obs.h); ctx.lineTo(x + obs.w * 0.3, y + 4);
            ctx.lineTo(x + obs.w * 0.85, y + 8); ctx.lineTo(x + obs.w, y + obs.h - 3);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = "#4d7c0f";
            ctx.beginPath(); ctx.arc(x + obs.w * 0.55, y + obs.h * 0.65, 9, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // Бронированные стены базы (внешний фасад и внутренние переборки)
        const grad = ctx.createLinearGradient(x, y, x, y + obs.h);
        grad.addColorStop(0, obs.outer ? "#334155" : "#243042");
        grad.addColorStop(1, "#0f1622");
        ctx.fillStyle = grad; ctx.fillRect(x, y, obs.w, obs.h);
        ctx.strokeStyle = obs.type === "reactor" ? "#00f0ff" : "#475569";
        ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, obs.w - 2, obs.h - 2);

        // Внешние ребра жёсткости и прожекторы на фасаде базы
        if (obs.outer && obs.w > 120) {
            ctx.fillStyle = "#1e293b";
            for (let rx = x + 30; rx < x + obs.w - 30; rx += 70) {
                ctx.fillRect(rx, y - 4, 18, obs.h + 8);
                ctx.fillStyle = "#f97316";
                ctx.fillRect(rx + 6, y + obs.h - 6, 6, 4);
                ctx.fillStyle = "#1e293b";
            }
        } else {
            ctx.fillStyle = "#ca8a04"; ctx.fillRect(x + 3, y + obs.h - 7, obs.w - 6, 5);
            ctx.fillStyle = "#090d16";
            for (let sx = x + 6; sx < x + obs.w - 8; sx += 14) ctx.fillRect(sx, y + obs.h - 7, 6, 5);
        }

        if (obs.type === "reactor") {
            const glow = 0.22 + Math.sin((time || 0) * 4) * 0.08;
            ctx.fillStyle = `rgba(0, 240, 255, ${glow})`;
            ctx.fillRect(x + 12, y + 12, obs.w - 24, obs.h - 24);
            ctx.fillStyle = "#00f0ff";
            ctx.beginPath(); ctx.arc(x + obs.w / 2, y + obs.h / 2 - 2, 9, 0, Math.PI * 2); ctx.fill();
        }

        // Капающая кислотная слизь и био-наросты на стенах
        if (obs.hasSlime && time !== undefined) {
            const dripX = x + obs.w * 0.5;
            const dripCycle = (time * 0.85 + (obs.x % 7)) % 1;
            ctx.fillStyle = "#4d7c0f";
            ctx.beginPath(); ctx.ellipse(dripX, y + obs.h - 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
            const dropY = y + obs.h + dripCycle * 28;
            ctx.globalAlpha = 1 - dripCycle;
            ctx.fillStyle = "#a3e635";
            ctx.beginPath(); ctx.arc(dripX, dropY, 3.5 * (1 - dripCycle * 0.4), 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        }
    }

    // 3. Гермошлюзы
    function drawBlastDoor(ctx, door, camX, camY) {
        const x = door.x - camX, y = door.y - camY, openAmt = door.openProgress || 0;
        ctx.fillStyle = "#05080f"; ctx.fillRect(x - 4, y - 4, door.w + 8, door.h + 8);
        ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.strokeRect(x - 4, y - 4, door.w + 8, door.h + 8);
        ctx.fillStyle = "#293548"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;

        if (door.horiz) {
            const halfW = (door.w / 2) * (1 - openAmt * 0.92);
            ctx.fillRect(x, y, halfW, door.h); ctx.strokeRect(x, y, halfW, door.h);
            ctx.fillRect(x + door.w - halfW, y, halfW, door.h); ctx.strokeRect(x + door.w - halfW, y, halfW, door.h);
            if (halfW > 10) {
                ctx.fillStyle = "#eab308";
                ctx.fillRect(x + halfW - 6, y + 3, 4, door.h - 6);
                ctx.fillRect(x + door.w - halfW + 2, y + 3, 4, door.h - 6);
            }
        } else {
            const halfH = (door.h / 2) * (1 - openAmt * 0.92);
            ctx.fillRect(x, y, door.w, halfH); ctx.strokeRect(x, y, door.w, halfH);
            ctx.fillRect(x, y + door.h - halfH, door.w, halfH); ctx.strokeRect(x, y + door.h - halfH, door.w, halfH);
        }

        const lightCol = door.locked ? "#ff3b5c" : (openAmt > 0.5 ? "#10b981" : "#f59e0b");
        ctx.fillStyle = lightCol; ctx.shadowColor = lightCol; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(x + door.w / 2, y + door.h / 2, 5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
    }

    // 4. Дата-пады
    function drawDataPad(ctx, pad, camX, camY, time) {
        const x = pad.x - camX, y = pad.y - camY, pulse = 0.6 + Math.sin(time * 5) * 0.4;
        ctx.strokeStyle = pad.read ? "rgba(148,163,184,0.3)" : `rgba(0, 240, 255, ${pulse})`;
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 22 + Math.sin(time * 4) * 3, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#1e293b"; ctx.fillRect(x - 11, y - 14, 22, 28);
        ctx.fillStyle = pad.read ? "#475569" : "#00f0ff"; ctx.fillRect(x - 8, y - 10, 16, 18);
    }

    // 5. Десантник
    function drawMarine(ctx, px, py, angle, walkPhase, recoil, weaponId, reloadRatio, hitFlash) {
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.beginPath(); ctx.ellipse(2, 14, 28, 17, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.rotate(angle);
        ctx.strokeStyle = reloadRatio > 0 ? "rgba(255, 180, 0, 0.25)" : "rgba(255, 59, 92, 0.5)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(24, 6); ctx.lineTo(250, 6); ctx.stroke();
        ctx.restore();

        if (reloadRatio > 0) {
            ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(-24, -56, 48, 6);
            ctx.fillStyle = "#fbbf24"; ctx.fillRect(-23, -55, 46 * (1 - reloadRatio), 4);
        }

        const sp = SPRITES.marine;
        if (sp && sp.ready) {
            let frameIdx = 0;
            if (reloadRatio > 0) frameIdx = 2;
            else if (walkPhase > 0) frameIdx = Math.floor(walkPhase * 0.9) % 2;

            const stepBob = Math.abs(Math.sin(walkPhase)) * 4.5;
            const stepTilt = Math.sin(walkPhase) * 0.1;
            ctx.translate(-Math.cos(angle) * (recoil * 5), -Math.sin(angle) * (recoil * 5) - stepBob);
            ctx.rotate(angle - Math.PI / 2 + stepTilt);

            if (hitFlash > 0) ctx.filter = "brightness(2.2) sepia(1) hue-rotate(-50deg)";
            const drawH = 92, drawW = drawH * (sp.fw / sp.fh);
            ctx.drawImage(sp.frames[frameIdx], -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = "none";
            ctx.restore();
            return;
        }
        ctx.rotate(angle);
        ctx.fillStyle = "#5c6b57"; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 6. Ксеноморфы
    function drawAlien(ctx, sx, sy, e, time) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
        ctx.beginPath(); ctx.ellipse(2, 11, e.r * 1.25, e.r * 0.9, 0, 0, Math.PI * 2); ctx.fill();

        const sp = SPRITES[e.kind];
        if (sp && sp.ready) {
            const ang = e.angle || 0;
            const phase = time * (e.kind === "stalker" ? 13 : 8) + (e.x + e.y) * 0.02;
            let frameIdx = Math.floor(phase) % 2;
            if (e.attackAnim > 0 || e.leaping > 0) frameIdx = 2;

            const jumpHeight = e.leaping > 0 ? 18 : Math.abs(Math.sin(phase * Math.PI)) * (e.isBoss ? 6 : 4);
            const strideTilt = Math.sin(phase * Math.PI) * 0.12;
            const lunge = e.attackAnim > 0 ? 9 : 0;

            ctx.translate(Math.cos(ang) * lunge, Math.sin(ang) * lunge - jumpHeight);
            if (Math.cos(ang) < 0) ctx.scale(-1, 1);
            ctx.rotate(strideTilt);

            const scaleMult = e.isBoss ? 3.6 : (e.kind === "tank" ? 4.0 : 4.2);
            const drawH = e.r * scaleMult, drawW = drawH * (sp.fw / sp.fh);
            ctx.drawImage(sp.frames[frameIdx], -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();

            if (e.isBoss) {
                ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillRect(sx - 60, sy - e.r * 1.8, 120, 10);
                ctx.fillStyle = "#ff3b5c"; ctx.fillRect(sx - 60, sy - e.r * 1.8, 120 * Math.max(0, e.hp / e.maxHp), 10);
            }
            return;
        }
        ctx.rotate(e.angle || 0);
        ctx.fillStyle = "#be123c"; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 7. Освещение: марсианская пылевая буря снаружи -> плавное затемнение + фонарь внутри базы
    function drawLighting(ctx, px, py, angle, W, H, muzzleFlash, indoorAlpha) {
        ctx.save();
        if (indoorAlpha > 0.02) {
            // Конус фонаря внутри базы
            const coneGrad = ctx.createRadialGradient(px, py, 24, px, py, 410);
            coneGrad.addColorStop(0, muzzleFlash > 0 ? `rgba(255, 210, 130, ${0.3 * indoorAlpha})` : `rgba(186, 230, 253, ${0.18 * indoorAlpha})`);
            coneGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
            ctx.fillStyle = coneGrad;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 410, angle - 0.55, angle + 0.55); ctx.closePath(); ctx.fill();

            // Густое затемнение помещений базы
            const vig = ctx.createRadialGradient(px, py, Math.min(W, H) * 0.22, px, py, Math.max(W, H) * 0.72);
            vig.addColorStop(0, "rgba(3, 6, 12, 0)");
            vig.addColorStop(1, `rgba(3, 6, 12, ${0.84 * indoorAlpha})`);
            ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
        } else {
            // Лёгкая рыжая радиационная дымка снаружи в пустыне
            ctx.fillStyle = "rgba(180, 65, 30, 0.12)";
            ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
    }

    return { marsCanvas, floorCanvas, drawObstacle, drawBlastDoor, drawDataPad, drawMarine, drawAlien, drawLighting };
})();
