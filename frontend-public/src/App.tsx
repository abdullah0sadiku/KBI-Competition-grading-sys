import { Routes, Route } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Landing from './pages/Landing';
import Register from './pages/Register';
import Confirmation from './pages/Confirmation';

function App() {
  return (
    <AnimatePresence mode="wait">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/confirmation/:id" element={<Confirmation />} />
      </Routes>
    </AnimatePresence>
  );
}

export default App;
