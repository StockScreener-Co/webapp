import './App.scss';
import { Footer } from './components/Footer/Footer';
import { Sidebar } from './components/Sidebar/Sidebar';
import { Header } from './components/Header/Header';
import { Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage/HomePage';
import { InstrumentPage } from './pages/InstrumentPage/InstrumentPage';
import { ScreenerPage } from './pages/ScreenerPage/ScreenerPage';
import { PortfolioPage } from './pages/PortfolioPage/PortfolioPage';
import { TransactionsPage } from './pages/TransactionsPage/TransactionsPage';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { RegistrationPage } from './pages/RegistrationPage/RegistrationPage';
import { useAuth } from './context/AuthContext';

function App() {
  const { isLoggedIn } = useAuth();

  return (
    <div className={`App ${isLoggedIn ? 'App--with-sidebar' : ''}`}>
      <div className="App__container-wrapper">
        {isLoggedIn && <Sidebar />}
        <div className="App__content-area">
          <Header />
          <div className="App__main">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/instrument/:id" element={<InstrumentPage />} />
              <Route path="/screener" element={<ScreenerPage />} />
              <Route path="/portfolio/:id/transactions" element={<TransactionsPage />} />
              <Route path="/portfolio/:id" element={<PortfolioPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/registration" element={<RegistrationPage />} />
            </Routes>
          </div>
          {!isLoggedIn && <Footer />}
        </div>
      </div>
    </div>
  );
}

export default App;
