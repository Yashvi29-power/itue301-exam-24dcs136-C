import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';

const AgentPanel = lazy(() => import('./pages/AgentPanel'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-bg">
          <div className="ambient-glow glow-1" />
          <div className="ambient-glow glow-2" />
          <NavBar />
          <main className="main-container">
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route
                path="/book"
                element={
                  <ProtectedRoute>
                    <BookParcelPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-parcels"
                element={
                  <ProtectedRoute>
                    <MyParcelsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/agent"
                element={
                  <ProtectedRoute>
                    <Suspense
                      fallback={
                        <div className="state-box glass-panel">
                          <p>Loading agent tools...</p>
                        </div>
                      }
                    >
                      <AgentPanel />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
