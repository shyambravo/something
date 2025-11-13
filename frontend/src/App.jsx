import { Routes, Route } from 'react-router-dom'
import UploadPage from './pages/Upload.jsx'
import ViewerPage from './pages/Viewer.jsx'
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<UploadPage />} />
      <Route path="/viewer" element={<ViewerPage />} />
    </Routes>
  )
}
