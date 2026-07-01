import { FilesetResolver, FaceLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.mjs";

export class FaceTracker {
    constructor(videoElement, canvasElement) {
        this.videoElement = videoElement;
        this.canvasElement = canvasElement;
        this.faceLandmarker = null;
        this.isReady = false;
        this.lastVideoTime = -1;
        this.faceData = null;
    }

    async init() {
        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
                delegate: "GPU"
            },
            outputFaceBlendshapes: false,
            runningMode: "VIDEO",
            numFaces: 1
        });
        this.isReady = true;
    }

    detect() {
        if (!this.isReady || !this.videoElement.videoWidth) return null;

        let results = null;
        const startTimeMs = performance.now();
        if (this.lastVideoTime !== this.videoElement.currentTime) {
            this.lastVideoTime = this.videoElement.currentTime;
            results = this.faceLandmarker.detectForVideo(this.videoElement, startTimeMs);
        }

        this.faceData = null;

        if (results && results.faceLandmarks && results.faceLandmarks.length > 0) {
            const landmarks = results.faceLandmarks[0];
            
            // 計算臉部 Bounding Box 與中心點
            let minX = 1, minY = 1, maxX = 0, maxY = 0;
            for (let pt of landmarks) {
                if (pt.x < minX) minX = pt.x;
                if (pt.x > maxX) maxX = pt.x;
                if (pt.y < minY) minY = pt.y;
                if (pt.y > maxY) maxY = pt.y;
            }

            // 直接映射到 Canvas 上
            const x = minX * this.canvasElement.width;
            const y = minY * this.canvasElement.height;
            const width = (maxX - minX) * this.canvasElement.width;
            const height = (maxY - minY) * this.canvasElement.height;
            
            const centerX = x + width / 2;
            const centerY = y + height / 2;

            // 透過雙眼計算傾斜角度
            const leftEye = landmarks[33];
            const rightEye = landmarks[263];
            const dx = (rightEye.x - leftEye.x) * this.canvasElement.width;
            const dy = (rightEye.y - leftEye.y) * this.canvasElement.height;
            
            // 因為 Canvas 會被 CSS 水平鏡像，這會導致繪製出來的旋轉角度反向，
            // 因此這裡的角度需要加負號來抵銷鏡像造成的反轉效果
            const angle = -Math.atan2(dy, dx);

            this.faceData = {
                x: centerX,
                y: centerY,
                width: width * 1.8, // 放大一點作為頭套
                height: height * 1.8,
                angle: angle
            };
        }

        return this.faceData;
    }
}
