import { useState } from "react";

import monitor from '../../assets/Art/monitor.png';
import pc from '../../assets/Art/pc.png';
import pcforearm from '../../assets/Art/pc-forearm.png';
import pcupperarm from '../../assets/Art/pc-upperarm.png';
import keyboard from '../../assets/Art/keyboard.png';
import pclight from '../../assets/Art/pc-light.png';

export default function MovingPC() {
    return (
        <div className="rig">
            <div className="bone pc">
                <img src={pc}></img>
                <div className="pc-upperarm">
                    <img src={pcupperarm}></img>
                    <div className="pc-forearm">
                        <img src={pcforearm}></img>
                        <div className="monitor">
                            <img src={monitor}></img>
                        </div>
                    </div>
                </div>
            </div>
            <div className="keyboard">
                <img src={keyboard}></img>
            </div>
        </div>
    )
};