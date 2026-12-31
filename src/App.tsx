import { HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import CurtainIntro from './components/animations/CurtainIntro'
import PageTransition from './components/animations/PageTransition'
import CustomerLayout from './components/layout/CustomerLayout'
import AdminLayout from './components/layout/AdminLayout'
import ProtectedRoute from './components/ui/ProtectedRoute'
import AuthProvider from './context/AuthContext'
import Home from './pages/customer/Home'
import Rooms from './pages/customer/Rooms'
import Entertainment from './pages/customer/Entertainment'
import Facilities from './pages/customer/Facilities'
import About from './pages/customer/About'
import Contact from './pages/customer/Contact'
import Profile from './pages/customer/Profile'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/admin/Dashboard'
import ManageRooms from './pages/admin/ManageRooms'
import ManageReservations from './pages/admin/ManageReservations'
import ManageHalls from './pages/admin/ManageHalls'
import ManageShows from './pages/admin/ManageShows'
import ManageSeats from './pages/admin/ManageSeats'
import ManageTickets from './pages/admin/ManageTickets'

function AnimatedWebsite() {
  const location = useLocation()

  return (
    <PageTransition>
      <Routes location={location}>
        <Route element={<CustomerLayout />}>
          <Route index element={<Home />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/cinema" element={<Entertainment key="cinema" kind="cinema" />} />
          <Route path="/theatre" element={<Entertainment key="theatre" kind="theatre" />} />
          <Route path="/facilities" element={<Facilities />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Home />} />
        </Route>

        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="rooms" element={<ManageRooms />} />
            <Route path="reservations" element={<ManageReservations />} />
            <Route path="halls" element={<ManageHalls />} />
            <Route path="shows" element={<ManageShows />} />
            <Route path="seats" element={<ManageSeats />} />
            <Route path="tickets" element={<ManageTickets />} />
          </Route>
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
