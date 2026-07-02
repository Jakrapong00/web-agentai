import React, { useState } from 'react';
import { Hammer, Plus, Trash2, Globe, ShieldAlert, Cpu, FileText, Paperclip } from 'lucide-react';
import type { Skill, SkillType } from '../types/agent';

interface SkillsManagerProps {
  customSkills: Skill[];
  builtinSkills: Skill[];
  onSaveSkill: (skill: Omit<Skill, 'id'>) => void;
  onDeleteSkill: (id: string) => void;
}

export const SkillsManager: React.FC<SkillsManagerProps> = ({
  customSkills,
  builtinSkills,
  onSaveSkill,
  onDeleteSkill,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<SkillType>('mock');
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [mockResponse, setMockResponse] = useState('');

  // File Attachment State
  const [fileName, setFileName] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileSize, setFileSize] = useState<number>(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      alert('ไฟล์มีขนาดใหญ่เกินไป (จำกัดไม่เกิน 1MB)');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setFileContent(text);
      setFileName(file.name);
      setFileSize(file.size);
    };
    reader.readAsText(file);
  };

  const handleRemoveFile = () => {
    setFileName('');
    setFileContent('');
    setFileSize(0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSaveSkill({
      name: name.trim(),
      description: description.trim(),
      iconName: type === 'api' ? 'Globe' : 'Hammer',
      type,
      apiEndpoint: type === 'api' ? apiEndpoint.trim() : undefined,
      mockResponse: type === 'mock' ? mockResponse.trim() : undefined,
      fileName: fileName ? fileName : undefined,
      fileContent: fileContent ? fileContent : undefined,
      fileSize: fileSize ? fileSize : undefined,
    });

    // Reset Form
    setName('');
    setDescription('');
    setType('mock');
    setApiEndpoint('');
    setMockResponse('');
    setFileName('');
    setFileContent('');
    setFileSize(0);
    setIsCreating(false);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '32px', display: 'grid', gridTemplateColumns: '320px 1fr', gap: '30px' }}>
      
      {/* Sidebar List panel */}
      <section className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', height: 'fit-content' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Hammer size={16} color="var(--primary)" />
            คลังเครื่องมือ (Skills)
          </h3>
          {!isCreating && (
            <button
              onClick={() => setIsCreating(true)}
              className="btn"
              style={{ padding: '4px 8px', fontSize: '0.75rem', borderRadius: '8px' }}
            >
              <Plus size={12} /> สร้าง
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.5px' }}>SYSTEM TOOLS</span>
          {builtinSkills.map((sk) => (
            <div
              key={sk.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(255, 255, 255, 0.01)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '0.8rem',
                color: 'var(--text-muted)'
              }}
            >
              <Cpu size={14} style={{ marginRight: '8px', color: 'var(--secondary)' }} />
              {sk.name}
            </div>
          ))}

          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.5px', marginTop: '12px' }}>CUSTOM TOOLS</span>
          {customSkills.length === 0 ? (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textAlign: 'center', padding: '12px 0' }}>
              ยังไม่มีเครื่องมือที่สร้างเอง
            </p>
          ) : (
            customSkills.map((sk) => (
              <div
                key={sk.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'rgba(139, 92, 246, 0.05)',
                  border: '1px solid rgba(139, 92, 246, 0.25)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.8rem'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', gap: '2px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {sk.type === 'api' ? <Globe size={14} color="#06b6d4" /> : <Hammer size={14} color="#8b5cf6" />}
                    <span style={{ fontWeight: 600, color: '#fff', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', width: '180px' }}>
                      {sk.name}
                    </span>
                  </div>
                  {sk.fileName && (
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <FileText size={10} /> {sk.fileName}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => onDeleteSkill(sk.id)}
                  style={{ border: 'none', background: 'transparent', color: '#f87171', cursor: 'pointer', padding: '2px' }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Workspace panel */}
      <section className="glass-panel glow-purple" style={{ padding: '32px' }}>
        {isCreating ? (
          /* Create Form */
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>สร้าง Skill / Tool ใหม่</h3>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                ชื่อเครื่องมือ (Skill Name)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น เช็คราคาสินทรัพย์, Random Joke"
                className="input-field"
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                คำอธิบายทักษะ (Skill Description)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="บอกบอทว่าเครื่องมือนี้ใช้ทำอะไร เช่น ดึงราคาทองคำล่าสุด"
                className="input-field"
              />
            </div>

            {/* Tool Execution Type */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                ประเภทกลไกการทำทักษะ (Execution Type)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <button
                  type="button"
                  onClick={() => setType('mock')}
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1.5px solid ' + (type === 'mock' ? 'var(--primary)' : 'var(--border)'),
                    background: type === 'mock' ? 'var(--primary-glow)' : 'transparent',
                    color: type === 'mock' ? '#c084fc' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  📝 Mock Output (จำลองข้อความตอบกลับ)
                </button>
                
                <button
                  type="button"
                  onClick={() => setType('api')}
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1.5px solid ' + (type === 'api' ? 'var(--secondary)' : 'var(--border)'),
                    background: type === 'api' ? 'var(--secondary-glow)' : 'transparent',
                    color: type === 'api' ? '#22d3ee' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  🌐 API Webhook GET (ดึงข้อมูลเว็บบูรณาการจริง)
                </button>
              </div>
            </div>

            {/* Dynamic settings based on type */}
            {type === 'mock' ? (
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                  จำลองข้อความที่เอเจนต์จะดึงได้ (Mock Response Output)
                </label>
                <textarea
                  value={mockResponse}
                  onChange={(e) => setMockResponse(e.target.value)}
                  className="input-field"
                  rows={4}
                  placeholder="เมื่อเอเจนต์รันเครื่องมือนี้ จะได้ข้อมูลอะไรออกไป เช่น: 'ราคาทองคำแท่ง 96.5% วันนี้ ขายออก 44,000 บาท'"
                  style={{ resize: 'vertical' }}
                  required
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    API Endpoint URL (HTTP GET)
                  </label>
                  <input
                    type="url"
                    value={apiEndpoint}
                    onChange={(e) => setApiEndpoint(e.target.value)}
                    placeholder="เช่น https://official-joke-api.appspot.com/random_joke"
                    className="input-field"
                    required
                  />
                </div>

                {/* CORS Warnings */}
                <div style={{ display: 'flex', gap: '12px', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', padding: '16px', borderRadius: '12px', fontSize: '0.8rem', lineHeight: '1.5' }}>
                  <ShieldAlert size={20} color="#f59e0b" style={{ flexShrink: 0 }} />
                  <span style={{ color: 'var(--text-muted)' }}>
                    <strong>คำเตือนเรื่องข้อจำกัด CORS:</strong> บราวเซอร์ของคุณอาจสกัดกั้นการเชื่อมต่อไปยัง API ภายนอกบางแห่งเนื่องจากกฎความปลอดภัย CORS ของผู้ให้บริการนั้น ๆ หากต้องการดึงข้อมูลสด กรุณาเลือกใช้ API ที่เปิดแบบสาธารณะและไม่มีการล็อค Origin หรือใช้ API Endpoint สำหรับทดสอบ
                  </span>
                </div>
              </div>
            )}
            {/* File Attachment Upload Field (Optional Knowledge Base) */}
            <div style={{ border: '1px dashed var(--border)', borderRadius: '12px', padding: '16px', background: 'rgba(255,255,255,0.01)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
                <Paperclip size={14} color="var(--primary)" />
                แนบไฟล์ข้อมูลความรู้เพิ่มเติม (Optional Knowledge Base File)
              </label>
              
              {fileName ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', padding: '10px 14px', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                    <FileText size={16} color="var(--secondary)" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff' }}>{fileName}</span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{(fileSize / 1024).toFixed(1)} KB</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="btn"
                    style={{ padding: '4px 8px', fontSize: '0.75rem', color: '#f87171', border: 'none', background: 'transparent' }}
                  >
                    ลบไฟล์
                  </button>
                </div>
              ) : (
                <div>
                  <input
                    type="file"
                    accept=".txt,.json,.csv,.md,.js,.py,.css,.html"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                    id="skill-file-upload"
                  />
                  <label
                    htmlFor="skill-file-upload"
                    className="btn"
                    style={{ fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex' }}
                  >
                    เลือกไฟล์เอกสาร (.txt, .md, .json, .csv)
                  </label>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginLeft: '12px' }}>
                    จำกัดขนาดไฟล์ไม่เกิน 1MB
                  </span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button type="button" onClick={() => setIsCreating(false)} className="btn">
                ยกเลิก
              </button>
              <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
                บันทึก Skill
              </button>
            </div>
          </form>
        ) : (
          /* Empty Workspace */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: 'var(--text-muted)', textAlign: 'center', gap: '16px' }}>
            <Hammer size={42} style={{ opacity: 0.4, color: 'var(--primary)' }} />
            <div>
              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fff', marginBottom: '6px' }}>สร้างเครื่องมือแบบ Custom</h4>
              <p style={{ fontSize: '0.85rem', maxWidth: '450px', lineHeight: '1.5' }}>
                ออกแบบเครื่องมือเฉพาะของคุณเอง (เช่น ข้อความจำลอง หรือการต่อดึง API จริง) จากเมนูด้านซ้าย เมื่อสร้างเสร็จแล้วคุณจะสามารถเปิดใช้งานทักษะนี้ให้กับเอเจนต์ตัวใดก็ได้ในหน้าจอสร้างเอเจนต์!
              </p>
            </div>
          </div>
        )}
      </section>

    </div>
  );
};
