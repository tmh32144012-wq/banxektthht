import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Header from './components/Header';
import Footer from './components/Footer';
import LeadModal from './components/LeadModal';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import CarDetailPage from './pages/CarDetailPage';
import ComparePage from './pages/ComparePage';
import TestDrivePage from './pages/TestDrivePage';
import DepositPage from './pages/DepositPage';
import TradeInPage from './pages/TradeInPage';
import ShowroomsPage from './pages/ShowroomsPage';
import { AccountPage, LoginPage } from './pages/AuthAndAccountPages';

const FinancePage = lazy(() => import('./pages/FinancePage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const Studio3DPage = lazy(() => import('./pages/Studio3DPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const TechnologyPage = lazy(() => import('./pages/TechnologyPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const OffersPage = lazy(() => import('./pages/OffersPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function LayoutRoutes() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <>
      <ScrollToTop />
      <Header />
      <main>
        <Suspense fallback={<div className="container section"><div className="panel">Đang tải phân hệ...</div></div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/xe" element={<CatalogPage />} />
            <Route path="/xe/:slug" element={<CarDetailPage />} />
            <Route path="/so-sanh" element={<ComparePage />} />
            <Route path="/du-toan-lan-banh" element={<FinancePage defaultTab="onroad" />} />
            <Route path="/tra-gop" element={<FinancePage defaultTab="installment" />} />
            <Route path="/lai-thu" element={<TestDrivePage />} />
            <Route path="/dat-coc" element={<DepositPage />} />
            <Route path="/thu-cu-doi-moi" element={<TradeInPage />} />
            <Route path="/studio-3d" element={<Studio3DPage />} />
            <Route path="/gioi-thieu" element={<AboutPage />} />
            <Route path="/cong-nghe" element={<TechnologyPage />} />
            <Route path="/dich-vu" element={<ServicesPage />} />
            <Route path="/uu-dai" element={<OffersPage />} />
            <Route path="/showroom" element={<ShowroomsPage />} />
            <Route path="/dang-nhap" element={<LoginPage />} />
            <Route path="/tai-khoan" element={<AccountPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route
              path="*"
              element={
                <div className="container section" style={{ textAlign: 'center' }}>
                  <div className="panel" style={{ maxWidth: 520, margin: '0 auto', padding: 40 }}>
                    <p className="eyebrow">404 · Không tìm thấy trang</p>
                    <h2 style={{ margin: '0 0 12px', color: 'var(--navy)' }}>Đường dẫn không tồn tại</h2>
                    <Link to="/" className="btn btn--cta">Quay về Trang chủ MUCARDI</Link>
                  </div>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </main>
      {!isAdmin && <Footer />}
      <LeadModal />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <LayoutRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
