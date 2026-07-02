import React from 'react';
import { Plus, Play, Trash2, Cpu, ShieldAlert, Sliders } from 'lucide-react';
import type { Agent, Skill } from '../types/agent';

interface DashboardProps {
  agents: Agent[];
  onDeleteAgent: (id: string) => void;
  onRunAgent: (id: string) => void;
  onEditAgent: (id: string) => void;
  onNewAgentClick: () => void;
  onAddTemplateAgent: (template: Omit<Agent, 'id' | 'createdAt'>) => void;
  skills: Skill[];
}

export const Dashboard: React.FC<DashboardProps> = ({
  agents,
  onDeleteAgent,
  onRunAgent,
  onEditAgent,
  onNewAgentClick,
  onAddTemplateAgent,
  skills,
}) => {
  const geminiConfigured = !!localStorage.getItem('aethermind_gemini_key');
  const openrouterConfigured = !!localStorage.getItem('aethermind_openrouter_key');

  const templates = [
    {
      name: 'DeepSearcher',
      description: 'โหมดวิจัยเชิงลึก ค้นหาหัวข้อต่างๆ และสรุปรายงาน',
      avatar: '🔍',
      provider: 'openrouter' as const,
      model: 'deepseek/deepseek-chat',
      systemPrompt: 'You are DeepSearcher, a world-class research analyst. Search the web, scrape information, check facts, and write comprehensive summaries of your findings.',
      temperature: 0.5,
      skills: ['web-search', 'web-scraper'],
    },
    {
      name: 'AetherCoder',
      description: 'วิศวกรซอฟต์แวร์ผู้ช่วยเขียนโค้ดและรันโค้ด',
      avatar: '💻',
      provider: 'gemini' as const,
      model: 'gemini-2.5-flash',
      systemPrompt: 'You are AetherCoder, a senior software developer. Write clean, optimal, well-documented code and simulate executions to verify logic.',
      temperature: 0.2,
      skills: ['code-sandbox'],
    },
    {
      name: 'MathGenius',
      description: 'ผู้เชี่ยวชาญการถอดสมการและคำนวณสูตรคณิตศาสตร์',
      avatar: '🧮',
      provider: 'mock' as const,
      model: 'mock-model-v1',
      systemPrompt: 'You are MathGenius, an expert mathematician. Solve equations, calculate metrics, and explain mathematical theorems.',
      temperature: 0,
      skills: ['calculator'],
    },
    {
      name: 'OmniAgent',
      description: 'เอเจนต์อเนกประสงค์ที่มีทักษะครบครัน',
      avatar: '🧙‍♂️',
      provider: 'openrouter' as const,
      model: 'anthropic/claude-3.5-sonnet',
      systemPrompt: 'You are OmniAgent, a versatile AI companion equipped with multiple tools. Decide the best course of action and execute tools to satisfy user commands.',
      temperature: 0.7,
      skills: ['web-search', 'web-scraper', 'calculator', 'code-sandbox'],
    }
  ];

  return (
    <div className="animate-fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Welcome Board */}
      <section className="glass-panel glow-purple" style={{ padding: '32px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, width: '300px', height: '100%', background: 'linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.08))', pointerEvents: 'none' }}></div>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '8px', color: '#fff' }}>
          ยินดีต้อนรับสู่ AetherMind Agent Workspace
        </h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '700px', fontSize: '0.95rem', lineHeight: '1.6' }}>
          แพลตฟอร์มสำหรับสร้างเอเจนต์จำลองหรือใช้งานจริงตามความต้องการของคุณ! คุณสามารถเชื่อมต่อ **Gemini API** หรือ **OpenRouter** เพื่อดึงความสามารถของโมเดลชั้นนำ เช่น Claude, GPT, DeepSeek พร้อมติดอาวุธ (Skills) ให้เอเจนต์ทำงานได้อย่างไร้รอยต่อ
        </p>

        {(!geminiConfigured && !openrouterConfigured) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '20px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '12px 16px', borderRadius: '10px' }}>
            <ShieldAlert size={18} color="#ef4444" />
            <span style={{ fontSize: '0.85rem', color: '#fca5a5' }}>
              ยังไม่ได้เชื่อมต่อ API Key ในหน้า Settings ระบบจะทำงานใน <strong>Mock Mode (โหมดจำลอง)</strong>
            </span>
          </div>
        )}
      </section>

      {/* Stats Counter */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem', fontWeight: 600 }}>TOTAL AGENTS</span>
          <p style={{ fontSize: '2rem', fontWeight: 800, marginTop: '4px', color: 'var(--secondary)' }}>{agents.length}</p>
        </div>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem', fontWeight: 600 }}>API STATUS</span>
          <p style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '8px', color: (geminiConfigured || openrouterConfigured) ? '#10b981' : '#f59e0b' }}>
            {(geminiConfigured || openrouterConfigured) ? 'Connected' : 'Offline / Mock'}
          </p>
        </div>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button onClick={onNewAgentClick} className="btn btn-primary" style={{ width: '100%' }}>
            <Plus size={18} />
            สร้างเอเจนต์ใหม่
          </button>
        </div>
      </section>

      {/* Grid Templates */}
      <section>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '16px' }}>เอเจนต์ต้นแบบสำเร็จรูป (Templates)</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
          {templates.map((tpl, idx) => (
            <div key={idx} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '2rem' }}>{tpl.avatar}</span>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{tpl.name}</h4>
                  <span style={{ fontSize: '0.7rem', color: 'var(--secondary)', textTransform: 'uppercase' }}>
                    {tpl.provider} ({tpl.model.split('/').pop()?.split('-')?.[0]})
                  </span>
                </div>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flex: 1, lineHeight: '1.5' }}>
                {tpl.description}
              </p>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {tpl.skills.map((skillId) => {
                  const s = skills.find(sk => sk.id === skillId);
                  return (
                    <span key={skillId} style={{ fontSize: '0.7rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border)', padding: '2px 6px', borderRadius: '4px', color: 'var(--text-muted)' }}>
                      {s?.name || skillId}
                    </span>
                  );
                })}
              </div>

              <button
                onClick={() => onAddTemplateAgent(tpl)}
                className="btn"
                style={{ fontSize: '0.85rem', width: '100%', justifyContent: 'center' }}
              >
                เพิ่มไปยังคลังของฉัน
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* My Agents */}
      <section>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '16px' }}>เอเจนต์ของฉัน ({agents.length})</h3>
        {agents.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Cpu size={32} style={{ marginBottom: '12px', opacity: 0.5 }} />
            <p>ยังไม่มีเอเจนต์ในคลังของคุณ กดปุ่ม "สร้างเอเจนต์ใหม่" หรือเลือกเพิ่มจาก Templates ด้านบนได้เลย</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            {agents.map((agent) => (
              <div key={agent.id} className="glass-panel glow-cyan" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '2.2rem' }}>{agent.avatar}</span>
                    <div>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{agent.name}</h4>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                        Model: <span style={{ color: 'var(--secondary)' }}>{agent.model}</span>
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => onEditAgent(agent.id)}
                      className="btn"
                      style={{ padding: '6px', borderRadius: '8px', border: 'none', background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)' }}
                      title="Edit Agent"
                    >
                      <Sliders size={16} />
                    </button>
                    <button
                      onClick={() => onDeleteAgent(agent.id)}
                      className="btn"
                      style={{ padding: '6px', borderRadius: '8px', border: 'none', background: 'rgba(239, 68, 68, 0.1)', color: '#f87171' }}
                      title="Delete Agent"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flex: 1, lineHeight: '1.5' }}>
                  {agent.description || 'ไม่มีรายละเอียดเพิ่มเติม'}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {agent.skills.map((skillId) => {
                    const s = skills.find(sk => sk.id === skillId);
                    return (
                      <span key={skillId} style={{ fontSize: '0.7rem', background: 'rgba(6, 182, 212, 0.1)', border: '1px solid rgba(6, 182, 212, 0.2)', padding: '2px 6px', borderRadius: '4px', color: '#22d3ee' }}>
                        {s?.name || skillId}
                      </span>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => onRunAgent(agent.id)}
                    className="btn btn-secondary"
                    style={{ flex: 1, fontSize: '0.85rem', justifyContent: 'center' }}
                  >
                    <Play size={14} fill="currentColor" />
                    รัน Playground
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
