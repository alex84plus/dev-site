import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import './Styles/theme.css';

import computerScreen from '../assets/Art/computer-screen.png';
import computerLight from '../assets/Art/computer-light.png';
import { LightRopes } from './Components/LightRopes';



export default function HomePage() {
 const navigate = useNavigate();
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

        <LightRopes />

        <div className="home-page-content">
            {/* Right. */}
            <div className="interface">
                <div className="computer-screen">
                    <img src={computerScreen} alt="Projects" onClick={computerClick} />
                </div>
                <div className="computer-light">
                    <img src={computerLight} alt="Projects" onClick={computerClick} />
                </div>
            </div>
            {/* Left. */}
            <div className="navigation-sidebar">
                
            </div>
        </div>
      
    </section>
  );

}