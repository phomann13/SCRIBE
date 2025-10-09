import { useState, useEffect } from 'react'
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  Chip, 
  Dialog, 
  DialogActions, 
  DialogContent, 
  DialogTitle, 
  Stack, 
  TextField, 
  Typography,
  CircularProgress
} from '@mui/material'
import ReactMarkdown from 'react-markdown'
import axios from 'axios'

type QAItem = {
  type: 'mcq' | 'short' | 'explain'
  question: string
  options?: string[]
  answer: string
}

type GeneratedContent = {
  id: number
  contentType: string
  topic: string
  createdAt: string
  content: {
    questions: QAItem[]
  }
}

function MyPracticeQuestions() {
  const [sessionId, setSessionId] = useState<string>('')
  const [practiceQuestions, setPracticeQuestions] = useState<GeneratedContent[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedQuestions, setSelectedQuestions] = useState<GeneratedContent | null>(null)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [revealedAnswers, setRevealedAnswers] = useState<Set<number>>(new Set())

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

  const loadPracticeQuestions = async (sessionId: string) => {
    if (!sessionId) return
    
    setLoading(true)
    setError(null)
    try {
      const res = await axios.get(`/api/user/generated-content/${sessionId}`)
      const questions = res.data.filter((item: GeneratedContent) => item.contentType === 'practice_questions')
      setPracticeQuestions(questions)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to load practice questions')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    loadPracticeQuestions(sessionId)
  }

  const handleViewQuestions = async (questionId: number) => {
    setLoadingQuestions(true)
    setRevealedAnswers(new Set()) // Reset revealed answers when opening new questions
    try {
      const res = await axios.get(`/api/user/generated-content/${sessionId}`)
      const questions = res.data.find((item: any) => item.id === questionId)
      
      if (questions) {
        // Ensure content has the expected structure
        const content = questions.content || {}
        const safeContent = {
          questions: Array.isArray(content.questions) ? content.questions : []
        }
        
        setSelectedQuestions({
          id: questions.id,
          contentType: questions.contentType,
          topic: questions.topic,
          createdAt: questions.createdAt,
          content: safeContent
        })
        setViewDialogOpen(true)
      } else {
        setError('Practice questions not found')
      }
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to load practice questions')
    } finally {
      setLoadingQuestions(false)
    }
  }

  const toggleAnswer = (index: number) => {
    setRevealedAnswers(prev => {
      const newSet = new Set(prev)
      if (newSet.has(index)) {
        newSet.delete(index)
      } else {
        newSet.add(index)
      }
      return newSet
    })
  }

  const filteredQuestions = practiceQuestions.filter(questions =>
    questions.topic.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5">My Practice Questions</Typography>
        <Button variant="outlined" size="small" onClick={handleSearch} disabled={loading}>
          {loading ? <CircularProgress size={20} /> : 'Refresh'}
        </Button>
      </Stack>

      <Stack direction="row" spacing={2}>
        <TextField 
          fullWidth 
          label="Search practice questions" 
          value={searchTerm} 
          onChange={(e) => setSearchTerm(e.target.value)} 
        />
      </Stack>

      {sessionId && (
        <Typography variant="body2" color="text.secondary">
          Session ID: {sessionId}
        </Typography>
      )}

      {error && <Typography color="error">{error}</Typography>}

      {filteredQuestions.length === 0 && !loading ? (
        <Typography variant="body1" color="text.secondary">
          No practice questions found. Generate some practice questions first!
        </Typography>
      ) : (
        <Stack spacing={2}>
          {filteredQuestions.map((questions) => (
            <Card key={questions.id}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="h6">{questions.topic}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Created: {new Date(questions.createdAt).toLocaleDateString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Questions: {questions.content?.questions?.length || 0}
                    </Typography>
                  </Box>
                  <Button 
                    variant="outlined" 
                    onClick={() => handleViewQuestions(questions.id)}
                    disabled={loadingQuestions}
                  >
                    View Questions
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* View Questions Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedQuestions?.topic}
        </DialogTitle>
        <DialogContent>
          {selectedQuestions && (
            <Stack spacing={2}>
              {selectedQuestions.content.questions.map((q, idx) => (
                <Card key={idx}>
                  <CardContent>
                    <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mb: 1 }}>
                      <Chip size="small" label={q.type.toUpperCase()} />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle1" component="span">Q{idx + 1}. </Typography>
                        <Box sx={{
                          display: 'inline',
                          '& p': { display: 'inline', mb: 0 },
                          '& strong': { fontWeight: 'bold' },
                          '& em': { fontStyle: 'italic' },
                          '& code': {
                            backgroundColor: '#f5f5f5',
                            padding: '2px 4px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            fontSize: '0.9em'
                          }
                        }}>
                          <ReactMarkdown>{q.question}</ReactMarkdown>
                        </Box>
                      </Box>
                    </Stack>
                    {q.options && q.options.length > 0 && (
                      <Box component="ul" sx={{ mt: 0, pl: 2 }}>
                        {q.options.map((o, i) => (
                          <li key={i}>
                            <Box sx={{
                              '& p': { display: 'inline', mb: 0 },
                              '& strong': { fontWeight: 'bold' },
                              '& em': { fontStyle: 'italic' },
                              '& code': {
                                backgroundColor: '#f5f5f5',
                                padding: '2px 4px',
                                borderRadius: '3px',
                                fontFamily: 'monospace',
                                fontSize: '0.9em'
                              }
                            }}>
                              <ReactMarkdown>{o}</ReactMarkdown>
                            </Box>
                          </li>
                        ))}
                      </Box>
                    )}
                    <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Button 
                        variant="outlined" 
                        size="small" 
                        onClick={() => toggleAnswer(idx)}
                        sx={{ flexShrink: 0 }}
                      >
                        {revealedAnswers.has(idx) ? 'Hide Answer' : 'Reveal Answer'}
                      </Button>
                      {revealedAnswers.has(idx) && (
                        <Box sx={{
                          flex: 1,
                          '& p': { display: 'inline', mb: 0 },
                          '& strong': { fontWeight: 'bold' },
                          '& em': { fontStyle: 'italic' },
                          '& code': {
                            backgroundColor: '#f5f5f5',
                            padding: '2px 4px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            fontSize: '0.9em'
                          },
                          '& ul': { display: 'block', mb: 0 },
                          '& ol': { display: 'block', mb: 0 },
                          '& li': { mb: 0.5 }
                        }}>
                          <Typography variant="body2" component="span"><b>Answer:</b> </Typography>
                          <ReactMarkdown>{q.answer}</ReactMarkdown>
                        </Box>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

export default MyPracticeQuestions
