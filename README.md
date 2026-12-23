# 🌍 TranSlateX

### Breaking Language Barriers, One Translation at a Time.

<p align="center">
  **A Modern Full-Stack Translation Web Application**
  <br/>
  Translate text across 79 languages with automatic language detection, text-to-speech, translation history, and a clean, responsive interface.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-Build%20Tool-646CFF?logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tests-34%20automated-success" />
</p>

---

## 🚀 About the Project

**TranSlateX** is a free, full-stack translation web application designed to make multilingual communication simple and accessible.

Unlike a basic translation interface, TranSlateX combines a modern React frontend with a Python FastAPI backend to provide a complete translation experience.

The application supports **79 languages** and includes automatic language detection, searchable language selection, text-to-speech, translation history, and light/dark themes.

One of the main engineering goals was to make the application reliable and user-friendly, even when network problems, provider limitations, or invalid inputs occur.

### ✨ Why TranSlateX?

- Simple and intuitive user experience.
- No API key required for the default translation provider.
- Secure backend architecture.
- Responsive design for desktop and mobile.
- Clear error handling instead of unexpected application crashes.

---

## 🎯 Key Features

| Feature | Description |
|---|---|
| 🌐 79 Languages | Translate between 79 supported languages. |
| 🤖 Auto Detection | Automatically detect the source language. |
| 🔎 Smart Search | Search languages with accent-insensitive matching. |
| 🔄 Language Swap | Swap source and target languages instantly. |
| 📋 Copy Translation | Copy translated text with instant feedback. |
| 📥 Download | Download translations as `.txt` files. |
| 🔊 Text-to-Speech | Listen to original and translated text. |
| ⭐ Translation History | Save, revisit, and star favourite translations. |
| 🌙 Dark & Light Mode | Theme switching with system preference support. |
| 📱 Responsive UI | Designed to work on screens as small as 320px. |
| ⌨️ Keyboard Shortcuts | Translate using `Ctrl + Enter` or `⌘ + Enter`. |
| ♿ Accessibility | Keyboard navigation, screen-reader labels, and reduced-motion support. |

---

## 🖥️ Application Preview

<!-- Add your actual application screenshots here -->

<p align="center">
  <i>Application screenshots coming soon.</i>
</p>

Suggested screenshots:
- Main translator interface
- Dark mode interface
- Language selection
- Translation history

---

## 🏗️ System Architecture

TranSlateX follows a frontend-backend architecture.

```text
              USER
                |
                v
       React + TypeScript
           FRONTEND
                |
                | HTTP Requests
                v
          Python FastAPI
            BACKEND
                |
                v
       Translation Service
                |
          +-----+-----+
          |           |
          v           v
       MyMemory     Google Cloud
         API        Translation
          |           |
          +-----+-----+
                |
                v
        Translated Response
                |
                v
         FRONTEND DISPLAY
```

### How does it work?

1. The user enters text and selects the target language.
2. The React frontend sends a request to the FastAPI backend.
3. The backend validates the request and communicates with the translation provider.
4. The provider returns the translated text.
5. The backend processes the response and sends it to the frontend.
6. The translated result appears in the application.

**Security:** Translation provider API keys stay on the backend and are never exposed directly to the browser.

---

## 🛠️ Tech Stack

### Frontend
- React 18
- TypeScript
- Vite
- CSS3
- React Hooks
- Vitest
- React Testing Library

### Backend
- Python
- FastAPI
- Pydantic
- HTTPX
- Uvicorn
- Pytest

### Translation Services
- MyMemory Translation API
- Google Cloud Translation v2 (optional)

---

## ⚙️ Interesting Engineering Challenges

### 1. Handling Long Text

The MyMemory API has a 500-byte request limit.

To handle longer input, I implemented a custom text-splitting mechanism that:

- Splits text into smaller chunks.
- Prioritizes paragraphs and sentences.
- Handles long words and individual characters when necessary.
- Translates multiple chunks asynchronously.
- Reassembles the translated text while preserving line breaks.

### 2. Secure API Integration

The browser never communicates directly with the translation provider.

Instead, all translation requests pass through the FastAPI backend, keeping provider credentials away from the frontend.

### 3. User-Friendly Error Handling

The application handles situations such as:

- Empty input.
- Internet connectivity problems.
- Provider quota limitations.
- Request timeouts.
- Unsupported language combinations.
- Invalid provider responses.

Instead of displaying confusing technical errors, TranSlateX provides understandable feedback.

### 4. Accessible User Experience

The interface supports keyboard navigation, ARIA labels, live announcements, visible focus states, and reduced-motion preferences.

---

## 🔌 Translation Providers

TranSlateX supports two translation providers:

| Provider | Usage | API Key |
|---|---|---|
| MyMemory | Default provider | Not required |
| Google Cloud Translation v2 | Optional alternative | Required |

By default, the application uses MyMemory.

If `GOOGLE_TRANSLATE_API_KEY` is configured in the backend environment, the application switches to Google Cloud Translation.

**Note:** Anonymous MyMemory usage has a daily provider-imposed quota of approximately 5,000 characters per IP address. Configuring `MYMEMORY_EMAIL` can increase this to approximately 50,000 characters.

---

## 🚀 Getting Started

Follow these instructions to run TranSlateX locally.

### Prerequisites

Install the following:

- Python 3.10 or newer
- Node.js 18 or newer
- npm
- Git (optional)

Check your installed versions:

```bash
python --version
node --version
npm --version
```

### 1. Clone the Repository

```bash
git clone https://github.com/maple-rider-dev/CodeAlpha_TranSlateX.git
```

Navigate into the project:

```bash
cd CodeAlpha_TranSlateX
```

### 2. Start the Backend

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

For macOS/Linux:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn app.main:app --app-dir backend --reload
```

Backend URLs:

- API: http://localhost:8000
- Interactive API documentation: http://localhost:8000/docs

**Keep this terminal running.**

### 3. Start the Frontend

Open another terminal in the project root.

Navigate into the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open your browser:

**http://localhost:5173**

🎉 Your TranSlateX application is now running!

---

## 🔐 Environment Configuration

The default MyMemory provider works without an API key.

For optional configuration, copy `.env.example` to `backend/.env`.

| Variable | Description |
|---|---|
| `MYMEMORY_EMAIL` | Email used to increase the MyMemory daily quota. |
| `GOOGLE_TRANSLATE_API_KEY` | Optional Google Cloud Translation API key. |
| `FRONTEND_ORIGINS` | Allowed frontend origins for CORS. |
| `MAX_TEXT_LENGTH` | Maximum permitted translation input length. |
| `REQUEST_TIMEOUT` | Translation provider request timeout. |

**Important:** Never upload your actual `.env` file, API keys, or credentials to GitHub.

---

## 🔗 API Endpoints

The FastAPI backend exposes three main endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend health and active provider. |
| GET | `/api/languages` | Retrieve supported languages. |
| POST | `/api/translate` | Translate submitted text. |

Explore the API interactively:

http://localhost:8000/docs

---

## 🧪 Testing

Quality and reliability are important parts of TranSlateX.

The project includes **34 automated tests**:

| Component | Testing Framework | Tests |
|---|---|---:|
| Backend | Pytest | 16 |
| Frontend | Vitest + React Testing Library | 18 |
| **Total** | | **34** |

### Run Backend Tests

From the project root:

```bash
pytest
```

### Run Frontend Tests

From the frontend directory:

```bash
npm test
```

### Build Frontend

```bash
npm run build
```

The translation providers are mocked during automated testing, so the tests do not require live translation API access.

---

## 📁 Project Structure

```text
CodeAlpha_TranSlateX/
│
├── backend/
│   ├── app/
│   │   ├── config.py
│   │   ├── languages.py
│   │   ├── main.py
│   │   ├── schemas.py
│   │   └── services/
│   │       └── translator.py
│   │
│   └── tests/
│       └── test_api.py
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── App.tsx
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── utils/
│       └── styles.css
│
├── requirements.txt
├── README.md
└── .gitignore
```

---

## 📚 Skills Demonstrated

Building TranSlateX provided practical experience with:

- Full-stack web application development.
- REST API development and integration.
- React component architecture and state management.
- TypeScript and Python development.
- Asynchronous backend processing.
- API request validation and error handling.
- Secure environment variable management.
- Responsive UI and accessibility.
- Automated frontend and backend testing.
- Git and GitHub project management.

---

## 👨‍💻 About the Developer

Hi! I'm **Rohan**, a developer passionate about building practical software solutions and exploring modern technologies.

I developed TranSlateX as part of my **CodeAlpha Internship**, applying my knowledge of frontend development, backend engineering, API integration, and software testing.

I'm continuously learning, building projects, and improving my engineering skills.

**Open to:** Software Development Opportunities · Internships · Collaboration

- GitHub: [@maple-rider-dev](https://github.com/maple-rider-dev)

---

## 🤝 Contributions & Feedback

Suggestions, feedback, and improvements are always welcome!

If you discover a bug or have an idea:

1. Open an issue.
2. Fork the repository.
3. Create a new branch.
4. Submit a pull request.

Let's make TranSlateX better together!

---

## 📄 License

Please check the repository for license information before reusing or distributing this project.

---

<p align="center">
  <b>🌍 TranSlateX</b>
  <br/>
  <i>Making communication across languages simpler.</i>
  <br/><br/>
  Built with ❤️ using React, TypeScript and FastAPI.
</p>
