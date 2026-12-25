/** Opt-in React island: absent roots are intentionally ignored. */
import { createRoot } from 'react-dom/client';
import AnalyticsDashboard from './AnalyticsDashboard';

const root = document.getElementById('react-analytics-dashboard-root');
if (root) createRoot(root).render(<AnalyticsDashboard />);
