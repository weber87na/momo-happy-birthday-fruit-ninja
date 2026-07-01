import { HandTracker } from './HandTracker.js';
import { Game } from './Game.js';

document.addEventListener('DOMContentLoaded', async () => {
    const video = document.getElementById('webcam');
    const canvas = document.getElementById('game-canvas');
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const startScreen = document.getElementById('start-screen');
    const gameOverScreen = document.getElementById('game-over-screen');

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    const handTracker = new HandTracker(video, canvas);
    const game = new Game(canvas, video);

    try {
        await handTracker.init();
        await handTracker.startCamera();
        
        startBtn.innerText = "開始遊戲";
        startBtn.disabled = false;
    } catch (e) {
        console.error(e);
        startBtn.innerText = "無法載入攝影機或模型";
    }

    startBtn.addEventListener('click', () => {
        startScreen.classList.remove('active');
        game.start();
    });

    restartBtn.addEventListener('click', () => {
        gameOverScreen.classList.remove('active');
        game.start();
    });

    const victoryRestartBtn = document.getElementById('victory-restart-btn');
    if (victoryRestartBtn) {
        victoryRestartBtn.addEventListener('click', () => {
            document.getElementById('victory-screen').classList.remove('active');
            game.start();
        });
    }

    function loop(time) {
        const pointer = handTracker.detect();
        game.updateAndDraw(pointer, time);
        requestAnimationFrame(loop);
    }
    
    requestAnimationFrame(loop);
});
