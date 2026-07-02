import React from 'react';
import { Home, GitBranch, Settings, Plus, Cpu, Circle, Hammer } from 'lucide-react';
import type { Agent } from '../types/agent';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  agents: Agent[];
  activeAgentId: string | null;
  setActiveAgentId: (id: string | null) => void;
  onNewAgentClick: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  agents,
  activeAgentId,
  setActiveAgentId,
  onNewAgentClick,
}) => {
  const geminiConfigured = !!localStorage.getItem('aethermind_gemini_key');
  const openrouterConfigured = !!localStorage.getItem('aethermind_openrouter_key');

  const handleAgentClick = (agentId: string) => {
    setActiveAgentId(agentId);
    setCurrentTab('playground');
  };

  const handleNavClick = (tab: string) => {
    setCurrentTab(tab);
    if (tab !== 'playground') {
      setActiveAgentId(null);
    }
  };

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px', padding: '0 8px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
          borderRadius: '10px',
          width: '38px',
          height: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 15px rgba(139, 92, 246, 0.4)'
        }}>
          <Cpu size={20} color="#fff" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '0.5px', background: 'linear-gradient(to right, #fff, #9ca3af)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            AetherMind
          </h1>
          <p style={{ fontSize: '0.7rem', color: '#06b6d4', letterSpacing: '1px', fontWeight: 600 }}>WORKSPACE</p>
        </div>
      </div>

      {/* Main Nav Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '24px' }}>
        <button
          onClick={() => handleNavClick('dashboard')}
          className="btn"
          style={{
            justifyContent: 'flex-start',
            background: currentTab === 'dashboard' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
            borderColor: currentTab === 'dashboard' ? 'rgba(139, 92, 246, 0.3)' : 'transparent',
            color: currentTab === 'dashboard' ? '#c084fc' : '#9ca3af',
            padding: '10px 14px'
          }}
        >
          <Home size={18} />
          <span style={{ fontSize: '0.9rem' }}>Dashboard</span>
        </button>

        <button
          onClick={() => handleNavClick('workflows')}
          className="btn"
          style={{
            justifyContent: 'flex-start',
            background: currentTab === 'workflows' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
            borderColor: currentTab === 'workflows' ? 'rgba(139, 92, 246, 0.3)' : 'transparent',
            color: currentTab === 'workflows' ? '#c084fc' : '#9ca3af',
            padding: '10px 14px'
          }}
        >
          <GitBranch size={18} />
          <span style={{ fontSize: '0.9rem' }}>Workflows</span>
        </button>

        <button
          onClick={() => handleNavClick('skills')}
          className="btn"
          style={{
            justifyContent: 'flex-start',
            background: currentTab === 'skills' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
            borderColor: currentTab === 'skills' ? 'rgba(139, 92, 246, 0.3)' : 'transparent',
            color: currentTab === 'skills' ? '#c084fc' : '#9ca3af',
            padding: '10px 14px'
          }}
        >
          <Hammer size={18} />
          <span style={{ fontSize: '0.9rem' }}>Skills</span>
        </button>

        <button
          onClick={() => handleNavClick('settings')}
          className="btn"
          style={{
            justifyContent: 'flex-start',
            background: currentTab === 'settings' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
            borderColor: currentTab === 'settings' ? 'rgba(139, 92, 246, 0.3)' : 'transparent',
            color: currentTab === 'settings' ? '#c084fc' : '#9ca3af',
            padding: '10px 14px'
          }}
        >
          <Settings size={18} />
          <span style={{ fontSize: '0.9rem' }}>Settings</span>
        </button>
      </div>

      {/* Section Divider */}
      <div style={{ height: '1px', background: 'var(--border)', margin: '12px 0 20px 0' }}></div>

      {/* Agents Panel */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', padding: '0 8px' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', letterSpacing: '1px' }}>
            SAVED AGENTS
          </span>
          <button
            onClick={onNewAgentClick}
            className="btn"
            style={{
              padding: '4px',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderColor: 'var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Create Custom Agent"
          >
            <Plus size={14} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {agents.length === 0 ? (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textAlign: 'center', padding: '16px 0' }}>
              No custom agents yet.
            </p>
          ) : (
            agents.map((agent) => {
              const isActive = activeAgentId === agent.id && currentTab === 'playground';
              return (
                <button
                  key={agent.id}
                  onClick={() => handleAgentClick(agent.id)}
                  className="btn"
                  style={{
                    justifyContent: 'flex-start',
                    background: isActive ? 'rgba(6, 182, 212, 0.12)' : 'transparent',
                    borderColor: isActive ? 'rgba(6, 182, 212, 0.3)' : 'transparent',
                    color: isActive ? '#22d3ee' : 'var(--text-main)',
                    padding: '8px 12px',
                    gap: '10px'
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>{agent.avatar}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', overflow: 'hidden' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', width: '160px', textAlign: 'left' }}>
                      {agent.name}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {agent.provider} ({agent.model.split('/').pop()?.split('-')?.[0]})
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div style={{ marginTop: 'auto', padding: '12px 8px 0 8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
          <Circle size={8} fill={geminiConfigured ? '#10b981' : '#ef4444'} color={geminiConfigured ? '#10b981' : '#ef4444'} />
          <span style={{ color: 'var(--text-muted)' }}>Gemini: {geminiConfigured ? 'Connected' : 'Mock Mode'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
          <Circle size={8} fill={openrouterConfigured ? '#10b981' : '#ef4444'} color={openrouterConfigured ? '#10b981' : '#ef4444'} />
          <span style={{ color: 'var(--text-muted)' }}>OpenRouter: {openrouterConfigured ? 'Connected' : 'Mock Mode'}</span>
        </div>
      </div>
    </aside>
  );
};
