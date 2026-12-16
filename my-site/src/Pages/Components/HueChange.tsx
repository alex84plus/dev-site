import type { LightPowerMap } from './LightRopes';

interface SceneLightingProps {
    power: LightPowerMap;
}

export default function HueChange({ power }: SceneLightingProps){
    const ambient = 0.25;

    const brightness = power.yellow ? 1 : 0.65;

    const red = (power.red ? 1 : ambient) * brightness;
    const green = (power.green ? 1 : ambient) * brightness;
    const blue = brightness;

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