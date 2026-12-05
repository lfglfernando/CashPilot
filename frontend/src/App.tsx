
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProductProfit from "./pages/ProductProfit";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/Profile";
import CompareProducts from "./pages/CompareProducts";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Transactions from "./pages/Transactions";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <Navbar />
              <Home />
            </>
          }
        />

        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<Register />} />
        <Route path="/calculators/product-profit" element={<ProductProfit />} />
        <Route path="/products/compare" element={<CompareProducts />} />
        <Route path="/profile" element={<Profile />} />
          
          {/*Protect Dashboard Route */}
          {<Route
            path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
          />}

        {/* Protect Transactions Route */}
        {<Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          }
        />}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
