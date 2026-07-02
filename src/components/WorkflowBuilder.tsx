import React, { useState } from 'react';
import { GitBranch, Plus, Play, Trash2, ArrowDown, Loader, CheckCircle, AlertTriangle } from 'lucide-react';
import type { Agent, Workflow, WorkflowStep, WorkflowRunLog, AgentStep } from '../types/agent';
import { runAgent } from '../services/ai';

interface WorkflowBuilderProps {
  agents: Agent[];
  workflows: Workflow[];
  onSaveWorkflow: (workflow: Omit<Workflow, 'id' | 'createdAt'>) => void;
  onDeleteWorkflow: (id: string) => void;
}

export const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({
  agents,
  workflows,
  onSaveWorkflow,
  onDeleteWorkflow,
}) => {
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  
  // New workflow form state
  const [wName, setWName] = useState('');
  const [wDesc, setWDesc] = useState('');
  const [wSteps, setWSteps] = useState<Omit<WorkflowStep, 'id'>[]>([]);

  // Execution state
  const [isRunning, setIsRunning] = useState(false);
  const [initialInput, setInitialInput] = useState('');
  const [currentRunLogs, setCurrentRunLogs] = useState<WorkflowRunLog[]>([]);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);

  const activeWorkflow = workflows.find((w) => w.id === activeWorkflowId);

  const handleAddStep = () => {
    if (agents.length === 0) return;
    setWSteps((prev) => [
      ...prev,
      {
        agentId: agents[0].id,
        taskDescription: 'ทำภารกิจต่อไปนี้โดยใช้ข้อมูลนำเข้า (input): {input}'
      }
    ]);
  };

  const handleRemoveStep = (idx: number) => {
    setWSteps((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleStepAgentChange = (idx: number, agentId: string) => {
    setWSteps((prev) => {
      const next = [...prev];
      next[idx].agentId = agentId;
      return next;
    });
  };

  const handleStepPromptChange = (idx: number, prompt: string) => {
    setWSteps((prev) => {
      const next = [...prev];
      next[idx].taskDescription = prompt;
      return next;
    });
  };

  const handleSaveWorkflow = () => {
    if (!wName.trim() || wSteps.length === 0) return;
    onSaveWorkflow({
      name: wName,
      description: wDesc,
      steps: wSteps.map((s, idx) => ({ ...s, id: `step-${idx}-${Date.now()}` }))
    });
    setWName('');
    setWDesc('');
    setWSteps([]);
    setIsCreating(false);
  };

  const executeWorkflow = async (workflow: Workflow) => {
    if (!initialInput.trim() || isRunning) return;

    setIsRunning(true);
    setActiveStepIndex(0);

    // Initialize run logs
    const initialLogs: WorkflowRunLog[] = workflow.steps.map((step) => {
      const agent = agents.find((a) => a.id === step.agentId);
      return {
        stepId: step.id,
        agentName: agent?.name || 'Unknown Agent',
        task: step.taskDescription,
        status: 'pending',
        output: '',
      };
    });

    setCurrentRunLogs(initialLogs);

    let currentInput = initialInput;

    for (let i = 0; i < workflow.steps.length; i++) {
      const step = workflow.steps[i];
      const agent = agents.find((a) => a.id === step.agentId);
      
      setActiveStepIndex(i);
      
      // Update step status to running
      setCurrentRunLogs((prev) => {
        const next = [...prev];
        next[i].status = 'running';
        next[i].output = 'กำลังรันเอเจนต์...';
        return next;
      });

      if (!agent) {
        setCurrentRunLogs((prev) => {
          const next = [...prev];
          next[i].status = 'failed';
          next[i].output = 'ไม่พบข้อมูล Agent สำหรับขั้นตอนนี้';
          return next;
        });
        setIsRunning(false);
        return;
      }

      // Format prompt for this agent: replace {input} placeholder with actual output of previous step
      const formattedPrompt = step.taskDescription.replace('{input}', currentInput);

      const handleStepUpdate = (agentStep: AgentStep) => {
        // Feed internal steps of the agent into the run logs if desired
        setCurrentRunLogs((prev) => {
          const next = [...prev];
          next[i].steps = next[i].steps ? [...next[i].steps!, agentStep] : [agentStep];
          // Remove duplicates in steps
          const uniqueStepsMap: Record<string, AgentStep> = {};
          next[i].steps!.forEach(s => {
            uniqueStepsMap[s.id] = s;
          });
          next[i].steps = Object.values(uniqueStepsMap);
          return next;
        });
      };

      try {
        const resultText = await runAgent(agent, formattedPrompt, [], handleStepUpdate);
        
        currentInput = resultText; // Pass this result as input to next agent

        setCurrentRunLogs((prev) => {
          const next = [...prev];
          next[i].status = 'completed';
          next[i].output = resultText;
          return next;
        });
      } catch (err: any) {
        setCurrentRunLogs((prev) => {
          const next = [...prev];
          next[i].status = 'failed';
          next[i].output = `เกิดข้อผิดพลาด: ${err?.message || 'การเชื่อมต่อผิดพลาด'}`;
          return next;
        });
        setIsRunning(false);
        return;
      }
    }

    setIsRunning(false);
    setActiveStepIndex(null);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '32px', display: 'grid', gridTemplateColumns: '320px 1fr', gap: '30px' }}>
      
      {/* Workflow Navigation Left */}
      <section className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', height: 'fit-content' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <GitBranch size={16} color="var(--primary)" />
            Workflows
          </h3>
          {!isCreating && (
            <button
              onClick={() => {
                setIsCreating(true);
                setActiveWorkflowId(null);
                setWSteps([]);
              }}
              className="btn"
              style={{ padding: '4px 8px', fontSize: '0.75rem', borderRadius: '8px' }}
            >
              <Plus size={12} /> สร้าง
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
          {workflows.length === 0 ? (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textAlign: 'center', padding: '16px' }}>
              ยังไม่มี workflow
            </p>
          ) : (
            workflows.map((w) => {
              const isActive = activeWorkflowId === w.id && !isCreating;
              return (
                <div
                  key={w.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: isActive ? 'var(--primary-glow)' : 'transparent',
                    border: '1px solid ' + (isActive ? 'rgba(139,92,246,0.3)' : 'var(--border)'),
                    borderRadius: '10px',
                    padding: '4px 8px'
                  }}
                >
                  <button
                    onClick={() => {
                      setActiveWorkflowId(w.id);
                      setIsCreating(false);
                      setCurrentRunLogs([]);
                    }}
                    style={{
                      flex: 1,
                      border: 'none',
                      background: 'transparent',
                      color: isActive ? '#c084fc' : 'var(--text-main)',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      textAlign: 'left',
                      padding: '8px',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    🚀 {w.name}
                  </button>
                  <button
                    onClick={() => {
                      if (activeWorkflowId === w.id) setActiveWorkflowId(null);
                      onDeleteWorkflow(w.id);
                    }}
                    style={{ border: 'none', background: 'transparent', color: '#f87171', cursor: 'pointer', padding: '4px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Editor/runner workspace on Right */}
      <section className="glass-panel glow-cyan" style={{ padding: '32px' }}>
        {isCreating ? (
          /* Create Workflow Form */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>ออกแบบ Workflow ใหม่</h3>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                ชื่อ Workflow
              </label>
              <input
                type="text"
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder="เช่น วิเคราะห์และเขียนสรุปบทความ"
                className="input-field"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                คำอธิบาย
              </label>
              <input
                type="text"
                value={wDesc}
                onChange={(e) => setWDesc(e.target.value)}
                placeholder="รายละเอียดขั้นตอนและบทบาทของเอเจนต์ในนี้"
                className="input-field"
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  ลำดับการทำงาน (Sequential Pipeline Steps)
                </label>
                <button
                  type="button"
                  onClick={handleAddStep}
                  disabled={agents.length === 0}
                  className="btn btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                >
                  <Plus size={14} /> เพิ่มขั้นตอน
                </button>
              </div>

              {agents.length === 0 ? (
                <div style={{ border: '1px dashed var(--border)', borderRadius: '12px', padding: '24px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                  กรุณาสร้างเอเจนต์อย่างน้อย 1 ตัวก่อนในระบบ เพื่อนำมาร้อยเรียงเข้ากับ Workflow
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {wSteps.map((step, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        padding: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--secondary)' }}>
                          ขั้นตอนที่ {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          style={{ border: 'none', background: 'transparent', color: '#f87171', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '4px' }}>
                            ผู้รับผิดชอบ (Select Agent)
                          </label>
                          <select
                            value={step.agentId}
                            onChange={(e) => handleStepAgentChange(idx, e.target.value)}
                            className="input-field"
                            style={{ fontSize: '0.8rem', padding: '8px' }}
                          >
                            {agents.map((a) => (
                              <option key={a.id} value={a.id} style={{ background: 'var(--bg-dark)' }}>
                                {a.avatar} {a.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '4px' }}>
                            คำสั่งงานเฉพาะ (Prompt Template)
                          </label>
                          <input
                            type="text"
                            value={step.taskDescription}
                            onChange={(e) => handleStepPromptChange(idx, e.target.value)}
                            className="input-field"
                            style={{ fontSize: '0.8rem', padding: '8px' }}
                            placeholder="พิมพ์คำสั่ง เช่น เขียนสรุปบทความนี้: {input}"
                          />
                        </div>
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                        * หมายเหตุ: ระบบจะดึงเอาผลลัพธ์จากขั้นตอนก่อนหน้ามาทดแทนในที่ของลูกโซ่ตัวแปร <code>{`{input}`}</code> เสมอ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button onClick={() => setIsCreating(false)} className="btn">
                ยกเลิก
              </button>
              <button
                onClick={handleSaveWorkflow}
                disabled={wSteps.length === 0 || !wName.trim()}
                className="btn btn-primary"
              >
                บันทึก Workflow
              </button>
            </div>
          </div>
        ) : activeWorkflow ? (
          /* Workflow Runner & Visualizer Dashboard */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fff' }}>🚀 {activeWorkflow.name}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{activeWorkflow.description}</p>
            </div>

            {/* Visual Node Chain flow map */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflowX: 'auto', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
              {activeWorkflow.steps.map((step, idx) => {
                const agent = agents.find((a) => a.id === step.agentId);
                const stepLog = currentRunLogs[idx];
                const isCurrent = activeStepIndex === idx;
                const isDone = stepLog?.status === 'completed';
                const isErr = stepLog?.status === 'failed';

                let borderC = 'var(--border)';
                let glowS = 'none';
                if (isCurrent) {
                  borderC = 'var(--secondary)';
                  glowS = '0 0 10px rgba(6,182,212,0.4)';
                } else if (isDone) {
                  borderC = '#10b981';
                } else if (isErr) {
                  borderC = '#ef4444';
                }

                return (
                  <React.Fragment key={step.id}>
                    <div
                      style={{
                        background: isCurrent ? 'rgba(6, 182, 212, 0.05)' : 'rgba(255,255,255,0.02)',
                        border: `1.5px solid ${borderC}`,
                        boxShadow: glowS,
                        borderRadius: '12px',
                        padding: '12px 16px',
                        minWidth: '180px',
                        maxWidth: '220px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        position: 'relative'
                      }}
                    >
                      <span style={{ fontSize: '1.6rem' }}>{agent?.avatar || '🤖'}</span>
                      <div style={{ overflow: 'hidden' }}>
                        <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {idx + 1}. {agent?.name || 'Unknown'}
                        </p>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                          {stepLog?.status || 'idle'}
                        </span>
                      </div>
                    </div>
                    {idx < activeWorkflow.steps.length - 1 && (
                      <ArrowDown
                        size={16}
                        color="var(--text-dim)"
                        style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Run Parameters Input */}
            <div className="glass-panel" style={{ padding: '20px', background: 'rgba(0,0,0,0.1)' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>
                กำหนดข้อมูลตั้งต้น (Initial Prompt Input)
              </label>
              <div style={{ display: 'flex', gap: '12px' }}>
                <input
                  type="text"
                  value={initialInput}
                  onChange={(e) => setInitialInput(e.target.value)}
                  placeholder="ป้อนคำสั่งเริ่มต้น เช่น 'เปรียบเทียบ Node.js vs Python'..."
                  className="input-field"
                  disabled={isRunning}
                />
                <button
                  onClick={() => executeWorkflow(activeWorkflow)}
                  disabled={isRunning || !initialInput.trim()}
                  className="btn btn-primary"
                  style={{ padding: '12px 24px' }}
                >
                  {isRunning ? <Loader size={16} className="animate-spin" /> : <Play size={16} fill="currentColor" />}
                  รัน Pipeline
                </button>
              </div>
            </div>

            {/* Log Outputs Visualizer */}
            {currentRunLogs.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '10px' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 800 }}>รายงานผลลัพธ์ขั้นตอนการรัน (Pipeline Outputs)</h4>
                
                {currentRunLogs.map((log, idx) => {
                  const isActive = activeStepIndex === idx;
                  const isDone = log.status === 'completed';
                  const isErr = log.status === 'failed';

                  return (
                    <div
                      key={log.stepId}
                      className="glass-panel"
                      style={{
                        padding: '20px',
                        borderLeft: '4px solid ' + (isActive ? 'var(--secondary)' : isDone ? '#10b981' : isErr ? '#ef4444' : 'var(--border)'),
                        background: isActive ? 'rgba(6, 182, 212, 0.02)' : 'var(--bg-card)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {isActive ? (
                            <Loader size={16} className="animate-spin" color="var(--secondary)" />
                          ) : isDone ? (
                            <CheckCircle size={16} color="#10b981" />
                          ) : isErr ? (
                            <AlertTriangle size={16} color="#ef4444" />
                          ) : (
                            <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '1px solid var(--border)' }}></div>
                          )}
                          <strong style={{ fontSize: '0.9rem', color: '#fff' }}>
                            ขั้นตอนที่ {idx + 1}: {log.agentName}
                          </strong>
                        </div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                          คำสั่ง: <em>"{log.task}"</em>
                        </span>
                      </div>

                      {/* Display agent sub-reasoning loops if active */}
                      {log.steps && log.steps.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '10px 0', padding: '10px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.02)' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--primary)' }}>Agent Reasoning Log:</span>
                          {log.steps.map((st) => (
                            <div key={st.id} style={{ fontSize: '0.75rem', display: 'flex', gap: '6px', color: 'var(--text-muted)' }}>
                              <span style={{ color: 'var(--secondary)' }}>• [{st.type}]</span>
                              <span>{st.title}: {st.content.slice(0, 100)}{st.content.length > 100 ? '...' : ''}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <pre style={{
                        background: '#07080d',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        padding: '12px',
                        fontSize: '0.82rem',
                        overflowX: 'auto',
                        whiteSpace: 'pre-wrap',
                        fontFamily: 'monospace',
                        color: isErr ? '#fca5a5' : 'var(--text-main)'
                      }}>
                        {log.output}
                      </pre>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Empty Workspace */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: 'var(--text-muted)', textAlign: 'center', gap: '16px' }}>
            <GitBranch size={42} style={{ opacity: 0.4, color: 'var(--primary)' }} />
            <div>
              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fff', marginBottom: '6px' }}>ระบบโครงข่าย Workflow</h4>
              <p style={{ fontSize: '0.85rem', maxWidth: '400px', lineHeight: '1.5' }}>
                เลือกดีไซน์ Workflow จากทางด้านซ้าย หรือสร้างขึ้นมาใหม่ เพื่อร้อยเอเจนต์หลายตัวเข้าด้วยกันและส่งต่องานเป็นทอดๆ
              </p>
            </div>
          </div>
        )}
      </section>

    </div>
  );
};
