import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Loader, Download, Upload } from 'lucide-react';
import type { Agent, Message, AgentStep, Skill } from '../types/agent';
import { runAgent } from '../services/ai';

interface PlaygroundProps {
  agent: Agent;
  skills: Skill[];
  conversations: Record<string, Message[]>;
  onUpdateConversation: (agentId: string, messages: Message[]) => void;
}

export const Playground: React.FC<PlaygroundProps> = ({
  agent,
  skills,
  conversations,
  onUpdateConversation,
}) => {
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentSteps, setCurrentSteps] = useState<AgentStep[]>([]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const history = conversations[agent.id] || [];

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history, currentSteps, isProcessing]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isProcessing) return;

    const userText = inputText.trim();
    setInputText('');
    setIsProcessing(true);
    setCurrentSteps([]);

    // 1. Add user message
    const newUserMessage: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: userText,
      timestamp: new Date().toLocaleTimeString(),
    };

    const updatedHistory = [...history, newUserMessage];
    onUpdateConversation(agent.id, updatedHistory);

    // 2. Prepare steps callback
    const handleStepUpdate = (step: AgentStep) => {
      setCurrentSteps(prev => {
        // Replace existing step if same ID, otherwise add
        const idx = prev.findIndex(s => s.id === step.id);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = step;
          return next;
        }
        return [...prev, step];
      });
    };

    try {
      // 3. Trigger Agent gateway execution
      const botResponseText = await runAgent(agent, userText, updatedHistory, handleStepUpdate);

      // 4. Save assistant message with steps
      const newBotMessage: Message = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        content: botResponseText,
        timestamp: new Date().toLocaleTimeString(),
        steps: currentSteps,
      };

      onUpdateConversation(agent.id, [...updatedHistory, newBotMessage]);
    } catch (err: any) {
      // Create final error message
      const errorBotMessage: Message = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        content: `❌ **เกิดข้อผิดพลาดในการรันโมเดล:**\n\n${err?.message || 'ไม่สามารถติดต่อเซิร์ฟเวอร์ AI ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือความถูกต้องของ API Key ในหน้า Settings'}`,
        timestamp: new Date().toLocaleTimeString(),
        steps: currentSteps,
      };
      onUpdateConversation(agent.id, [...updatedHistory, errorBotMessage]);
    } finally {
      setIsProcessing(false);
      setCurrentSteps([]);
    }
  };

  const handleExportChat = () => {
    if (history.length === 0) {
      alert('ไม่มีประวัติการสนทนาให้ดาวน์โหลด');
      return;
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(history, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `chat_${agent.name}_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportChat = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          const isValid = parsed.every(msg => msg.role && msg.content && msg.timestamp);
          if (isValid) {
            onUpdateConversation(agent.id, parsed);
            alert('นำเข้าประวัติการสนทนาเสร็จสมบูรณ์!');
          } else {
            alert('ไฟล์ JSON มีรูปแบบประวัติไม่ถูกต้อง (ต้องเป็นรายการข้อความที่มีบทบาทและเนื้อหา)');
          }
        } else {
          alert('โครงสร้างไฟล์ไม่ถูกต้อง (ต้องเป็น JSON array)');
        }
      } catch (err) {
        alert('การอ่านไฟล์ล้มเหลว กรุณาตรวจสอบว่าเป็นไฟล์ JSON ที่ถูกต้อง');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearChat = () => {
    if (window.confirm('คุณต้องการล้างประวัติการคุยกับเอเจนต์ตัวนี้ใช่หรือไม่?')) {
      onUpdateConversation(agent.id, []);
    }
  };

  // Helper to render formatting in Markdown (very simple regex renderer)
  const renderMarkdown = (text: string) => {
    if (!text) return null;

    // Code blocks regex replacement
    const parts = text.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        const lines = part.split('\n');
        const language = lines[0].replace('```', '').trim();
        const code = lines.slice(1, -1).join('\n');
        return (
          <pre key={index} style={{ background: '#07080d', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px', overflowX: 'auto', margin: '14px 0', fontFamily: 'monospace', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-dim)', marginBottom: '8px', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px' }}>
              <span>{language || 'code'}</span>
            </div>
            <code>{code}</code>
          </pre>
        );
      }

      // Inline code
      const inlineParts = part.split(/(`[^`\n]+`)/g);
      const renderedInline = inlineParts.map((subPart, subIndex) => {
        if (subPart.startsWith('`') && subPart.endsWith('`')) {
          return (
            <code key={subIndex} style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.9em', color: '#22d3ee' }}>
              {subPart.slice(1, -1)}
            </code>
          );
        }
        
        // Simple bold translation
        const boldParts = subPart.split(/(\*\*[^*]+\*\*)/g);
        return boldParts.map((bPart, bIndex) => {
          if (bPart.startsWith('**') && bPart.endsWith('**')) {
            return <strong key={bIndex} style={{ color: '#fff', fontWeight: 700 }}>{bPart.slice(2, -2)}</strong>;
          }
          return bPart;
        });
      });

      return <span key={index} style={{ whiteSpace: 'pre-wrap' }}>{renderedInline}</span>;
    });
  };

  const getStepIconColor = (type: AgentStep['type']) => {
    switch (type) {
      case 'plan': return '#f59e0b';
      case 'thought': return '#8b5cf6';
      case 'tool_call': return '#06b6d4';
      case 'tool_output': return '#10b981';
      case 'result': return '#ec4899';
    }
  };

  const activeStep = currentSteps[currentSteps.length - 1];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      
      {/* Playground Header */}
      <header className="glass-panel" style={{ borderRadius: 0, borderLeft: 'none', borderRight: 'none', borderTop: 'none', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '2.5rem' }}>{agent.avatar}</span>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {agent.name}
              <span style={{ fontSize: '0.75rem', fontWeight: 600, background: 'var(--primary-glow)', border: '1px solid rgba(139, 92, 246, 0.3)', color: '#c084fc', padding: '2px 8px', borderRadius: '20px', textTransform: 'uppercase' }}>
                {agent.provider} // {agent.model.split('/').pop()}
              </span>
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{agent.description}</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleExportChat}
            className="btn"
            style={{ padding: '8px 14px', fontSize: '0.85rem', border: 'none', background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)' }}
            title="ส่งออกประวัติสนทนาเป็น JSON"
          >
            <Download size={16} />
            ดาวน์โหลดแชท
          </button>

          <label
            className="btn"
            style={{ padding: '8px 14px', fontSize: '0.85rem', border: 'none', background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
            title="นำเข้าไฟล์ประวัติสนทนา JSON"
          >
            <Upload size={16} style={{ marginRight: '6px' }} />
            นำเข้าแชท
            <input
              type="file"
              accept=".json"
              onChange={handleImportChat}
              style={{ display: 'none' }}
            />
          </label>

          <button
            onClick={handleClearChat}
            className="btn"
            style={{ padding: '8px 14px', fontSize: '0.85rem', color: '#f87171', border: 'none', background: 'rgba(239, 68, 68, 0.05)' }}
            title="Clear Conversation"
          >
            <Trash2 size={16} />
            ล้างประวัติ
          </button>
        </div>
      </header>

      {/* Chat Messages Log */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {history.length === 0 && !isProcessing && (
          <div style={{ margin: 'auto', maxWidth: '480px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '40px 20px' }}>
            <span style={{ fontSize: '4rem', filter: 'drop-shadow(0 0 10px rgba(139,92,246,0.3))' }}>{agent.avatar}</span>
            <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff' }}>เริ่มต้นใช้งาน {agent.name}</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
              ส่งคำสั่งเพื่อให้บอทคิด วิเคราะห์ และรันเครื่องมือต่างๆ ที่ติดตั้งไว้เพื่อช่วยแก้ปัญหาของคุณ คุณสามารถถามเรื่องข้อมูล การเขียนโค้ด หรือให้จำลองคำนวณสูตรได้ทันที!
            </p>
            {agent.skills.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', alignSelf: 'center' }}>ทักษะที่พร้อมใช้:</span>
                {agent.skills.map(skId => {
                  const s = skills.find(sk => sk.id === skId);
                  return (
                    <span key={skId} style={{ fontSize: '0.75rem', padding: '2px 8px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-muted)' }}>
                      {s?.name || skId}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Message Loop */}
        {history.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', width: '100%', animation: 'fadeIn 0.3s ease-out' }}>
            <div style={{ display: 'flex', gap: '14px', maxWidth: '85%', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
              
              {/* Avatar indicator */}
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: msg.role === 'user' ? 'var(--secondary)' : 'var(--bg-dark)',
                border: '1.5px solid ' + (msg.role === 'user' ? 'var(--secondary)' : 'var(--border)'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: msg.role === 'user' ? '1rem' : '1.3rem',
                flexShrink: 0
              }}>
                {msg.role === 'user' ? '👤' : agent.avatar}
              </div>

              {/* Message Core Box */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                
                {/* Reasoning Collapse for assistant responses */}
                {msg.steps && msg.steps.length > 0 && (
                  <details style={{ background: 'rgba(0,0,0,0.15)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
                    <summary style={{ padding: '8px 16px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', userSelect: 'none' }}>
                      ประวัติการคิดและรันเครื่องมือ ({msg.steps.length} ขั้นตอน)
                    </summary>
                    <div style={{ padding: '16px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(0, 0, 0, 0.2)' }}>
                      {msg.steps.map((step) => (
                        <div key={step.id} className={`step-card ${step.type}`} style={{ fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: getStepIconColor(step.type) }}></span>
                            <span style={{ fontWeight: 700, color: '#fff', textTransform: 'capitalize' }}>
                              {step.type.replace('_', ' ')} // {step.title}
                            </span>
                            <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                              {step.timestamp}
                            </span>
                          </div>
                          <p style={{ color: 'var(--text-muted)', whiteSpace: 'pre-wrap', lineHeight: '1.5', fontFamily: step.type.includes('tool_') ? 'monospace' : 'inherit', background: step.type.includes('tool_') ? 'rgba(0,0,0,0.2)' : 'transparent', padding: step.type.includes('tool_') ? '8px' : 0, borderRadius: '6px' }}>
                            {step.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                <div className="markdown-content" style={{
                  background: msg.role === 'user' ? 'linear-gradient(135deg, var(--bg-card-hover), rgba(6, 182, 212, 0.05))' : 'var(--bg-card)',
                  border: '1px solid ' + (msg.role === 'user' ? 'rgba(6, 182, 212, 0.25)' : 'var(--border)'),
                  padding: '16px 20px',
                  borderRadius: '16px',
                  lineHeight: '1.6',
                  fontSize: '0.92rem',
                  color: 'var(--text-main)',
                  boxShadow: msg.role === 'user' ? '0 4px 12px rgba(6,182,212,0.05)' : 'none'
                }}>
                  {renderMarkdown(msg.content)}
                </div>

                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  {msg.timestamp}
                </span>

              </div>
            </div>
          </div>
        ))}

        {/* Processing/Streaming Loader */}
        {isProcessing && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%' }}>
            <div style={{ display: 'flex', gap: '14px', maxWidth: '85%' }}>
              <div className="agent-avatar-glow" style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'var(--bg-dark)',
                border: '1.5px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.3rem',
                flexShrink: 0
              }}>
                {agent.avatar}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                
                {/* Active step display */}
                {currentSteps.length > 0 && (
                  <div className="glass-panel" style={{ padding: '16px', width: '450px', borderLeft: `3px solid ${getStepIconColor(activeStep?.type || 'thought')}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <Loader size={14} className="animate-spin" color="var(--secondary)" />
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'capitalize', color: '#fff' }}>
                        {activeStep?.type.replace('_', ' ')} // {activeStep?.title}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'pre-wrap', fontFamily: activeStep?.type.includes('tool_') ? 'monospace' : 'inherit' }}>
                      {activeStep?.content}
                    </p>
                  </div>
                )}

                {/* Processing Bubble */}
                <div style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  padding: '12px 18px',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--secondary)', display: 'inline-block', animation: 'pulseGlow 1.2s infinite' }}></span>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)', display: 'inline-block', animation: 'pulseGlow 1.2s infinite 0.2s' }}></span>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', animation: 'pulseGlow 1.2s infinite 0.4s' }}></span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {agent.name} กำลังประมวลผลคำสั่ง...
                  </span>
                </div>

              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input Form Bar */}
      <div className="glass-panel" style={{ borderRadius: 0, borderLeft: 'none', borderRight: 'none', borderBottom: 'none', padding: '20px 24px', zIndex: 5, background: 'rgba(10, 11, 16, 0.85)' }}>
        <form onSubmit={handleSend} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`พิมพ์คำสั่งให้ ${agent.name} ทำงาน...`}
            className="input-field"
            disabled={isProcessing}
            style={{ flex: 1, padding: '14px 18px' }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!inputText.trim() || isProcessing}
            style={{ padding: '14px 22px', borderRadius: '12px', flexShrink: 0 }}
          >
            {isProcessing ? (
              <Loader size={18} className="animate-spin" />
            ) : (
              <>
                ส่งคำสั่ง
                <Send size={16} />
              </>
            )}
          </button>
        </form>
      </div>

    </div>
  );
};
