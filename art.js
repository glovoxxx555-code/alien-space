/* === VOID BREACH: HD-ГРАФИКА БАЗЫ, АВТО-ВЫРЕЗАНИЕ ФОНА И АНИМИРОВАННЫЕ PNG-СПРАЙТЫ === */
window.VoidArt = (function() {
    // 0. Загрузчик спрайт-листов с авто-удалением белого фона и нарезкой на кадры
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

            // Удаляем белый/почти белый фон
            const imgData = octx.getImageData(0, 0, w, h);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
                if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) {
                    d[i + 3] = 0;
                }
            }
            octx.putImageData(imgData, 0, 0);

            // Нарезаем на отдельные кадры по горизонтали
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

    // Подключаем ваши спрайты из корня репозитория
    loadSpriteSheet("marine", "marine.png", 3);
    loadSpriteSheet("stalker", "stalker.png", 3);

    // 1. Текстура бронированного пола станции (256x256)
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 256;
    floorCanvas.height = 256;
    const fctx = floorCanvas.getContext("2d");

    fctx.fillStyle = "#0a0f1a";
    fctx.fillRect(0, 0, 256, 256);

    fctx.strokeStyle = "#172236";
    fctx.lineWidth = 3;
    fctx.strokeRect(2, 2, 124, 124);
    fctx.strokeRect(130, 2, 124, 124);
    fctx.strokeRect(2, 130, 124, 124);
    fctx.strokeRect(130, 130, 124, 124);

    fctx.strokeStyle = "rgba(0, 240, 255, 0.05)";
    fctx.lineWidth = 1;
    fctx.strokeRect(8, 8, 112, 112);
    fctx.strokeRect(136, 136, 112, 112);

    fctx.fillStyle = "#050810";
    fctx.fillRect(148, 22, 88, 84);
    fctx.fillStyle = "#1e293b";
    for (let y = 28; y < 102; y += 10) fctx.fillRect(154, y, 76, 4);

    fctx.fillStyle = "#334155";
    [[10,10],[118,10],[10,118],[118,118],[138,138],[246,138],[138,246],[246,246]].forEach(([bx, by]) => {
        fctx.beginPath(); fctx.arc(bx, by, 2.3, 0, Math.PI * 2); fctx.fill();
    });

    // 2. Стены отсеков, реакторы и взрывные бочки
    function drawObstacle(ctx, obs, camX, camY) {
        const x = obs.x - camX;
        const y = obs.y - camY;

        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(x + 8, y + 10, obs.w, obs.h);

        if (obs.type === "barrel") {
            const cx = x + obs.w / 2, cy = y + obs.h / 2, r = obs.w / 2;
            const grad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, r);
            grad.addColorStop(0, "#ff7b7b");
            grad.addColorStop(0.65, "#dc2626");
            grad.addColorStop(1, "#7f1d1d");
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = "#ffcc33";
            ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
            return;
        }

        const grad = ctx.createLinearGradient(x, y, x, y + obs.h);
        grad.addColorStop(0, "#243147");
        grad.addColorStop(1, "#0f172a");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, obs.w, obs.h);

        ctx.strokeStyle = obs.type === "reactor" ? "#00f0ff" : "#475569";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, obs.w - 2, obs.h - 2);

        ctx.fillStyle = "#eab308";
        ctx.fillRect(x + 3, y + obs.h - 6, obs.w - 6, 4);
        ctx.fillStyle = "#090d16";
        for (let sx = x + 6; sx < x + obs.w - 8; sx += 14) {
            ctx.fillRect(sx, y + obs.h - 6, 6, 4);
        }

        if (obs.type === "reactor") {
            ctx.fillStyle = "rgba(0, 240, 255, 0.22)";
            ctx.fillRect(x + 10, y + 10, obs.w - 20, obs.h - 22);
            ctx.fillStyle = "#00f0ff";
            ctx.beginPath(); ctx.arc(x + obs.w / 2, y + obs.h / 2 - 2, 6, 0, Math.PI * 2); ctx.fill();
        }
    }

    // 3. Раздвижные футуристические шлюзы-двери
    function drawBlastDoor(ctx, door, camX, camY) {
        const x = door.x - camX;
        const y = door.y - camY;
        const openAmt = door.openProgress || 0;

        ctx.fillStyle = "#070b12";
        ctx.fillRect(x, y, door.w, door.h);
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, door.w, door.h);

        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.5;

        if (door.horiz) {
            const halfW = (door.w / 2) * (1 - openAmt * 0.88);
            ctx.fillRect(x, y + 2, halfW, door.h - 4);
            ctx.strokeRect(x, y + 2, halfW, door.h - 4);
            ctx.fillRect(x + door.w - halfW, y + 2, halfW, door.h - 4);
            ctx.strokeRect(x + door.w - halfW, y + 2, halfW, door.h - 4);

            if (halfW > 12) {
                ctx.fillStyle = "#eab308";
                ctx.fillRect(x + halfW - 6, y + 4, 4, door.h - 8);
                ctx.fillRect(x + door.w - halfW + 2, y + 4, 4, door.h - 8);
            }
        } else {
            const halfH = (door.h / 2) * (1 - openAmt * 0.88);
            ctx.fillRect(x + 2, y, door.w - 4, halfH);
            ctx.strokeRect(x + 2, y, door.w - 4, halfH);
            ctx.fillRect(x + 2, y + door.h - halfH, door.w - 4, halfH);
            ctx.strokeRect(x + 2, y + door.h - halfH, door.w - 4, halfH);
        }

        const lightCol = door.locked ? "#ff3b5c" : (openAmt > 0.5 ? "#10b981" : "#00f0ff");
        ctx.fillStyle = lightCol;
        ctx.shadowColor = lightCol;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x + door.w / 2, y + door.h / 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // 4. Терминалы и дата-пады
    function drawDataPad(ctx, pad, camX, camY, time) {
        const x = pad.x - camX;
        const y = pad.y - camY;
        const pulse = 0.6 + Math.sin(time * 5) * 0.4;

        ctx.strokeStyle = pad.read ? "rgba(148,163,184,0.3)" : `rgba(0, 240, 255, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 22 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x - 11, y - 14, 22, 28);
        ctx.fillStyle = pad.read ? "#475569" : "#00f0ff";
        ctx.fillRect(x - 8, y - 10, 16, 18);
    }

    // 5. Десантник в экзоскелете (PNG-анимация + резервный вектор)
    function drawMarine(ctx, px, py, angle, walkPhase, recoil, weaponId) {
        ctx.save();
        ctx.translate(px, py);

        // Тень на полу
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.beginPath(); ctx.ellipse(2, 10, 24, 16, 0, 0, Math.PI * 2); ctx.fill();

        // Красный тактический ЛЦУ
        ctx.save();
        ctx.rotate(angle);
        ctx.strokeStyle = "rgba(255, 59, 92, 0.42)";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(240, 6); ctx.stroke();
        ctx.restore();

        const sp = SPRITES.marine;
        if (sp && sp.ready) {
            // Покадровая анимация шага (кадры 0 и 1 при ходьбе)
            const frameIdx = Math.abs(Math.sin(walkPhase)) > 0.15
                ? (Math.floor(walkPhase * 1.4) % 2 + 2) % 2
                : 0;
            const frame = sp.frames[frameIdx];

            // Зеркалируем по горизонтали при повороте влево, чтобы ракурс сверху-спереди оставался естественным
            const facingLeft = Math.cos(angle) < 0;
            const kickX = -Math.cos(angle) * (recoil * 4);
            const kickY = -Math.sin(angle) * (recoil * 4);

            ctx.translate(kickX, kickY);
            if (facingLeft) ctx.scale(-1, 1);

            const drawH = 74;
            const drawW = drawH * (sp.fw / sp.fh);
            ctx.drawImage(frame, -drawW / 2, -drawH / 2 - 4, drawW, drawH);
            ctx.restore();
            return;
        }

        // Резервная отрисовка, если marine.png ещё не загружен
        ctx.rotate(angle);
        const step = Math.sin(walkPhase) * 7;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-7 + step, -15, 12, 7);
        ctx.fillRect(-7 - step, 8, 12, 7);

        ctx.fillStyle = "#3f4d3c";
        ctx.strokeStyle = "#1a2218";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-20, -13, 12, 26, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-2, -17, 11, 7, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-2, 17, 11, 7, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const gunX = 4 - recoil * 6;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(gunX, 3, 30, 9);
        ctx.fillStyle = "#5c6b57";
        ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.ellipse(7, 0, 6, 9.5, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();

        ctx.restore();
    }

    // 6. Ксеноморфы (PNG-анимация подползания/прыжка для сталкеров + остальные породы)
    function drawAlien(ctx, sx, sy, e, time) {
        ctx.save();
        ctx.translate(sx, sy);

        ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
        ctx.beginPath(); ctx.ellipse(2, 8, e.r * 1.15, e.r * 0.85, 0, 0, Math.PI * 2); ctx.fill();

        const sp = SPRITES.stalker;
        if (e.kind === "stalker" && sp && sp.ready) {
            // 3 кадра: 0 = подкрадывание на четвереньках, 1 = рывок, 2 = прыжок с когтями
            const animSpeed = 9;
            const cycle = Math.floor(time * animSpeed + (e.x + e.y) * 0.03) % 3;
            const frame = sp.frames[cycle];

            const facingLeft = Math.cos(e.angle || 0) < 0;
            if (facingLeft) ctx.scale(-1, 1);

            // Лёгкий подскок на 3-м кадре (прыжок)
            const jumpOffset = cycle === 2 ? -5 : 0;
            const drawH = e.r * 3.4;
            const drawW = drawH * (sp.fw / sp.fh);
            ctx.drawImage(frame, -drawW / 2, -drawH / 2 + jumpOffset, drawW, drawH);
            ctx.restore();
            return;
        }

        ctx.rotate(e.angle || 0);

        if (e.kind === "stalker") {
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 2.4;
            for (let side of [-1, 1]) {
                for (let i = -1; i <= 1; i++) {
                    const w = Math.sin(time * 18 + i * 2) * 6;
                    ctx.beginPath();
                    ctx.moveTo(i * 5, side * 7);
                    ctx.lineTo(i * 7 + w, side * (e.r * 1.45));
                    ctx.stroke();
                }
            }
            ctx.fillStyle = "#065f46";
            ctx.beginPath(); ctx.ellipse(0, 0, e.r * 1.3, e.r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#6ee7b7"; ctx.lineWidth = 1.5; ctx.stroke();
        } else if (e.kind === "spitter") {
            const pulse = 1 + Math.sin(time * 8) * 0.12;
            ctx.fillStyle = "#84cc16";
            ctx.beginPath(); ctx.arc(-4, 0, e.r * 0.85 * pulse, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#365314";
            ctx.beginPath(); ctx.ellipse(4, 0, e.r * 0.95, e.r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#bef264"; ctx.lineWidth = 1.5; ctx.stroke();
        } else if (e.kind === "tank") {
            ctx.fillStyle = "#581c87";
            ctx.beginPath(); ctx.ellipse(0, 0, e.r * 1.15, e.r * 0.95, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#d8b4fe"; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.fillStyle = "#3b0764";
            ctx.fillRect(-e.r * 0.5, -e.r * 0.6, e.r * 0.9, e.r * 1.2);
            ctx.strokeStyle = "#f0abfc";
            ctx.beginPath();
            ctx.moveTo(e.r * 0.8, -6); ctx.lineTo(e.r * 1.45, -11);
            ctx.moveTo(e.r * 0.8, 6); ctx.lineTo(e.r * 1.45, 11);
            ctx.stroke();
        } else {
            ctx.strokeStyle = "#fda4af";
            ctx.lineWidth = 4;
            for (let side of [-1, 1]) {
                for (let i = -2; i <= 2; i++) {
                    const w = Math.sin(time * 10 + i) * 7;
                    ctx.beginPath();
                    ctx.moveTo(i * 8, side * 16);
                    ctx.lineTo(i * 11 + w, side * (e.r * 1.4));
                    ctx.stroke();
                }
            }
            const bGrad = ctx.createRadialGradient(5, -5, 4, 0, 0, e.r);
            bGrad.addColorStop(0, "#fb7185");
            bGrad.addColorStop(0.6, "#be123c");
            bGrad.addColorStop(1, "#4c0519");
            ctx.fillStyle = bGrad;
            ctx.beginPath(); ctx.ellipse(0, 0, e.r * 1.2, e.r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#ffe4e6"; ctx.lineWidth = 3; ctx.stroke();
        }

        ctx.fillStyle = e.isBoss ? "#ffcc33" : "#ff3b5c";
        ctx.beginPath();
        ctx.arc(e.r * 0.65, -e.r * 0.28, e.isBoss ? 5 : 2.6, 0, Math.PI * 2);
        ctx.arc(e.r * 0.65, e.r * 0.28, e.isBoss ? 5 : 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        if (e.isBoss) {
            ctx.fillStyle = "rgba(0,0,0,0.8)";
            ctx.fillRect(sx - 50, sy - e.r - 20, 100, 9);
            ctx.fillStyle = "#ff3b5c";
            ctx.fillRect(sx - 50, sy - e.r - 20, 100 * Math.max(0, e.hp / e.maxHp), 9);
        }
    }

    // 7. Конус фонаря + полумрак заброшенного отсека
    function drawLighting(ctx, px, py, angle, W, H, muzzleFlash) {
        ctx.save();
        const coneGrad = ctx.createRadialGradient(px, py, 24, px, py, 370);
        coneGrad.addColorStop(0, muzzleFlash > 0 ? "rgba(255, 200, 120, 0.25)" : "rgba(186, 230, 253, 0.14)");
        coneGrad.addColorStop(1, "rgba(0, 240, 255, 0)");

        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, 370, angle - 0.55, angle + 0.55);
        ctx.closePath();
        ctx.fill();

        const vig = ctx.createRadialGradient(px, py, Math.min(W, H) * 0.3, px, py, Math.max(W, H) * 0.8);
        vig.addColorStop(0, "rgba(4, 7, 15, 0)");
        vig.addColorStop(1, "rgba(4, 7, 15, 0.65)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
    }

    return { floorCanvas, drawObstacle, drawBlastDoor, drawDataPad, drawMarine, drawAlien, drawLighting };
})();
