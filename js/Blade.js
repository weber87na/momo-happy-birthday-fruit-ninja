export class Blade {
    constructor(color = 'rgba(255, 255, 255, 0.8)') {
        this.points = [];
        this.maxLife = 8; // 點的存活幀數
        this.color = color;
    }

    update(x, y) {
        if (x !== null && y !== null) {
            this.points.push({ x, y, life: this.maxLife });
        }
        
        // 衰減
        for (let i = 0; i < this.points.length; i++) {
            this.points[i].life--;
        }
        
        // 移除死掉的點
        this.points = this.points.filter(p => p.life > 0);
    }

    draw(ctx) {
        if (this.points.length < 2) return;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];
            
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            
            // 越新的點越寬
            ctx.lineWidth = p1.life * 2;
            // 越新的點越不透明
            const alpha = p1.life / this.maxLife;
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`; // 白色刀光
            
            // 加上一點粉色發光效果增加對比
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ff4757';
            
            ctx.stroke();
            ctx.shadowBlur = 0; // 重置
        }
    }

    checkCollision(circleX, circleY, radius) {
        if (this.points.length < 2) return false;

        // 檢查最新的兩個點構成的線段是否與圓相交
        const p1 = this.points[this.points.length - 2];
        const p2 = this.points[this.points.length - 1];

        return this.lineIntersectsCircle(p1.x, p1.y, p2.x, p2.y, circleX, circleY, radius);
    }

    lineIntersectsCircle(x1, y1, x2, y2, cx, cy, r) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        
        const l2 = dx*dx + dy*dy;
        if (l2 === 0) return this.dist(x1, y1, cx, cy) < r;

        let t = ((cx - x1) * dx + (cy - y1) * dy) / l2;
        t = Math.max(0, Math.min(1, t));

        const nearestX = x1 + t * dx;
        const nearestY = y1 + t * dy;

        return this.dist(nearestX, nearestY, cx, cy) < r;
    }

    dist(x1, y1, x2, y2) {
        return Math.sqrt((x1-x2)**2 + (y1-y2)**2);
    }
}
