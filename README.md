#  IdeaHub

Share Ideas. Connect People. Build Together.

IdeaHub is a community-driven platform designed to help people share, discover, and explore ideas in one place.

The goal is to create a space where creativity, collaboration, and innovation can grow through sharing ideas.

##  Features

- Propose ideas, reviewed by an admin before publishing
- Vote and comment on ideas
- Public chat
- User authentication and profiles
- Project and Event categories

##  Tech Stack

Frontend: React 19, Tailwind CSS 4, React Router, Lucide React, Vite

Backend: Python, FastAPI, SQLite

##  Project Structure
IdeaHub/
├── backend/
├── components/
├── logo/
├── pages/
├── src/
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js

##  Getting Started

### 1. Clone the repositorygit clone https://github.com/mariamimeche/IdeaHub.git
cd IdeaHub

### 2. Run the backendcd backend
pip install fastapi uvicorn bcrypt PyJWT
uvicorn main:app —reload

### 3. Run the frontend (in a second terminal, from the project root)npm install
npm run dev

Open http://localhost:5173

##  Demo Accounts

| Role | Email | Password |
|——|-——|-———|
| Admin | admin@gmail.com | admin123 |
| Member | maria@gmail.com | 123456 |

##  Project Status

Currently under development.

—

Made with 💙 by the IdeaHub team.
