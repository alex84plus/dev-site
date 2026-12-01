import { Routes, Route, Navigate } from 'react-router';
import HomePage from './Pages/HomePage';
import AboutPage from './Pages/AboutPage';
import PortfolioPage from './Pages/PortfolioPage';
import ProjectsPage from './Pages/ProjectsPage';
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