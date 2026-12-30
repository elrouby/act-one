
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import './layout.css'

export default function CustomerLayout() {
  return (
    <div className="customer-layout">

      <Navbar />

      <main className="customer-content">
        <Outlet />
      </main>

      <Footer />

    </div>
  )
}
