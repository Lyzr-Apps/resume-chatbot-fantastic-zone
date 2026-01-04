'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Send, Copy, CheckCircle, User, MessageSquare, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent configuration
const AGENT_ID = '695ac282a45696ac999e18f3'

// TypeScript interfaces for agent response
interface AgentResult {
  response: string
  action_taken?: string
  data?: Record<string, any>
  suggestions?: string[]
}

interface AgentResponse {
  status: 'success' | 'error'
  result: AgentResult
  metadata: {
    agent_name: string
    timestamp: string
  }
}

interface AgentAPIResponse {
  success: boolean
  response: AgentResponse | string
  raw_response: string
  agent_id: string
  user_id: string
  session_id: string
  timestamp: string
}

interface ChatMessage {
  id: string
  type: 'user' | 'bot'
  content: string
  timestamp: Date
}

// Suggestion chips for initial questions
const SUGGESTION_QUESTIONS = [
  'What are your technical skills?',
  'Tell me about your experience',
  'What projects have you worked on?',
  'What is your educational background?',
]

export default function ResumeChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current && scrollAreaRef.current) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
  }, [messages])

  // Handle sending message to agent
  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: messageText,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setError(null)
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          agent_id: AGENT_ID,
        }),
      })

      const data: AgentAPIResponse = await response.json()

      if (data.success) {
        // Extract response text from agent response
        let responseText = ''

        if (typeof data.response === 'string') {
          responseText = data.response
        } else if (
          data.response &&
          typeof data.response === 'object' &&
          'result' in data.response
        ) {
          const agentResp = data.response as AgentResponse
          responseText = agentResp.result.response || ''
        }

        // Fallback to raw_response if no response text
        if (!responseText && data.raw_response) {
          responseText = data.raw_response
        }

        const botMessage: ChatMessage = {
          id: `bot-${Date.now()}`,
          type: 'bot',
          content: responseText,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, botMessage])
      } else {
        setError(data.error || 'Failed to get response from agent')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Handle suggestion click
  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion)
  }

  // Handle copy to clipboard
  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Handle send button click
  const handleSend = () => {
    sendMessage(input)
  }

  // Handle Enter key
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && input.trim()) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-700 shadow-sm border-b border-blue-200">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white bg-opacity-20 flex items-center justify-center flex-shrink-0">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Chat with Suraj's Resume</h1>
            <p className="text-blue-100 text-sm">Ask about experience, skills, projects, and more</p>
          </div>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col">
        {/* Messages Container */}
        <div
          ref={scrollAreaRef}
          className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2"
        >
          {messages.length === 0 ? (
            // Welcome Card
            <div className="flex items-center justify-center h-full">
              <Card className="w-full max-w-md bg-white shadow-lg border-0">
                <CardContent className="pt-8">
                  <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                      <MessageSquare className="w-8 h-8 text-white" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">
                    Welcome!
                  </h2>
                  <p className="text-center text-gray-600 mb-8">
                    I'm here to help you learn about Suraj's professional background, technical
                    skills, projects, and experience. Feel free to ask anything!
                  </p>

                  {/* Suggestion Chips */}
                  <div className="space-y-3">
                    {SUGGESTION_QUESTIONS.map((question, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSuggestionClick(question)}
                        className="w-full p-3 text-left rounded-lg bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition-colors text-sm text-gray-700 hover:text-blue-700 font-medium"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            // Messages List
            <>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn('flex gap-3 mb-4', {
                    'justify-end': message.type === 'user',
                    'justify-start': message.type === 'bot',
                  })}
                >
                  {message.type === 'bot' && (
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 mt-1">
                      <MessageSquare className="w-4 h-4 text-white" />
                    </div>
                  )}

                  <div
                    className={cn('max-w-2xl px-4 py-3 rounded-lg', {
                      'bg-blue-600 text-white rounded-br-none': message.type === 'user',
                      'bg-gray-100 text-gray-900 rounded-bl-none': message.type === 'bot',
                    })}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                    <p
                      className={cn('text-xs mt-2', {
                        'text-blue-100': message.type === 'user',
                        'text-gray-500': message.type === 'bot',
                      })}
                    >
                      {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  {message.type === 'bot' && (
                    <button
                      onClick={() => copyToClipboard(message.content, message.id)}
                      className="mt-1 p-2 hover:bg-gray-200 rounded transition-colors flex-shrink-0"
                      title="Copy to clipboard"
                    >
                      {copiedId === message.id ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                      )}
                    </button>
                  )}
                </div>
              ))}

              {/* Loading indicator */}
              {loading && (
                <div className="flex gap-3 justify-start mb-4">
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                  </div>
                  <div className="bg-gray-100 text-gray-900 rounded-lg rounded-bl-none px-4 py-3 flex gap-1 items-center">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                  </div>
                </div>
              )}

              {/* Error message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Section */}
        <div className="border-t border-gray-200 bg-white rounded-lg shadow-sm p-4">
          <div className="flex gap-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about my experience, skills, projects..."
              disabled={loading}
              className="flex-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500 placeholder-gray-400"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Press Enter to send • Chat history is maintained during your session
          </p>
        </div>
      </main>
    </div>
  )
}
