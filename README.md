🌟 My Portfolio

Welcome to my portfolio website, built with Vite, React, and Tailwind CSS! This project showcases my work, projects, and skills in a modern and responsive design.

🚀 Tech Stack

React (with Vite for fast development)

Tailwind CSS (for styling)

Render (For Deployment)

🔐 Chatbot setup

The site is a Render Static Site (never sleeps). The chatbot's API runs on a separate Render Web Service (`server.js`), which calls Groq with `GROQ_API_KEY` from the server environment, so the key never reaches the browser.

- Local: copy `.env.example` to `.env`, set `GROQ_API_KEY`, run `npm run dev`. The chat API runs inside the dev server.
- Render Web Service (chat API): build `npm ci && npm run build`, start `npm start`. Environment: `GROQ_API_KEY`. Optional: `ALLOWED_ORIGINS` (defaults to `https://ekagragupta.com,https://www.ekagragupta.com`).
- Render Static Site (the website, with the custom domain): build `npm ci && npm run build`, publish directory `dist`. Environment: `VITE_CHAT_API_URL` = the Web Service URL, for example `https://your-service.onrender.com`. This URL is public, so a `VITE_` name is fine for it.
- On Render's free plan the Web Service sleeps when idle. The site pings it on page load, and the chat shows a "waking up" note if the first answer is slow.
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