import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.mjs";

export class HandTracker {
    constructor(videoElement, canvasElement) {
        this.videoElement = videoElement;
        this.canvasElement = canvasElement;
        this.handLandmarker = null;
        this.isReady = false;
        this.lastVideoTime = -1;
        this.pointer = { x: 0, y: 0, isActive: false };
    }

    async init() {
        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                delegate: "GPU"
            },
            runningMode: "VIDEO",
            numHands: 1
        });
        this.isReady = true;
    }

    async startCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { width: 1280, height: 720, facingMode: "user" } 
            });
            this.videoElement.srcObject = stream;
            return new Promise((resolve) => {
                this.videoElement.onloadedmetadata = () => {
                    this.videoElement.play();
                    resolve();
                };
            });
        } catch (error) {
            console.error("Camera access denied:", error);
            throw error;
        }
    }

    detect() {
        if (!this.isReady || !this.videoElement.videoWidth) return null;

        let results = null;
        const startTimeMs = performance.now();
        if (this.lastVideoTime !== this.videoElement.currentTime) {
            this.lastVideoTime = this.videoElement.currentTime;
            results = this.handLandmarker.detectForVideo(this.videoElement, startTimeMs);
        }

        this.pointer.isActive = false;

        if (results && results.landmarks && results.landmarks.length > 0) {
            // 取得食指指尖 (landmark 索引 8)
            const indexTip = results.landmarks[0][8];
            
            // 直接使用正規化座標轉換即可。因為 Canvas 本身已經被 CSS transform: scaleX(-1) 翻轉，
            // 這裡算出來的 X 座標畫在 Canvas 上後，視覺上就會自然變成鏡像。
            this.pointer.x = indexTip.x * this.canvasElement.width;
            this.pointer.y = indexTip.y * this.canvasElement.height;
            this.pointer.isActive = true;
        }

        return this.pointer;
    }
}
