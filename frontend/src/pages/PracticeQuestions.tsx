import { useState, useEffect } from 'react'
import { Box, Button, Card, CardContent, Chip, Stack, TextField, Typography, Link } from '@mui/material'
import ReactMarkdown from 'react-markdown'
import axios from 'axios'

type QAItem = {
  type: 'mcq' | 'short' | 'explain'
  question: string
  options?: string[]
  answer: string
}

type QuestionsResponse = {
  questions: QAItem[]
  sessionId: string
}

function PracticeQuestions() {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<QAItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string>('')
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

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setItems([])
    setRevealedAnswers(new Set()) // Reset revealed answers
    try {
      const res = await axios.post<QuestionsResponse>('/api/study/questions', { 
        topic, 
        topK: 10, 
        numQuestions: 10,
        sessionId: sessionId
      })
      setItems(res.data.questions)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to generate')
    } finally {
      setLoading(false)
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

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5">Practice Questions</Typography>
        <Link component="a" href="/my-questions" sx={{ textDecoration: 'none' }}>
          <Button variant="outlined" size="small">
            View My Questions
          </Button>
        </Link>
      </Stack>
      <Stack direction="row" spacing={2}>
        <TextField fullWidth label="Topic or query" value={topic} onChange={(e) => setTopic(e.target.value)} />
        <Button variant="contained" onClick={handleGenerate} disabled={loading}>Generate</Button>
      </Stack>
      {sessionId && (
        <Typography variant="body2" color="text.secondary">
          Session ID: {sessionId} (Practice questions are automatically saved)
        </Typography>
      )}
      {error && <Typography color="error">{error}</Typography>}
      <Stack spacing={2}>
        {items.map((q, idx) => (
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
    </Stack>
  )
}

export default PracticeQuestions


