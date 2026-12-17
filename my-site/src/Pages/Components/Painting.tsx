import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router';

import paintingSheet from '../../assets/Art/painting-sprite.png';
import easle from '../../assets/Art/easle.png';


export interface SpriteConfig {
    image: string;
    width: number;
    height: number;
    frames: number;
    fps: number;
    frameDurations?: number[];
}

class Sprite {
    image: HTMLImageElement;
    width: number;
    height: number;
    frames: number;

    current = 0;
    elapsedTime = 0;

    duration: number;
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

    update(time: number): void {
        if (this.current === this.frames - 1) return;
        this.elapsedTime += time;

        while (
            this.current < this.frames - 1 && this.elapsedTime >=
            (this.frameDurations[this.current] ?? this.duration)
        ) {
            this.elapsedTime -=
                this.frameDurations[this.current] ?? this.duration;

            this.current++;
        }
    }

    reset(): void {
        this.current = 0;
        this.elapsedTime = 0;
    }

    isFinished(): boolean {
        return this.current === this.frames - 1;
    }

    draw(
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

interface PaintingAnimationProps {
    isHovered: boolean;
}

export function PaintingAnimation({
    isHovered
}: PaintingAnimationProps) {

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const spriteRef = useRef<Sprite | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.imageSmoothingEnabled = false;

        // Create the sprite once and reuse it.
        if (!spriteRef.current) {
            spriteRef.current = new Sprite({
                image: paintingSheet,
                width: 590,
                height: 1458,
                frames: 12,
                fps: 5,
                frameDurations: [
                    200,
                    200,
                    100,
                    100,
                    100,
                    100,
                    50,
                    50,
                    50,
                    100,
                    200
                ]
            });
        }

        const paintingSprite = spriteRef.current;

        let animationId = 0;
        let lastTime: number | null = null;

        paintingSprite.reset();

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            paintingSprite.draw(ctx, 0, 0);
        };

        const animate = (timestamp: number) => {
            const time = lastTime === null
                ? 0
                : timestamp - lastTime;

            lastTime = timestamp;

            paintingSprite.update(time);
            draw();

            // Stop requesting frames when the animation finishes.
            if (!paintingSprite.isFinished()) {
                animationId = requestAnimationFrame(animate);
            }
        };

        const start = () => {
            if (!paintingSprite.image.naturalWidth) return;

            draw();

            if (isHovered) {
                animationId = requestAnimationFrame(animate);
            }
        };

        // Wait until the sprite sheet has loaded.
        if (paintingSprite.image.complete) {
            start();
        } else {
            paintingSprite.image.addEventListener('load', start);
        }

        return () => {
            cancelAnimationFrame(animationId);
            paintingSprite.image.removeEventListener('load', start);
        };

    }, [isHovered]);

    return (
        <canvas
            ref={canvasRef}
            className="painting img-hues"
            width={560}
            height={1458}
        />
    );
}

export default function PaintingCanvas() {
    const navigate = useNavigate();
    const [isHovered, setIsHovered] = useState(false);

    const easleClick = () => {
        navigate('/portfolio');
    };

    return (
        <div
            className="gallery"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={easleClick}
        >
            <img className="easle img-hues" src={easle}
                alt="View portfolio"
            />

            <PaintingAnimation isHovered={isHovered} />
        </div>
    );
}