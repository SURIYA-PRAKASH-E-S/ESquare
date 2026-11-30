import React from 'react'
import { Container, Row } from 'react-bootstrap'

export default function Footer() {
  return (
    <footer className="site-footer text-center">
      <Container fluid="xl">
        <Row>
          <h4 className="site-footer__brand">
            <span className="brand-mark me-2">ES</span>quare
          </h4>
          <p className="site-footer__tagline">Shop smart. Live better.</p>
          <small>© 2026 ESquare Shop. All rights reserved.</small>
        </Row>
      </Container>
    </footer>
  )
}


