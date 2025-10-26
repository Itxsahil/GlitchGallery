import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Gallery from "./pages/Gallery";
import ProtectedRoute from "./components/ProtectedRoute";
import "./App.css";

function App() {
  // Handle OAuth callback - clean URL after OAuth redirect
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const secret = urlParams.get("secret");
    const userId = urlParams.get("userId");

    // If OAuth params exist, clean the URL
    // The session is already created by Appwrite during OAuth
    if (secret && userId) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              {({ user }) => <Dashboard user={user} />}
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/gallery" replace />} />
        <Route path="*" element={<Navigate to="/gallery" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
