export type Provider = 'mock' | 'gemini' | 'openrouter' | 'local';

export interface Agent {
  id: string;
  name: string;
  description: string;
  avatar: string; // Emoji character
  provider: Provider;
  model: string;
  systemPrompt: string;
  temperature: number;
  skills: string[]; // List of skill IDs
  createdAt: string;
}

export type SkillType = 'builtin' | 'mock' | 'api';

export interface Skill {
  id: string;
  name: string;
  description: string;
  iconName: string; // Lucide icon identifier
  type: SkillType;
  apiEndpoint?: string;
  mockResponse?: string;
  fileName?: string;
  fileContent?: string;
  fileSize?: number;
}

export type StepType = 'plan' | 'thought' | 'tool_call' | 'tool_output' | 'result';
export type StepStatus = 'pending' | 'success' | 'error';

export interface AgentStep {
  id: string;
  type: StepType;
  title: string;
  content: string;
  status: StepStatus;
  timestamp: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  steps?: AgentStep[];
  agentId?: string;
}

export interface Conversation {
  id: string;
  agentId: string;
  messages: Message[];
  updatedAt: string;
}

export interface WorkflowStep {
  id: string;
  agentId: string;
  taskDescription: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  createdAt: string;
}

export interface WorkflowRunLog {
  stepId: string;
  agentName: string;
  task: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  output: string;
  steps?: AgentStep[];
}
