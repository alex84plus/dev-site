import { Routes, Route, Navigate } from 'react-router';
import HomePage from './Pages/HomePage.tsx';
import AboutPage from './Pages/AboutPage.tsx';
import PortfolioPage from './Pages/PortfolioPage.tsx';
import ProjectsPage from './Pages/ProjectsPage.tsx';
// Site has several parts.
// An interactive homepage, an about section, an art portfolio page, and a projects page!

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/portfolio" element={<PortfolioPage />} />
      <Route path="/projects" element={<ProjectsPage />} />
    </Routes>
  );
}