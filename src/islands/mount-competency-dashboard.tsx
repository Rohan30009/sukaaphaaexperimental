import { createRoot } from 'react-dom/client';
import CompetencyDashboard from './CompetencyDashboard';

const el = document.getElementById('react-competency-dashboard-root');

if (el) {
  createRoot(el).render(<CompetencyDashboard />);
}
