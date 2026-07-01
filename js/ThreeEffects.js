export class ThreeEffects {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        this.scene = new THREE.Scene();
        
        // 使用正交攝影機，讓 3D 座標可以和 2D Canvas 像素 1:1 對應
        this.camera = new THREE.OrthographicCamera(
            0, window.innerWidth,
            0, window.innerHeight, // Y軸原點在上方
            0.1, 1000
        );
        this.camera.position.z = 100;
        
        this.particles = [];
        
        // 基本發光材質
        this.sparkMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        // 簡單的方形或三角形作為粒子
        this.sparkGeometry = new THREE.PlaneGeometry(12, 12);
        
        window.addEventListener('resize', () => {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.camera.right = window.innerWidth;
            this.camera.bottom = window.innerHeight;
            this.camera.updateProjectionMatrix();
        });
    }

    // 將 Canvas Y 座標轉換為 WebGL 座標 (Canvas Y向下增加, Three正交視角這裡已設定bottom=innerHeight，所以 Y其實可以直接對應，但要注意正反)
    // 我們的正交攝影機設定是 top: 0, bottom: innerHeight，這代表 Y 軸向下增加，與 Canvas 2D 完全相同！
    // 另外要考慮 Canvas 有 scaleX(-1) 鏡像翻轉，所以 X 座標需要反轉。
    toThreeX(canvasX) {
        return window.innerWidth - canvasX;
    }

    spawnSliceEffect(x, y, colorStr) {
        const color = new THREE.Color(colorStr);
        const count = 40;
        for (let i = 0; i < count; i++) {
            const mat = this.sparkMaterial.clone();
            mat.color = color;
            const mesh = new THREE.Mesh(this.sparkGeometry, mat);
            
            mesh.position.set(this.toThreeX(x), y, 0);
            
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 20 + 5; // 爆炸速度大
            
            this.particles.push({
                mesh: mesh,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed, // 因為Y軸向下，正值往下，負值往上
                vz: (Math.random() - 0.5) * 30, // Z軸立體擴散
                life: 1.0,
                decay: Math.random() * 0.02 + 0.015,
                rotationSpeed: (Math.random() - 0.5) * 0.5
            });
            
            this.scene.add(mesh);
        }
    }

    spawnFirework(x, y) {
        const colors = [0xff4757, 0xffda79, 0xff9a9e, 0xfbc531, 0xe84118, 0xffffff];
        const count = 100;
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        for (let i = 0; i < count; i++) {
            const mat = this.sparkMaterial.clone();
            mat.color.setHex(color);
            const mesh = new THREE.Mesh(this.sparkGeometry, mat);
            
            mesh.position.set(this.toThreeX(x), y, (Math.random() - 0.5) * 100);
            
            // 3D 球狀分佈
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1); 
            const speed = Math.random() * 25 + 10;
            
            this.particles.push({
                mesh: mesh,
                vx: Math.sin(phi) * Math.cos(theta) * speed,
                vy: Math.sin(phi) * Math.sin(theta) * speed,
                vz: Math.cos(phi) * speed,
                life: 1.0,
                decay: Math.random() * 0.015 + 0.005,
                rotationSpeed: (Math.random() - 0.5) * 0.3
            });
            
            this.scene.add(mesh);
        }
    }

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            
            p.mesh.position.x += p.vx;
            p.mesh.position.y += p.vy;
            p.mesh.position.z += p.vz;
            
            // 受到重力影響 (Y軸向下為正，所以 vy 增加代表往下掉)
            p.vy += 0.8;
            
            p.mesh.rotation.z += p.rotationSpeed;
            p.mesh.rotation.x += p.rotationSpeed;
            
            p.life -= p.decay;
            p.mesh.material.opacity = p.life;
            p.mesh.scale.setScalar(p.life * 1.5);
            
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }
        
        this.renderer.render(this.scene, this.camera);
    }
}
