import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { AgentBuilder } from './components/AgentBuilder';
import { Playground } from './components/Playground';
import { WorkflowBuilder } from './components/WorkflowBuilder';
import { Settings } from './components/Settings';
import { SkillsManager } from './components/SkillsManager';
import type { Agent, Message, Workflow, Skill } from './types/agent';

const DEFAULT_SKILLS: Skill[] = [
  { id: 'web-search', name: 'Web Search', description: 'สืบค้นอินเทอร์เน็ตเพื่อดึงข้อมูลสดล่าสุด', iconName: 'Search', type: 'builtin' },
  { id: 'web-scraper', name: 'Web Scraper', description: 'ดึงเนื้อหาข้อความและโครงสร้างจากลิงก์ URL', iconName: 'Globe', type: 'builtin' },
  { id: 'calculator', name: 'Calculator', description: 'ประมวลผลและคำนวณสมการคณิตศาสตร์', iconName: 'Calculator', type: 'builtin' },
  { id: 'code-sandbox', name: 'Code Sandbox', description: 'รันโค้ด JavaScript ใน Node.js sandbox จำลอง', iconName: 'Code', type: 'builtin' },
];

const INITIAL_AGENTS: Agent[] = [
  {
    id: 'agent-1',
    name: 'AetherCoder',
    description: 'วิศวกรซอฟต์แวร์ผู้ช่วยเขียนโค้ดและรันโค้ด',
    avatar: '💻',
    provider: 'mock',
    model: 'mock-model-v1',
    systemPrompt: 'You are AetherCoder, a senior software developer. Write clean, optimal, well-documented code and simulate executions to verify logic.',
    temperature: 0.2,
    skills: ['code-sandbox'],
    createdAt: new Date().toISOString()
  },
  {
    id: 'agent-2',
    name: 'DeepSearcher',
    description: 'โหมดวิจัยเชิงลึก ค้นหาหัวข้อต่างๆ และสรุปรายงาน',
    avatar: '🔍',
    provider: 'mock',
    model: 'mock-model-v1',
    systemPrompt: 'You are DeepSearcher, a world-class research analyst. Search the web, scrape information, check facts, and write comprehensive summaries of your findings.',
    temperature: 0.5,
    skills: ['web-search', 'web-scraper'],
    createdAt: new Date().toISOString()
  }
];

const INITIAL_WORKFLOWS: Workflow[] = [
  {
    id: 'wf-1',
    name: 'สืบค้นและเขียนสรุปเชิงลึก',
    description: 'ท่อส่งงานร้อยเรียงสองขั้นตอน: ค้นหาข้อมูลเชิงวิจัย -> วิเคราะห์สรุปส่งออกมาเป็นภาษาไทย',
    steps: [
      { id: 'ws-1', agentId: 'agent-2', taskDescription: 'ช่วยค้นหาข้อมูลล่าสุดเกี่ยวกับหัวข้อนี้และสรุปหัวข้อสำคัญ: {input}' },
      { id: 'ws-2', agentId: 'agent-1', taskDescription: 'นำรายงานสรุปต่อไปนี้มาจัดเรียงในรูปแบบ Markdown และแปลเป็นภาษาไทยอย่างสละสลวย: {input}' }
    ],
    createdAt: new Date().toISOString()
  }
];

function App() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Record<string, Message[]>>({});
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [customSkills, setCustomSkills] = useState<Skill[]>([]);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);

  // 1. Initial Load from LocalStorage
  useEffect(() => {
    const savedAgents = localStorage.getItem('aethermind_agents');
    const savedConvs = localStorage.getItem('aethermind_conversations');
    const savedWorkflows = localStorage.getItem('aethermind_workflows');
    const savedSkills = localStorage.getItem('aethermind_custom_skills');

    if (savedAgents) {
      setAgents(JSON.parse(savedAgents));
    } else {
      setAgents(INITIAL_AGENTS);
      localStorage.setItem('aethermind_agents', JSON.stringify(INITIAL_AGENTS));
    }

    if (savedConvs) {
      setConversations(JSON.parse(savedConvs));
    }

    if (savedWorkflows) {
      setWorkflows(JSON.parse(savedWorkflows));
    } else {
      setWorkflows(INITIAL_WORKFLOWS);
      localStorage.setItem('aethermind_workflows', JSON.stringify(INITIAL_WORKFLOWS));
    }

    if (savedSkills) {
      setCustomSkills(JSON.parse(savedSkills));
    }
  }, []);

  // 2. State Sync Helper Functions
  const handleSaveAgent = (newAgentData: Omit<Agent, 'id' | 'createdAt'>) => {
    let nextAgents = [];
    if (editingAgentId) {
      nextAgents = agents.map(a =>
        a.id === editingAgentId
          ? { ...a, ...newAgentData }
          : a
      );
      setEditingAgentId(null);
    } else {
      const newAgent: Agent = {
        ...newAgentData,
        id: `agent-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      nextAgents = [...agents, newAgent];
    }
    setAgents(nextAgents);
    localStorage.setItem('aethermind_agents', JSON.stringify(nextAgents));
    
    // Auto redirect back to dashboard
    setCurrentTab('dashboard');
  };

  const handleEditAgent = (id: string) => {
    setEditingAgentId(id);
    setCurrentTab('agent-builder');
  };

  const handleDeleteAgent = (id: string) => {
    if (window.confirm('คุณต้องการลบเอเจนต์ตัวนี้อย่างถาวรใช่หรือไม่?')) {
      const nextAgents = agents.filter(a => a.id !== id);
      setAgents(nextAgents);
      localStorage.setItem('aethermind_agents', JSON.stringify(nextAgents));

      // Clean up chats
      const nextConvs = { ...conversations };
      delete nextConvs[id];
      setConversations(nextConvs);
      localStorage.setItem('aethermind_conversations', JSON.stringify(nextConvs));

      if (activeAgentId === id) {
        setActiveAgentId(null);
        setCurrentTab('dashboard');
      }
    }
  };

  const handleUpdateConversation = (agentId: string, messages: Message[]) => {
    const nextConvs = {
      ...conversations,
      [agentId]: messages
    };
    setConversations(nextConvs);
    localStorage.setItem('aethermind_conversations', JSON.stringify(nextConvs));
  };

  const handleSaveWorkflow = (newWfData: Omit<Workflow, 'id' | 'createdAt'>) => {
    const newWf: Workflow = {
      ...newWfData,
      id: `wf-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    const nextWorkflows = [...workflows, newWf];
    setWorkflows(nextWorkflows);
    localStorage.setItem('aethermind_workflows', JSON.stringify(nextWorkflows));
  };

  const handleDeleteWorkflow = (id: string) => {
    if (window.confirm('คุณต้องการลบ Workflow นี้ใช่หรือไม่?')) {
      const nextWorkflows = workflows.filter(w => w.id !== id);
      setWorkflows(nextWorkflows);
      localStorage.setItem('aethermind_workflows', JSON.stringify(nextWorkflows));
    }
  };

  const handleRunAgentPlayground = (id: string) => {
    setActiveAgentId(id);
    setCurrentTab('playground');
  };

  const handleAddTemplateAgent = (template: Omit<Agent, 'id' | 'createdAt'>) => {
    handleSaveAgent(template);
  };

  const handleSaveSkill = (newSkillData: Omit<Skill, 'id'>) => {
    const newSkill: Skill = {
      ...newSkillData,
      id: `skill-custom-${Date.now()}`,
    };
    const nextSkills = [...customSkills, newSkill];
    setCustomSkills(nextSkills);
    localStorage.setItem('aethermind_custom_skills', JSON.stringify(nextSkills));
  };

  const handleDeleteSkill = (id: string) => {
    if (window.confirm('คุณต้องการลบ Skill นี้อย่างถาวรใช่หรือไม่? เอเจนต์ที่เลือกใช้อาจไม่สามารถเรียกใช้เครื่องมือนี้ได้อีก')) {
      const nextSkills = customSkills.filter(sk => sk.id !== id);
      setCustomSkills(nextSkills);
      localStorage.setItem('aethermind_custom_skills', JSON.stringify(nextSkills));
    }
  };

  const handleResetApp = () => {
    localStorage.clear();
    setAgents(INITIAL_AGENTS);
    setConversations({});
    setWorkflows(INITIAL_WORKFLOWS);
    setCustomSkills([]);
    setActiveAgentId(null);
    setCurrentTab('dashboard');
    alert('ระบบรีเซ็ตกลับสู่ค่าเริ่มต้นเรียบร้อยแล้ว!');
  };

  const allSkills = [...DEFAULT_SKILLS, ...customSkills];

  // 3. Conditional Tab Rendering
  const renderTabContent = () => {
    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard
            agents={agents}
            onDeleteAgent={handleDeleteAgent}
            onRunAgent={handleRunAgentPlayground}
            onEditAgent={handleEditAgent}
            onNewAgentClick={() => {
              setEditingAgentId(null);
              setCurrentTab('agent-builder');
            }}
            onAddTemplateAgent={handleAddTemplateAgent}
            skills={allSkills}
          />
        );
      case 'agent-builder':
        return (
          <AgentBuilder
            onSave={handleSaveAgent}
            onCancel={() => {
              setEditingAgentId(null);
              setCurrentTab('dashboard');
            }}
            skills={allSkills}
            agentToEdit={editingAgentId ? agents.find(a => a.id === editingAgentId) : undefined}
          />
        );
      case 'playground':
        if (activeAgentId) {
          const activeAgent = agents.find(a => a.id === activeAgentId);
          if (activeAgent) {
            return (
              <Playground
                agent={activeAgent}
                skills={allSkills}
                conversations={conversations}
                onUpdateConversation={handleUpdateConversation}
              />
            );
          }
        }
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-dim)' }}>
            กรุณาเลือกเอเจนต์เพื่อทดสอบการทำงาน
          </div>
        );
      case 'workflows':
        return (
          <WorkflowBuilder
            agents={agents}
            workflows={workflows}
            onSaveWorkflow={handleSaveWorkflow}
            onDeleteWorkflow={handleDeleteWorkflow}
          />
        );
      case 'skills':
        return (
          <SkillsManager
            customSkills={customSkills}
            builtinSkills={DEFAULT_SKILLS}
            onSaveSkill={handleSaveSkill}
            onDeleteSkill={handleDeleteSkill}
          />
        );
      case 'settings':
        return <Settings onResetApp={handleResetApp} />;
      default:
        return <div>Tab not found</div>;
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        agents={agents}
        activeAgentId={activeAgentId}
        setActiveAgentId={setActiveAgentId}
        onNewAgentClick={() => {
          setEditingAgentId(null);
          setCurrentTab('agent-builder');
          setActiveAgentId(null);
        }}
      />
      <main className="main-content">
        {renderTabContent()}
      </main>
    </div>
  );
}

export default App;
