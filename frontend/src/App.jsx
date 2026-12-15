import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import CMPPublicSite from './components/cmp/CMPPublicSite';
import Admin from './pages/Admin';
function PageLanguage() {
  const { pathname } = useLocation();
  useEffect(() => {
    const isPublic = pathname === '/';
    document.documentElement.lang = isPublic ? 'en' : 'id';
    document.title = isPublic ? 'PT Cipta Maju Persada' : 'Panel Admin | PT Cipta Maju Persada';
  }, [pathname]);
  return null;
}

export default function App() {
  return <BrowserRouter><PageLanguage /><Routes><Route path="/" element={<CMPPublicSite />} /><Route path="/admin" element={<Admin />} /><Route path="/login" element={<Admin />} /></Routes></BrowserRouter>;
}
