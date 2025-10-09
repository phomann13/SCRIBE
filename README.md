# SCRIBE
RAG Power AI Study Tool

## Backend (FastAPI)

1) Create and populate `.env` from `.env.example`.

```bash
cd /home/parker/SCRIBE
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

API:
- POST `/api/ingest/documents` multipart form field `files`: one or more documents
- POST `/api/chat/query` body `{ "message": "...", "topK": 5, "sessionId": "optional" }`
- POST `/api/study/guide` body `{ "topic": "...", "topK": 10, "sessionId": "optional" }` - generates interactive study guides with self-check questions
- POST `/api/study/questions` body `{ "topic": "...", "topK": 10, "numQuestions": 10, "sessionId": "optional" }`
- POST `/api/study/comprehension-check` body `{ "topic": "...", "studyGuideContent": "...", "topK": 10, "sessionId": "optional" }` - generates comprehension questions based on study guide
- POST `/api/study/check-answer` body `{ "question": "...", "studentAnswer": "...", "context": "...", "sessionId": "optional" }` - AI-powered answer checking with scoring and feedback
- POST `/api/study/learning-progress` body `{ "sessionId": "...", "topic": "...", "studyGuideId": 1, "comprehensionScore": 0.8, "interactions": 5 }` - tracks learning progress and provides recommendations
- GET `/api/user/profile/{sessionId}` - user profile and stats
- GET `/api/user/documents/{sessionId}` - uploaded documents
- GET `/api/user/chat-history/{sessionId}` - chat sessions
- GET `/api/user/generated-content/{sessionId}` - saved study guides/questions
- GET `/api/user/chat-messages/{sessionId}/{chatSessionId}` - specific chat history
- POST `/api/admin/wipe-all-data?confirm=true` - wipe all system data
- POST `/api/admin/wipe-user-data/{sessionId}?confirm=true` - wipe specific user data
- GET `/api/admin/data-stats` - system data statistics

## Frontend (Vite + React + MUI)

```bash
cd /home/parker/SCRIBE/frontend
# Ensure Node matches engines (Node 20.19+ or 22.12+). With nvm:
# nvm install
# nvm use
npm install
npm run dev
```

Pages:
- **Upload**: drag & drop or select PDF/DOCX/PPTX/TXT/CSV files for ingestion
- **Study Guide**: enter topic to generate interactive guide with self-check questions and "think about it" prompts
- **Practice Questions**: enter topic to generate mixed question set with "Reveal Answer" functionality
- **Chat**: conversational Q&A about uploaded documents with scrolling interface
- **My Study Guides**: view and search previously generated study guides
- **My Practice Questions**: view and search previously generated practice questions

## Learning-Focused Features

### Interactive Study Guides
- **Self-Check Questions**: Embedded throughout the guide to test understanding
- **Think About It Prompts**: Encourage critical thinking and reflection
- **Connection Questions**: Link concepts together for deeper understanding
- **Application Scenarios**: Real-world examples to apply knowledge

### Comprehension Assessment
- **Comprehension Check**: Generate questions based on study guide content
- **Difficulty Levels**: Beginner, intermediate, and advanced questions
- **Learning Objectives**: Clear goals for each study session
- **Deep Understanding**: Questions test application, not memorization

### AI-Powered Answer Checking
- **Automatic Scoring**: AI evaluates student answers (0-100%)
- **Constructive Feedback**: Detailed feedback on what's correct and what to improve
- **80% Threshold**: Answers scoring 80%+ are marked as correct
- **Real-time Assessment**: Immediate feedback after submitting answers

### Learning Progress Tracking
- **Comprehension Scores**: Track understanding based on correct answers
- **Interaction Count**: Measure active engagement with questions
- **Personalized Recommendations**: AI-driven suggestions for improvement
- **Progress Visualization**: Real-time display of checked answers and correct responses

### User Data Management
- **Session Persistence**: Automatic session ID generation and localStorage storage
- **Document History**: Track all uploaded documents with metadata
- **Chat History**: Save and retrieve previous chat conversations
- **Generated Content**: Store study guides, practice questions, and answer checks
- **Data Statistics**: Admin endpoints for system monitoring and data management

### Document Processing
- **Multi-Format Support**: PDF, DOCX, PPTX, TXT, and CSV file ingestion
- **Intelligent Chunking**: Document parsing with semantic chunking for optimal RAG
- **Vector Storage**: FAISS-based vector database for semantic search
- **CSV Processing**: Specialized parsing for tabular data into readable text format

### Frontend Features
- **Responsive Design**: Material-UI components with mobile-friendly interface
- **Interactive Components**: Accordions, chips, alerts, and progress indicators
- **Markdown Rendering**: ReactMarkdown for rich text display with custom styling
- **Real-time Updates**: Dynamic UI updates based on user interactions
- **Session Management**: Automatic session persistence across browser refreshes
- **Answer Reveal**: Toggle functionality for practice question answers
- **Progress Visualization**: Visual chips showing learning metrics and progress

### AI & RAG Capabilities
- **OpenAI Integration**: GPT-4o-mini for chat and text-embedding-3-large for vectorization
- **Retrieval-Augmented Generation**: Context-aware responses using uploaded documents
- **Semantic Search**: FAISS vector similarity search for relevant content retrieval
- **Intelligent Chunking**: Optimal document segmentation for RAG performance
- **Context-Aware Responses**: AI answers based on retrieved document chunks
- **Answer Evaluation**: AI-powered assessment of student responses with scoring

## Technical Architecture

### Backend Stack
- **FastAPI**: Modern Python web framework with automatic API documentation
- **SQLAlchemy**: ORM for database operations with PostgreSQL/SQLite support
- **FAISS**: Facebook AI Similarity Search for vector database operations
- **OpenAI API**: GPT models for chat and embedding generation
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server for production deployment

### Frontend Stack
- **React 18**: Modern React with hooks and functional components
- **Vite**: Fast build tool and development server
- **Material-UI (MUI)**: Comprehensive component library
- **React Router**: Client-side routing
- **ReactMarkdown**: Markdown rendering with custom styling
- **Axios**: HTTP client for API communication

### Database Schema
- **Users**: Session management and user tracking
- **Documents**: File metadata and chunk information
- **ChatSessions**: Chat conversation tracking
- **ChatMessages**: Individual chat messages with sources
- **GeneratedContent**: Study guides, questions, and answer checks

## System Architecture

### Overview
SCRIBE is a full-stack AI-powered study assistant built with modern web technologies. The system follows a microservices-inspired architecture with clear separation between frontend, backend, and data layers.

### Architecture Components

#### 1. Frontend Layer (React + Vite + MUI)
**Location**: `/frontend/`
**Purpose**: User interface and interaction layer

**Key Components**:
- **Study Guide Page** (`/src/pages/StudyGuide.tsx`): Interactive study guide generation with self-check questions
- **Practice Questions Page** (`/src/pages/PracticeQuestions.tsx`): Practice question generation with answer reveal
- **Chat Page** (`/src/pages/Chat.tsx`): Conversational interface with document context
- **Upload Page** (`/src/pages/Upload.tsx`): Document ingestion interface
- **My Study Guides** (`/src/pages/MyStudyGuides.tsx`): Saved study guide management
- **My Practice Questions** (`/src/pages/MyPracticeQuestions.tsx`): Saved practice question management

**Responsibilities**:
- User interface rendering and interaction
- Session management via localStorage
- API communication with backend
- Real-time UI updates and progress tracking
- Markdown rendering for study content

#### 2. Backend API Layer (FastAPI)
**Location**: `/backend/app/`
**Purpose**: Business logic, API endpoints, and service orchestration

**Key Components**:
- **Main Application** (`main.py`): FastAPI app initialization and CORS configuration
- **Ingest Router** (`routers/ingest.py`): Document upload and processing
- **Chat Router** (`routers/chat.py`): Conversational AI with RAG
- **Study Router** (`routers/study.py`): Study guide and practice question generation
- **User Router** (`routers/user.py`): User data and content management
- **Admin Router** (`routers/admin.py`): System administration and data management

**Responsibilities**:
- RESTful API endpoints
- Request validation and response formatting
- Business logic orchestration
- Error handling and logging
- Authentication and session management

#### 3. Service Layer
**Location**: `/backend/app/services/`
**Purpose**: Core business logic and external service integration

**Key Services**:
- **EmbeddingService** (`embeddings.py`): OpenAI API integration for text embeddings
- **ChatService** (`embeddings.py`): OpenAI GPT integration for chat responses
- **VectorStoreService** (`vector_store.py`): FAISS vector database management

**Responsibilities**:
- External API integration (OpenAI)
- Vector database operations
- Document parsing and chunking
- Embedding generation and similarity search

#### 4. Data Layer
**Location**: `/backend/app/models/` and `/backend/data/`
**Purpose**: Data persistence and management

**Components**:
- **Database Models** (`models/database.py`): SQLAlchemy ORM models
- **Session Management** (`db/session.py`): Database connection and session handling
- **Vector Store** (`data/index`): FAISS vector index file
- **Document Store** (`data/docs.jsonl`): Text chunk storage
- **SQLite Database** (`data/app.db`): Relational data storage

**Data Storage**:
- **Users**: Session IDs, creation timestamps
- **Documents**: File metadata, chunk counts, upload timestamps
- **ChatSessions**: Conversation tracking, last activity
- **ChatMessages**: Individual messages, sources, timestamps
- **GeneratedContent**: Study guides, practice questions, answer checks

#### 5. AI Integration Layer
**Purpose**: AI model integration and RAG pipeline

**Components**:
- **OpenAI Embeddings**: `text-embedding-3-large` for vector generation
- **OpenAI Chat**: `gpt-4o-mini` for response generation
- **FAISS Vector Search**: Semantic similarity search
- **Document Processing**: Multi-format parsing (PDF, DOCX, PPTX, CSV, TXT)

**RAG Pipeline**:
1. Document ingestion → Text extraction → Chunking → Embedding generation
2. Query processing → Query embedding → Vector search → Context retrieval
3. Response generation → Context + Query → GPT → Answer + Sources

### Data Flow Architecture

#### Document Ingestion Flow
```
Upload → Parse → Chunk → Embed → Store in FAISS → Save Metadata to DB
```

#### Query Processing Flow
```
User Query → Embed Query → Search FAISS → Retrieve Context → Generate Response
```

#### Study Guide Generation Flow
```
Topic → Search Documents → Generate Guide → Save to DB → Return to Frontend
```

### Technology Stack Integration

#### Backend Integration
- **FastAPI** ↔ **SQLAlchemy**: ORM for database operations
- **FastAPI** ↔ **OpenAI**: API client for AI services
- **FastAPI** ↔ **FAISS**: Vector database operations
- **SQLAlchemy** ↔ **SQLite/PostgreSQL**: Database persistence

#### Frontend Integration
- **React** ↔ **Axios**: HTTP client for API communication
- **React** ↔ **Material-UI**: Component library for UI
- **React** ↔ **React Router**: Client-side routing
- **React** ↔ **ReactMarkdown**: Markdown rendering

#### Cross-Layer Integration
- **Frontend** ↔ **Backend**: RESTful API communication
- **Backend** ↔ **Database**: ORM-based data persistence
- **Backend** ↔ **Vector Store**: FAISS-based similarity search
- **Backend** ↔ **OpenAI**: AI service integration

### Scalability Considerations

#### Horizontal Scaling
- **Frontend**: Stateless React app, can be deployed on CDN
- **Backend**: Stateless FastAPI services, can be load balanced
- **Database**: PostgreSQL for production scalability
- **Vector Store**: FAISS can be distributed across multiple instances

#### Performance Optimization
- **Caching**: Vector embeddings cached in FAISS index
- **Chunking**: Optimal document segmentation for RAG performance
- **Indexing**: FAISS provides fast similarity search
- **Lazy Loading**: Frontend components load on demand

### Security Architecture

#### Data Protection
- **Session Management**: Secure session ID generation and storage
- **API Validation**: Pydantic models for request/response validation
- **CORS Configuration**: Controlled cross-origin resource sharing
- **Environment Variables**: Secure configuration management

#### Privacy Considerations
- **Local Storage**: Session data stored client-side
- **Data Isolation**: User data separated by session ID
- **Admin Controls**: Data wiping capabilities for privacy compliance
- **No Persistent User Accounts**: Anonymous session-based architecture

## Tests

Backend:
```bash
cd /home/parker/SCRIBE
source .venv/bin/activate
pytest -q
```

Frontend (requires Node 20 or 22 for engine compatibility):
```bash
cd /home/parker/SCRIBE/frontend
npm run test:run
```

## Run the whole system (dev)

1) Create `.env` from `.env.example` and set `OPENAI_API_KEY`.

2) Start the backend API:
```bash
cd /home/parker/SCRIBE
source .venv/bin/activate
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

3) In a separate terminal, start the frontend (dev proxy forwards `/api` to `localhost:8000`):
```bash
cd /home/parker/SCRIBE/frontend
npm install
npm run dev
```

4) Open the app at `http://localhost:5173`.

Suggested flow:
1. **Upload Documents**: Go to Upload → add your `.pdf/.docx/.pptx/.txt/.csv` files
2. **Generate Study Guide**: Create interactive study guide with self-check questions
3. **Answer Questions**: Use "Check with AI" to get scored feedback on your answers
4. **Practice Questions**: Generate practice questions and use "Reveal Answer" to check understanding
5. **Chat with Documents**: Ask questions about your uploaded content using the chat interface
6. **Review Progress**: Check "My Study Guides" and "My Practice Questions" to review saved content
7. **Track Learning**: Monitor your comprehension scores and AI recommendations

## Environment Variables

Create a `.env` file in the project root with the following variables:

```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here

# Optional (with defaults)
DATABASE_URL=sqlite:///data/app.db
VECTOR_STORE_PATH=data/index
DOC_STORE_PATH=data/docs.jsonl
CHAT_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-large
```

## Configuration Notes

- **Vector Index**: Persists under `backend/data/`. Delete files there to reset.
- **Database**: SQLite at `backend/data/app.db` stores user sessions, documents, chat history, and generated content.
- **PostgreSQL**: Set `DATABASE_URL` for PostgreSQL instead of SQLite.
- **Session Management**: All endpoints support optional `sessionId` for user persistence.
- **Node.js**: Requires Node.js 20.19+ or 22.12+ for frontend development.
- **Python**: Requires Python 3.8+ for backend development.

## Troubleshooting

### Common Issues

**Backend won't start:**
- Ensure `.env` file exists with `OPENAI_API_KEY` set
- Check Python virtual environment is activated
- Verify all dependencies are installed: `pip install -r backend/requirements.txt`

**Frontend build errors:**
- Use correct Node.js version: `nvm install && nvm use`
- Clear node_modules: `rm -rf node_modules && npm install`
- Check for TypeScript errors: `npm run build`

**Database connection errors:**
- Ensure `backend/data/` directory exists
- Check file permissions for SQLite database
- For PostgreSQL, verify `DATABASE_URL` format

**FAISS/Vector store issues:**
- Delete `backend/data/index` to rebuild vector index
- Ensure FAISS is installed: `pip install faiss-cpu`
- Check document ingestion completed successfully

**AI features not working:**
- Verify OpenAI API key is valid and has credits
- Check API rate limits and quotas
- Ensure documents are properly uploaded and chunked

### Performance Tips

- **Large Documents**: Break into smaller files for better chunking
- **Vector Index**: Rebuild periodically if adding many documents
- **Database**: Use PostgreSQL for production deployments
- **Caching**: Consider Redis for session management in production
