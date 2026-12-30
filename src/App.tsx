import { HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import CurtainIntro from './components/animations/CurtainIntro'
import PageTransition from './components/animations/PageTransition'
import CustomerLayout from './components/layout/CustomerLayout'
import ProtectedRoute from './components/ui/ProtectedRoute'
import AuthProvider from './context/AuthContext'
import Home from './pages/customer/Home'
import Rooms from './pages/customer/Rooms'
import Facilities from './pages/customer/Facilities'
import About from './pages/customer/About'
import Contact from './pages/customer/Contact'
import Profile from './pages/customer/Profile'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/admin/Dashboard'

function AnimatedWebsite() {
  const location = useLocation()

  return (
    <PageTransition>
      <Routes location={location}>
        <Route element={<CustomerLayout />}>
          <Route index element={<Home />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/facilities" element={<Facilities />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/admin" element={<Dashboard />} />
          </Route>
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </PageTransition>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <CurtainIntro />
        <AnimatedWebsite />
      </HashRouter>
    </AuthProvider>
  )
}
