# 🌐 TranSlateX — Translate Anything. Understand Everything.

\<p align="center">
&#x20; \<strong>A modern, full-stack multilingual translation platform built to make communication across languages effortless.\</strong>
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB](https://img.shields.io/badge/React-20232A?style=for-the-badge\&logo=react\&logoColor=61DAFB)" />
&#x20; \<img src="[https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge\&logo=typescript\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white](https://img.shields.io/badge/Python-3776AB?style=for-the-badge\&logo=python\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge\&logo=fastapi\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge\&logo=vite\&logoColor=white)" />
\</p>

\<p align="center">
&#x20; \<a href="#-overview">Overview\</a> •
&#x20; \<a href="#-features">Features\</a> •
&#x20; \<a href="#-tech-stack">Tech Stack\</a> •
&#x20; \<a href="#-installation">Installation\</a> •
&#x20; \<a href="#-architecture">Architecture\</a>
\</p>

---

## ✨ Overview

**TranSlateX** is a free, full-stack translation web application designed to simplify multilingual communication.

Supporting **79 languages**, it provides an intuitive workspace where users can translate text, detect languages automatically, listen to translated content, and access their translation history.

Built with a modern React + TypeScript frontend and a Python FastAPI backend, TranSlateX combines functionality, performance, and a clean user experience in one application.

### Why TranSlateX?

- 🌍 Break language barriers with multilingual translation.
- ⚡ Enjoy a clean and responsive translation experience.
- 🔊 Listen to translated text with text-to-speech.
- 🧠 Automatically identify the input language.
- 🕘 Access previous translations through history.
- 🎨 Switch between elegant light and dark themes.

---

## 🚀 Features

| Feature                    | Description                                            |
| -------------------------- | ------------------------------------------------------ |
| 🌍 79 Languages            | Translate between a wide range of supported languages. |
| 🔍 Auto Language Detection | Automatically identify the source language.            |
| 🔊 Text-to-Speech          | Listen to text using speech functionality.             |
| 📋 Copy Translation        | Quickly copy translated content.                       |
| 🕘 Translation History     | Keep track of previous translations.                   |
| 🌙 Dark & Light Mode       | Choose a comfortable visual experience.                |
| 📱 Responsive UI           | Designed for different screen sizes.                   |
| ⚡ FastAPI Backend          | Python-powered backend API.                            |

---

## 🖥️ Application Preview

\<p align="center">
&#x20; \<strong>TranSlateX — Your multilingual workspace\</strong>
\</p>

\<!-- Add your actual application screenshots here -->

\<p align="center">
&#x20; \<i>Application screenshots coming soon.\</i>
\</p>

---

## 🛠️ Tech Stack

TranSlateX uses a modern full-stack architecture.

### Frontend

- **React** — Component-based user interface.
- **TypeScript** — Type-safe JavaScript development.
- **Vite** — Fast frontend development and build tooling.
- **CSS3** — Responsive application styling.

### Backend

- **Python** — Backend application logic.
- **FastAPI** — REST API development.
- **Pydantic** — Data validation and schema management.

### Development Tools

- Git & GitHub
- npm
- Python Virtual Environment
- Pytest
- Vite

---

## 🏗️ Architecture

TranSlateX follows a frontend-backend architecture.

```text
             USER
               |
               ▼
       REACT FRONTEND
       (TypeScript + Vite)
               |
               ▼
        API REQUEST
               |
               ▼
       PYTHON BACKEND
           (FastAPI)
               |
               ▼
       TRANSLATION SERVICE
               |
               ▼
        API RESPONSE
               |
               ▼
       TRANSLATED OUTPUT
               |
               ▼
             USER
```

**How it works:**

1. The user enters text and selects the target language.
2. The frontend sends a request to the FastAPI backend.
3. The backend processes the translation request.
4. The translated result is returned to the frontend.
5. The user can copy, listen to, or revisit the translation.

---

## ⚙️ Installation & Setup

Follow these steps to run TranSlateX locally.

### Prerequisites

Make sure you have installed:

- Python 3.10+
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/maple-rider-dev/CodeAlpha_TranSlateX.git

cd CodeAlpha_TranSlateX
```

### 2. Set up the backend

```bash
cd backend

python -m venv venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r ../requirements.txt
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Open the local development URL displayed by Vite in your terminal.

---

## 📂 Project Structure

```text
CodeAlpha_TranSlateX/
│
├── backend/
│   └── app/
│       ├── services/
│       │   └── translator.py
│       ├── config.py
│       ├── languages.py
│       ├── main.py
│       └── schemas.py
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── utils/
│       ├── App.tsx
│       ├── main.tsx
│       └── styles.css
│
├── backend/tests/
├── .env.example
├── .gitignore
├── .gitattributes
├── pytest.ini
├── requirements.txt
└── README.md
```

---

## 🧪 Testing

Backend tests are included using Pytest.

From the project root:

```bash
pytest
```

---

## 🔮 Future Improvements

Some potential directions for future development:

- [ ] User authentication and personalized accounts.
- [ ] Document translation support.
- [ ] Voice input and real-time speech translation.
- [ ] Expanded translation provider integrations.
- [ ] Translation export functionality.
- [ ] Deployment with a production-ready infrastructure.

---

## 💡 What This Project Demonstrates

TranSlateX showcases practical full-stack software development skills:

- Building responsive frontend applications using React and TypeScript.
- Developing REST APIs using Python and FastAPI.
- Integrating frontend and backend services.
- Managing application state and browser storage.
- Implementing reusable UI components.
- Organizing a maintainable project structure.
- Writing and running automated backend tests.
- Using Git and GitHub for version control.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome!

1. Fork this repository.
2. Create a new feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

---

## 👨‍💻 Author

**Maple Rider Dev**

GitHub: [@maple-rider-dev](https://github.com/maple-rider-dev)

Project: [TranSlateX](https://github.com/maple-rider-dev/CodeAlpha_TranSlateX)

---

\<p align="center">   \<strong>🌐 TranSlateX\</strong>   \<br/>   \<i>Making the world more connected, one translation at a time.\</i>   \<br/>\<br/>   ⭐ If you find this project interesting, consider giving it a star! \</p>
