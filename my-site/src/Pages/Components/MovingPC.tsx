import monitor from '../../assets/Art/monitor.png';
import pc from '../../assets/Art/pc.png';
import pcforearm from '../../assets/Art/pc-forearm.png';
import pcupperarm from '../../assets/Art/pc-upperarm.png';
import keyboard from '../../assets/Art/keyboard.png';
import monitorlight from '../../assets/Art/monitor-light.png';

export default function MovingPC() {
    return (
    <div className="squirrelpc">
        <div className="rig">
            <div className="bone pc">
                <img className="img-hues" src={pc}></img>
                <div className="bone pc-upperarm">
                    <img className="img-hues" src={pcupperarm}></img>
                    <div className="bone pc-forearm">
                        <img className="img-hues" src={pcforearm}></img>
                        <div className="bone monitor">
                            <img className="img-hues" src={monitor}></img>
                            <div className="bone monitor-light">
                                <img src={monitorlight}></img>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div className="keyboard">
            <img className="img-hues" src={keyboard}></img>
        </div>
    </div>
    )
};