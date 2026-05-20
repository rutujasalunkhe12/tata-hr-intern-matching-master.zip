import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import InternsList from './pages/InternsList';
import AddIntern from './pages/AddIntern';
import InternDetail from './pages/InternDetail';
import GuidesList from './pages/GuidesList';
import AddEditGuide from './pages/AddEditGuide';
import GuideDetail from './pages/GuideDetail';
import Waitlist from './pages/Waitlist';
import ImportResults from './pages/ImportResults';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/interns" element={<InternsList />} />
          <Route path="/interns/new" element={<AddIntern />} />
          <Route path="/interns/:id" element={<InternDetail />} />
          <Route path="/guides" element={<GuidesList />} />
          <Route path="/guides/new" element={<AddEditGuide />} />
          <Route path="/guides/:id" element={<GuideDetail />} />
          <Route path="/guides/:id/edit" element={<AddEditGuide />} />
          <Route path="/waitlist" element={<Waitlist />} />
          <Route path="/interns/import-results" element={<ImportResults />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
