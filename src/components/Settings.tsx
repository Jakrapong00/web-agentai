import React, { useState, useEffect } from 'react';
import { ShieldCheck, Key, Eye, EyeOff, Save, Trash2, ExternalLink, ShieldAlert } from 'lucide-react';

interface SettingsProps {
  onResetApp: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onResetApp }) => {
  const [geminiKey, setGeminiKey] = useState('');
  const [openrouterKey, setOpenrouterKey] = useState('');
  const [localUrl, setLocalUrl] = useState('http://localhost:11434');
  const [showGemini, setShowGemini] = useState(false);
  const [showOpenrouter, setShowOpenrouter] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    setGeminiKey(localStorage.getItem('aethermind_gemini_key') || '');
    setOpenrouterKey(localStorage.getItem('aethermind_openrouter_key') || '');
    setLocalUrl(localStorage.getItem('aethermind_local_url') || 'http://localhost:11434');
  }, []);

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (geminiKey.trim()) {
      localStorage.setItem('aethermind_gemini_key', geminiKey.trim());
    } else {
      localStorage.removeItem('aethermind_gemini_key');
    }

    if (openrouterKey.trim()) {
      localStorage.setItem('aethermind_openrouter_key', openrouterKey.trim());
    } else {
      localStorage.removeItem('aethermind_openrouter_key');
    }

    if (localUrl.trim()) {
      localStorage.setItem('aethermind_local_url', localUrl.trim());
    } else {
      localStorage.setItem('aethermind_local_url', 'http://localhost:11434');
    }

    setSaveStatus('บันทึกการตั้งค่าเรียบร้อยแล้ว!');
    setTimeout(() => {
      setSaveStatus(null);
      // Reload page to update the status icons in Sidebar
      window.location.reload();
    }, 1500);
  };

  const handleClearKeys = () => {
    if (window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบ API Keys ทั้งหมดออก?')) {
      localStorage.removeItem('aethermind_gemini_key');
      localStorage.removeItem('aethermind_openrouter_key');
      localStorage.removeItem('aethermind_local_url');
      setGeminiKey('');
      setOpenrouterKey('');
      setLocalUrl('http://localhost:11434');
      window.location.reload();
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '32px', maxWidth: '720px', margin: '0 auto', width: '100%' }}>
      <div className="glass-panel glow-purple" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShieldCheck size={24} color="var(--secondary)" />
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>ความปลอดภัยและตั้งค่า API Keys</h2>
        </div>

        {/* Info Notice */}
        <div style={{ display: 'flex', gap: '12px', background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)', padding: '16px', borderRadius: '12px', fontSize: '0.85rem', lineHeight: '1.5' }}>
          <ShieldAlert size={20} color="var(--secondary)" style={{ flexShrink: 0 }} />
          <span style={{ color: 'var(--text-muted)' }}>
            <strong>ความปลอดภัยของข้อมูล:</strong> คีย์ของคุณจะถูกจัดเก็บไว้เฉพาะใน <code>localStorage</code> บนเว็บบราวเซอร์ของคุณเท่านั้น โค้ดของเราทำงานแบบ Client-side 100% จึงไม่มีการส่งผ่าน API Key ไปยังเซิร์ฟเวอร์ภายนอกอื่นใดนอกจาก API อย่างเป็นทางการของ Google Gemini และ OpenRouter โดยตรง
          </span>
        </div>

        {/* API Form */}
        <form onSubmit={handleSaveKeys} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Gemini Key Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Key size={14} color="var(--primary)" />
                Google Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.75rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none' }}
              >
                รับคีย์ที่ Google AI Studio <ExternalLink size={10} />
              </a>
            </div>
            
            <div style={{ position: 'relative' }}>
              <input
                type={showGemini ? 'text' : 'password'}
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                className="input-field"
                placeholder="AIzaSy..."
                style={{ paddingRight: '48px' }}
              />
              <button
                type="button"
                onClick={() => setShowGemini(!showGemini)}
                style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                {showGemini ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* OpenRouter Key Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Key size={14} color="var(--primary)" />
                OpenRouter API Key
              </label>
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.75rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none' }}
              >
                รับคีย์ที่ OpenRouter <ExternalLink size={10} />
              </a>
            </div>

            <div style={{ position: 'relative' }}>
              <input
                type={showOpenrouter ? 'text' : 'password'}
                value={openrouterKey}
                onChange={(e) => setOpenrouterKey(e.target.value)}
                className="input-field"
                placeholder="sk-or-v1-..."
                style={{ paddingRight: '48px' }}
              />
              <button
                type="button"
                onClick={() => setShowOpenrouter(!showOpenrouter)}
                style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                {showOpenrouter ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Local LLM Base URL Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Key size={14} color="var(--primary)" />
                Local LLM Base URL (Ollama / LM Studio)
              </label>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                สำหรับโมเดลรันในเครื่องตนเอง
              </span>
            </div>
            
            <input
              type="text"
              value={localUrl}
              onChange={(e) => setLocalUrl(e.target.value)}
              className="input-field"
              placeholder="เช่น http://localhost:11434"
            />
          </div>

          {/* Local LLM Help info */}
          <div style={{ display: 'flex', gap: '12px', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)', padding: '16px', borderRadius: '12px', fontSize: '0.8rem', lineHeight: '1.5' }}>
            <ShieldAlert size={18} color="#f59e0b" style={{ flexShrink: 0 }} />
            <span style={{ color: 'var(--text-muted)' }}>
              <strong>คำแนะนำสำหรับ Local AI (CORS Bypass):</strong><br />
              1. **Ollama**: ต้องเปิดใช้งาน CORS โดยรันคำสั่ง <code>set OLLAMA_ORIGINS=*</code> ใน Terminal/Command Prompt ก่อน แล้วจึงสั่งรัน <code>ollama serve</code> (บน macOS/Linux ให้รัน <code>OLLAMA_ORIGINS="*" ollama serve</code>)<br />
              2. **LM Studio**: กรุณาเปิดสวิตช์ <strong>&quot;Cross-Origin Resource Sharing (CORS)&quot;</strong> ในแถบ Local Server ให้เป็น On
            </span>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
            <button
              type="button"
              onClick={handleClearKeys}
              className="btn"
              style={{ color: '#f87171', border: 'none', background: 'rgba(239, 68, 68, 0.05)' }}
            >
              ลบข้อมูล Keys
            </button>

            <button type="submit" className="btn btn-primary">
              <Save size={16} />
              บันทึกการตั้งค่า
            </button>
          </div>

          {saveStatus && (
            <p style={{ textAlign: 'center', color: '#10b981', fontSize: '0.85rem', fontWeight: 600, animation: 'fadeIn 0.2s' }}>
              {saveStatus}
            </p>
          )}

        </form>

        {/* Advanced Section */}
        <div style={{ height: '1px', background: 'var(--border)', margin: '10px 0' }}></div>

        <div>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#f87171', marginBottom: '8px' }}>พื้นที่อันตราย (Danger Zone)</h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: '1.4' }}>
            การรีเซ็ตระบบจะเป็นการลบข้อมูลเอเจนต์ที่คุณสร้างขึ้นเอง ประวัติการคุยทั้งหมด และข้อมูล Workflow กลับไปเป็นค่าเริ่มต้นของโปรเจกต์
          </p>
          <button
            onClick={() => {
              if (window.confirm('คุณแน่ใจว่าต้องการล้างข้อมูลระบบทั้งหมดกลับสู่ค่าเริ่มต้น? ข้อมูลเอเจนต์และแชทของคุณจะหายไปทั้งหมด')) {
                onResetApp();
              }
            }}
            className="btn"
            style={{ borderColor: '#ef4444', color: '#f87171', background: 'rgba(239, 68, 68, 0.02)', fontSize: '0.85rem' }}
          >
            <Trash2 size={14} />
            รีเซ็ตแอปพลิเคชันทั้งหมด
          </button>
        </div>

      </div>
    </div>
  );
};
