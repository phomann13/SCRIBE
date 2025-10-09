import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import App from '../App'
import StudyGuide from '../pages/StudyGuide'

function renderWithRouter() {
  const router = createMemoryRouter([
    { path: '/', element: <App />, children: [{ path: '/', element: <StudyGuide /> }] },
  ])
  render(<RouterProvider router={router} />)
}

it('renders SCRIBE header', () => {
  renderWithRouter()
  expect(screen.getByText('SCRIBE')).toBeInTheDocument()
})


