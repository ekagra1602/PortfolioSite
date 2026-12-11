🌟 My Portfolio

Welcome to my portfolio website, built with Vite, React, and Tailwind CSS! This project showcases my work, projects, and skills in a modern and responsive design.

🚀 Tech Stack

React (with Vite for fast development)

Tailwind CSS (for styling)

Render (For Deployment)

🔐 Chatbot setup

The chatbot calls Groq from the server, not the browser. `server.js` serves the built site and a rate-limited `/api/chat` endpoint that reads `GROQ_API_KEY` from the server environment.

- Local: copy `.env.example` to `.env`, set `GROQ_API_KEY`, run `npm run dev`.
- Render: deploy as a Web Service (not a Static Site). Build command `npm ci && npm run build`, start command `npm start`. Set `GROQ_API_KEY` under Environment.
- Never use a `VITE_` prefix for secrets. Vite puts every `VITE_` variable into the public JavaScript, even if `.env` is gitignored.

📌 Features

Responsive design for all devices 📱💻

Fast loading with Vite ⚡

Dynamic components & animations ✨

Tailwind CSS for easy styling 🎨


📩 Contact
Feel free to connect with me on:

GitHub: ekagra1602

LinkedIn: https://www.linkedin.com/in/ekagra16/

Portfolio Live Demo: https://ekagragupta.com/