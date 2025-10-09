import { AppBar, Box, Container, IconButton, Toolbar, Typography, Button } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import { Link, Outlet } from 'react-router-dom'

function App() {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', flexDirection: 'column' }}>
      <AppBar position="static">
        <Toolbar>
          <IconButton size="large" edge="start" color="inherit" sx={{ mr: 2 }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            SCRIBE
          </Typography>
                  <Button color="inherit" component={Link} to="/">Study Guide</Button>
                  <Button color="inherit" component={Link} to="/questions">Practice Questions</Button>
                  <Button color="inherit" component={Link} to="/upload">Upload</Button>
                  <Button color="inherit" component={Link} to="/chat">Chat</Button>
                  <Button color="inherit" component={Link} to="/my-guides">My Guides</Button>
                  <Button color="inherit" component={Link} to="/my-questions">My Questions</Button>
        </Toolbar>
      </AppBar>
      <Container sx={{ py: 4, flex: 1 }}>
        <Outlet />
      </Container>
    </Box>
  )
}

export default App
