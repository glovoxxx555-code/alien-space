/* === VOID BREACH 3D: THREE.JS СЦЕНА, ТВОИ HD-ТЕКСТУРЫ НА 3D-ПОЛАХ И ХРОМАКЕЙ-СПРАЙТЫ === */
window.VoidArt = (function() {
    const canvas = document.getElementById("gameCanvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070c0a);
    scene.fog = new THREE.FogExp2(0x070c0a, 0.0085);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 1, 400);
    camera.position.set(0, 46, 40);

    window.addEventListener("resize", () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const hemiLight = new THREE.HemisphereLight(0x88ccaa, 0x111822, 0.85);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xdff5ff, 1.15);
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

    const playerLight = new THREE.PointLight(0x00f0ff, 1.4, 38);
    scene.add(playerLight);
    const muzzleLight = new THREE.PointLight(0xffaa33, 0, 28);
    scene.add(muzzleLight);

    // Загрузка 5 спрайт-листов с чистым вырезанием зелёного хромакея (#00FF00)
    const SPRITE_FRAMES = {};
    function loadChromaSheet(key, src, cols) {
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
            for (let i = 0; i < d.length; i += 4) {
                const r = d[i], g = d[i + 1], b = d[i + 2];
                if (g > 110 && g > r * 1.35 && g > b * 1.35) {
                    d[i + 3] = 0;
                } else if (g > r * 1.15 && g > b * 1.15) {
                    d[i + 1] = Math.min(g, Math.max(r, b));
                }
            }
            octx.putImageData(imgData, 0, 0);

            const fw = Math.floor(w / cols);
            const textures = [];
            for (let c = 0; c < cols; c++) {
                const fc = document.createElement("canvas");
                fc.width = fw; fc.height = h;
                fc.getContext("2d").drawImage(off, c * fw, 0, fw, h, 0, 0, fw, h);
                const tex = new THREE.CanvasTexture(fc);
                tex.magFilter = THREE.LinearFilter;
                tex.minFilter = THREE.LinearFilter;
                textures.push(tex);
            }
            SPRITE_FRAMES[key] = { frames: textures, aspect: fw / h };
        };
        img.src = src;
    }

    loadChromaSheet("marine", "marine_anim.png", 4);
    loadChromaSheet("beast", "beast_anim.png", 4);
    loadChromaSheet("flyer", "flyer_anim.png", 4);
    loadChromaSheet("stalker", "stalker_anim.png", 4);
    loadChromaSheet("tank", "tank_anim.png", 4);
    // Натягиваем твои HD-текстуры (pandora_ground.png, base_floor.png, hive_floor.png) на 3D-полы и стены
    const texLoader = new THREE.TextureLoader();
    function makeSurfaceTex(type) {
        const file = type === "jungle" ? "pandora_ground.png" : (type === "hive" ? "hive_floor.png" : "base_floor.png");
        const tex = texLoader.load(file);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    function build3DWorld(worldObjects, doors, baseTopZ, hiveTopZ) {
        while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);

        const addFloor = (type, zStart, zEnd, rx, rz) => {
            const len = zEnd - zStart;
            const tex = makeSurfaceTex(type);
            tex.repeat.set(rx, rz);
            const geo = new THREE.PlaneGeometry(180, len);
            const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: type === "jungle" ? 0.05 : 0.35 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(90, 0, zStart + len / 2);
            mesh.receiveShadow = true;
            worldGroup.add(mesh);
        };

        addFloor("jungle", 0, baseTopZ, 12, 6);
        addFloor("base", baseTopZ, hiveTopZ, 14, 6);
        addFloor("hive", hiveTopZ, 220, 14, 6);

        const wallTex = makeSurfaceTex("base");
        wallTex.repeat.set(4, 1);
        const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x64748b, roughness: 0.5, metalness: 0.6 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.9 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e462a, roughness: 0.8 });
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.9 });
        const barrelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
        const reactorMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x0088aa, emissiveIntensity: 0.8 });

        for (const obj of worldObjects) {
            const cx = obj.x + obj.w / 2;
            const cz = obj.y + obj.h / 2;
            const group = new THREE.Group();
            group.position.set(cx, 0, cz);

            if (obj.kind === "tree") {
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 5, 8), trunkMat);
                trunk.position.y = 2.5; trunk.castShadow = true; trunk.receiveShadow = true;
                const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), leafMat);
                crown1.position.y = 6.5; crown1.scale.set(1.2, 0.7, 1.2); crown1.castShadow = true;
                const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.0, 1), leafMat);
                crown2.position.set(1.5, 8.2, -1); crown2.castShadow = true;
                group.add(trunk, crown1, crown2);
            } else if (obj.kind === "rock") {
                const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(obj.w * 0.48, 0), rockMat);
                rock.position.y = obj.h * 0.3; rock.scale.set(1, 0.75, 1);
                rock.castShadow = true; rock.receiveShadow = true;
                group.add(rock);
            } else if (obj.kind === "barrel") {
                const b = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3.2, 12), barrelMat);
                b.position.y = 1.6; b.castShadow = true; b.receiveShadow = true;
                const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 0.6, 12), trimMat);
                stripe.position.y = 1.8;
                group.add(b, stripe);
            } else if (obj.kind === "reactor") {
                const base = new THREE.Mesh(new THREE.BoxGeometry(obj.w, 1.5, obj.h), wallMat);
                base.position.y = 0.75; base.castShadow = true; base.receiveShadow = true;
                const core = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 6, 16), reactorMat);
                core.position.y = 3.8;
                const top = new THREE.Mesh(new THREE.BoxGeometry(obj.w * 0.9, 1.2, obj.h * 0.9), wallMat);
                top.position.y = 7.2; top.castShadow = true;
                group.add(base, core, top);
            } else {
                const h = obj.outer ? 7.5 : 5.5;
                const wall = new THREE.Mesh(new THREE.BoxGeometry(obj.w, h, obj.h), wallMat);
                wall.position.y = h / 2; wall.castShadow = true; wall.receiveShadow = true;
                const bumper = new THREE.Mesh(new THREE.BoxGeometry(obj.w + 0.3, 0.8, obj.h + 0.3), trimMat);
                bumper.position.y = 0.5;
                group.add(wall, bumper);
            }

            obj.mesh = group;
            worldGroup.add(group);
        }

        const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 });
        for (const d of doors) {
            const dg = new THREE.Group();
            dg.position.set(d.x + d.w / 2, 0, d.y + d.h / 2);
            const leftWing = new THREE.Mesh(new THREE.BoxGeometry(d.w / 2, 6.2, d.h), doorMat);
            leftWing.position.set(-d.w / 4, 3.1, 0); leftWing.castShadow = true;
            const rightWing = new THREE.Mesh(new THREE.BoxGeometry(d.w / 2, 6.2, d.h), doorMat);
            rightWing.position.set(d.w / 4, 3.1, 0); rightWing.castShadow = true;
            dg.add(leftWing, rightWing);
            d.mesh = dg; d.leftWing = leftWing; d.rightWing = rightWing;
            worldGroup.add(dg);
        }
    }

    function createActorMesh(spriteKey, scaleH) {
        const group = new THREE.Group();
        const shadowGeo = new THREE.CircleGeometry(scaleH * 0.34, 16);
        const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48 });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.08;
        group.add(shadow);

        const spMat = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.15 });
        const sprite = new THREE.Sprite(spMat);
        sprite.center.set(0.5, 0.05);
        sprite.position.y = 0.1;
        group.add(sprite);

        group.userData = { spriteKey, scaleH, sprite, shadow };
        scene.add(group);
        return group;
    }

    function updateActorVisual(group, x, z, yOffset, facingLeft, frameIdx, hitFlash) {
        group.position.set(x, 0, z);
        const { spriteKey, scaleH, sprite } = group.userData;
        sprite.position.y = 0.1 + yOffset;
        sprite.material.color.setHex(hitFlash > 0 ? 0xff6666 : 0xffffff);

        const info = SPRITE_FRAMES[spriteKey];
        if (info && info.frames[frameIdx]) {
            if (sprite.material.map !== info.frames[frameIdx]) {
                sprite.material.map = info.frames[frameIdx];
                sprite.material.needsUpdate = true;
            }
            const w = scaleH * info.aspect;
            sprite.scale.set(facingLeft ? -w : w, scaleH, 1);
        }
    }

    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    function syncCameraAndLight(px, pz, indoorAlpha, muzzleFlash, gfxQuality) {
        camera.position.set(px, 46, pz + 40);
        camera.lookAt(px, 1.5, pz);

        dirLight.position.set(px + 35, 70, pz + 40);
        dirLight.target.position.set(px, 0, pz);
        dirLight.intensity = 1.15 - indoorAlpha * 0.78;
        hemiLight.intensity = 0.85 - indoorAlpha * 0.55;

        playerLight.position.set(px, 4.5, pz);
        playerLight.intensity = 0.6 + indoorAlpha * 1.8;

        muzzleLight.position.set(px, 3.5, pz);
        muzzleLight.intensity = muzzleFlash > 0 ? 3.5 : 0;

        renderer.shadowMap.enabled = gfxQuality !== "low";
        renderer.render(scene, camera);
    }

    return {
        scene, fxGroup, build3DWorld, createActorMesh, updateActorVisual, syncCameraAndLight
    };
})();
