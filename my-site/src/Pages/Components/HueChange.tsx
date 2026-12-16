import type { LightPowerMap } from './LightRopes';

interface SceneLightingProps {
    power: LightPowerMap;
}

export default function HueChange({ power }: SceneLightingProps){
    const ambient = 0.35;
    const warmth = power.yellow ? 0.7 : ambient;
    const brightness = power.yellow ? 1 : 0.5;

    const red = (power.red ? 1 : warmth) * brightness;
    const green = (power.green ? 1 : warmth) * brightness;

    const activeColors = Number(power.red) + Number(power.green);
    const blue = (power.yellow ? 0.72 + 0.14 * activeColors : 1) * brightness;

    return (
        <svg width={0} height={0} aria-hidden="true" style={{
            position: 'absolute',
            pointerEvents: 'none'
        }}>
            <defs>
                <filter id="hue-change" colorInterpolationFilters='sRGB'>
                    <feComponentTransfer>
                        <feFuncR type="linear" slope={red} />
                        <feFuncG type="linear" slope={green} />
                        <feFuncB type="linear" slope={blue} />
                        <feFuncA type="identity" />
                    </feComponentTransfer>
                </filter>
            </defs>
        </svg>
    );
}