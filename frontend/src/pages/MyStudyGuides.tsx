import { useState, useEffect } from 'react'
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
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress
} from '@mui/material'
import { Search, Delete, Visibility } from '@mui/icons-material'
import ReactMarkdown from 'react-markdown'
import axios from 'axios'

type GeneratedContent = {
  id: number
  contentType: string
  topic: string
  createdAt: string
}

type StudyGuideDetail = {
  id: number
  contentType: string
  topic: string
  createdAt: string
  content: {
    markdown: string
    keyTerms: string[]
  }
}

function MyStudyGuides() {
  const [sessionId, setSessionId] = useState<string>('')
  const [studyGuides, setStudyGuides] = useState<GeneratedContent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedGuide, setSelectedGuide] = useState<StudyGuideDetail | null>(null)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [loadingGuide, setLoadingGuide] = useState(false)

  // Load session ID from localStorage or generate new one
  useEffect(() => {
    const savedSessionId = localStorage.getItem('scribe_session_id')
    if (savedSessionId) {
      setSessionId(savedSessionId)
      loadStudyGuides(savedSessionId)
    } else {
      const newSessionId = `session_${Date.now()}`
      setSessionId(newSessionId)
      localStorage.setItem('scribe_session_id', newSessionId)
    }
  }, [])

  const loadStudyGuides = async (sessionId: string) => {
    if (!sessionId) return
    
    setLoading(true)
    setError(null)
    try {
      const res = await axios.get(`/api/user/generated-content/${sessionId}`)
      const guides = res.data.filter((item: GeneratedContent) => item.contentType === 'study_guide')
      setStudyGuides(guides)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to load study guides')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    loadStudyGuides(sessionId)
  }

  const handleViewGuide = async (guideId: number) => {
    setLoadingGuide(true)
    try {
      // For now, we'll need to get the full content from the database
      // This would require a new API endpoint to get full content by ID
      const res = await axios.get(`/api/user/generated-content/${sessionId}`)
      const guide = res.data.find((item: any) => item.id === guideId)
      
      if (guide) {
        // Ensure content has the expected structure
        const content = guide.content || {}
        const safeContent = {
          markdown: content.markdown || 'No content available',
          keyTerms: Array.isArray(content.keyTerms) ? content.keyTerms : []
        }
        
        setSelectedGuide({
          id: guide.id,
          contentType: guide.contentType,
          topic: guide.topic,
          createdAt: guide.createdAt,
          content: safeContent
        })
        setViewDialogOpen(true)
      } else {
        setError('Study guide not found')
      }
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to load study guide')
    } finally {
      setLoadingGuide(false)
    }
  }

  const filteredGuides = studyGuides.filter(guide =>
    guide.topic.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Stack spacing={3}>
      <Typography variant="h5">My Study Guides</Typography>
      
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6">Session Management</Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                label="Session ID"
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                size="small"
                sx={{ flex: 1 }}
              />
              <Button variant="outlined" onClick={handleSearch} disabled={loading}>
                {loading ? <CircularProgress size={20} /> : 'Load Guides'}
              </Button>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Your session ID persists your study guides across browser sessions. 
              Share this ID to access your guides from other devices.
            </Typography>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                label="Search study guides"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="small"
                sx={{ flex: 1 }}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Stack>
            
            {error && <Alert severity="error">{error}</Alert>}
            
            {loading ? (
              <Box display="flex" justifyContent="center" p={3}>
                <CircularProgress />
              </Box>
            ) : filteredGuides.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                {studyGuides.length === 0 
                  ? 'No study guides found. Generate some study guides first!'
                  : 'No study guides match your search.'
                }
              </Typography>
            ) : (
              <Stack spacing={2}>
                {filteredGuides.map((guide) => (
                  <Card key={guide.id} variant="outlined">
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" gutterBottom>
                            {guide.topic}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Created: {new Date(guide.createdAt).toLocaleDateString()} at {new Date(guide.createdAt).toLocaleTimeString()}
                          </Typography>
                          <Chip 
                            label="Study Guide" 
                            size="small" 
                            color="primary" 
                            variant="outlined"
                          />
                        </Box>
                        <Stack direction="row" spacing={1}>
                          <IconButton
                            onClick={() => handleViewGuide(guide.id)}
                            disabled={loadingGuide}
                            color="primary"
                            title="View Study Guide"
                          >
                            <Visibility />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* View Study Guide Dialog */}
      <Dialog 
        open={viewDialogOpen} 
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {selectedGuide?.topic}
        </DialogTitle>
        <DialogContent>
          {selectedGuide && (
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" gutterBottom>Key Terms</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {(selectedGuide.content.keyTerms || []).map((term, idx) => (
                    <Chip key={idx} label={term} size="small" variant="outlined" />
                  ))}
                </Stack>
              </Box>
              
              <Box>
                <Typography variant="h6" gutterBottom>Study Guide</Typography>
                <Box sx={{ 
                  '& h1': { fontSize: '1.5rem', fontWeight: 'bold', mb: 2, mt: 2 },
                  '& h2': { fontSize: '1.25rem', fontWeight: 'bold', mb: 1.5, mt: 1.5 },
                  '& h3': { fontSize: '1.1rem', fontWeight: 'bold', mb: 1, mt: 1 },
                  '& h4': { fontSize: '1rem', fontWeight: 'bold', mb: 0.5, mt: 0.5 },
                  '& p': { mb: 1, lineHeight: 1.6 },
                  '& ul': { mb: 1, pl: 2 },
                  '& ol': { mb: 1, pl: 2 },
                  '& li': { mb: 0.5 },
                  '& strong': { fontWeight: 'bold' },
                  '& em': { fontStyle: 'italic' },
                  '& code': { 
                    backgroundColor: '#f5f5f5', 
                    padding: '2px 4px', 
                    borderRadius: '3px',
                    fontFamily: 'monospace',
                    fontSize: '0.9em'
                  },
                  '& pre': { 
                    backgroundColor: '#f5f5f5', 
                    padding: '12px', 
                    borderRadius: '4px',
                    overflow: 'auto',
                    mb: 1
                  },
                  '& blockquote': {
                    borderLeft: '4px solid #e0e0e0',
                    paddingLeft: '16px',
                    margin: '16px 0',
                    fontStyle: 'italic'
                  }
                }}>
                  <ReactMarkdown>{selectedGuide.content.markdown || 'No content available'}</ReactMarkdown>
                </Box>
              </Box>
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

export default MyStudyGuides
