import { useState } from 'react'
import { Box, Button, Card, CardContent, Stack, Typography, Alert, LinearProgress } from '@mui/material'
import { CloudUpload } from '@mui/icons-material'
import axios from 'axios'

type IngestResponse = {
  numChunks: number
}

function Upload() {
  const [files, setFiles] = useState<FileList | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<IngestResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFiles(event.target.files)
    setResult(null)
    setError(null)
  }

  const handleUpload = async () => {
    if (!files || files.length === 0) return
    
    setLoading(true)
    setError(null)
    setResult(null)
    
    try {
      const formData = new FormData()
      for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i])
      }
      
      const res = await axios.post<IngestResponse>('/api/ingest/documents', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      setResult(res.data)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  const acceptedTypes = '.pdf, .docx, .pptx, .txt, .csv'

  return (
    <Stack spacing={3}>
      <Typography variant="h5">Upload Documents</Typography>
      
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6">Supported Formats</Typography>
            <Typography variant="body2" color="text.secondary">
              {acceptedTypes} files are supported for ingestion into the knowledge base.
            </Typography>
            
            <Box>
              <input
                accept={acceptedTypes}
                style={{ display: 'none' }}
                id="file-upload"
                multiple
                type="file"
                onChange={handleFileChange}
              />
              <label htmlFor="file-upload">
                <Button
                  variant="outlined"
                  component="span"
                  startIcon={<CloudUpload />}
                  disabled={loading}
                >
                  Choose Files
                </Button>
              </label>
            </Box>
            
            {files && files.length > 0 && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Selected Files ({files.length}):
                </Typography>
                <Box component="ul" sx={{ mt: 0, pl: 2 }}>
                  {Array.from(files).map((file, index) => (
                    <li key={index}>
                      <Typography variant="body2">
                        {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </Typography>
                    </li>
                  ))}
                </Box>
              </Box>
            )}
            
            <Button
              variant="contained"
              onClick={handleUpload}
              disabled={!files || files.length === 0 || loading}
              fullWidth
            >
              {loading ? 'Processing...' : 'Upload & Process'}
            </Button>
            
            {loading && <LinearProgress />}
          </Stack>
        </CardContent>
      </Card>
      
      {error && (
        <Alert severity="error">
          {error}
        </Alert>
      )}
      
      {result && (
        <Alert severity="success">
          Successfully processed {result.numChunks} text chunks from your documents.
          You can now use Study Guide, Practice Questions, and Chat features.
        </Alert>
      )}
    </Stack>
  )
}

export default Upload
