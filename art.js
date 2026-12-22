/* === VOID BREACH: 2.5D-ГЛУБИНА (Y-SORT), ТАКТИЧЕСКИЙ РЕЛЬЕФ И ПЛАВНЫЕ СПРАЙТЫ === */
window.VoidArt = (function() {
    const FLORA_ITEMS = [];
    const BASE_ITEMS = [];
    const WEAPON_SKINS = {};
    const MONSTER_SPRITES = {};

    // 1. Тактические бесшовные покрытия (без гигантских нарисованных камней под ногами)
    function makeJungleTile() {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 256;
        const g = c.getContext("2d");
        g.fillStyle = "#162018";
        g.fillRect(0, 0, 256, 256);

        // Мягкие перепады лесной почвы и мха
        g.fillStyle = "#1c291e";
        g.beginPath(); g.ellipse(65, 70, 52, 34, 0.3, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(195, 185, 58, 38, -0.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#111913";
        g.beginPath(); g.ellipse(180, 60, 40, 24, 0.1, 0, Math.PI * 2); g.fill();

        // Мелкие травинки, папоротники и камешки (в масштабе сапог десантника)
        g.strokeStyle = "#293d2b";
        g.lineWidth = 1.5;
        [[30,40],[95,120],[150,45],[220,130],[60,210],[140,225],[210,215]].forEach(([x, y]) => {
            g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y - 7);
            g.moveTo(x, y); g.lineTo(x + 5, y - 6); g.stroke();
        });
        g.fillStyle = "#242b26";
        [[45,150],[125,80],[200,110],[85,235]].forEach(([x, y]) => {
            g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
        });
        return c;
    }

    function makeBaseTile(isHive) {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 256;
        const g = c.getContext("2d");
        g.fillStyle = isHive ? "#12151a" : "#161d29";
        g.fillRect(0, 0, 256, 256);

        g.strokeStyle = isHive ? "#1f242d" : "#243042";
        g.lineWidth = 2;
        g.strokeRect(2, 2, 124, 124); g.strokeRect(130, 2, 124, 124);
        g.strokeRect(2, 130, 124, 124); g.strokeRect(130, 130, 124, 124);

        // Вентиляционная решётка
        g.fillStyle = "#0a0e14";
        g.fillRect(148, 24, 88, 80);
        g.fillStyle = "#293548";
        for (let y = 30; y < 98; y += 9) g.fillRect(154, y, 76, 4);

        // Заклёпки и следы износа
        g.fillStyle = "#3b495e";
        [[10,10],[118,10],[10,118],[118,118],[138,138],[246,138],[138,246],[246,246]].forEach(([x, y]) => {
            g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill();
        });
        if (isHive) {
            g.strokeStyle = "#2c3528"; g.lineWidth = 2;
            g.beginPath(); g.moveTo(20, 180); g.quadraticCurveTo(65, 155, 110, 195); g.stroke();
        }
        return c;
    }

    const TILE_JUNGLE = makeJungleTile();
    const TILE_BASE = makeBaseTile(false);
    const TILE_HIVE = makeBaseTile(true);

    // 2. Чистая нарезка отдельных спрайтов (без склеенных кусков)
    function extractSheetObjects(src, targetArray, minSize) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = function() {
            const scale = Math.min(1, 520 / Math.max(img.naturalWidth, img.naturalHeight));
            const w = Math.floor(img.naturalWidth * scale);
            const h = Math.floor(img.naturalHeight * scale);
            const off = document.createElement("canvas");
            off.width = w; off.height = h;
            const octx = off.getContext("2d");
            octx.drawImage(img, 0, 0, w, h);

            const imgData = octx.getImageData(0, 0, w, h);
            const d = imgData.data;
            const isLightBg = (d[0] + d[1] + d[2]) > 600;
            const mask = new Uint8Array(w * h);

            for (let i = 0; i < w * h; i++) {
                const idx = i * 4;
                const r = d[idx], g = d[idx + 1], b = d[idx + 2];
                if (isLightBg) {
                    if (r > 205 && g > 205 && b > 205) { d[idx + 3] = 0; continue; }
                } else {
                    const isGray = Math.abs(r - g) < 18 && Math.abs(g - b) < 18 && r > 70 && r < 230;
                    if (isGray || (r > 215 && g > 215 && b > 215)) { d[idx + 3] = 0; continue; }
                }
                mask[i] = 1;
            }
            octx.putImageData(imgData, 0, 0);

            const visited = new Uint8Array(w * h);
            const qx = new Int16Array(w * h);
            const qy = new Int16Array(w * h);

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
                                        visited[ni] = 1; qx[tail] = nx; qy[tail] = ny; tail++;
                                    }
                                }
                            }
                        }
                    }
                    const bw = maxX - minX + 2, bh = maxY - minY + 2;
                    if (bw >= minSize && bh >= minSize && bw < w * 0.42 && bh < h * 0.42) {
                        const sc = document.createElement("canvas");
                        sc.width = bw; sc.height = bh;
                        sc.getContext("2d").drawImage(off, minX, minY, bw, bh, 0, 0, bw, bh);
                        targetArray.push({ canvas: sc, w: bw, h: bh });
                    }
                }
            }
        };
        img.src = src;
    }

    extractSheetObjects("pandora_flora.png", FLORA_ITEMS, 22);
    extractSheetObjects("base_props.png", BASE_ITEMS, 24);
    // 3. Загрузка 4 обликов десантника с разным оружием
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

    // 4. Загрузка ксеноморфов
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

    // 5. Отрисовка земли и полов (всегда 100% без чёрных провалов)
    function drawWorldFloor(ctx, camX, camY, W, H, baseTopY, hiveTopY) {
        const drawZone = (tile, yStart, yEnd) => {
            if (yEnd <= camY || yStart >= camY + H) return;
            const pat = ctx.createPattern(tile, "repeat");
            ctx.save();
            ctx.translate(-camX, -camY);
            ctx.fillStyle = pat;
            ctx.fillRect(0, yStart, 1800, yEnd - yStart);
            ctx.restore();
        };
        drawZone(TILE_JUNGLE, 0, baseTopY);
        drawZone(TILE_BASE, baseTopY, hiveTopY);
        drawZone(TILE_HIVE, hiveTopY, 2200);
    }

    // 6. Объёмные 2.5D-здания, стены, деревья, руины и бочки (без зелёных кругов)
    function drawWorldObject(ctx, obj, camX, camY, time) {
        const x = obj.x - camX, y = obj.y - camY;
        if (x + obj.w < -100 || x > ctx.canvas.width + 100 || y + obj.h < -100 || y > ctx.canvas.height + 100) return;

        // Тень на земле
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.beginPath();
        ctx.ellipse(x + obj.w / 2, y + obj.h - 4, obj.w * 0.48, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        const list = obj.sheet === "flora" ? FLORA_ITEMS : (obj.sheet === "base" ? BASE_ITEMS : null);
        if (list && list.length > 0) {
            const safeIdx = Math.abs(Number(obj.idx) || 0) % list.length;
            const sp = list[safeIdx];
            if (sp && sp.canvas) {
                const sway = obj.toxic ? Math.sin(time * 3 + obj.x) * 2 : 0;
                const shake = obj.hitAnim > 0 ? Math.sin(time * 50) * 4 : 0;
                // Рисуем объект выше его основания (2.5D-перспектива)
                const drawH = obj.visualH || obj.h * 1.45;
                const drawY = y + obj.h - drawH;
                ctx.drawImage(sp.canvas, x + shake + sway, drawY, obj.w, drawH);
                return;
            }
        }

        if (obj.type === "barrel") {
            const cx = x + obj.w / 2, cy = y + obj.h / 2;
            ctx.fillStyle = "#b91c1c"; ctx.fillRect(x + 4, y - 6, obj.w - 8, obj.h + 4);
            ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 1.5; ctx.strokeRect(x + 4, y - 6, obj.w - 8, obj.h + 4);
            ctx.fillStyle = "#f59e0b"; ctx.fillRect(x + 6, y + 4, obj.w - 12, 5);
            return;
        }

        // Объёмные 2.5D-стены базы с крышей и фасадом
        const wallHeight = 26;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x, y - wallHeight, obj.w, obj.h + wallHeight);
        // Верхняя грань стены (крыша)
        ctx.fillStyle = "#334155";
        ctx.fillRect(x, y - wallHeight, obj.w, obj.h);
        ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y - wallHeight, obj.w, obj.h + wallHeight);
        // Жёлто-чёрный отбойник у основания
        ctx.fillStyle = "#ca8a04";
        ctx.fillRect(x + 2, y + obj.h - 5, obj.w - 4, 4);
    }

    // 7. Гермошлюзы
    function drawBlastDoor(ctx, door, camX, camY) {
        const x = door.x - camX, y = door.y - camY, openAmt = door.openProgress || 0;
        ctx.fillStyle = "#090d16"; ctx.fillRect(x - 4, y - 16, door.w + 8, door.h + 16);
        ctx.fillStyle = "#293548"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
        const hw = (door.w / 2) * (1 - openAmt * 0.92);
        ctx.fillRect(x, y - 14, hw, door.h + 14); ctx.strokeRect(x, y - 14, hw, door.h + 14);
        ctx.fillRect(x + door.w - hw, y - 14, hw, door.h + 14); ctx.strokeRect(x + door.w - hw, y - 14, hw, door.h + 14);
        const col = openAmt > 0.5 ? "#10b981" : "#f59e0b";
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + door.w / 2, y - 6, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // 8. Десантник (плавное движение без рывков)
    function drawMarine(ctx, px, py, angle, walkPhase, recoil, weaponId, reloadRatio, hitFlash) {
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.beginPath(); ctx.ellipse(0, 4, 18, 9, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.rotate(angle);
        ctx.strokeStyle = reloadRatio > 0 ? "rgba(255,180,0,0.2)" : "rgba(255,59,92,0.4)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(18, -14); ctx.lineTo(200, -14); ctx.stroke();
        ctx.restore();

        if (reloadRatio > 0) {
            ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(-20, -68, 40, 5);
            ctx.fillStyle = "#fbbf24"; ctx.fillRect(-19, -67, 38 * (1 - reloadRatio), 3);
        }

        const skin = WEAPON_SKINS[weaponId] || WEAPON_SKINS.minigun;
        if (skin) {
            const stepBob = walkPhase > 0 ? Math.abs(Math.sin(walkPhase * 0.65)) * 2 : 0;
            const kickX = -Math.cos(angle) * (recoil * 2.5);
            const kickY = -Math.sin(angle) * (recoil * 2.5);
            ctx.translate(kickX, kickY - stepBob);
            if (Math.cos(angle) < 0) ctx.scale(-1, 1);
            if (hitFlash > 0) ctx.filter = "brightness(2.2) sepia(1) hue-rotate(-50deg)";
            const drawH = 72, drawW = drawH * (skin.width / skin.height);
            ctx.drawImage(skin, -drawW / 2, -drawH + 8, drawW, drawH);
            ctx.filter = "none";
            ctx.restore();
            return;
        }
        ctx.fillStyle = "#5c6b57"; ctx.beginPath(); ctx.arc(0, -16, 16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 9. Ксеноморфы и животные (привязаны ногами к земле, летающие отбрасывают тень вниз)
    function drawCreature(ctx, sx, sy, e, time) {
        ctx.save();
        ctx.translate(sx, sy);

        const isFlying = e.flying;
        ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
        ctx.beginPath();
        ctx.ellipse(0, 4, e.r * 1.05, e.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        const ang = e.angle || 0;
        const phase = time * (e.kind === "stalker" ? 9 : 6) + (e.x + e.y) * 0.01;
        const altitude = isFlying ? 36 + Math.sin(time * 3 + e.x) * 6 : (e.leaping > 0 ? 14 : Math.abs(Math.sin(phase * Math.PI)) * 1.8);
        const lunge = e.attackAnim > 0 ? 5 : 0;

        ctx.translate(Math.cos(ang) * lunge, Math.sin(ang) * lunge - altitude);
        if (Math.cos(ang) < 0) ctx.scale(-1, 1);
        if (e.hitFlash > 0) ctx.filter = "brightness(2.2)";

        if (e.isFauna && FLORA_ITEMS.length > 0) {
            const sp = FLORA_ITEMS[(e.spriteIdx || 0) % FLORA_ITEMS.length];
            if (sp && sp.canvas) {
                const drawH = e.r * 3.0, drawW = drawH * (sp.w / sp.h);
                ctx.drawImage(sp.canvas, -drawW / 2, -drawH + 6, drawW, drawH);
            }
            ctx.filter = "none";
            ctx.restore();
            return;
        }

        const sp = MONSTER_SPRITES[e.kind];
        if (sp) {
            let frameIdx = Math.floor(phase) % 2;
            if (e.attackAnim > 0 || e.leaping > 0) frameIdx = 2;
            const drawH = e.r * (e.isBoss ? 3.4 : 3.5), drawW = drawH * (sp.fw / sp.fh);
            ctx.drawImage(sp.frames[frameIdx], -drawW / 2, -drawH + 6, drawW, drawH);
            ctx.filter = "none";
            ctx.restore();

            if (e.isBoss) {
                ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillRect(sx - 55, sy - e.r * 2.8, 110, 8);
                ctx.fillStyle = "#ff3b5c"; ctx.fillRect(sx - 55, sy - e.r * 2.8, 110 * Math.max(0, e.hp / e.maxHp), 8);
            }
            return;
        }

        ctx.fillStyle = "#be123c"; ctx.beginPath(); ctx.arc(0, -14, e.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 10. Освещение
    function drawLighting(ctx, px, py, angle, W, H, muzzleFlash, indoorAlpha, gfxQuality) {
        if (gfxQuality === "low") return;
        ctx.save();
        if (indoorAlpha > 0.02) {
            const coneGrad = ctx.createRadialGradient(px, py, 24, px, py, 410);
            coneGrad.addColorStop(0, muzzleFlash > 0 ? `rgba(255, 210, 130, ${0.32 * indoorAlpha})` : `rgba(186, 230, 253, ${0.18 * indoorAlpha})`);
            coneGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
            ctx.fillStyle = coneGrad;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 410, angle - 0.55, angle + 0.55); ctx.closePath(); ctx.fill();

            const vig = ctx.createRadialGradient(px, py, Math.min(W, H) * 0.25, px, py, Math.max(W, H) * 0.78);
            vig.addColorStop(0, "rgba(3, 6, 12, 0)");
            vig.addColorStop(1, `rgba(3, 6, 12, ${0.78 * indoorAlpha})`);
            ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
    }

    return {
        drawWorldFloor, drawWorldObject, drawBlastDoor, drawMarine, drawCreature, drawLighting
    };
})();
