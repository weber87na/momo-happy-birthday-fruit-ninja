export class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 15;
        this.vy = (Math.random() - 0.5) * 15;
        this.radius = Math.random() * 6 + 2;
        this.color = color;
        this.life = 1.0; 
        this.decay = Math.random() * 0.03 + 0.015;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.3; // 重力
        this.life -= this.decay;
    }

    draw(ctx) {
        if (this.life <= 0) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color; 
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fill();
        ctx.globalAlpha = 1.0; 
    }
}

export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    spawn(x, y, color, count = 20) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    spawnFirework(x, y) {
        // 多種顏色的煙火
        const colors = ['#ff4757', '#ffda79', '#ff9a9e', '#fbc531', '#e84118', '#ffffff'];
        for (let i = 0; i < 80; i++) {
            let p = new Particle(x, y, colors[Math.floor(Math.random() * colors.length)]);
            // 煙火爆開速度要大，重力影響要小
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 10 + 2;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed;
            p.decay = Math.random() * 0.015 + 0.005; // 存活久一點
            p.radius = Math.random() * 4 + 2;
            this.particles.push(p);
        }
    }

    updateAndDraw(ctx) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.update();
            p.draw(ctx);
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
}
