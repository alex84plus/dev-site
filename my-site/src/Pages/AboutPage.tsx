import { useEffect } from 'react';
import './Styles/theme.css';

export default function AboutPage() {
    useEffect(() => {
        document.title = 'About - My Site';
    }, []);

    return (
        <section className="about-page">
            <div className="about-page-content">
                <h1>About Me</h1>
            </div>
        </section>
    )
}