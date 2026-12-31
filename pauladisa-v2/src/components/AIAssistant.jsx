import { useState, useRef, useEffect } from 'react'
import { IcBot, IcSparkles, IcX, IcSend, IcArrow, IcZap, IcRefreshCw } from '../icons'

const INITIAL_MESSAGE = {
  id: 'init-1',
  sender: 'ai',
  text: `Bawo ni o! I'm **Paul Adisa's AI Assistant**.\n\nI can answer questions about Paul's **93+ delivered projects**, his work with **React, WordPress, and SEO**, or help you **schedule a direct consultation**.\n\nWhat can I help you find today?`,
  suggestions: [
    'Tell me about Paul',
    'Top WordPress projects',
    'What are his SEO results?',
    'Book a free consultation'
  ]
}

export default function AIAssistant({ onOpenProject }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [unread, setUnread] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Only show the AI button when user has scrolled down the page
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 140)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
      setUnread(false)
      setTimeout(() => inputRef.current?.focus(), 150)
    }
  }, [isOpen, messages])

  const handleSend = async (textToSend) => {
    const text = (textToSend || input).trim()
    if (!text || loading) return

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text }
    const updatedHistory = [...messages, userMsg]
    setMessages(updatedHistory)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: updatedHistory.map(m => ({ sender: m.sender, text: m.text }))
        })
      })

      if (!res.ok) throw new Error('Network error')
      const data = await res.json()

      const aiMsg = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.reply || 'Sorry, I could not process that request.',
        suggestions: data.suggestions || [],
        projects: data.projects || []
      }

      setMessages(prev => [...prev, aiMsg])
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: "I couldn't reach the portfolio server right now. Feel free to contact Paul directly at **hello@pauladisa.com** or book a call on [Calendly](https://calendly.com/paulvictor433/30minutes).",
          suggestions: ['Book a call on Calendly']
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (e.nativeEvent?.isComposing || e.keyCode === 229) return
      handleSend()
    }
  }

  // Format simple markdown into HTML
  const formatMarkdown = (text) => {
    if (!text) return ''
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    // Headers
    html = html.replace(/^### (.*$)/gim, '<h4 class="ai-h4">$1</h4>')
    html = html.replace(/^## (.*$)/gim, '<h3 class="ai-h3">$1</h3>')

    // Bold & Italics
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>')
    html = html.replace(/`(.*?)`/g, '<code class="ai-code">$1</code>')

    // Links [text](url)
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="ai-link">$1 <svg class="ai-inline-arrow" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M7 7h10v10"/></svg></a>')

    // Bullet points
    html = html.replace(/^\* (.*$)/gim, '<li class="ai-li">• $1</li>')
    html = html.replace(/\n\n/g, '<div class="ai-p-gap"></div>')
    html = html.replace(/\n/g, '<br/>')

    return html
  }

  return (
    <div className={`ai-widget-container ${scrolled || isOpen ? 'visible' : ''}`}>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          className="ai-launcher-btn"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Assistant"
          title="Chat with Paul's AI Assistant"
        >
          <div className="ai-launcher-glow" />
          <div className="ai-launcher-icon">
            <IcSparkles size={14} />
          </div>
          <span className="ai-launcher-text">Ask Paul AI</span>
          <span className="ai-online-pulse" />
        </button>
      )}

      {/* Chat Dialog Drawer */}
      {isOpen && (
        <div
          className="ai-chat-window glass"
          data-lenis-prevent="true"
          onWheel={e => e.stopPropagation()}
          onTouchMove={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="ai-chat-header">
            <div className="ai-chat-header-info">
              <div className="ai-avatar-badge">
                <IcBot size={20} />
                <span className="ai-status-dot" />
              </div>
              <div>
                <div className="ai-header-title">
                  Paul AI <span className="ai-badge-chip">v2.0</span>
                </div>
                <div className="ai-header-subtitle">Portfolio Assistant · 93+ Projects</div>
              </div>
            </div>
            <div className="ai-header-actions">
              <button
                className="ai-icon-btn"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                title="Reset conversation"
                aria-label="Reset chat"
              >
                <IcRefreshCw size={14} />
              </button>
              <button
                className="ai-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close AI Assistant"
                aria-label="Close"
              >
                <IcX size={15} />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div
            className="ai-chat-body"
            data-lenis-prevent="true"
            onWheel={e => e.stopPropagation()}
            onTouchMove={e => e.stopPropagation()}
          >
            {messages.map((m) => (
              <div key={m.id} className={`ai-msg-row ${m.sender}`}>
                {m.sender === 'ai' && (
                  <div className="ai-bubble-avatar">
                    <IcBot size={16} />
                  </div>
                )}
                <div className="ai-bubble-content">
                  <div
                    className="ai-bubble-text"
                    dangerouslySetInnerHTML={{ __html: formatMarkdown(m.text) }}
                  />

                  {/* Structured Project Buttons */}
                  {m.projects && m.projects.length > 0 && (
                    <div className="ai-project-chips">
                      {m.projects.map(p => (
                        <button
                          key={p.id}
                          className="ai-project-pill"
                          onClick={() => {
                            if (onOpenProject) {
                              onOpenProject(p.id)
                            } else {
                              window.location.href = `/project/${p.id}`
                            }
                          }}
                        >
                          <span className="ai-case-study-label">View {p.title} Case Study</span>
                          <IcArrow size={13} />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Suggestion Chips */}
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="ai-suggestion-chips">
                      {m.suggestions.map((s, idx) => (
                        <button
                          key={idx}
                          className="ai-chip-btn"
                          onClick={() => handleSend(s)}
                          disabled={loading}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="ai-msg-row ai">
                <div className="ai-bubble-avatar">
                  <IcBot />
                </div>
                <div className="ai-bubble-content">
                  <div className="ai-typing-indicator">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="ai-chat-footer">
            <div className="ai-input-wrapper">
              <input
                ref={inputRef}
                type="text"
                placeholder="Ask about Paul's projects, stack, or book a call…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
              <button
                className="ai-send-btn"
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                aria-label="Send message"
              >
                <IcSend size={15} />
              </button>
            </div>
            <div className="ai-footer-note">
              <span className="ai-footer-icon"><IcZap size={12} /></span>
              <span>Powered by Paul Adisa Portfolio Intelligence</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
