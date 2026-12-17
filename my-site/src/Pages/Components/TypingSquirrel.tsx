import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';

import squirrelSheet from '../../assets/Art/squirrel-sprite.png';

export interface SpriteConfig {
    image: string;
    width: number;
    height: number;
    frames: number;
    fps: number;
    frameDurations?: number[];
}

export class Sprite {
    image: HTMLImageElement;
    width: number;
    height: number;
    frames: number;

    current = 0;
    elapsedTime = 0;

    duration: number;
    direction = 1;
    frameDurations: number[];

    constructor(config: SpriteConfig) {
        this.width = config.width;
        this.height = config.height;
        this.frames = config.frames;

        this.duration = 1000 / config.fps;

        this.frameDurations = config.frameDurations
            ?? Array(config.frames).fill(this.duration);

        this.image = new Image();
        this.image.src = config.image;
    }

    public update(time: number): void {
        this.elapsedTime += time;

        while (
            this.elapsedTime >=
            (this.frameDurations[this.current] ?? this.duration)
        ) {
            this.elapsedTime -=
                this.frameDurations[this.current] ?? this.duration;

            if (this.frames <= 1) return;

            if (this.current === this.frames - 1) {
                this.direction = -1;
            } else if (this.current === 0) {
                this.direction = 1;
            }

            this.current += this.direction;
        }
    }

    public draw(
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        scale = 1
    ): void {
        if (!this.image.complete || !this.image.naturalWidth) return;

        const srcx = this.current * this.width;
        const srcy = 0;

        ctx.drawImage(
            this.image,
            srcx,
            srcy,
            this.width,
            this.height,
            x,
            y,
            this.width * scale,
            this.height * scale
        );
    }
}

export default function TypingSquirrel() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const navigate = useNavigate();

    const squirrelClick = () => {
        navigate('/about');
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if(!canvas) return;

        const ctx = canvas.getContext('2d');
        if(!ctx) return;

        ctx.imageSmoothingEnabled = false;

        const squirrelSprite = new Sprite({
            image: squirrelSheet,
            width: 1120,
            height: 1028,
            frames: 5,
            fps: 5,
            frameDurations: [
                1000,
                500,
                300,
                500,
                800,
            ]
        });

        let animationId: number;
        let lastTime: number | null = null;

        function animate(timestamp: number) {
            if (!canvas || !ctx) return;

            const time = lastTime === null
                ? 0
                : timestamp - lastTime;

            lastTime = timestamp;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (
                squirrelSprite.image.complete &&
                squirrelSprite.image.naturalWidth > 0
            ) {
                squirrelSprite.update(time);
                squirrelSprite.draw(ctx, 0, 0);
            }

            animationId = requestAnimationFrame(animate);
        }

        animationId = requestAnimationFrame(animate);

        return() => {
            cancelAnimationFrame(animationId);
        }
    },[]);

    return ( 
        <canvas ref={canvasRef} className="squirrel img-hues" width={1120} height={1028} onClick={squirrelClick}/>
    )

}


