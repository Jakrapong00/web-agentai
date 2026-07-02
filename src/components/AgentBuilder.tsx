import React, { useState, useEffect } from 'react';
import { Save, X, Info, Sparkles } from 'lucide-react';
import type { Agent, Provider, Skill } from '../types/agent';

interface AgentBuilderProps {
  onSave: (agent: Omit<Agent, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
  skills: Skill[];
  agentToEdit?: Agent;
}

const EMOJIS = ['🤖', '🧠', '🔍', '💻', '🧮', '🎨', '✍️', '🧙‍♂️', '🕵️‍♂️', '🚀', '📈', '🏥', '⚖️', '🛠️', '🧬', '🧭'];

const PROVIDER_MODELS: Record<Provider, string[]> = {
  mock: ['mock-model-v1', 'mock-model-v2-pro'],
  gemini: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  openrouter: [
    'deepseek/deepseek-chat',
    'anthropic/claude-3.5-sonnet',
    'google/gemini-2.5-flash',
    'meta-llama/llama-3-8b-instruct:free',
    'google/gemini-2.5-pro',
    'openai/gpt-4o-mini',
    'openai/gpt-4o'
  ],
  local: ['llama3', 'mistral', 'qwen2', 'phi3']
};

export const AgentBuilder: React.FC<AgentBuilderProps> = ({ onSave, onCancel, skills, agentToEdit }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState(EMOJIS[0]);
  const [provider, setProvider] = useState<Provider>('mock');
  const [model, setModel] = useState(PROVIDER_MODELS.mock[0]);
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [customModelName, setCustomModelName] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  // Load editing agent state if present
  useEffect(() => {
    if (agentToEdit) {
      setName(agentToEdit.name);
      setDescription(agentToEdit.description);
      setAvatar(agentToEdit.avatar);
      setProvider(agentToEdit.provider);
      
      const defaultModels = PROVIDER_MODELS[agentToEdit.provider] || [];
      if (defaultModels.includes(agentToEdit.model)) {
        setModel(agentToEdit.model);
        setIsCustomModel(false);
      } else {
        setIsCustomModel(true);
        setCustomModelName(agentToEdit.model);
      }
      
      setSystemPrompt(agentToEdit.systemPrompt);
      setTemperature(agentToEdit.temperature);
      setSelectedSkills(agentToEdit.skills);
    }
  }, [agentToEdit]);

  // Update default model when provider changes (only for new creations)
  useEffect(() => {
    if (!isCustomModel && !agentToEdit) {
      setModel(PROVIDER_MODELS[provider][0]);
    }
  }, [provider, isCustomModel, agentToEdit]);

  const handleSkillToggle = (skillId: string) => {
    setSelectedSkills(prev =>
      prev.includes(skillId) ? prev.filter(id => id !== skillId) : [...prev, skillId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      name,
      description,
      avatar,
      provider,
      model: isCustomModel ? customModelName.trim() : model,
      systemPrompt,
      temperature,
      skills: selectedSkills
    });
  };

  return (
    <div className="animate-fade-in" style={{ padding: '32px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
      <div className="glass-panel glow-purple" style={{ padding: '32px' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={22} color="var(--primary)" />
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{agentToEdit ? 'แก้ไข AI Agent ของคุณ' : 'สร้าง AI Agent ของคุณ'}</h2>
          </div>
          <button
            onClick={onCancel}
            className="btn"
            style={{ padding: '8px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.05)' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Avatar Selector */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              เลือกไอคอนตัวแทน (Avatar Icon)
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
              {EMOJIS.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setAvatar(emoji)}
                  style={{
                    fontSize: '1.6rem',
                    width: '45px',
                    height: '45px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: avatar === emoji ? 'var(--primary-glow)' : 'transparent',
                    border: avatar === emoji ? '1.5px solid var(--primary)' : '1px solid transparent',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    transition: 'var(--transition-smooth)'
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Name & Description */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
                ชื่อเอเจนต์ (Agent Name)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                placeholder="เช่น WebResearcher, PythonCoder"
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
                คำอธิบายย่อ (Short Description)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-field"
                placeholder="หน้าที่หรือจุดประสงค์ของบอทนี้"
              />
            </div>
          </div>

          {/* Provider & Model */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
                ผู้ให้บริการโมเดล (AI Provider)
              </label>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value as Provider);
                  setIsCustomModel(false);
                }}
                className="input-field"
                style={{ appearance: 'none', background: 'rgba(255,255,255,0.04)' }}
              >
                <option value="mock" style={{ background: 'var(--bg-dark)' }}>Mock Mode (จำลองการทำงาน)</option>
                <option value="gemini" style={{ background: 'var(--bg-dark)' }}>Google Gemini API</option>
                <option value="openrouter" style={{ background: 'var(--bg-dark)' }}>OpenRouter API</option>
                <option value="local" style={{ background: 'var(--bg-dark)' }}>Local AI (Ollama / LM Studio)</option>
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  โมเดล (Model)
                </label>
                <label style={{ fontSize: '0.75rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isCustomModel}
                    onChange={(e) => setIsCustomModel(e.target.checked)}
                  />
                  พิมพ์โมเดลเอง (Custom Model)
                </label>
              </div>

              {isCustomModel ? (
                <input
                  type="text"
                  value={customModelName}
                  onChange={(e) => setCustomModelName(e.target.value)}
                  className="input-field"
                  placeholder="เช่น meta-llama/llama-3.1-405b-instruct"
                  required
                />
              ) : (
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="input-field"
                  style={{ appearance: 'none', background: 'rgba(255,255,255,0.04)' }}
                >
                  {PROVIDER_MODELS[provider].map((m) => (
                    <option key={m} value={m} style={{ background: 'var(--bg-dark)' }}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* System Prompt */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              ข้อกำหนดระบบ (System Instructions / Persona Prompt)
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="input-field"
              rows={4}
              placeholder="สอนว่าเอเจนต์ตัวนี้คือใคร มีนิสัยอย่างไร และควรตอบคำถามแบบไหน เช่น 'You are a friendly counselor. Help clients reduce stress...'"
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Skills / Tools Selector */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              เปิดใช้งานทักษะ (Equip Agent Skills / Tools)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
              {skills.map((skill) => {
                const isSelected = selectedSkills.includes(skill.id);
                return (
                  <button
                    type="button"
                    key={skill.id}
                    onClick={() => handleSkillToggle(skill.id)}
                    style={{
                      background: isSelected ? 'rgba(6, 182, 212, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                      border: isSelected ? '1px solid rgba(6, 182, 212, 0.4)' : '1px solid var(--border)',
                      borderRadius: '10px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '4px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'var(--transition-smooth)'
                    }}
                  >
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: isSelected ? '#22d3ee' : 'var(--text-main)' }}>
                      {skill.name}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', lineHeight: '1.3' }}>
                      {skill.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Temperature Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                อุณหภูมิคำตอบ (Temperature: {temperature})
              </label>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Info size={12} />
                0 = แน่นอนและสม่ำเสมอ, 1 = สร้างสรรค์และสุ่มสูง
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              style={{
                width: '100%',
                accentColor: 'var(--primary)',
                background: 'rgba(255,255,255,0.1)',
                height: '6px',
                borderRadius: '3px',
                cursor: 'pointer'
              }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={onCancel} className="btn">
              ยกเลิก
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={16} />
              บันทึกเอเจนต์
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
