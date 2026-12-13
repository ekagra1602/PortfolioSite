import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// The chat API runs on a separate Render Web Service so the site itself can stay a
// Static Site that never sleeps. VITE_CHAT_API_URL is that service's public URL
// (not a secret). Empty means same origin, which is what `npm run dev` uses.
const CHAT_API = (import.meta.env.VITE_CHAT_API_URL || '').replace(/\/+$/, '');

// Render's free plan sleeps the service when idle. Ping it as soon as the page
// loads so it is usually awake by the time someone asks a question.
fetch(`${CHAT_API}/api/health`).catch(() => {});

// Asks the server-side /api/chat endpoint. The Groq key never reaches the browser.
const generateResponse = async (query, recentMessages = []) => {
  const queryLower = query.toLowerCase();

  try {
    // Send the last 2 exchanges for context
    const history = recentMessages.slice(-4).map(msg => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));

    const response = await fetch(`${CHAT_API}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, history }),
      // A cold start can take close to a minute
      signal: AbortSignal.timeout(75000),
    });

    if (response.ok) {
      const { reply } = await response.json();
      if (reply) return reply;
    } else if (response.status === 429) {
      return "I'm getting a lot of questions right now. Give it a minute and try again, or reach out to Ekagra directly through the contact section.";
    }
  } catch {
    // Network error: fall through to the canned replies
  }

  // Simple fallback for basic cases
  const getSmartResponse = () => {
    // Basic greetings
    if (/^(hi|hey|hello|sup|yo)!?$/i.test(queryLower.trim())) {
      return "Hey there! I'm Ekagra's AI assistant. I can tell you about his work at Airbnb, his award-winning projects, technical skills, or personal interests. What would you like to know?";
    }
    
    // Contact questions
    if (queryLower.includes('contact') || queryLower.includes('reach')) {
      return "You can reach out to Ekagra through the contact section below! He's always excited to discuss tech, opportunities, or even outdoor adventures.";
    }
    
    // Default fallback
    return "That's a great question! I can tell you about Ekagra's work at companies like Airbnb, his award-winning projects like Live-it, his technical skills, or even his hobbies like soccer and rock climbing. What sounds interesting to you?";
  };
  
  return getSmartResponse();
};

const SUGGESTIONS = [
  { label: 'Airbnb', question: 'What does he do at Airbnb?' },
  { label: 'NeurIPS paper', question: 'Tell me about his NeurIPS paper' },
  { label: 'Hackathon wins', question: 'Which hackathons did he win?' },
  { label: 'Snowflake', question: 'What did he do at Snowflake?' },
  { label: 'Get in touch', question: 'How do I reach him?' },
];

// Reveals a reply word by word with a soft blur-in
const StreamText = ({ text, onTick }) => {
  const words = text.split(' ');
  const [count, setCount] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? words.length : 0
  );

  useEffect(() => {
    if (count >= words.length) return;
    const id = setTimeout(() => setCount((c) => c + 1), 35);
    return () => clearTimeout(id);
  }, [count, words.length]);

  useEffect(() => {
    onTick?.();
  }, [count, onTick]);

  return (
    <>
      {words.slice(0, count).map((word, i) => (
        <span key={i} className="chat-word">{word} </span>
      ))}
      {count < words.length && <span className="chat-cursor" />}
    </>
  );
};

const ChatPopup = ({ isOpen, onClose, initialMessage = '' }) => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [size, setSize] = useState({ width: 450, height: 600 });
  const [isResizing, setIsResizing] = useState(false);
  const threadRef = useRef(null);
  const popupRef = useRef(null);
  const inputRef = useRef(null);

  // Track if initial message has been processed
  const [initialMessageProcessed, setInitialMessageProcessed] = useState(false);
  
  // Track screen size for responsive behavior
  const [isMobile, setIsMobile] = useState(false);

  // Handle responsive behavior
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile(); // Check initially
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Blur any active input on the main page
      const mainPageInput = document.getElementById('hero-ask');
      if (mainPageInput) {
        mainPageInput.blur();
        mainPageInput.value = '';
      }
      
      // Force focus multiple times to ensure it sticks
      const forceFocus = () => {
        if (inputRef.current) {
          inputRef.current.focus();
          // Set cursor to end of input
          const length = inputRef.current.value.length;
          inputRef.current.setSelectionRange(length, length);
        }
      };
      
      // Only process initial message once when popup first opens
      if (initialMessage && !initialMessageProcessed) {
        setMessages([]);
        setInputMessage(initialMessage);
        setInitialMessageProcessed(true);
        // Auto-send the initial message after a short delay
        setTimeout(() => {
          handleSendMessage(initialMessage);
          // Focus the input after sending the message with multiple attempts
          setTimeout(forceFocus, 100);
          setTimeout(forceFocus, 300);
          setTimeout(forceFocus, 600);
        }, 500);
      } else if (!initialMessage) {
        setMessages([]);
        // Focus the popup input after animation completes with multiple attempts
        setTimeout(forceFocus, 450);
        setTimeout(forceFocus, 600);
        setTimeout(forceFocus, 800);
      }
    } else {
      // Reset when closing
      setInputMessage('');
      setInitialMessageProcessed(false);
    }
  }, [isOpen, initialMessage, initialMessageProcessed]);

  const scrollToBottom = useCallback(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  // Resize functionality
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing || !popupRef.current) return;
      
      const rect = popupRef.current.getBoundingClientRect();
      const newWidth = Math.max(350, Math.min(800, e.clientX - rect.left + 20));
      const newHeight = Math.max(400, Math.min(800, rect.bottom - e.clientY + 20));
      
      setSize({ width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ne-resize';
    } else {
      document.body.style.cursor = 'default';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'default';
    };
  }, [isResizing]);

  const handleSendMessage = async (messageText = inputMessage) => {
    if (!messageText.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: messageText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);
    setIsSlow(false);
    const slowTimer = setTimeout(() => setIsSlow(true), 4000);

    // Refocus input immediately after clearing
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 10);

    try {
      // Generate smart response
      const response = await generateResponse(messageText, messages);
      
      const assistantMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: "I'm having trouble processing that right now. Feel free to ask about Ekagra's experience, projects, or skills!",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      clearTimeout(slowTimer);
      setIsSlow(false);
      setIsLoading(false);
      // Refocus input after loading is complete
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 10);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const asked = new Set(messages.filter((m) => m.type === 'user').map((m) => m.content));
  const chips = SUGGESTIONS.filter((s) => !asked.has(s.question)).slice(0, 4);

  // Desktop grows out of a pill like the island concept; mobile slides up
  const panelMotion = isMobile
    ? { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 24 } }
    : {
        initial: { opacity: 0, width: 340, height: 56 },
        animate: { opacity: 1, width: size.width, height: size.height },
        exit: { opacity: 0, width: 340, height: 56 },
      };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          {/* Chat island, docked bottom left */}
          <motion.div
            ref={popupRef}
            role="dialog"
            aria-label="Ask about Ekagra"
            {...panelMotion}
            transition={isResizing ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 260 }}
            className={`chat-island fixed z-50 flex flex-col overflow-hidden rounded-[26px] border border-white/[0.12] bg-[#0d0d0e] text-[#f4f4f5] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.07)] ${
              isMobile ? 'bottom-4 left-4 right-4' : 'bottom-6 left-6'
            }`}
            style={isMobile ? { height: '75vh' } : undefined}
            onClick={(e) => {
              // Clicking anywhere but a control keeps the input focused
              if (e.target.closest('button') || e.target.closest('.resize-handle')) return;
              if (inputRef.current) {
                inputRef.current.focus();
                const length = inputRef.current.value.length;
                inputRef.current.setSelectionRange(length, length);
              }
            }}
          >
            <motion.div
              className="flex h-full min-h-0 flex-col"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-5 pt-4 pb-3">
                <span className="chat-ping" aria-hidden="true" />
                <span className="text-[15px] font-semibold">Ask Ekagra</span>
                <span className="chat-mono hidden xs:inline text-[12px] text-[#a1a1aa]">answers from his resume</span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close chat"
                  className="ml-auto grid h-9 w-9 place-items-center rounded-[10px] bg-white/5 text-[#d4d4d8] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>

              {/* Thread */}
              <div
                ref={threadRef}
                className="min-h-0 flex-1 overflow-y-auto px-6 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                aria-live="polite"
              >
                {messages.length === 0 && !isLoading && (
                  <p className="pt-1 text-[15px] leading-relaxed text-[#a1a1aa]">
                    Ask about his work at Airbnb, his NeurIPS paper, his hackathon wins, or anything else on his resume.
                  </p>
                )}
                {messages.map((message, i) =>
                  message.type === 'user' ? (
                    <p
                      key={message.id}
                      className={`chat-mono text-[12px] tracking-[0.02em] text-[#a1a1aa] ${
                        i > 0 ? 'mt-5 border-t border-white/[0.07] pt-5' : 'pt-1'
                      }`}
                    >
                      <span className="text-[#5CF2A6]">you asked</span> · {message.content}
                    </p>
                  ) : (
                    <p key={message.id} className="mt-3 text-[16px] leading-[1.65] tracking-[-0.005em] text-[#f4f4f5]">
                      <StreamText text={message.content} onTick={scrollToBottom} />
                    </p>
                  )
                )}
                {isLoading && (
                  <p className="chat-mono mt-3 text-[13px] text-[#a1a1aa]">
                    {isSlow ? 'waking up the assistant, this can take up to a minute' : 'thinking'}<span className="chat-cursor" />
                  </p>
                )}
              </div>

              {/* Follow-up suggestions */}
              {chips.length > 0 && (
                <div className="border-t border-white/[0.07] px-5 pt-3">
                  <p className="chat-mono text-[11px] uppercase tracking-[0.08em] text-[#a1a1aa]">
                    {messages.length ? 'Ask next' : 'Try one of these'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {chips.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleSendMessage(chip.question)}
                        className="h-9 rounded-full border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-medium text-[#d4d4d8] transition-colors hover:border-[#5CF2A6]/40 hover:bg-[#5CF2A6]/[0.08] hover:text-white disabled:opacity-50"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input */}
              <div className="p-4">
                <div className="flex h-[54px] items-center gap-2.5 rounded-2xl border border-white/10 bg-[#151517] pl-[18px] pr-2 transition-colors focus-within:border-[#5CF2A6]/50">
                  <label htmlFor="chat-input" className="sr-only">Your question</label>
                  <input
                    id="chat-input"
                    ref={inputRef}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyPress}
                    onFocus={() => {
                      if (inputRef.current) {
                        const length = inputRef.current.value.length;
                        inputRef.current.setSelectionRange(length, length);
                      }
                    }}
                    onBlur={(e) => {
                      // Don't allow blur unless clicking outside the popup
                      if (!e.relatedTarget || !popupRef.current?.contains(e.relatedTarget)) {
                        return;
                      }
                      // Refocus after a brief delay if still in popup
                      setTimeout(() => {
                        if (inputRef.current && popupRef.current?.contains(document.activeElement)) {
                          inputRef.current.focus();
                        }
                      }, 10);
                    }}
                    placeholder="Ask about his work, research, projects…"
                    className="min-w-0 flex-1 bg-transparent text-[16px] text-white outline-none placeholder:text-[#8a8a93]"
                    disabled={isLoading}
                    autoComplete="off"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    disabled={!inputMessage.trim() || isLoading}
                    aria-label="Send"
                    className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[#5CF2A6] text-[#04140c] transition-[opacity,transform] hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Resize handle, desktop only */}
            {!isMobile && (
              <div
                className="resize-handle absolute right-0 top-0 h-4 w-4 cursor-ne-resize opacity-40 transition-opacity hover:opacity-100"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setIsResizing(true);
                }}
                aria-hidden="true"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white/70">
                  <path d="M8 8H16V16M8 16L16 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ChatPopup;
