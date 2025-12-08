# Voice-Enabled Task Tracker  
**A Full-Stack, Voice-Powered Task Manager with Kanban & List Views**

Live Demo: [https://your-app-url.vercel.app](https://your-app-url.vercel.app) *(replace with your actual link)*

![Demo Screenshot](./demo.png) *(optional: add a screenshot)*

## Features
- Voice command task creation (no typing!)
- Natural language parsing (title, status, priority, due date)
- Kanban board with drag & drop to change status
- List view toggle
- Advanced filtering & search (status, priority, due date)
- Responsive & beautiful UI
- 100% local AI – no OpenAI key needed
- Full CRUD operations
- Persistent storage with MongoDB

---

## 1. Project Setup

### Prerequisites
| Requirement           | Version / Note                                  |
|-----------------------|-------------------------------------------------|
| Node.js               | ≥ 18.x (LTS recommended)                        |
| npm / pnpm / yarn     | Any modern version                              |
| MongoDB               | MongoDB Atlas (free tier) or local instance     |
| Browser               | Chrome or Edge (best speech recognition support)|

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/voice-task-tracker.git
cd voice-task-tracker

# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
npm run dev

# Frontend (in a new terminal)
cd ../frontend
npm install
npm run dev
Environment Variables (backend/.env)
envPORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/taskdb
Run Locally




















ServiceCommandURLBackendnpm run devhttp://localhost:5000Frontendnpm run devhttp://localhost:5173
Open the frontend URL → your voice task manager is ready!

2. Tech Stack









































LayerTechnologyFrontendReact 18 + Vite + Tailwind CSSVoice RecognitionWeb Speech API (react-speech-recognition)NLP Parsingcompromise + chrono-node (100% local)BackendNode.js + ExpressDatabaseMongoDB + MongooseDate Handlingdate-fnsDrag & DropNative HTML5 Drag and DropDeploymentVercel (frontend) + Render/Railway (backend)
No external AI API keys required

3. API Documentation
Base URL: http://localhost:5000/api/tasks















































MethodEndpointDescriptionBody ExampleResponseGET/Get all tasks—[{ _id, title, status, priority, dueDate }]POST/Create task{ title, description?, status?, priority?, dueDate? }Created taskPUT/:idUpdate full taskSame fields as POSTUpdated taskPATCH/:idUpdate status (drag-drop){ status: "in-progress" }Updated taskDELETE/:idDelete task—{ message: "deleted" }
All dates are stored as native MongoDB Date objects.

4. Key Decisions & Assumptions

Voice parsing is 100% local using compromise + chrono-node → zero cost, instant, private
Due dates stored as real Date objects (not strings) for accurate overdue detection
Single reusable Form component for Create, Edit, and Voice confirmation
Client-side filtering (fast for <10k tasks)
No authentication – single-user local app (as per assignment scope)
Drag & drop uses native HTML5 API – lightweight and reliable
No email integration – out of scope for this assignment


5. AI Tools Used During Development






























ToolUsed ForImpactGrok (xAI)Primary coding partner – full project architecture, debugging, UI, logic~90% of codeChatGPT-4oCross-checking date parsing, React rendering bugs, error resolutionCritical fixesClaude 3.5Suggested local NLP alternatives, improved voice parsing logicBetter than OpenAICursorLocal IDE assistance for rapid iterationMinor help
Key Insight: Local NLP libraries (compromise + chrono-node) are more than sufficient and outperform paid APIs for structured task parsing.

Voice Commands That Work
Try saying:

"Buy groceries due tomorrow priority high"
"Finish React project by Friday and it is important"
"Call mom about dinner"
"Submit assignment due next Monday"

→ Opens a confirmation form with everything pre-filled!

Built with passion using modern full-stack tools and AI assistance.
Ready to deploy?
→ Frontend: vercel --prod
→ Backend: Deploy to Render.com (free tier)
Congratulations — you just built a production-grade voice assistant task manager!
