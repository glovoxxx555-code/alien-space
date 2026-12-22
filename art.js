/* === VOID BREACH: АВТО-СЕГМЕНТАТОР СПРАЙТОВ, ДЖУНГЛИ, ФАУНА И 4 ОБЛИКА ДЕСАНТНИКА === */
window.VoidArt = (function() {
    const TEX = {};
    const FLORA_ITEMS = []; // Вырезанные объекты из pandora_flora.png
    const BASE_ITEMS = [];  // Вырезанные объекты из base_props.png
    const WEAPON_SKINS = {}; // 4 облика десантника из marine_weapons.png
    const MONSTER_SPRITES = {};

    // 1. Загрузка бесшовных текстур пола
    function loadTile(key, src) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => { TEX[key] = img; };
        img.src = src;
    }
    loadTile("pandora", "pandora_ground.png");
    loadTile("base", "base_floor.png");
    loadTile("hive", "hive_floor.png");

    // Резервный процедурный пол, пока грузятся PNG
    const fallbackFloor = document.createElement("canvas");
    fallbackFloor.width = 128; fallbackFloor.height = 128;
    const ffctx = fallbackFloor.getContext("2d");
    ffctx.fillStyle = "#111815"; ffctx.fillRect(0, 0, 128, 128);
    ffctx.strokeStyle = "#1e2923"; ffctx.strokeRect(2, 2, 124, 124);

    // 2. Умное вырезание фона по цвету угла + поиск всех отдельных объектов на листе
    function extractSheetObjects(src, targetArray, minSize) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = function() {
            // Уменьшаем до разумного рабочего размера для мгновенного анализа на телефоне
            const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
            const w = Math.floor(img.naturalWidth * scale);
            const h = Math.floor(img.naturalHeight * scale);
            const off = document.createElement("canvas");
            off.width = w; off.height = h;
            const octx = off.getContext("2d");
            octx.drawImage(img, 0, 0, w, h);

            const imgData = octx.getImageData(0, 0, w, h);
            const d = imgData.data;
            const bgR = d[0], bgG = d[1], bgB = d[2];
            const isLightBg = (bgR + bgG + bgB) > 600;

            // Удаляем фон (белый или серый с полосками)
            const mask = new Uint8Array(w * h);
            for (let i = 0; i < w * h; i++) {
                const idx = i * 4;
                const r = d[idx], g = d[idx + 1], b = d[idx + 2];
                if (isLightBg) {
                    if (r > 225 && g > 225 && b > 225) { d[idx + 3] = 0; continue; }
                } else {
                    const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
                    const isGrayStripe = Math.abs(r - g) < 14 && Math.abs(g - b) < 14 && r > 80 && r < 215;
                    if (diff < 55 || isGrayStripe) { d[idx + 3] = 0; continue; }
                }
                mask[i] = 1;
            }
            octx.putImageData(imgData, 0, 0);

            // Поиск связных областей (отдельных спрайтов на листе)
            const visited = new Uint8Array(w * h);
            const qx = new Int32Array(w * h);
            const qy = new Int32Array(w * h);

            for (let y = 0; y < h; y += 2) {
                for (let x = 0; x < w; x += 2) {
                    const start = y * w + x;
                    if (!mask[start] || visited[start]) continue;

                    let head = 0, tail = 0;
                    qx[tail] = x; qy[tail] = y; tail++;
                    visited[start] = 1;
                    let minX = x, maxX = x, minY = y, maxY = y;

                    while (head < tail) {
                        const cx = qx[head], cy = qy[head]; head++;
                        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
                        if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;

                        for (let dy = -2; dy <= 2; dy += 2) {
                            for (let dx = -2; dx <= 2; dx += 2) {
                                const nx = cx + dx, ny = cy + dy;
                                if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                                    const ni = ny * w + nx;
                                    if (mask[ni] && !visited[ni]) {
                                        visited[ni] = 1;
                                        qx[tail] = nx; qy[tail] = ny; tail++;
                                    }
                                }
                            }
                        }
                    }

                    const bw = maxX - minX + 4, bh = maxY - minY + 4;
                    if (bw >= minSize && bh >= minSize) {
                        const sc = document.createElement("canvas");
                        sc.width = bw; sc.height = bh;
                        sc.getContext("2d").drawImage(off, Math.max(0, minX - 2), Math.max(0, minY - 2), bw, bh, 0, 0, bw, bh);
                        targetArray.push({ canvas: sc, w: bw, h: bh, cx: minX + bw / 2, cy: minY + bh / 2 });
                    }
                }
            }
        };
        img.src = src;
    }

    extractSheetObjects("pandora_flora.png", FLORA_ITEMS, 36);
    extractSheetObjects("base_props.png", BASE_ITEMS, 40);

    // 3. Загрузка 4 обликов десантника с разным оружием (marine_weapons.png)
    function loadWeaponsSheet(src) {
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
                const r = d[i], g = d[i + 1], b = d[i + 2];
                const isGray = Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && r > 75 && r < 225;
                if ((r > 225 && g > 225 && b > 225) || isGray) d[i + 3] = 0;
            }
            octx.putImageData(imgData, 0, 0);

            const keys = ["minigun", "shotgun", "railgun", "flamer"];
            const fw = Math.floor(w / 4);
            keys.forEach((k, idx) => {
                const fc = document.createElement("canvas");
                fc.width = fw; fc.height = h;
                fc.getContext("2d").drawImage(off, idx * fw, 0, fw, h, 0, 0, fw, h);
                WEAPON_SKINS[k] = fc;
            });
        };
        img.src = src;
    }
    loadWeaponsSheet("marine_weapons.png");
    // 4. Загрузка спрайт-листов ксеноморфов (3 кадра)
    function loadMonster(key, src) {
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
            const fw = Math.floor(w / 3);
            const frames = [];
            for (let c = 0; c < 3; c++) {
                const fc = document.createElement("canvas");
                fc.width = fw; fc.height = h;
                fc.getContext("2d").drawImage(off, c * fw, 0, fw, h, 0, 0, fw, h);
                frames.push(fc);
            }
            MONSTER_SPRITES[key] = { frames, fw, fh: h };
        };
        img.src = src;
    }
    loadMonster("stalker", "stalker.png");
    loadMonster("spitter", "spitter.png");
    loadMonster("tank", "tank.png");
    loadMonster("boss", "boss.png");

    // 5. Отрисовка земли и полов
    function drawWorldFloor(ctx, camX, camY, W, H, baseTopY, hiveTopY) {
        const drawZone = (texKey, yStart, yEnd, fallbackCol) => {
            if (yEnd <= camY || yStart >= camY + H) return;
            const tex = TEX[texKey] || fallbackFloor;
            const pat = ctx.createPattern(tex, "repeat");
            ctx.save();
            ctx.translate(-camX, -camY);
            ctx.fillStyle = pat || fallbackCol;
            ctx.fillRect(0, yStart, 1800, yEnd - yStart);
            ctx.restore();
        };
        drawZone("pandora", 0, baseTopY, "#141d17");
        drawZone("base", baseTopY, hiveTopY, "#18202c");
        drawZone("hive", hiveTopY, 2200, "#13171c");
    }

    // 6. Отрисовка объектов мира (руины, деревья, растения, здания и оборудование)
    function drawWorldObject(ctx, obj, camX, camY, time) {
        const x = obj.x - camX, y = obj.y - camY;
        if (x + obj.w < -80 || x > ctx.canvas.width + 80 || y + obj.h < -80 || y > ctx.canvas.height + 80) return;

        // Тень под объектом
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.beginPath();
        ctx.ellipse(x + obj.w / 2, y + obj.h * 0.88, obj.w * 0.48, obj.h * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();

        // Если объект из вырезанных ассетов планеты или базы
        const list = obj.sheet === "flora" ? FLORA_ITEMS : (obj.sheet === "base" ? BASE_ITEMS : null);
        if (list && list.length > 0) {
            const sp = list[obj.spriteIdx % list.length];
            const shake = obj.hitAnim > 0 ? Math.sin(time * 50) * 4 : 0;
            ctx.drawImage(sp.canvas, x + shake, y, obj.w, obj.h);

            // Аура ядовитых спор у хищных коконов/растений
            if (obj.toxic) {
                const pulse = 0.22 + Math.sin(time * 4 + obj.x) * 0.12;
                ctx.fillStyle = `rgba(132, 204, 22, ${pulse})`;
                ctx.beginPath(); ctx.arc(x + obj.w / 2, y + obj.h / 2, obj.w * 0.65, 0, Math.PI * 2); ctx.fill();
            }
            return;
        }

        // Резервная отрисовка стен и бочек
        if (obj.type === "barrel") {
            const cx = x + obj.w / 2, cy = y + obj.h / 2;
            ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(cx, cy, obj.w / 2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 2; ctx.stroke();
            return;
        }
        ctx.fillStyle = "#1e293b"; ctx.fillRect(x, y, obj.w, obj.h);
        ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.strokeRect(x, y, obj.w, obj.h);
    }

    // 7. Гермошлюзы
    function drawBlastDoor(ctx, door, camX, camY) {
        const x = door.x - camX, y = door.y - camY, openAmt = door.openProgress || 0;
        ctx.fillStyle = "#070b12"; ctx.fillRect(x - 4, y - 4, door.w + 8, door.h + 8);
        ctx.fillStyle = "#334155"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
        if (door.horiz) {
            const hw = (door.w / 2) * (1 - openAmt * 0.92);
            ctx.fillRect(x, y, hw, door.h); ctx.strokeRect(x, y, hw, door.h);
            ctx.fillRect(x + door.w - hw, y, hw, door.h); ctx.strokeRect(x + door.w - hw, y, hw, door.h);
        } else {
            const hh = (door.h / 2) * (1 - openAmt * 0.92);
            ctx.fillRect(x, y, door.w, hh); ctx.strokeRect(x, y, door.w, hh);
            ctx.fillRect(x, y + door.h - hh, door.w, hh); ctx.strokeRect(x, y + door.h - hh, door.w, hh);
        }
        const col = openAmt > 0.5 ? "#10b981" : "#f59e0b";
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + door.w / 2, y + door.h / 2, 5, 0, Math.PI * 2); ctx.fill();
    }

    // 8. Десантник с выбранным оружием (Пулемёт, Дробовик, Рельса, Огнемёт)
    function drawMarine(ctx, px, py, angle, walkPhase, recoil, weaponId, reloadRatio, hitFlash) {
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
        ctx.beginPath(); ctx.ellipse(2, 16, 26, 15, 0, 0, Math.PI * 2); ctx.fill();

        // Красный ЛЦУ
        ctx.save();
        ctx.rotate(angle);
        ctx.strokeStyle = reloadRatio > 0 ? "rgba(255,180,0,0.25)" : "rgba(255,59,92,0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(22, 5); ctx.lineTo(230, 5); ctx.stroke();
        ctx.restore();

        if (reloadRatio > 0) {
            ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(-24, -56, 48, 6);
            ctx.fillStyle = "#fbbf24"; ctx.fillRect(-23, -55, 46 * (1 - reloadRatio), 4);
        }

        const skin = WEAPON_SKINS[weaponId] || WEAPON_SKINS.minigun;
        if (skin) {
            const stepBob = Math.abs(Math.sin(walkPhase)) * 5;
            const stepTilt = Math.sin(walkPhase) * 0.1;
            const kickX = -Math.cos(angle) * (recoil * 5);
            const kickY = -Math.sin(angle) * (recoil * 5);

            ctx.translate(kickX, kickY - stepBob);
            if (Math.cos(angle) < 0) ctx.scale(-1, 1);
            ctx.rotate(stepTilt);

            if (hitFlash > 0) ctx.filter = "brightness(2.2) sepia(1) hue-rotate(-50deg)";
            const drawH = 92, drawW = drawH * (skin.width / skin.height);
            ctx.drawImage(skin, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = "none";
            ctx.restore();
            return;
        }

        ctx.fillStyle = "#5c6b57"; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 9. Ксеноморфы и дикие звери планеты (ходьба, выпад, полёт и отскок)
    function drawCreature(ctx, sx, sy, e, time) {
        ctx.save();
        ctx.translate(sx, sy);

        const isFlying = e.flying;
        ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
        ctx.beginPath();
        ctx.ellipse(2, isFlying ? 34 : 12, e.r * 1.2, e.r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();

        const ang = e.angle || 0;
        const phase = time * (e.kind === "stalker" ? 13 : 9) + (e.x + e.y) * 0.02;
        const bob = isFlying ? Math.sin(time * 5 + e.x) * 10 : Math.abs(Math.sin(phase * Math.PI)) * 4.5 + (e.leaping > 0 ? 18 : 0);
        const tilt = Math.sin(phase * Math.PI) * 0.12;
        const lunge = e.attackAnim > 0 ? 10 : 0;

        ctx.translate(Math.cos(ang) * lunge, Math.sin(ang) * lunge - bob);
        if (Math.cos(ang) < 0) ctx.scale(-1, 1);
        ctx.rotate(tilt);

        if (e.hitFlash > 0) ctx.filter = "brightness(2.5)";

        // Если это дикое животное планеты из pandora_flora.png
        if (e.isFauna && FLORA_ITEMS.length > 0) {
            const sp = FLORA_ITEMS[e.spriteIdx % FLORA_ITEMS.length];
            const drawH = e.r * 3.8, drawW = drawH * (sp.w / sp.h);
            ctx.drawImage(sp.canvas, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = "none";
            ctx.restore();
            return;
        }

        // Если это ксеноморф из отдельных спрайт-листов
        const sp = MONSTER_SPRITES[e.kind];
        if (sp) {
            let frameIdx = Math.floor(phase) % 2;
            if (e.attackAnim > 0 || e.leaping > 0) frameIdx = 2;
            const drawH = e.r * (e.isBoss ? 3.8 : 4.2), drawW = drawH * (sp.fw / sp.fh);
            ctx.drawImage(sp.frames[frameIdx], -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = "none";
            ctx.restore();

            if (e.isBoss) {
                ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillRect(sx - 60, sy - e.r * 1.8, 120, 10);
                ctx.fillStyle = "#ff3b5c"; ctx.fillRect(sx - 60, sy - e.r * 1.8, 120 * Math.max(0, e.hp / e.maxHp), 10);
            }
            return;
        }

        ctx.fillStyle = "#be123c"; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

       // 10. Освещение и затемнение при входе внутрь базы
    function drawLighting(ctx, px, py, angle, W, H, muzzleFlash, indoorAlpha, gfxQuality) {
        if (gfxQuality === "low") return;
        ctx.save();
        if (indoorAlpha > 0.02) {
            const coneGrad = ctx.createRadialGradient(px, py, 24, px, py, 410);
            coneGrad.addColorStop(0, muzzleFlash > 0 ? `rgba(255, 210, 130, ${0.32 * indoorAlpha})` : `rgba(186, 230, 253, ${0.18 * indoorAlpha})`);
            coneGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.arc(px, py, 410, angle - 0.55, angle + 0.55);
            ctx.closePath();
            ctx.fill();

            const vig = ctx.createRadialGradient(px, py, Math.min(W, H) * 0.22, px, py, Math.max(W, H) * 0.72);
            vig.addColorStop(0, "rgba(3, 6, 12, 0)");
            vig.addColorStop(1, `rgba(3, 6, 12, ${0.84 * indoorAlpha})`);
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, W, H);
        } else {
            const vigOut = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.85);
            vigOut.addColorStop(0, "rgba(5, 12, 10, 0)");
            vigOut.addColorStop(1, "rgba(5, 12, 10, 0.45)");
            ctx.fillStyle = vigOut;
            ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
    }

    return {
        FLORA_ITEMS, BASE_ITEMS,
        drawWorldFloor, drawWorldObject, drawBlastDoor, drawMarine, drawCreature, drawLighting
    };
})();
 
