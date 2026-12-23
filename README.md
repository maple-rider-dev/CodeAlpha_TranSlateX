<<<<<<< HEAD
# 🌍 TranSlateX

### Translate anything. Understand everything.

**TranSlateX** is a free, full-stack translation web application that helps people translate text between **79 languages** through a clean, responsive, and easy-to-use interface.

It includes useful tools such as automatic language detection, text-to-speech, translation history, and light/dark themes. You can run it locally without adding an API key.

> **Built with:** React · TypeScript · Vite · Python · FastAPI

---

## ✨ What can TranSlateX do?

| Feature | What it means |
|---|---|
| 🌐 **79 languages** | Translate text between a wide range of supported languages. |
| 🔎 **Automatic detection** | Let the app detect the language of your input automatically. |
| 🔤 **Smart language search** | Find languages by typing their names. The search also works without accents, such as `espanol` for Español. |
| 🔄 **Swap languages** | Switch the source and target languages, along with their text. |
| 📋 **Copy and download** | Copy a translation or save it as a `.txt` file. |
| 🔊 **Text-to-speech** | Listen to the original text or its translation. |
| ⭐ **Translation history** | Revisit previous translations and star your favourites. History is stored in your browser. |
| 🌙 **Light and dark themes** | Choose a theme or follow your device's system preference. |
| ⌨️ **Keyboard shortcut** | Press `Ctrl + Enter` (or `⌘ + Enter` on Mac) to translate. |
| 📱 **Responsive design** | Use the app on desktop, tablet, or mobile screens, down to 320px wide. |

The app also provides helpful messages for common problems, such as empty input, connection issues, server errors, timeouts, and provider quota limits.

---

## 🖥️ See how it works

1. Enter the text you want to translate.
2. Choose the language you are translating from, or select **Auto-detect**.
3. Choose the language you want to translate into.
4. Press **Translate**.
5. Copy, download, or listen to the result.

That's it!

---

## 🛠️ Technology behind the project

TranSlateX uses a separate frontend and backend. This makes the application easier to maintain and allows the browser to communicate with the translation service through the backend.

| Technology | How it is used |
|---|---|
| **React 18** | Builds the user interface. |
| **TypeScript** | Adds type safety to the frontend code. |
| **Vite** | Runs the frontend development server and creates production builds. |
| **Python** | Powers the backend application. |
| **FastAPI** | Creates the API that connects the frontend to translation providers. |
| **Pydantic** | Validates API request and response data. |
| **httpx** | Sends requests to translation providers. |
| **pytest** | Tests the backend API. |
| **Vitest + React Testing Library** | Tests frontend components and behaviour. |

### How the application works

```text
        You enter text
              |
              v
      React + TypeScript
        (Frontend)
              |
              v
        FastAPI Backend
          (Python)
              |
              v
     Translation Provider
       MyMemory / Google
              |
              v
      Translated result
              |
              v
       Shown in the app
```

The frontend sends translation requests to the FastAPI backend. The backend contacts the selected translation provider and returns the result to the app.

**Security note:** Provider API keys are kept on the backend and are not sent to the browser.

---

## 🌐 Translation providers

TranSlateX supports two translation providers:

| Provider | Default behaviour | API key |
|---|---|---|
| [MyMemory](https://mymemory.translated.net/doc/spec.php) | Used by default | Not required |
| [Google Cloud Translation v2](https://cloud.google.com/translate/docs/reference/rest/v2/translate) | Used when a Google key is configured | Required; paid service |

### A small engineering challenge

The MyMemory provider limits each request to **500 bytes**. To handle longer text, the backend splits it into smaller pieces, translates those pieces in parallel, and joins the results while preserving line breaks.

Anonymous MyMemory usage is limited to approximately **5,000 characters per day per IP address**. Setting `MYMEMORY_EMAIL` can raise the limit to approximately **50,000 characters**. These are provider limits, not limits created by TranSlateX.

---

## 🚀 Run TranSlateX on your computer

Want to try the project yourself or explore the code? Follow these steps.

### 1. Install the requirements

Make sure you have:

- **Python 3.10 or newer**
- **Node.js 18 or newer**
- **npm** (usually installed with Node.js)
- **Git** (optional, if you want to clone the repository)

Check your versions in a terminal:

```bash
python --version
node --version
npm --version
```

### 2. Get the project

If you have Git installed, open a terminal and run:

```bash
git clone https://github.com/maple-rider-dev/CodeAlpha_TranSlateX.git
cd CodeAlpha_TranSlateX
```

Alternatively, download the repository as a ZIP from GitHub and extract it.

### 3. Start the backend

Open a terminal in the project's main folder.

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate it on **Windows PowerShell**:

```powershell
.\.venv\Scripts\Activate.ps1
```

On **macOS or Linux**:

```bash
source .venv/bin/activate
```

Install the Python packages:

```bash
pip install -r requirements.txt
```

Start the backend server:

```bash
uvicorn app.main:app --app-dir backend --reload
```

If it starts successfully, the backend will be available at:

- API: http://localhost:8000
- Interactive API documentation: http://localhost:8000/docs

**Keep this terminal running.**

### 4. Start the frontend

Open a **second terminal** in the project folder. Move into the frontend folder:

```bash
cd frontend
```

Install the frontend packages:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Open this address in your browser:

**http://localhost:5173**

🎉 TranSlateX should now be running locally!

> **Important:** Both the backend and frontend terminals must remain open while you use the app.

---

## ⚙️ Optional configuration

You do not need an API key for the default MyMemory provider.

If you want to change settings, copy `.env.example` to `backend/.env` and edit the values:

| Setting | Purpose | Default |
|---|---|---|
| `MYMEMORY_EMAIL` | Email used to increase the MyMemory free daily quota | Empty |
| `GOOGLE_TRANSLATE_API_KEY` | Enables Google Cloud Translation when configured | Empty |
| `FRONTEND_ORIGINS` | Allowed frontend origins for CORS | `http://localhost:5173,http://127.0.0.1:5173` |
| `MAX_TEXT_LENGTH` | Maximum input length for a translation | `5000` |
| `REQUEST_TIMEOUT` | Maximum provider request time in seconds | `15` |

Keep secret keys in the backend environment file. **Never commit real API keys or passwords to GitHub.**

---

## 🔌 API endpoints

The backend provides three main endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Checks whether the backend is running. |
| `GET` | `/api/languages` | Returns the supported languages. |
| `POST` | `/api/translate` | Translates the submitted text. |

You can explore and try these endpoints through the interactive API documentation:

http://localhost:8000/docs

---

## 🧪 Run the tests

Tests help check that the application works as expected.

### Backend tests

Run this from the project root, with your Python virtual environment activated:

```bash
pytest
```

### Frontend tests

Move into the frontend folder:

```bash
cd frontend
npm test
```

### Create a production frontend build

While inside the frontend folder, run:

```bash
npm run build
```

The tests use mocked translation providers, so the automated test suite does not need to contact the real translation services.

---

## 📁 Project structure

Here is a simplified view of the important folders and files:

```text
CodeAlpha_TranSlateX/
│
├── backend/
│   ├── app/
│   │   ├── config.py                 # Application settings
│   │   ├── languages.py              # Supported languages
│   │   ├── main.py                   # FastAPI routes and error handling
│   │   ├── schemas.py                # API data validation
│   │   └── services/
│   │       └── translator.py         # Translation providers and text splitting
│   └── tests/
│       └── test_api.py               # Backend tests
│
├── frontend/
│   ├── public/                       # Public assets
│   └── src/
│       ├── App.tsx                   # Main translator interface
│       ├── components/               # Reusable UI components
│       ├── hooks/                    # Theme and speech hooks
│       ├── services/                 # API communication
│       ├── utils/                    # Helper functions
│       └── styles.css                # Application styles
│
├── .env.example                      # Example backend configuration
├── pytest.ini                        # pytest configuration
├── requirements.txt                  # Python dependencies
└── README.md                         # Project documentation
```

---

## ♿ Accessibility and user experience

The project also focuses on making the interface comfortable and accessible:

- Keyboard-friendly language selection and navigation.
- Screen-reader labels and live announcements.
- Visible focus states.
- Reduced-motion support.
- Responsive layouts for small screens.
- Clear feedback for loading, success, and error states.

---

## 🎯 What I learned from building this project

Building TranSlateX helped me practise and understand:

- Creating a full-stack application with React and FastAPI.
- Designing REST API endpoints.
- Connecting a frontend to external APIs through a backend.
- Validating user input and handling API errors.
- Working with asynchronous Python requests.
- Splitting and processing long text without losing line breaks.
- Managing frontend state with React.
- Building responsive and accessible user interfaces.
- Writing automated tests for frontend and backend code.
- Keeping API keys on the server instead of exposing them in the browser.

---

## 👨‍💻 About the developer

Hi, I'm **Rohan**, a developer interested in building practical applications and learning through real-world projects.

TranSlateX was built as part of my **CodeAlpha internship**. It gave me an opportunity to work across frontend development, backend API design, integration, testing, and user experience.

I'm open to feedback, collaboration, internships, and software development opportunities.

---

## 🤝 Feedback and contributions

Found a bug or have an idea to improve TranSlateX?

- Open an issue to report a problem or suggest a feature.
- Fork the repository and submit a pull request.
- Share feedback about the user experience.

Contributions and suggestions are welcome!

---


<p align="center">
  <b>🌍 TranSlateX — Breaking language barriers, one translation at a time.</b>
</p>
=======
# CodeAlpha_TranSlateX
🌍 A full-stack translation platform supporting 79 languages, built with React, TypeScript &amp; FastAPI. Features auto-detection, text-to-speech, translation history, and secure API integration.
>>>>>>> 03e362c5286205aba3ac9321a9cb0a3bd82a00c7
