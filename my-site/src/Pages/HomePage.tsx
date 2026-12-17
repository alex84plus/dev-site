import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import './Styles/theme.css';
import './Components/pcrig.css';
// Scene lighting
import HueChange from './Components/HueChange';
// Computer screen
import computerScreen from '../assets/Art/computer-screen.png';
import computerLight from '../assets/Art/computer-light.png';
// Gallery
import PaintingCanvas from './Components/Painting'
// Lights
import redButton from '../assets/Art/red-light-button.png';
import yellowButton from '../assets/Art/yellow-light-button.png';
import greenButton from '../assets/Art/green-light-button.png';
import breadboard from '../assets/Art/light-switch.png';
// Verlet ropes
import { LightRopes } from './Components/LightRopes';
// Squirrel computer
import MovingPC from './Components/MovingPC';
// Typing squirrel...
import TypingSquirrel from './Components/TypingSquirrel';
// Background
import drumset from '../assets/Art/drums.png';
import seatdrum from '../assets/Art/seat-drum.png';

import {
    INITIAL_POWER,
    LIGHT_CONFIG
} from './Components/LightRopes';

import type {
    LightColor,
    LightPowerMap
} from './Components/LightRopes';

export default function HomePage() {
 const navigate = useNavigate();

 const [power, setPower] = useState<LightPowerMap>(INITIAL_POWER);

  const toggleColor = (color: LightColor) => {
    setPower((prevPower) => ({
      ...prevPower,
      [color]: !prevPower[color],
    }));
  };

  useEffect(() => {
    document.title = 'Home - My Site';
  }, []);

  const computerClick = () => {
    navigate('/projects');
  };

  return (
    <section className="home-page">
        {/* Home page is made of two sections, 
        an interactive art based navigation interface
        and a regular navigation bar sidebar. */}
        <HueChange power={power} />
        <LightRopes activeColors={power} />
        <MovingPC />
        <TypingSquirrel />
        <PaintingCanvas />

        <div className="home-page-content">
            {/* Right. */}
            <div className="interface">
                <div className="computer-screen">
                    <img className="img-hues" src={computerScreen} alt="Projects" onClick={computerClick} />
                </div>
                <div className="computer-light">
                    <img src={computerLight} alt="Projects" onClick={computerClick} />
                </div>
            </div>
            <div className="light-switch">
              <div className="red-button">
                  <img src={redButton} alt="Red Light" onClick={() => toggleColor('red')} />
              </div>
              <div className="yellow-button">
                  <img src={yellowButton} onClick={() => toggleColor('yellow')} />
              </div>
              <div className="green-button">
                  <img src={greenButton} alt="Green Light" onClick={() => toggleColor('green')} />
              </div>
              <div className="breadboard">
                  <img className="img-hues" src={breadboard} alt="Light Switch" />
              </div>
            </div>
            <div className="background">
                <div className="drum-set">
                    <img className="img-hues" src={drumset} />
                </div>
                <div className="seat-drum">
                    <img className="img-hues" src={seatdrum} />
                </div>
            </div>
            {/* Left. */}
            <div className="navigation-sidebar">
                
            </div>
        </div>
      
    </section>
  );

}