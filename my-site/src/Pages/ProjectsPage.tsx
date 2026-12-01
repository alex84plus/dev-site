import { useEffect } from 'react';
import './Styles/theme.css';

export default function ProjectsPage() {
    useEffect(() => {
        document.title = 'Projects - My Site';
    }, []);

    return (
        <section className="projects-page">
            <div className="projects-page-content">
                <h1>My Projects</h1>
            </div>
        </section>
    )
}