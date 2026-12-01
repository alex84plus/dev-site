import { useEffect } from 'react';
import './Styles/theme.css';

export default function PortfolioPage() {
    useEffect(() => {
        document.title = 'Portfolio - My Site';
    }, []);

    return (
        <section className="portfolio-page">
            <div className="portfolio-page-content">
                <h1>My Portfolio</h1>
            </div>
        </section>
    )
}