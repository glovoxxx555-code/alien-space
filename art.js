/* === VOID BREACH 3D: ПОЛНЫЙ ПРОВЕРЕННЫЙ ART.JS (ЧАСТЬ 1) === */
window.VoidArt = (function() {
    const canvas = document.getElementById("gameCanvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1219);
    scene.fog = new THREE.FogExp2(0x0b1219, 0.005);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 1, 400);
    camera.position.set(0, 46, 40);

    window.addEventListener("resize", () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x2b394d, 1.25);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xf5faff, 1.25);
    dirLight.position.set(35, 75, 40);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 200;
    const dCam = 55;
    dirLight.shadow.camera.left = -dCam;
    dirLight.shadow.camera.right = dCam;
    dirLight.shadow.camera.top = dCam;
    dirLight.shadow.camera.bottom = -dCam;
    scene.add(dirLight);
    scene.add(dirLight.target);

    const playerLight = new THREE.PointLight(0x38bdf8, 2.2, 55);
    scene.add(playerLight);
    const muzzleLight = new THREE.PointLight(0xffaa33, 0, 34);
    scene.add(muzzleLight);

    // Точная нарезка 4 кадров по прозрачным промежуткам + учёт исходного направления взгляда
    const SPRITE_FRAMES = {};
    function loadChromaSheet(key, src, cols, nativeLeft) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
            const w = img.naturalWidth, h = img.naturalHeight;
            const off = document.createElement("canvas");
            off.width = w; off.height = h;
            const octx = off.getContext("2d");
            octx.drawImage(img, 0, 0);

            const imgData = octx.getImageData(0, 0, w, h);
            const d = imgData.data;
            const colOpaque = new Uint8Array(w);

            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const idx = (y * w + x) * 4;
                    const r = d[idx], g = d[idx + 1], b = d[idx + 2];
                    if (g > 105 && g > r * 1.3 && g > b * 1.3) {
                        d[idx + 3] = 0;
                    } else {
                        if (g > r * 1.12 && g > b * 1.12) d[idx + 1] = Math.min(g, Math.max(r, b));
                        if (d[idx + 3] > 40) colOpaque[x] = 1;
                    }
                }
            }
            octx.putImageData(imgData, 0, 0);

            const bounds = [];
            let inChar = false, startX = 0;
            for (let x = 0; x < w; x++) {
                if (colOpaque[x] && !inChar) { inChar = true; startX = x; }
                else if (!colOpaque[x] && inChar) {
                    inChar = false;
                    if (x - startX > 16) bounds.push([startX, x]);
                }
            }
            if (inChar && w - startX > 16) bounds.push([startX, w]);

            const textures = [];
            const cellW = Math.floor(w / cols);
            for (let c = 0; c < cols; c++) {
                const fc = document.createElement("canvas");
                fc.width = cellW; fc.height = h;
                const fctx = fc.getContext("2d");

                                if (bounds.length === cols) {
                    const [bx1, bx2] = bounds[c];
                    const bw = bx2 - bx1;
                    let maxY = h - 1;
                    for (let y = h - 1; y >= 0; y--) {
                        let rowHasPixel = false;
                        for (let x = bx1; x < bx2; x++) {
                            if (d[(y * w + x) * 4 + 3] > 40) { rowHasPixel = true; break; }
                        }
                        if (rowHasPixel) { maxY = y; break; }
                    }
                    const drawW = Math.min(cellW, bw);
                    const destX = Math.floor((cellW - drawW) / 2);
                    const shiftDown = (h - 1) - maxY;
                    fctx.drawImage(off, bx1, 0, bw, maxY + 1, destX, shiftDown, drawW, maxY + 1);
                } else {
                    fctx.drawImage(off, c * cellW, 0, cellW, h, 0, 0, cellW, h);
                }


                const tex = new THREE.CanvasTexture(fc);
                tex.magFilter = THREE.LinearFilter;
                tex.minFilter = THREE.LinearFilter;
                textures.push(tex);
            }
            SPRITE_FRAMES[key] = { frames: textures, aspect: cellW / h, nativeLeft: !!nativeLeft };
        };
        img.src = src;
    }

    loadChromaSheet("marine", "marine_anim.png", 4, false);
    loadChromaSheet("beast", "beast_anim.png", 4, false);
    loadChromaSheet("flyer", "flyer_anim.png", 4, false);
    loadChromaSheet("stalker", "stalker_anim.png", 4, true);
    loadChromaSheet("tank", "tank_anim.png", 4, true);
    // Чёткие текстуры для пола базы (бронеплиты, решётки, провода, слизь) и 3D-объектов
    function makeDetailTex(kind) {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 256;
        const g = c.getContext("2d");
        if (kind === "base_floor" || kind === "hive_floor") {
            g.fillStyle = kind === "hive_floor" ? "#1c222b" : "#243042";
            g.fillRect(0, 0, 256, 256);
            g.strokeStyle = "#0f1622"; g.lineWidth = 4;
            g.strokeRect(2, 2, 124, 124); g.strokeRect(130, 2, 124, 124);
            g.strokeRect(2, 130, 124, 124); g.strokeRect(130, 130, 124, 124);
            g.strokeStyle = "#3b4d68"; g.lineWidth = 2;
            g.strokeRect(6, 6, 116, 116); g.strokeRect(134, 134, 116, 116);
            // Вентиляционная решётка
            g.fillStyle = "#0b1019"; g.fillRect(148, 22, 88, 84);
            g.fillStyle = "#475a75";
            for (let y = 28; y < 100; y += 10) g.fillRect(154, y, 76, 5);
            // Жёлтая разметка и заклёпки
            g.fillStyle = "#ca8a04"; g.fillRect(16, 146, 96, 6);
            if (kind === "hive_floor") {
                g.fillStyle = "rgba(101, 163, 13, 0.35)";
                g.beginPath(); g.ellipse(70, 195, 36, 20, 0.2, 0, Math.PI * 2); g.fill();
            }
        } else if (kind === "rock") {
            g.fillStyle = "#3b4248"; g.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 180; i++) {
                g.fillStyle = i % 2 === 0 ? "#292e33" : "#525b63";
                g.fillRect((i * 53) % 250, (i * 97) % 250, 10 + (i % 14), 8 + (i % 10));
            }
        } else if (kind === "leaf") {
            g.fillStyle = "#183d23"; g.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 220; i++) {
                g.fillStyle = i % 3 === 0 ? "#286138" : (i % 3 === 1 ? "#112e1a" : "#347846");
                g.beginPath(); g.ellipse((i * 67) % 256, (i * 113) % 256, 12, 5, i, 0, Math.PI * 2); g.fill();
            }
        } else if (kind === "bark") {
            g.fillStyle = "#422d1f"; g.fillRect(0, 0, 256, 256);
            g.fillStyle = "#26180f";
            for (let x = 0; x < 256; x += 14) g.fillRect(x, 0, 5, 256);
        } else {
            g.fillStyle = "#2e3b4e"; g.fillRect(0, 0, 256, 256);
            g.strokeStyle = "#17202e"; g.lineWidth = 4;
            g.strokeRect(4, 4, 120, 120); g.strokeRect(132, 4, 120, 120);
            g.fillStyle = "#52637a";
            for (let y = 20; y < 240; y += 32) g.fillRect(16, y, 96, 6);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    const texLoader = new THREE.TextureLoader();
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    function build3DWorld(worldObjects, doors, baseTopZ, hiveTopZ) {
        while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);

        const addFloor = (type, zStart, zEnd, rx, rz) => {
            const len = zEnd - zStart;
            const tex = type === "jungle" ? texLoader.load("pandora_ground.png") : makeDetailTex(type === "hive" ? "hive_floor" : "base_floor");
            tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(rx, rz);
            const geo = new THREE.PlaneGeometry(180, len);
            const mat = new THREE.MeshStandardMaterial({
                map: tex, roughness: 0.78, metalness: type === "jungle" ? 0.05 : 0.25
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(90, 0, zStart + len / 2);
            mesh.receiveShadow = true;
            worldGroup.add(mesh);
        };

        addFloor("jungle", 0, baseTopZ, 6, 3);
        addFloor("base", baseTopZ, hiveTopZ, 18, 8);
        addFloor("hive", hiveTopZ, 220, 18, 8);

        [[45, 95, 0x38bdf8], [135, 95, 0x38bdf8], [90, 125, 0xfbbf24], [45, 175, 0x4ade80], [135, 175, 0x4ade80]].forEach(([lx, lz, col]) => {
            const pl = new THREE.PointLight(col, 1.8, 60);
            pl.position.set(lx, 12, lz);
            worldGroup.add(pl);
        });

        const metalTex = makeDetailTex("metal");
        const wallMat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.45, metalness: 0.55 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
        const trunkMat = new THREE.MeshStandardMaterial({ map: makeDetailTex("bark"), roughness: 0.9 });
        const leafMat = new THREE.MeshStandardMaterial({ map: makeDetailTex("leaf"), roughness: 0.8 });
        const rockMat = new THREE.MeshStandardMaterial({ map: makeDetailTex("rock"), roughness: 0.85 });
        const barrelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
        const reactorMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00aaff, emissiveIntensity: 1.0 });
        const podMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });

        for (const obj of worldObjects) {
            const cx = obj.x + obj.w / 2, cz = obj.y + obj.h / 2;
            const group = new THREE.Group();
            group.position.set(cx, 0, cz);

            if (obj.kind === "tree") {
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.8, 6.5, 10), trunkMat);
                trunk.position.y = 3.25; trunk.castShadow = true; trunk.receiveShadow = true;
                group.add(trunk);
                [[0, 6.8, 0, 4.4, 2.2], [-1.8, 7.6, 1.2, 3.2, 1.8], [1.9, 7.4, -1.0, 3.4, 1.9], [0.2, 8.9, 0.3, 2.8, 1.6]].forEach(([lx, ly, lz, rx, ry]) => {
                    const cr = new THREE.Mesh(new THREE.SphereGeometry(rx, 10, 8), leafMat);
                    cr.position.set(lx, ly, lz); cr.scale.set(1, ry / rx, 1);
                    cr.castShadow = true; cr.receiveShadow = true;
                    group.add(cr);
                });
            } else if (obj.kind === "rock") {
                [[0, 1.6, 0, 2.6], [-1.8, 1.1, 1.1, 1.8], [1.7, 1.0, -0.8, 1.6]].forEach(([rx, ry, rz, rad]) => {
                    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), rockMat);
                    rk.position.set(rx, ry, rz); rk.scale.set(1.2, 0.75, 1.0);
                    rk.castShadow = true; rk.receiveShadow = true;
                    group.add(rk);
                });
            } else if (obj.kind === "barrel") {
                const b = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3.2, 14), barrelMat);
                b.position.y = 1.6; b.castShadow = true;
                const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.6, 14), trimMat);
                stripe.position.y = 1.8;
                group.add(b, stripe);
            } else if (obj.kind === "reactor") {
                const base = new THREE.Mesh(new THREE.BoxGeometry(obj.w, 1.6, obj.h), wallMat);
                base.position.y = 0.8; base.castShadow = true;
                const core = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 6.2, 16), reactorMat);
                core.position.y = 4.0;
                const top = new THREE.Mesh(new THREE.BoxGeometry(obj.w * 0.92, 1.4, obj.h * 0.92), roofMat);
                top.position.y = 7.4; top.castShadow = true;
                group.add(base, core, top);
            } else if (obj.kind === "console") {
                // Крио-капсула и серверный терминал базы
                const desk = new THREE.Mesh(new THREE.BoxGeometry(obj.w, 2.4, obj.h), wallMat);
                desk.position.y = 1.2; desk.castShadow = true;
                const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 12), podMat);
                tube.position.set(-obj.w * 0.25, 3.2, 0);
                const screen = new THREE.Mesh(new THREE.BoxGeometry(obj.w * 0.4, 1.5, 0.6), reactorMat);
                screen.position.set(obj.w * 0.22, 3.0, 0);
                group.add(desk, tube, screen);
            } else if (obj.kind === "bunker") {
                const body = new THREE.Mesh(new THREE.BoxGeometry(obj.w, 5.5, obj.h), wallMat);
                body.position.y = 2.75; body.castShadow = true; body.receiveShadow = true;
                const roof = new THREE.Mesh(new THREE.BoxGeometry(obj.w - 1.2, 1.8, obj.h - 1.2), roofMat);
                roof.position.y = 6.2; roof.castShadow = true;
                const visor = new THREE.Mesh(new THREE.BoxGeometry(obj.w * 0.7, 0.6, obj.h + 0.3), reactorMat);
                visor.position.y = 3.6;
                group.add(body, roof, visor);
            } else {
                const h = obj.outer ? 5.8 : 4.6;
                const wall = new THREE.Mesh(new THREE.BoxGeometry(obj.w, h, obj.h), wallMat);
                wall.position.y = h / 2; wall.castShadow = true; wall.receiveShadow = true;
                const cap = new THREE.Mesh(new THREE.BoxGeometry(obj.w + 0.4, 0.6, obj.h + 0.4), roofMat);
                cap.position.y = h + 0.2;
                const bumper = new THREE.Mesh(new THREE.BoxGeometry(obj.w + 0.3, 0.7, obj.h + 0.3), trimMat);
                bumper.position.y = 0.45;
                group.add(wall, cap, bumper);
            }

            obj.mesh = group;
            worldGroup.add(group);
        }

        const doorMat = new THREE.MeshStandardMaterial({ map: metalTex, color: 0x94a3b8, roughness: 0.35, metalness: 0.7 });
        for (const d of doors) {
            const dg = new THREE.Group();
            dg.position.set(d.x + d.w / 2, 0, d.y + d.h / 2);
            const leftWing = new THREE.Mesh(new THREE.BoxGeometry(d.w / 2, 5.4, d.h), doorMat);
            leftWing.position.set(-d.w / 4, 2.7, 0); leftWing.castShadow = true;
            const rightWing = new THREE.Mesh(new THREE.BoxGeometry(d.w / 2, 5.4, d.h), doorMat);
            rightWing.position.set(d.w / 4, 2.7, 0); rightWing.castShadow = true;
            dg.add(leftWing, rightWing);
            d.mesh = dg; d.leftWing = leftWing; d.rightWing = rightWing;
            worldGroup.add(dg);
        }
    }

    function createActorMesh(spriteKey, scaleH) {
        const group = new THREE.Group();
        const shadowGeo = new THREE.CircleGeometry(scaleH * 0.34, 16);
        const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.05;
        group.add(shadow);

        const spMat = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.15 });
        const sprite = new THREE.Sprite(spMat);
        sprite.center.set(0.5, 0.04);
        sprite.position.y = 0.05;
        group.add(sprite);

        group.userData = { spriteKey, scaleH, sprite, shadow };
        scene.add(group);
        return group;
    }

    function updateActorVisual(group, x, z, yOffset, facingLeft, frameIdx, hitFlash) {
        group.position.set(x, 0, z);
        const { spriteKey, scaleH, sprite } = group.userData;
        sprite.position.y = 0.05 + yOffset;
        sprite.material.color.setHex(hitFlash > 0 ? 0xff6666 : 0xffffff);

        const info = SPRITE_FRAMES[spriteKey];
        if (info && info.frames[frameIdx]) {
            if (sprite.material.map !== info.frames[frameIdx]) {
                sprite.material.map = info.frames[frameIdx];
                sprite.material.needsUpdate = true;
            }
            const w = scaleH * info.aspect;
            const flip = info.nativeLeft ? !facingLeft : facingLeft;
            sprite.scale.set(flip ? -w : w, scaleH, 1);
        }
    }

    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    function syncCameraAndLight(px, pz, indoorAlpha, muzzleFlash, gfxQuality) {
        camera.position.set(px, 46, pz + 40);
        camera.lookAt(px, 1.5, pz);

        dirLight.position.set(px + 35, 70, pz + 40);
        dirLight.target.position.set(px, 0, pz);
        dirLight.intensity = 1.25 - indoorAlpha * 0.3;
        hemiLight.intensity = 1.25 - indoorAlpha * 0.2;

        playerLight.position.set(px, 5.5, pz);
        playerLight.intensity = 1.5 + indoorAlpha * 1.4;

        muzzleLight.position.set(px, 3.5, pz);
        muzzleLight.intensity = muzzleFlash > 0 ? 3.8 : 0;

        renderer.shadowMap.enabled = gfxQuality !== "low";
        renderer.render(scene, camera);
    }

    return {
        scene, fxGroup, build3DWorld, createActorMesh, updateActorVisual, syncCameraAndLight
    };
})();
