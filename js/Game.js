import { Fruit } from './Fruit.js';
import { Blade } from './Blade.js';
import { ParticleSystem } from './Particles.js';
import { ThreeEffects } from './ThreeEffects.js';

export class Game {
    constructor(canvasElement, videoElement) {
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext('2d');
        this.video = videoElement;
        
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.victoryScreen = document.getElementById('victory-screen');
        this.victoryScore = document.getElementById('victory-score');
        
        this.fruits = [];
        this.blade = new Blade();
        this.particles = new ParticleSystem(); // 保留 2D 粒子作為備用或小碎片
        this.threeEffects = new ThreeEffects(document.getElementById('three-canvas'));
        
        this.score = 0;
        this.level = 1;
        this.state = 'START';
        
        this.lastFruitTime = 0;
        this.fruitSpawnInterval = 1500;
        this.fruitCountPerSpawn = 1;
        
        this.levelUpInterval = 15000; // 15秒升一級
        this.lastLevelUpTime = 0;

        // 收集系統
        this.targetPhrase = ['M', 'O', 'M', 'O', '生', '日', '快', '樂'];
        this.collected = new Array(8).fill(false);
        this.fireworkInterval = null;
    }

    start() {
        this.score = 0;
        this.level = 1;
        this.fruits = [];
        this.particles = new ParticleSystem();
        this.state = 'PLAYING';
        this.lastFruitTime = performance.now();
        this.lastLevelUpTime = performance.now();
        this.fruitSpawnInterval = 1500;
        this.fruitCountPerSpawn = 1;
        
        this.collected = new Array(8).fill(false);
        this.updateCollectionUI();
        if (this.fireworkInterval) {
            clearInterval(this.fireworkInterval);
        }
        
        this.updateUI();
    }

    over() {
        this.state = 'GAMEOVER';
        document.getElementById('final-score').innerText = this.score;
        document.getElementById('game-over-screen').classList.add('active');
    }

    triggerVictory() {
        this.state = 'VICTORY';
        this.victoryScore.innerText = this.score;
        this.victoryScreen.classList.add('active');
        
        // 煙火循環
        this.fireworkInterval = setInterval(() => {
            if (this.state !== 'VICTORY') {
                clearInterval(this.fireworkInterval);
                return;
            }
            const x = Math.random() * this.canvas.width;
            const y = Math.random() * (this.canvas.height * 0.7); // 偏上半部
            this.threeEffects.spawnFirework(x, y); // 使用 3D 煙火
        }, 600);
    }

    updateCollectionUI() {
        const slots = document.querySelectorAll('#collection-slots .slot');
        slots.forEach((slot, index) => {
            if (this.collected[index]) {
                slot.classList.add('active');
            } else {
                slot.classList.remove('active');
            }
        });
    }

    updateAndDraw(pointer, time) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 恢復顯示攝影機影像，並在上面疊加粉色濾鏡
        if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
            this.ctx.save();
            this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = 'rgba(255, 154, 158, 0.35)'; // 粉色濾鏡疊層
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.restore();
        }

        if (pointer && pointer.isActive) {
            this.blade.update(pointer.x, pointer.y);
            
            // 繪製游標提示點
            this.ctx.beginPath();
            this.ctx.arc(pointer.x, pointer.y, 12, 0, Math.PI * 2);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = '#ff4757';
            this.ctx.fill();
            this.ctx.shadowBlur = 0; // 重置
        } else {
            this.blade.update(null, null);
        }

        if (this.state === 'VICTORY') {
            this.particles.updateAndDraw(this.ctx);
            this.threeEffects.update();
            this.blade.draw(this.ctx);
            return;
        }

        if (this.state !== 'PLAYING') {
            this.blade.draw(this.ctx);
            return;
        }

        // 關卡提升邏輯
        if (time - this.lastLevelUpTime > this.levelUpInterval) {
            this.level++;
            this.lastLevelUpTime = time;
            
            // 難度曲線 (間隔變短、數量變多)
            this.fruitSpawnInterval = Math.max(300, this.fruitSpawnInterval - 150);
            if (this.level % 3 === 0) {
                this.fruitCountPerSpawn = Math.min(6, this.fruitCountPerSpawn + 1);
            }
            this.updateUI();
            
            // 關卡提升提示 (置中大字)
            this.createFloatingText(`Level ${this.level}!`, this.canvas.width/2, this.canvas.height/2, '#ff9a9e');
        }

        // 生成水果
        if (time - this.lastFruitTime > this.fruitSpawnInterval) {
            let count = Math.floor(Math.random() * this.fruitCountPerSpawn) + 1;
            
            for(let i=0; i<count; i++) {
                // 決定是否要生出尚未收集到的目標字母 (25% 機率)
                const uncollectedIndices = this.collected.map((val, idx) => val ? -1 : idx).filter(idx => idx !== -1);
                let targetLetter = null;
                // 當還沒收集完且機率命中時
                if (uncollectedIndices.length > 0 && Math.random() < 0.25) {
                    // 取第一個尚未收集到的字
                    const nextIndex = uncollectedIndices[0];
                    targetLetter = { index: nextIndex, char: this.targetPhrase[nextIndex] };
                }
                
                this.fruits.push(new Fruit(this.canvas.width, this.canvas.height, targetLetter));
            }
            this.lastFruitTime = time;
        }

        // 更新與繪製水果
        for (let i = this.fruits.length - 1; i >= 0; i--) {
            let fruit = this.fruits[i];
            fruit.update();
            fruit.draw(this.ctx);

            if (!fruit.isSliced) {
                if (this.blade.checkCollision(fruit.x, fruit.y, fruit.radius)) {
                    if (fruit.type === 'letter') {
                        fruit.slice();
                        this.threeEffects.spawnSliceEffect(fruit.x, fruit.y, '#ffffff'); // 3D 白色爆破光芒
                        
                        // 收集成功
                        const idx = fruit.letterObj.index;
                        if (!this.collected[idx]) {
                            this.collected[idx] = true;
                            this.updateCollectionUI();
                            this.createFloatingText('⭐', fruit.x, fruit.y, '#ff4757');
                            
                            // 檢查是否全收集
                            if (this.collected.every(val => val === true)) {
                                this.triggerVictory();
                            }
                        }
                    } else if (fruit.isBomb) {
                        this.threeEffects.spawnSliceEffect(fruit.x, fruit.y, '#ff0000'); // 3D 紅色爆破光芒
                        
                        // 炸彈懲罰：扣 10 分，不結束遊戲
                        this.score = Math.max(0, this.score - 10);
                        this.updateUI();
                        this.createFloatingText('-10', fruit.x, fruit.y, '#ff0000');
                        this.flashRed();
                        
                        fruit.isSliced = true;
                        fruit.hasFallenOff = true;
                    } else {
                        fruit.slice();
                        this.score++;
                        this.updateUI();
                        this.threeEffects.spawnSliceEffect(fruit.x, fruit.y, fruit.color); // 3D 爆破特效
                        this.createFloatingText('+1', fruit.x, fruit.y);
                    }
                } else if (fruit.isMissed() && !fruit.hasFallenOff) {
                    fruit.hasFallenOff = true;
                    // 無生命值，漏掉不扣分也不結束
                }
            }

            if (fruit.isOutOfBounds()) {
                this.fruits.splice(i, 1);
            }
        }

        this.particles.updateAndDraw(this.ctx);
        this.threeEffects.update();
        this.blade.draw(this.ctx);
    }

    updateUI() {
        this.scoreElement.innerText = this.score;
        this.levelElement.innerText = this.level;
    }

    createFloatingText(text, x, y, color = '#2ed573') {
        const el = document.createElement('div');
        el.className = 'floating-text';
        el.innerText = text;
        el.style.color = color;
        
        const uiX = this.canvas.width - x; 
        
        el.style.left = `${uiX}px`;
        el.style.top = `${y}px`;
        
        document.getElementById('ui-layer').appendChild(el);
        
        setTimeout(() => {
            el.remove();
        }, 1000);
    }

    flashRed() {
        const el = document.createElement('div');
        el.style.position = 'absolute';
        el.style.top = '0';
        el.style.left = '0';
        el.style.width = '100%';
        el.style.height = '100%';
        el.style.boxShadow = 'inset 0 0 80px rgba(255,0,0,0.8)';
        el.style.pointerEvents = 'none';
        el.style.zIndex = '5';
        document.getElementById('ui-layer').appendChild(el);
        setTimeout(() => el.remove(), 400);
    }
}
