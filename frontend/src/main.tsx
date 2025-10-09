import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import './index.css'
import App from './App.tsx'
import StudyGuide from './pages/StudyGuide.tsx'
import PracticeQuestions from './pages/PracticeQuestions.tsx'
import Upload from './pages/Upload.tsx'
import Chat from './pages/Chat.tsx'
import MyStudyGuides from './pages/MyStudyGuides.tsx'
import MyPracticeQuestions from './pages/MyPracticeQuestions.tsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
              { path: '/', element: <StudyGuide /> },
              { path: '/questions', element: <PracticeQuestions /> },
              { path: '/upload', element: <Upload /> },
              { path: '/chat', element: <Chat /> },
              { path: '/my-guides', element: <MyStudyGuides /> },
              { path: '/my-questions', element: <MyPracticeQuestions /> },
    ],
  },
])

const theme = createTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>,
)
