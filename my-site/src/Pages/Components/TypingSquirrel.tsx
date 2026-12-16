import { useEffect, useRef } from 'react';

import squirrelSheet from '../../assets/Art/squirrel-sprite.png';

interface SpriteConfig {
    image: string;
    width: number;
    height: number;
    frames: number;
    fps: number;
}

class Sprite {
    image: HTMLImageElement;
    width: number;
    height: number;
    frames: number;
    current = 0;
    duration: number;
    elapsedTime = 0;


    constructor(config: SpriteConfig) {
        this.width = config.width;
        this.height = config.height;
        this.frames = config.frames;
        this.duration = 1000 / config.fps;
        this.image = new Image();
        this.image.src = config.image;
    }

    update(time: number): void {
        this.elapsedTime += time;
        while (this.elapsedTime >= this.duration){
            this.current = (this.current + 1) % this.frames;
            this.elapsedTime -= this.duration;
        }
    }

    draw(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
        if(!this.image.complete) return;
        const srcx = this.current * this.width;
        const srcy = this.current * this.height;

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
        )
    }
}

export default function TypingSquirrel() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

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
            fps: 1
        });

        let animationId: number;
        let lastTime: number | null = null;

        function animate(timestamp: number) {
            if(!canvas || !ctx) return;
            const time = lastTime === null ? 0 : timestamp - lastTime;
            lastTime = time;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if ( squirrelSprite.image.complete && squirrelSprite.image.naturalWidth > 0) {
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
        <canvas ref={canvasRef} className="squirrel" width={1120} height={1028}/>
    )

}


