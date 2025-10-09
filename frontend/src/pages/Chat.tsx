import { useState } from 'react'
import { 
  Box, 
  Button, 
  Card, 
  CardContent, 
  Stack, 
  TextField, 
  Typography, 
  Alert,
  Chip,
  Divider
} from '@mui/material'
import { Send } from '@mui/icons-material'
import axios from 'axios'

type ChatResponse = {
  answer: string
  sources: string[]
}

type Message = {
  id: string
  type: 'user' | 'assistant'
  content: string
  sources?: string[]
  timestamp: Date
}

function Chat() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [error, setError] = useState<string | null>(null)

  const handleSend = async () => {
    if (!message.trim()) return
    
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: message,
      timestamp: new Date()
    }
    
    setMessages(prev => [...prev, userMessage])
    setLoading(true)
    setError(null)
    const currentMessage = message
    setMessage('')
    
    try {
      const res = await axios.post<ChatResponse>('/api/chat/query', { 
        message: currentMessage, 
        topK: 5 
      })
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: res.data.answer,
        sources: res.data.sources,
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, assistantMessage])
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to get response')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  return (
    <Stack spacing={2} sx={{ height: 'calc(100vh - 200px)', minHeight: '500px' }}>
      <Typography variant="h5">Chat with SCRIBE</Typography>
      
      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 2, minHeight: 0 }}>
          <Box sx={{ 
            flex: 1, 
            overflow: 'auto', 
            mb: 2, 
            minHeight: 0,
            '&::-webkit-scrollbar': {
              width: '8px',
            },
            '&::-webkit-scrollbar-track': {
              background: '#f1f1f1',
              borderRadius: '4px',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#c1c1c1',
              borderRadius: '4px',
            },
            '&::-webkit-scrollbar-thumb:hover': {
              background: '#a8a8a8',
            },
          }}>
            {messages.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 4 }}>
                Ask questions about your uploaded documents. For example:
                <br />
                "Summarize Chapter 5 in simple terms"
                <br />
                "How does marginal utility relate to opportunity cost?"
              </Typography>
            )}
            
            <Stack spacing={2}>
              {messages.map((msg) => (
                <Box key={msg.id}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: msg.type === 'user' ? 'flex-end' : 'flex-start',
                      mb: 1
                    }}
                  >
                    <Card
                      sx={{
                        maxWidth: '80%',
                        backgroundColor: msg.type === 'user' ? 'primary.main' : 'grey.100',
                        color: msg.type === 'user' ? 'white' : 'text.primary'
                      }}
                    >
                      <CardContent sx={{ py: 1.5, px: 2 }}>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                          {msg.content}
                        </Typography>
                        {msg.sources && msg.sources.length > 0 && (
                          <Box sx={{ mt: 1 }}>
                            <Divider sx={{ mb: 1 }} />
                            <Typography variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                              Sources:
                            </Typography>
                            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                              {msg.sources.map((source, idx) => (
                                <Chip
                                  key={idx}
                                  label={source}
                                  size="small"
                                  variant="outlined"
                                  sx={{ fontSize: '0.7rem' }}
                                />
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Box>
                </Box>
              ))}
              
              {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <Card sx={{ backgroundColor: 'grey.100' }}>
                    <CardContent sx={{ py: 1.5, px: 2 }}>
                      <Typography variant="body2">Thinking...</Typography>
                    </CardContent>
                  </Card>
                </Box>
              )}
            </Stack>
          </Box>
          
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <TextField
              fullWidth
              multiline
              maxRows={3}
              placeholder="Ask a question about your documents..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
            />
            <Button
              variant="contained"
              onClick={handleSend}
              disabled={!message.trim() || loading}
              startIcon={<Send />}
            >
              Send
            </Button>
          </Stack>
        </CardContent>
      </Card>
      
      {error && (
        <Alert severity="error">
          {error}
        </Alert>
      )}
    </Stack>
  )
}

export default Chat
