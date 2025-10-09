from typing import List, Optional
import uuid
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..services.vector_store import VectorStoreService
from ..services.embeddings import EmbeddingService, ChatService
from ..db.session import get_db
from ..models.database import User, GeneratedContent


router = APIRouter(prefix="/study", tags=["study"])


class GuideRequest(BaseModel):
    topic: str
    topK: int = 10
    sessionId: Optional[str] = None


class GuideResponse(BaseModel):
    markdown: str
    keyTerms: List[str]
    sessionId: str


@router.post("/guide", response_model=GuideResponse)
def generate_study_guide(
    body: GuideRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get or create user session
        session_id = body.sessionId or str(uuid.uuid4())
        
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            user = User(session_id=session_id)
            db.add(user)
            db.flush()
        
        vector_service = VectorStoreService()
        embedding_service = EmbeddingService()
        chat = ChatService()

        query_embedding = embedding_service.embed_texts([body.topic])[0]
        neighbors = vector_service.search(query_embedding=query_embedding, top_k=body.topK)
        context = "\n\n".join([n.text for n in neighbors])

        prompt = (
            "Create an interactive study guide in Markdown from the context that promotes active learning. "
            "You MUST include at least 3-5 self-check questions using this exact format: '### Self-Check Question:' followed by the question. "
            "Also include 'Think About It:' prompts using this exact format: '### Think About It:' followed by the prompt. "
            "Structure your content with clear headings, explanations, examples, and interactive elements. "
            "Also provide 8-15 key terms as a JSON array named keyTerms. "
            "Respond ONLY with valid JSON in this exact format: "
            '{"markdown": "your interactive markdown content here", "keyTerms": ["term1", "term2", ...]}. '
            "Do not wrap the JSON in markdown code blocks or add any other text."
        )
        answer = chat.answer_question(question=prompt, context=context)

        # Try to parse structured JSON; if it fails, wrap answer as markdown only
        try:
            import json
            import re

            # Clean the response - remove any markdown code blocks
            cleaned_answer = answer.strip()
            
            # Handle nested JSON in markdown - look for JSON content within code blocks
            json_match = re.search(r'```json\s*(\{.*?\})\s*```', cleaned_answer, re.DOTALL)
            if json_match:
                cleaned_answer = json_match.group(1)
            elif cleaned_answer.startswith('```json'):
                cleaned_answer = cleaned_answer[7:]
                if cleaned_answer.endswith('```'):
                    cleaned_answer = cleaned_answer[:-3]
                cleaned_answer = cleaned_answer.strip()
            
            data = json.loads(cleaned_answer)  
            
            markdown = data.get("markdown") or answer
            key_terms = data.get("keyTerms") or []
            if not isinstance(key_terms, list):
                key_terms = []
            
            # If keyTerms is empty but markdown contains a JSON array of terms, extract them
            if not key_terms and markdown:
                # Look for JSON array pattern in the markdown
                terms_match = re.search(r'```json\s*\[(.*?)\]\s*```', markdown, re.DOTALL)
                if terms_match:
                    try:
                        terms_json = f"[{terms_match.group(1)}]"
                        key_terms = json.loads(terms_json)
                        # Remove the key terms section from markdown
                        markdown = re.sub(r'## Key Terms\s*```json\s*\[.*?\]\s*```\s*```', '', markdown, flags=re.DOTALL).strip()
                    except Exception as e:
                        pass  # If extraction fails, continue with empty key_terms
            
        except Exception as e:
            print(f"JSON parsing failed: {e}")
            # If JSON parsing fails, treat the entire response as markdown
            markdown = answer
            key_terms = []
        
        # Save generated content
        content_data = {"markdown": markdown, "keyTerms": key_terms}
        
        generated_content = GeneratedContent(
            user_id=user.id,
            content_type="study_guide",
            topic=body.topic,
            content=content_data
        )
        db.add(generated_content)
        db.commit()
        
        return GuideResponse(markdown=markdown, keyTerms=key_terms, sessionId=session_id)
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(err))


class QuestionsRequest(BaseModel):
    topic: str
    topK: int = 10
    numQuestions: int = 10
    sessionId: Optional[str] = None


class QAItem(BaseModel):
    type: str  # "mcq" | "short" | "explain"
    question: str
    options: Optional[List[str]] = None
    answer: str


class QuestionsResponse(BaseModel):
    questions: List[QAItem]
    sessionId: str


class ComprehensionCheckRequest(BaseModel):
    topic: str
    studyGuideContent: str
    topK: int = 10
    sessionId: Optional[str] = None


class ComprehensionCheckResponse(BaseModel):
    comprehensionQuestions: List[QAItem]
    difficultyLevel: str  # "beginner", "intermediate", "advanced"
    learningObjectives: List[str]
    sessionId: str


class LearningProgressRequest(BaseModel):
    sessionId: str
    topic: str
    studyGuideId: int
    comprehensionScore: Optional[float] = None  # 0.0 to 1.0
    timeSpent: Optional[int] = None  # seconds
    interactions: Optional[int] = None  # number of interactions with study guide


class LearningProgressResponse(BaseModel):
    progressId: int
    sessionId: str
    topic: str
    studyGuideId: int
    comprehensionScore: Optional[float]
    timeSpent: Optional[int]
    interactions: Optional[int]
    createdAt: datetime
    recommendations: List[str]


class AnswerCheckRequest(BaseModel):
    question: str
    studentAnswer: str
    context: str
    sessionId: Optional[str] = None


class AnswerCheckResponse(BaseModel):
    score: float  # 0.0 to 1.0
    feedback: str
    isCorrect: bool  # True if score >= 0.8
    sessionId: str


@router.post("/questions", response_model=QuestionsResponse)
def generate_questions(
    body: QuestionsRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get or create user session
        session_id = body.sessionId or str(uuid.uuid4())
        
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            user = User(session_id=session_id)
            db.add(user)
            db.flush()
        
        vector_service = VectorStoreService()
        embedding_service = EmbeddingService()
        chat = ChatService()

        query_embedding = embedding_service.embed_texts([body.topic])[0]
        neighbors = vector_service.search(query_embedding=query_embedding, top_k=body.topK)
        context = "\n\n".join([n.text for n in neighbors])

        prompt = (
            "From the context, generate a diverse set of practice questions that test understanding, "
            "not memorization. Include multiple choice, short answer, and explain-why questions. "
            f"Return exactly {body.numQuestions} items as JSON array under key questions. "
            "Each item: {type: 'mcq'|'short'|'explain', question: string, options?: string[], answer: string}. "
            "Respond ONLY with valid JSON in this exact format: "
            '{"questions": [{"type": "mcq", "question": "...", "options": ["A", "B", "C", "D"], "answer": "..."}, ...]}. '
            "Do not wrap the JSON in markdown code blocks or add any other text."
        )
        answer = chat.answer_question(question=prompt, context=context)

        import json
        import re

        try:
            # Clean the response - remove any markdown code blocks
            cleaned_answer = answer.strip()
            
            # Handle nested JSON in markdown - look for JSON content within code blocks
            json_match = re.search(r'```json\s*(\{.*?\})\s*```', cleaned_answer, re.DOTALL)
            if json_match:
                cleaned_answer = json_match.group(1)
            elif cleaned_answer.startswith('```json'):
                cleaned_answer = cleaned_answer[7:]
                if cleaned_answer.endswith('```'):
                    cleaned_answer = cleaned_answer[:-3]
                cleaned_answer = cleaned_answer.strip()
            
            data = json.loads(cleaned_answer)
            items = data.get("questions") if isinstance(data, dict) else data
            if not isinstance(items, list):
                raise ValueError("Invalid questions format")
            parsed: List[QAItem] = []
            for q in items:
                if not isinstance(q, dict):
                    continue
                parsed.append(
                    QAItem(
                        type=q.get("type", "short"),
                        question=q.get("question", ""),
                        options=q.get("options"),
                        answer=q.get("answer", ""),
                    )
                )
        except Exception as e:
            # Fallback: single item with raw answer
            parsed = [QAItem(type="short", question=body.topic, answer=answer)]
        
        # Save generated content
        generated_content = GeneratedContent(
            user_id=user.id,
            content_type="practice_questions",
            topic=body.topic,
            content={"questions": [q.dict() for q in parsed]}
        )
        db.add(generated_content)
        db.commit()
        
        return QuestionsResponse(questions=parsed, sessionId=session_id)
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(err))


@router.post("/comprehension-check", response_model=ComprehensionCheckResponse)
def generate_comprehension_check(
    body: ComprehensionCheckRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get or create user session
        session_id = body.sessionId or str(uuid.uuid4())
        
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            user = User(session_id=session_id)
            db.add(user)
            db.flush()
        
        vector_service = VectorStoreService()
        embedding_service = EmbeddingService()
        chat = ChatService()

        query_embedding = embedding_service.embed_texts([body.topic])[0]
        neighbors = vector_service.search(query_embedding=query_embedding, top_k=body.topK)
        context = "\n\n".join([n.text for n in neighbors])

        prompt = (
            f"Based on this study guide content and the source material, create comprehension check questions "
            f"that test deep understanding, not memorization. The study guide content is: {body.studyGuideContent[:1000]}... "
            f"Generate 5-8 questions that: 1) Test conceptual understanding, 2) Require application of knowledge, "
            f"3) Ask for connections between concepts, 4) Include 'explain why' questions, 5) Test problem-solving. "
            f"Also determine the difficulty level (beginner/intermediate/advanced) and list 3-5 learning objectives. "
            f"Respond ONLY with valid JSON in this exact format: "
            '{"comprehensionQuestions": [{"type": "explain", "question": "...", "answer": "..."}, ...], '
            '"difficultyLevel": "intermediate", "learningObjectives": ["objective1", "objective2", ...]}. '
            "Do not wrap the JSON in markdown code blocks or add any other text."
        )
        answer = chat.answer_question(question=prompt, context=context)

        import json
        import re

        try:
            # Clean the response - remove any markdown code blocks
            cleaned_answer = answer.strip()
            
            # Handle nested JSON in markdown - look for JSON content within code blocks
            json_match = re.search(r'```json\s*(\{.*?\})\s*```', cleaned_answer, re.DOTALL)
            if json_match:
                cleaned_answer = json_match.group(1)
            elif cleaned_answer.startswith('```json'):
                cleaned_answer = cleaned_answer[7:]
                if cleaned_answer.endswith('```'):
                    cleaned_answer = cleaned_answer[:-3]
                cleaned_answer = cleaned_answer.strip()
            
            data = json.loads(cleaned_answer)
            
            # Parse comprehension questions
            questions_data = data.get("comprehensionQuestions", [])
            parsed_questions: List[QAItem] = []
            for q in questions_data:
                if isinstance(q, dict):
                    parsed_questions.append(
                        QAItem(
                            type=q.get("type", "explain"),
                            question=q.get("question", ""),
                            options=q.get("options"),
                            answer=q.get("answer", ""),
                        )
                    )
            
            difficulty_level = data.get("difficultyLevel", "intermediate")
            learning_objectives = data.get("learningObjectives", [])
            
        except Exception as e:
            # Fallback: create basic comprehension questions
            parsed_questions = [
                QAItem(
                    type="explain",
                    question=f"Explain the key concepts from {body.topic}",
                    answer="This requires understanding of the main concepts and their relationships."
                )
            ]
            difficulty_level = "intermediate"
            learning_objectives = ["Understand key concepts", "Apply knowledge", "Make connections"]
        
        # Save generated content
        generated_content = GeneratedContent(
            user_id=user.id,
            content_type="comprehension_check",
            topic=body.topic,
            content={
                "comprehensionQuestions": [q.dict() for q in parsed_questions],
                "difficultyLevel": difficulty_level,
                "learningObjectives": learning_objectives
            }
        )
        db.add(generated_content)
        db.commit()
        
        return ComprehensionCheckResponse(
            comprehensionQuestions=parsed_questions,
            difficultyLevel=difficulty_level,
            learningObjectives=learning_objectives,
            sessionId=session_id
        )
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(err))


@router.post("/learning-progress", response_model=LearningProgressResponse)
def track_learning_progress(
    body: LearningProgressRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get user
        user = db.query(User).filter(User.session_id == body.sessionId).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Generate recommendations based on progress
        recommendations = []
        if body.comprehensionScore is not None:
            if body.comprehensionScore < 0.6:
                recommendations.extend([
                    "Consider reviewing the study guide more thoroughly",
                    "Try the comprehension check questions again",
                    "Focus on understanding key concepts before moving on"
                ])
            elif body.comprehensionScore < 0.8:
                recommendations.extend([
                    "Good progress! Try explaining concepts to someone else",
                    "Practice with more challenging questions",
                    "Connect this topic to real-world applications"
                ])
            else:
                recommendations.extend([
                    "Excellent understanding! Try teaching this topic to others",
                    "Explore advanced applications of these concepts",
                    "Consider creating your own practice questions"
                ])
        
        if body.timeSpent is not None:
            if body.timeSpent < 300:  # Less than 5 minutes
                recommendations.append("Consider spending more time with the material for deeper understanding")
            elif body.timeSpent > 1800:  # More than 30 minutes
                recommendations.append("Great dedication! Take breaks to maintain focus")
        
        if body.interactions is not None and body.interactions < 3:
            recommendations.append("Try interacting more with the study guide - answer self-check questions")
        
        # Create learning progress record
        from datetime import datetime
        progress = {
            "user_id": user.id,
            "session_id": body.sessionId,
            "topic": body.topic,
            "study_guide_id": body.studyGuideId,
            "comprehension_score": body.comprehensionScore,
            "time_spent": body.timeSpent,
            "interactions": body.interactions,
            "created_at": datetime.utcnow(),
            "recommendations": recommendations
        }
        
        # For now, we'll return the progress data directly
        # In a full implementation, you'd save this to a LearningProgress table
        
        return LearningProgressResponse(
            progressId=1,  # Would be actual ID from database
            sessionId=body.sessionId,
            topic=body.topic,
            studyGuideId=body.studyGuideId,
            comprehensionScore=body.comprehensionScore,
            timeSpent=body.timeSpent,
            interactions=body.interactions,
            createdAt=datetime.utcnow(),
            recommendations=recommendations
        )
    except Exception as err:
        raise HTTPException(status_code=500, detail=str(err))


@router.post("/check-answer", response_model=AnswerCheckResponse)
def check_student_answer(
    body: AnswerCheckRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get or create user session
        session_id = body.sessionId or str(uuid.uuid4())
        
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            user = User(session_id=session_id)
            db.add(user)
            db.flush()
        
        chat = ChatService()
        
        # Create prompt for AI answer checking
        prompt = (
            f"Evaluate this student's answer to the question. Provide a score from 0.0 to 1.0 and constructive feedback.\n\n"
            f"Question: {body.question}\n"
            f"Student Answer: {body.studentAnswer}\n"
            f"Context: {body.context[:1000]}...\n\n"
            f"Please provide:\n"
            f"1. A numerical score from 0.0 to 1.0 (where 1.0 is perfect)\n"
            f"2. Constructive feedback explaining what's correct and what could be improved\n"
            f"3. Be encouraging but honest about accuracy\n\n"
            f"Respond ONLY with valid JSON in this exact format: "
            '{"score": 0.85, "feedback": "Your answer shows good understanding of...", "isCorrect": true}. '
            "Do not wrap the JSON in markdown code blocks or add any other text."
        )
        
        answer = chat.answer_question(question=prompt, context=body.context)
        
        import json
        import re
        
        try:
            # Clean the response - remove any markdown code blocks
            cleaned_answer = answer.strip()
            
            # Handle nested JSON in markdown - look for JSON content within code blocks
            json_match = re.search(r'```json\s*(\{.*?\})\s*```', cleaned_answer, re.DOTALL)
            if json_match:
                cleaned_answer = json_match.group(1)
            elif cleaned_answer.startswith('```json'):
                cleaned_answer = cleaned_answer[7:]
                if cleaned_answer.endswith('```'):
                    cleaned_answer = cleaned_answer[:-3]
                cleaned_answer = cleaned_answer.strip()
            
            data = json.loads(cleaned_answer)
            
            score = float(data.get("score", 0.0))
            feedback = data.get("feedback", "No feedback provided.")
            is_correct = score >= 0.8
            
        except Exception as e:
            # Fallback: basic scoring
            score = 0.5  # Default score
            feedback = "Unable to evaluate answer automatically. Please review your response."
            is_correct = False
        
        # Save the answer check result
        generated_content = GeneratedContent(
            user_id=user.id,
            content_type="answer_check",
            topic=body.question,
            content={
                "question": body.question,
                "studentAnswer": body.studentAnswer,
                "score": score,
                "feedback": feedback,
                "isCorrect": is_correct
            }
        )
        db.add(generated_content)
        db.commit()
        
        return AnswerCheckResponse(
            score=score,
            feedback=feedback,
            isCorrect=is_correct,
            sessionId=session_id
        )
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(err))


