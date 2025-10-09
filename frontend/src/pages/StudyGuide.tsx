import { useState, useEffect } from 'react'
import { Box, Button, Card, CardContent, Stack, TextField, Typography, Link, Accordion, AccordionSummary, AccordionDetails, Chip, Alert } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ReactMarkdown from 'react-markdown'
import axios from 'axios'

type GuideResponse = {
  markdown: string
  keyTerms: string[]
  sessionId: string
}

function StudyGuide() {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<GuideResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string>('')
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({})
  const [answerScores, setAnswerScores] = useState<Record<string, { score: number, feedback: string, isCorrect: boolean }>>({})
  const [interactionCount, setInteractionCount] = useState(0)
  
  // Load session ID from localStorage or generate new one
  useEffect(() => {
    const savedSessionId = localStorage.getItem('scribe_session_id')
    if (savedSessionId) {
      setSessionId(savedSessionId)
    } else {
      const newSessionId = `session_${Date.now()}`
      setSessionId(newSessionId)
      localStorage.setItem('scribe_session_id', newSessionId)
    }
  }, [])

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setData(null)
    setStudentAnswers({})
    setAnswerScores({})
    setInteractionCount(0)
    try {
      const res = await axios.post<GuideResponse>('/api/study/guide', { 
        topic, 
        topK: 10, 
        sessionId: sessionId 
      })
      
      setData(res.data)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to generate')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswerChange = (questionId: string, answer: string) => {
    setStudentAnswers(prev => ({ ...prev, [questionId]: answer }))
    setInteractionCount(prev => prev + 1)
  }

  const handleCheckAnswer = async (questionId: string, question: string, answer: string) => {
    if (!answer.trim() || !data) return
    
    try {
      const res = await axios.post('/api/study/check-answer', {
        question: question,
        studentAnswer: answer,
        context: data.markdown,
        sessionId: sessionId
      })
      
      setAnswerScores(prev => ({
        ...prev,
        [questionId]: {
          score: res.data.score,
          feedback: res.data.feedback,
          isCorrect: res.data.isCorrect
        }
      }))
      
      setInteractionCount(prev => prev + 1)
    } catch (e: any) {
      console.error('Failed to check answer:', e)
      alert('Failed to check answer. Please try again.')
    }
  }

  const handleSubmitProgress = async () => {
    if (!data) return
    
    const correctAnswers = Object.values(answerScores).filter(score => score.isCorrect).length
    const totalAnswers = Object.keys(answerScores).length
    const comprehensionScore = totalAnswers > 0 ? correctAnswers / totalAnswers : 0.5
    
    try {
      await axios.post('/api/study/learning-progress', {
        sessionId: sessionId,
        topic: topic,
        studyGuideId: 1, // Would be actual ID in real implementation
        comprehensionScore: comprehensionScore,
        timeSpent: null, // Removed time tracking
        interactions: interactionCount
      })
      
      alert('Learning progress saved! Check recommendations in the console.')
    } catch (e: any) {
      console.error('Failed to save progress:', e)
    }
  }

  // Custom component to render interactive questions
  const InteractiveQuestion = ({ question, questionId }: { question: string, questionId: string }) => {
    const [answer, setAnswer] = useState(studentAnswers[questionId] || '')
    const [isChecking, setIsChecking] = useState(false)
    const answerScore = answerScores[questionId]
    
    const handleAnswerSubmit = () => {
      handleAnswerChange(questionId, answer)
    }

    const handleCheckAnswerLocal = async () => {
      setIsChecking(true)
      await handleCheckAnswer(questionId, question, answer)
      setIsChecking(false)
    }

    return (
      <Accordion sx={{ mt: 2, mb: 2 }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip 
              label={answerScore ? (answerScore.isCorrect ? "Correct" : "Needs Work") : "Self-Check"} 
              size="small" 
              color={answerScore ? (answerScore.isCorrect ? "success" : "warning") : "primary"} 
            />
            <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
              {question}
            </Typography>
            {answerScore && (
              <Chip 
                label={`${Math.round(answerScore.score * 100)}%`} 
                size="small" 
                variant="outlined"
                color={answerScore.isCorrect ? "success" : "warning"}
              />
            )}
          </Box>
        </AccordionSummary>
        <AccordionDetails>
          <Stack spacing={2}>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder="Type your answer here..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={answerScore !== undefined}
            />
            
            {!answerScore && (
              <Stack direction="row" spacing={1}>
                <Button 
                  variant="contained" 
                  onClick={handleAnswerSubmit}
                  disabled={!answer.trim()}
                >
                  Submit Answer
                </Button>
                <Button 
                  variant="outlined" 
                  onClick={handleCheckAnswerLocal}
                  disabled={!answer.trim() || isChecking}
                >
                  {isChecking ? "Checking..." : "Check with AI"}
                </Button>
              </Stack>
            )}
            
            {answerScore && (
              <Box>
                <Alert 
                  severity={answerScore.isCorrect ? "success" : "warning"}
                  sx={{ mb: 2 }}
                >
                  <Typography variant="h6" gutterBottom>
                    Score: {Math.round(answerScore.score * 100)}% 
                    {answerScore.isCorrect ? " - Correct!" : " - Keep working on it!"}
                  </Typography>
                  <Typography variant="body2">
                    {answerScore.feedback}
                  </Typography>
                </Alert>
                <Button 
                  variant="outlined" 
                  size="small"
                  onClick={() => {
                    setAnswer('')
                    setAnswerScores(prev => {
                      const newScores = { ...prev }
                      delete newScores[questionId]
                      return newScores
                    })
                  }}
                >
                  Try Again
                </Button>
              </Box>
            )}
          </Stack>
        </AccordionDetails>
      </Accordion>
    )
  }

  // Function to parse and render interactive content
  const renderInteractiveContent = (markdown: string) => {
    const lines = markdown.split('\n')
    const elements: React.ReactElement[] = []
    let currentContent: string[] = []
    let questionCounter = 0

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      
      // Detect self-check questions
      if (line.includes('**Self-Check Question:**') || line.includes('**Think about it:**') || line.includes('**Reflection:**') ||
          line.includes('### Self-Check Question:') || line.includes('### Think About It:') || line.includes('### Think about it:') ||
          line.includes('## Self-Check Question:') || line.includes('## Think About It:') || line.includes('## Think about it:') ||
          line.includes('Self-Check Question:') || line.includes('Think About It:') || line.includes('Think about it:')) {
        // Render accumulated content
        if (currentContent.length > 0) {
          elements.push(
            <Box key={`content-${i}`} sx={{ 
              maxWidth: '100%',
              overflow: 'hidden',
              wordWrap: 'break-word',
              '& h1': { fontSize: '1.5rem', fontWeight: 'bold', mb: 2, mt: 2 },
              '& h2': { fontSize: '1.25rem', fontWeight: 'bold', mb: 1.5, mt: 1.5 },
              '& h3': { fontSize: '1.1rem', fontWeight: 'bold', mb: 1, mt: 1 },
              '& h4': { fontSize: '1rem', fontWeight: 'bold', mb: 0.5, mt: 0.5 },
              '& p': { mb: 1, lineHeight: 1.6, wordBreak: 'break-word' },
              '& ul': { mb: 1, pl: 2 },
              '& ol': { mb: 1, pl: 2 },
              '& li': { mb: 0.5, wordBreak: 'break-word' },
              '& strong': { fontWeight: 'bold' },
              '& em': { fontStyle: 'italic' },
              '& code': { 
                backgroundColor: '#f5f5f5', 
                padding: '2px 4px', 
                borderRadius: '3px',
                fontFamily: 'monospace',
                fontSize: '0.9em',
                wordBreak: 'break-all'
              },
              '& pre': { 
                backgroundColor: '#f5f5f5', 
                padding: '12px', 
                borderRadius: '4px',
                overflow: 'auto',
                mb: 1,
                maxWidth: '100%',
                wordBreak: 'break-all'
              },
              '& blockquote': {
                borderLeft: '4px solid #e0e0e0',
                paddingLeft: '16px',
                margin: '16px 0',
                fontStyle: 'italic',
                wordBreak: 'break-word'
              }
            }}>
              <ReactMarkdown>{currentContent.join('\n')}</ReactMarkdown>
            </Box>
          )
          currentContent = []
        }
        
        // Extract question text - check if question is on same line or next line
        let questionText = line
          .replace(/\*\*(Self-Check Question|Think about it|Reflection):\*\*\s*/, '')
          .replace(/###\s*(Self-Check Question|Think About It|Think about it):\s*/, '')
          .replace(/##\s*(Self-Check Question|Think About It|Think about it):\s*/, '')
          .replace(/\s*(Self-Check Question|Think About It|Think about it):\s*/, '')
          .trim()
        
        // If question text is empty, look at the next line
        if (!questionText && i + 1 < lines.length) {
          const nextLine = lines[i + 1].trim()
          if (nextLine && !nextLine.startsWith('#')) {
            questionText = nextLine.replace(/^[-*]\s*/, '').trim() // Remove bullet points
            i++ // Skip the next line since we're using it
          }
        }
        
        // If still no question text, use a default
        if (!questionText) {
          questionText = 'Answer this question based on the study guide content.'
        }
        
        questionCounter++
        
        // Add interactive question
        elements.push(
          <InteractiveQuestion 
            key={`question-${questionCounter}`}
            question={questionText}
            questionId={`q${questionCounter}`}
          />
        )
      } else {
        currentContent.push(line)
      }
    }
    
    // Render any remaining content
    if (currentContent.length > 0) {
      elements.push(
        <Box key={`content-final`} sx={{ 
          maxWidth: '100%',
          overflow: 'hidden',
          wordWrap: 'break-word',
          '& h1': { fontSize: '1.5rem', fontWeight: 'bold', mb: 2, mt: 2 },
          '& h2': { fontSize: '1.25rem', fontWeight: 'bold', mb: 1.5, mt: 1.5 },
          '& h3': { fontSize: '1.1rem', fontWeight: 'bold', mb: 1, mt: 1 },
          '& h4': { fontSize: '1rem', fontWeight: 'bold', mb: 0.5, mt: 0.5 },
          '& p': { mb: 1, lineHeight: 1.6, wordBreak: 'break-word' },
          '& ul': { mb: 1, pl: 2 },
          '& ol': { mb: 1, pl: 2 },
          '& li': { mb: 0.5, wordBreak: 'break-word' },
          '& strong': { fontWeight: 'bold' },
          '& em': { fontStyle: 'italic' },
          '& code': { 
            backgroundColor: '#f5f5f5', 
            padding: '2px 4px', 
            borderRadius: '3px',
            fontFamily: 'monospace',
            fontSize: '0.9em',
            wordBreak: 'break-all'
          },
          '& pre': { 
            backgroundColor: '#f5f5f5', 
            padding: '12px', 
            borderRadius: '4px',
            overflow: 'auto',
            mb: 1,
            maxWidth: '100%',
            wordBreak: 'break-all'
          },
          '& blockquote': {
            borderLeft: '4px solid #e0e0e0',
            paddingLeft: '16px',
            margin: '16px 0',
            fontStyle: 'italic',
            wordBreak: 'break-word'
          }
        }}>
          <ReactMarkdown>{currentContent.join('\n')}</ReactMarkdown>
        </Box>
      )
    }
    
    return elements
  }

  return (
    <Stack spacing={2} sx={{ minHeight: '100%' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5">Study Guide</Typography>
        <Link component="a" href="/my-guides" sx={{ textDecoration: 'none' }}>
          <Button variant="outlined" size="small">
            View My Guides
          </Button>
        </Link>
      </Stack>
      
      <Stack direction="row" spacing={2}>
        <TextField fullWidth label="Topic or query" value={topic} onChange={(e) => setTopic(e.target.value)} />
        <Button variant="contained" onClick={handleGenerate} disabled={loading}>Generate</Button>
      </Stack>
      
      {sessionId && (
        <Typography variant="body2" color="text.secondary">
          Session ID: {sessionId} (Study guides are automatically saved)
        </Typography>
      )}
      
      {error && <Typography color="error">{error}</Typography>}
      {data && (
        <Stack spacing={2}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Key Terms</Typography>
              <Box component="ul" sx={{ mt: 0 }}>
                {data.keyTerms.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </Box>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Typography variant="h6">Interactive Study Guide</Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip 
                    label={`${Object.keys(answerScores).length} checked`} 
                    size="small" 
                    color="primary" 
                    variant="outlined"
                  />
                  <Chip 
                    label={`${Object.values(answerScores).filter(s => s.isCorrect).length} correct`} 
                    size="small" 
                    color="success" 
                    variant="outlined"
                  />
                  <Chip 
                    label={`${interactionCount} interactions`} 
                    size="small" 
                    color="secondary" 
                    variant="outlined"
                  />
                </Stack>
              </Stack>
              
              {renderInteractiveContent(data.markdown)}
              
              {Object.keys(answerScores).length > 0 && (
                <Box sx={{ mt: 3, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                  <Typography variant="h6" gutterBottom>Learning Progress</Typography>
                  <Typography variant="body2" sx={{ mb: 2 }}>
                    You've checked {Object.keys(answerScores).length} answers with {Object.values(answerScores).filter(s => s.isCorrect).length} correct responses. 
                    {Object.values(answerScores).filter(s => s.isCorrect).length >= Object.keys(answerScores).length * 0.8 ? 
                      " Excellent work! You're mastering the material!" : 
                      " Keep working on the questions to improve your understanding!"
                    }
                  </Typography>
                  <Button 
                    variant="contained" 
                    onClick={handleSubmitProgress}
                    sx={{ mr: 1 }}
                  >
                    Save Progress
                  </Button>
                  <Button 
                    variant="outlined" 
                    onClick={() => {
                      const scores = Object.entries(answerScores)
                      console.log('Your scores:', scores)
                      alert(`Check the console to see your ${scores.length} scored answers!`)
                    }}
                  >
                    Review Scores
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Stack>
      )}
    </Stack>
  )
}

export default StudyGuide


