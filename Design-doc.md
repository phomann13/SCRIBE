# AI Study Assistant for Course Summaries – Design Document
# SCRIBE: *Summarization and Conversational Review Intelligence for Better Education* 
**Date:** October 2025  

---

## 1. Overview
The AI Study Assistant is a generative AI-based system designed to help students transform extensive academic material into concise, actionable study resources. It addresses a key challenge in higher education—information overload—by using retrieval-augmented generation (RAG) to create reliable, course-specific study guides and interactive learning tools.

---

## 2. Problem Definition
Students often face difficulty managing and digesting large volumes of course material—lectures, notes, slides, and readings—especially during exam preparation. Traditional study methods are time-consuming and inefficient because they rely heavily on manual summarization and rote memorization.  
The result: poor retention, surface-level understanding, and increased stress.

---

## 3. System Objectives
The AI Study Assistant aims to:
- **Condense** academic materials into high-quality study summaries.  
- **Reinforce** knowledge through automatically generated practice questions.  
- **Support** understanding through conversational, on-demand explanations.  
- **Ensure** accuracy and context by grounding responses in user-provided materials.  

---

## 4. Functional Components

### 4.1. Document Upload and Ingestion
- Supported formats: `.pdf`, `.docx`, `.pptx`, `.txt`
- Uploaded materials are chunked into semantically meaningful segments (e.g., paragraphs or slide sections).
- Metadata tagging (topic, chapter, source) for retrieval efficiency.

### 4.2. Vectorization and Knowledge Indexing
- Each chunk is embedded using a transformer model (e.g., OpenAI’s `text-embedding-3-large`).
- The embeddings are stored in a vector database (e.g., Pinecone or FAISS).
- Retrieval is based on semantic similarity for contextually relevant responses.

### 4.3. Study Guide Generation
- The model identifies key terms, definitions, formulas, and conceptual relationships.
- Summaries are organized by topic or lecture, with optional hierarchical structuring (e.g., “Section → Concept → Key Takeaway”).
- Output formats: plain text, PDF summary, or flashcard-style view.

### 4.4. Practice Question Creation
- Extracts major topics and transforms them into question-answer pairs.
- Supports question types:  
  - Multiple Choice  
  - Short Answer  
  - Conceptual “Explain” questions  
- Designed to test comprehension, not memorization.

### 4.5. Conversational Query Interface
- Students interact through a chat-style interface.
- Example queries:  
  - “Summarize Chapter 5 in simple terms.”  
  - “How does marginal utility relate to opportunity cost?”  
- The system retrieves the relevant context and provides grounded, concise explanations.

---

## 5. Technical Architecture
**Frontend:**  
- Web interface built with React and Material UI.  
- File upload, summary viewer, question bank, and chat interface.  

**Backend:**  
- Flask or FastAPI service handling document ingestion, embeddings, and OpenAI API calls.  
- Manages session states for context continuity.  

**Database/Storage:**  
- Vector DB for embeddings (Pinecone/FAISS).  
- Relational DB (PostgreSQL) for user sessions, documents, and generated artifacts.  

**AI Models:**  
- Embedding: `text-embedding-3-large`  
- Generation: GPT-4 or GPT-5 (with RAG pipeline)  

---

## 6. Evaluation Metrics
- **Accuracy**: Are generated summaries faithful to the original material?  
- **Utility**: Do students report improved comprehension or reduced study time?  
- **Engagement**: How often do users interact via queries versus passive reading?  
- **Response Quality**: Rate of hallucinations or irrelevant outputs.  

---



## 7. Ethical and Academic Considerations
- The system is a *study aid*, not a substitute for learning.  
- Responses are sourced exclusively from uploaded materials to minimize misinformation.  
- Privacy safeguards ensure documents are not stored beyond the user’s session unless opted in.
- Avoidance or permission of copyrighted materials

---

## 8. Potential Extensions
- Multi-user collaboration (shared study sets)  
- Adaptive learning recommendations based on weak areas  
- Integration with Learning Management Systems (LMS)  

---

**Prepared by:**  
**Parker Homann**  
University of Maryland  
Master of Science in Information Systems
