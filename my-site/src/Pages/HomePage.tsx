import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import './Styles/theme.css';


export default function HomePage() {
 const navigate = useNavigate();
  useEffect(() => {
    document.title = 'Home - My Site';
  }, []);

  const computerClick = (event: React.MouseEvent<HTMLImageElement>) => {
    navigate('/projects');
  };

  return (
    <section className="home-page">
        {/* Home page is made of two sections, 
        an interactive art based navigation interface
        and a regular navigation bar sidebar. */}

        <div className="home-page-content">
            {/* Right. */}
            <div className="interface">
                <div className="computer-screen">
                    <img src="/images/computer-screen.png" alt="Projects" onClick={computerClick} />
                </div>
                <div className="computer-light">
                    <img src="/images/computer-light.png" alt="Projects" onClick={computerClick} />
                </div>
            </div>
            {/* Left. */}
            <div className="navigation-sidebar">
                
            </div>
        </div>
      
    </section>
  );

}