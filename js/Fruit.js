export class Fruit {
    constructor(canvasWidth, canvasHeight, targetLetterObj = null) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        
        if (targetLetterObj) {
            this.type = 'letter';
            this.letterObj = targetLetterObj;
            this.letter = targetLetterObj.char;
            this.color = 'rgba(255, 255, 255, 0.8)';
            this.radius = 45;
            this.isBomb = false;
        } else {
            // 定義種類 (純水果與甜點，無炸彈)
            const types = [
                { type: 'peach', color: '#ff9a9e', emoji: '🍑', radius: 45, isBomb: false },
                { type: 'strawberry', color: '#ff4757', emoji: '🍓', radius: 35, isBomb: false },
                { type: 'creme_brulee', color: '#f3c623', emoji: '🍮', radius: 40, isBomb: false }
            ];
            
            // 烤布蕾機率 15%, 草莓機率 20%, 桃子機率 65%
            const rand = Math.random();
            let selectedType;
            if (rand < 0.15) {
                selectedType = types[2];
            } else if (rand < 0.35) {
                selectedType = types[1];
            } else {
                selectedType = types[0];
            }
            
            this.type = selectedType.type;
            this.color = selectedType.color;
            this.emoji = selectedType.emoji;
            this.radius = selectedType.radius;
            this.isBomb = selectedType.isBomb;
        }
        
        // 從底部隨機位置生成
        this.x = canvasWidth * 0.2 + Math.random() * (canvasWidth * 0.6);
        this.y = canvasHeight + this.radius;
        
        // 設定初速度
        this.vx = (Math.random() - 0.5) * 8; 
        this.vy = -(16 + Math.random() * 6); // 向上拋
        
        this.gravity = 0.25;
        this.isSliced = false;
        
        this.halves = [];
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.1;
        this.hasFallenOff = false; // 紀錄是否掉出畫面
    }

    update() {
        if (!this.isSliced) {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += this.gravity;
            this.rotation += this.rotationSpeed;
        } else {
            // 更新被切開的兩半
            this.halves.forEach(half => {
                half.x += half.vx;
                half.y += half.vy;
                half.vy += this.gravity;
                half.rotation += half.rotationSpeed;
            });
        }
    }

    draw(ctx) {
        if (!this.isSliced) {
            this.drawShape(ctx, this.x, this.y, this.rotation, false);
        } else {
            this.halves.forEach(half => {
                this.drawShape(ctx, half.x, half.y, half.rotation, true, half.isLeft);
            });
        }
    }
    
    drawShape(ctx, x, y, rot, isHalf, isLeft = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        
        if (this.type === 'letter') {
            // 畫半透明泡泡
            ctx.beginPath();
            if (isHalf) {
                if (isLeft) {
                    ctx.arc(0, 0, this.radius, Math.PI / 2, Math.PI * 1.5);
                } else {
                    ctx.arc(0, 0, this.radius, Math.PI * 1.5, Math.PI / 2);
                }
            } else {
                ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            }
            ctx.fillStyle = isHalf ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.6)';
            ctx.strokeStyle = '#ff7675';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.fill();

            // 繪製文字
            ctx.font = `bold ${this.radius * 1.0}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ff4757';
            ctx.scale(-1, 1); // 反轉 X 軸以抵銷 Canvas CSS 鏡像
            if (isHalf) {
                ctx.globalAlpha = 0.5;
            }
            ctx.fillText(this.letter, 0, 0);
            ctx.globalAlpha = 1.0;
        } else {
            // 原始繪製邏輯
            if (isHalf) {
                // 繪製半圓
                ctx.beginPath();
                if (isLeft) {
                    ctx.arc(0, 0, this.radius, Math.PI / 2, Math.PI * 1.5);
                } else {
                    ctx.arc(0, 0, this.radius, Math.PI * 1.5, Math.PI / 2);
                }
                ctx.fillStyle = this.color;
                ctx.fill();
                
                // 繪製果肉顏色
                ctx.beginPath();
                if (isLeft) {
                    ctx.arc(0, 0, this.radius * 0.8, Math.PI / 2, Math.PI * 1.5);
                } else {
                    ctx.arc(0, 0, this.radius * 0.8, Math.PI * 1.5, Math.PI / 2);
                }
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.fill();
            } else {
                // 繪製完整圓形背景
                ctx.beginPath();
                ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                // 炸彈外框特效
                if(this.isBomb) {
                    ctx.strokeStyle = '#ff4757';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                }
                ctx.fill();
                
                // 繪製 Emoji
                ctx.font = `${this.radius * 1.2}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                // Canvas 在 X 軸是翻轉的，所以 Emoji 也要翻回來才不會左右顛倒
                ctx.scale(-1, 1);
                ctx.fillText(this.emoji, 0, 0);
            }
        }
        
        ctx.restore();
    }

    slice() {
        this.isSliced = true;
        this.halves = [
            {
                x: this.x - 10, y: this.y,
                vx: this.vx - 3, vy: this.vy,
                rotation: this.rotation, rotationSpeed: this.rotationSpeed - 0.1,
                isLeft: true
            },
            {
                x: this.x + 10, y: this.y,
                vx: this.vx + 3, vy: this.vy,
                rotation: this.rotation, rotationSpeed: this.rotationSpeed + 0.1,
                isLeft: false
            }
        ];
    }
    
    isOutOfBounds() {
        if (this.isSliced) {
            return this.halves[0].y > this.canvasHeight + this.radius * 2 &&
                   this.halves[1].y > this.canvasHeight + this.radius * 2;
        }
        return this.y > this.canvasHeight + this.radius * 2;
    }

    // 判斷是否因為沒切到而掉落
    isMissed() {
        return !this.isSliced && !this.isBomb && this.y > this.canvasHeight + this.radius && this.vy > 0;
    }
}
