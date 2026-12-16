import { Routes, Route, Navigate } from 'react-router-dom';

import { useAuth } from './AuthContext.jsx';

import Layout from '../components/Layout.jsx';

import Home from '../pages/Home.jsx';
import IdeaDetails from '../pages/IdeaDetails.jsx';
import Login from '../pages/Login.jsx';
import Signup from '../pages/Signup.jsx';
import Profile from '../pages/Profile.jsx';
import MyIdeas from '../pages/MyIdeas.jsx';
import ProposeIdea from '../pages/ProposeIdea.jsx';
import Admin from '../pages/Admin.jsx';
import Chat from '../pages/Chat.jsx';

function Guard({ children, admin }) {
  const { user, loading } = useAuth();

  if (loading)
    return <p className="center">Loading…</p>;

  if (!user)
    return <Navigate to="/login" replace />;

  if (admin && user.role !== 'admin')
    return <Navigate to="/" replace />;

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>

        <Route path="/" element={<Home />} />

        <Route path="/idea/:id" element={<IdeaDetails />} />

        <Route path="/chat" element={<Chat />} />

        <Route path="/login" element={<Login />} />

        <Route path="/signup" element={<Signup />} />

        <Route
          path="/profile"
          element={
            <Guard>
              <Profile />
            </Guard>
          }
        />

        <Route
          path="/my-ideas"
          element={
            <Guard>
              <MyIdeas />
            </Guard>
          }
        />

        <Route
          path="/propose"
          element={
            <Guard>
              <ProposeIdea />
            </Guard>
          }
        />

        <Route
          path="/propose/:id"
          element={
            <Guard>
              <ProposeIdea />
            </Guard>
          }
        />

        <Route
          path="/admin"
          element={
            <Guard admin>
              <Admin />
            </Guard>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />

      </Route>
    </Routes>
  );
}