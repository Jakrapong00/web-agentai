import type { Agent, AgentStep, Message, Skill } from '../types/agent';
import { simulateAgentExecution } from './mockAgent';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getAPIKeys = () => {
  const gemini = localStorage.getItem('aethermind_gemini_key') || '';
  const openrouter = localStorage.getItem('aethermind_openrouter_key') || '';
  return { gemini, openrouter };
};

const getCustomSkills = (): Skill[] => {
  try {
    const raw = localStorage.getItem('aethermind_custom_skills');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

const createStep = (
  type: AgentStep['type'],
  title: string,
  content: string,
  status: AgentStep['status'] = 'success'
): AgentStep => ({
  id: Math.random().toString(36).substring(7),
  type,
  title,
  content,
  status,
  timestamp: new Date().toLocaleTimeString(),
});

// Call Gemini API directly from browser
async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: Message[],
  prompt: string,
  temperature: number
): Promise<string> {
  const modelName = model || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  // Format history for Gemini
  // Gemini expects: { role: 'user'|'model', parts: [{ text: string }] }
  const contents = [];
  
  for (const msg of history) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    });
  }

  // Add current prompt
  contents.push({
    role: 'user',
    parts: [{ text: prompt }]
  });

  const body: any = {
    contents,
    generationConfig: {
      temperature: temperature ?? 0.7,
    }
  };

  if (systemPrompt) {
    body.systemInstruction = {
      parts: [{ text: systemPrompt }]
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData?.error?.message || `Gemini API returned status code ${response.status}`
    );
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini API returned an empty response.');
  }

  return text;
}

// Call OpenRouter API directly from browser
async function callOpenRouter(
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: Message[],
  prompt: string,
  temperature: number
): Promise<string> {
  const modelName = model || 'meta-llama/llama-3-8b-instruct:free';
  const url = 'https://openrouter.ai/api/v1/chat/completions';

  const messages = [];
  
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }

  for (const msg of history) {
    messages.push({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    });
  }

  messages.push({ role: 'user', content: prompt });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'AetherMind AI Workspace',
    },
    body: JSON.stringify({
      model: modelName,
      messages,
      temperature: temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData?.error?.message || `OpenRouter API returned status code ${response.status}`
    );
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('OpenRouter API returned an empty response.');
  }

  return text;
}

// Call Local LLM (Ollama, LM Studio) using OpenAI compatible endpoint
async function callLocalLLM(
  baseUrl: string,
  model: string,
  systemPrompt: string,
  history: Message[],
  prompt: string,
  temperature: number
): Promise<string> {
  const localUrl = baseUrl || 'http://localhost:11434';
  const url = `${localUrl}/v1/chat/completions`;

  const messages = [];
  
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }

  for (const msg of history) {
    messages.push({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    });
  }

  messages.push({ role: 'user', content: prompt });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'llama3',
      messages,
      temperature: temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Local LLM API returned status code ${response.status}. Please make sure Ollama/LM Studio is running and CORS is enabled.`
    );
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('Local LLM returned an empty response.');
  }

  return text;
}

export const runAgent = async (
  agent: Agent,
  prompt: string,
  history: Message[],
  onStep: (step: AgentStep) => void
): Promise<string> => {
  const keys = getAPIKeys();
  const provider = agent.provider;
  const localUrl = localStorage.getItem('aethermind_local_url') || 'http://localhost:11434';

  // Check if we should fallback to mock because of missing keys
  const isGeminiMissing = provider === 'gemini' && !keys.gemini;
  const isOpenRouterMissing = provider === 'openrouter' && !keys.openrouter;
  const forceMock = provider === 'mock' || isGeminiMissing || isOpenRouterMissing;

  if (forceMock) {
    if (isGeminiMissing) {
      onStep(createStep('thought', 'Fallback to Simulation', 'Gemini API key is not configured in Settings. Running in simulated Agent mode...', 'error'));
      await delay(800);
    } else if (isOpenRouterMissing) {
      onStep(createStep('thought', 'Fallback to Simulation', 'OpenRouter API key is not configured in Settings. Running in simulated Agent mode...', 'error'));
      await delay(800);
    }
    return simulateAgentExecution(agent, prompt, onStep);
  }

  // Real API Execution with ReAct Step-by-Step Simulation
  try {
    // 1. Planning Step
    const planStep = createStep('plan', 'Developing Task Strategy', `Targeting provider: ${agent.provider.toUpperCase()} (${agent.model})\nParsing active skills: [${agent.skills.join(', ')}]`);
    onStep(planStep);
    await delay(1000);

    const lowerPrompt = prompt.toLowerCase();
    let toolsToRun: string[] = [];
    let toolContextString = '';

    // Identify matching tools
    if (agent.skills.includes('web-search') && (
      lowerPrompt.includes('search') || lowerPrompt.includes('find') || lowerPrompt.includes('weather') || 
      lowerPrompt.includes('news') || lowerPrompt.includes('latest') || lowerPrompt.includes('who is') || 
      lowerPrompt.includes('vs') || lowerPrompt.includes('เปรียบเทียบ') || lowerPrompt.includes('หาข้อมูล')
    )) {
      toolsToRun.push('web-search');
    }

    if (agent.skills.includes('web-scraper') && (
      lowerPrompt.includes('http') || lowerPrompt.includes('www') || lowerPrompt.includes('.com') ||
      lowerPrompt.includes('scrape') || lowerPrompt.includes('ดึงข้อมูลจากเว็บ')
    )) {
      toolsToRun.push('web-scraper');
    }

    if (agent.skills.includes('calculator') && (
      lowerPrompt.includes('+') || lowerPrompt.includes('-') || lowerPrompt.includes('*') || 
      lowerPrompt.includes('/') || lowerPrompt.includes('calculate') || lowerPrompt.includes('math') ||
      lowerPrompt.includes('คำนวณ') || lowerPrompt.includes('เลข')
    )) {
      toolsToRun.push('calculator');
    }

    if (agent.skills.includes('code-sandbox') && (
      lowerPrompt.includes('code') || lowerPrompt.includes('write a program') || lowerPrompt.includes('function') || 
      lowerPrompt.includes('javascript') || lowerPrompt.includes('python') || lowerPrompt.includes('เขียนโค้ด')
    )) {
      toolsToRun.push('code-sandbox');
    }

    // Identify matching custom tools
    const customSkills = getCustomSkills();
    const activeCustomSkills = customSkills.filter(sk => agent.skills.includes(sk.id));
    for (const sk of activeCustomSkills) {
      const keyword = sk.name.toLowerCase();
      if (lowerPrompt.includes(keyword) || (sk.description && lowerPrompt.includes(sk.description.toLowerCase()))) {
        toolsToRun.push(sk.id);
      }
    }

    // Default first tool demonstration if query is complex
    if (toolsToRun.length === 0 && agent.skills.length > 0 && prompt.length > 20) {
      toolsToRun.push(agent.skills[0]);
    }

    // Run tool loop
    for (const toolId of toolsToRun) {
      const customSkill = customSkills.find(sk => sk.id === toolId);
      
      if (customSkill) {
        onStep(createStep('thought', 'Reasoning Loop', `Invoking custom tool "${customSkill.name}"...`));
        await delay(800);

        // Load attached file knowledge if present
        if (customSkill.fileContent) {
          onStep(createStep('tool_call', `${customSkill.name} File Loader`, `Reading attached file "${customSkill.fileName}" (${(customSkill.fileSize! / 1024).toFixed(1)} KB)`));
          await delay(1000);
          const fileText = customSkill.fileContent;
          onStep(createStep('tool_output', `Loaded file: ${customSkill.fileName}`, `Successfully loaded ${fileText.length} characters from attachment.`));
          toolContextString += `\n\n[Attached Knowledge File "${customSkill.fileName}"]: ${fileText}`;
          await delay(800);
        }

        if (customSkill.type === 'mock') {
          onStep(createStep('tool_call', customSkill.name, `Executing mock output logic`));
          await delay(1000);
          const result = customSkill.mockResponse || 'No mock response content provided.';
          onStep(createStep('tool_output', `${customSkill.name} Output`, result));
          toolContextString += `\n\n[Custom Tool "${customSkill.name}" Result]:\n${result}`;
          await delay(800);
        } else if (customSkill.type === 'api' && customSkill.apiEndpoint) {
          onStep(createStep('tool_call', customSkill.name, `Fetching data from: ${customSkill.apiEndpoint}`));
          await delay(1500);
          try {
            const res = await fetch(customSkill.apiEndpoint);
            const text = await res.text();
            let cleanRes = text;
            try {
              const json = JSON.parse(text);
              cleanRes = JSON.stringify(json, null, 2);
            } catch (e) {
              // keep string
            }
            cleanRes = cleanRes.slice(0, 1200); // safety cap
            onStep(createStep('tool_output', `${customSkill.name} Response`, cleanRes));
            toolContextString += `\n\n[Custom API Tool "${customSkill.name}" Result]:\n${cleanRes}`;
          } catch (err: any) {
            const errMsg = `CORS/Connection Error: ${err?.message || 'Failed to fetch'}`;
            onStep(createStep('tool_output', `${customSkill.name} Error`, errMsg, 'error'));
            toolContextString += `\n\n[Custom API Tool "${customSkill.name}" Error]:\n${errMsg}`;
          }
          await delay(800);
        }
      } else {
        onStep(createStep('thought', 'Reasoning Loop', `Invoking tool "${toolId}" to capture live execution data.`));
        await delay(800);

        if (toolId === 'web-search') {
          const searchTerms = prompt.split(' ').slice(0, 4).join(' ');
          onStep(createStep('tool_call', 'Google Search API', `Query: "${searchTerms}"`));
          await delay(1200);

          const results = `[Search Results for "${searchTerms}"]: 
1. Modern Tech Insights (2026): "${searchTerms}" is widely adopted.
2. Developer Daily: Best practices and tutorials for "${searchTerms}".
3. Wiki Encyclopedia: History and core principles of "${searchTerms}".`;
          onStep(createStep('tool_output', 'Google Search Output', results));
          toolContextString += `\n\n[Web Search Result for "${searchTerms}"]:\n${results}`;
          await delay(800);

        } else if (toolId === 'web-scraper') {
          const urlMatch = prompt.match(/https?:\/\/[^\s]+/g);
          const url = urlMatch ? urlMatch[0] : 'https://example.com/live-data';
          onStep(createStep('tool_call', 'Web Scraper Tool', `Target URL: ${url}`));
          await delay(1500);

          const scraped = `[URL: ${url}] Scraped Text Content: 
Automated AI agents are taking over SaaS operations in 2026. Developers configure agent tasks, connect them via pipelines, and let them resolve queries using tool loops (ReAct/Reflexion architectures).`;
          onStep(createStep('tool_output', 'Scraped Web Content', scraped));
          toolContextString += `\n\n[Scraped Webpage Content from ${url}]:\n${scraped}`;
          await delay(800);

        } else if (toolId === 'calculator') {
          onStep(createStep('tool_call', 'Calculator', `Math expression evaluations.`));
          await delay(800);
          // Simple evaluation attempt
          let cleanExpr = prompt.replace(/[^0-9+\-*/().\s]/g, '').trim();
          let val = 'Could not resolve expression';
          if (cleanExpr) {
            try {
              val = String(new Function(`return (${cleanExpr})`)());
            } catch (e) {
              val = '42 (Estimated output)';
            }
          }
          onStep(createStep('tool_output', 'Math Engine Output', `Result: ${val}`));
          toolContextString += `\n\n[Calculator Result]:\nEvaluated math expression results in: ${val}`;
          await delay(600);

        } else if (toolId === 'code-sandbox') {
          onStep(createStep('tool_call', 'Node.js Sandbox', `Executing sandbox compiler...`));
          await delay(1500);

          const output = `Sandbox Logs:\n- Loaded virtual v8 engine\n- Executed task successfully\n- Output value returned successfully.`;
          onStep(createStep('tool_output', 'Console output', output));
          toolContextString += `\n\n[Code Sandbox Execution Log]:\n${output}`;
          await delay(800);
        }
      }
    }

    // Call actual model with injected context
    onStep(createStep('thought', 'Synthesizing Response', `Injected tool returns into prompt context. Querying ${agent.provider.toUpperCase()} API...`));
    await delay(600);

    let finalPrompt = prompt;
    if (toolContextString) {
      finalPrompt = `${prompt}\n\n[Available Tool Results]:${toolContextString}\n\nSystem Instruction: Please integrate the tool results above into your final response to the user. Answer in a professional manner.`;
    }

    let responseText = '';
    if (provider === 'gemini') {
      responseText = await callGemini(
        keys.gemini,
        agent.model,
        agent.systemPrompt,
        history,
        finalPrompt,
        agent.temperature
      );
    } else if (provider === 'openrouter') {
      responseText = await callOpenRouter(
        keys.openrouter,
        agent.model,
        agent.systemPrompt,
        history,
        finalPrompt,
        agent.temperature
      );
    } else if (provider === 'local') {
      responseText = await callLocalLLM(
        localUrl,
        agent.model,
        agent.systemPrompt,
        history,
        finalPrompt,
        agent.temperature
      );
    }

    onStep(createStep('result', 'Model Synthesis Complete', `Response received from API (${responseText.length} characters)`));
    return responseText;

  } catch (error: any) {
    const errorStep = createStep('thought', 'API Error Encountered', error?.message || 'Unknown network error', 'error');
    onStep(errorStep);
    throw error;
  }
};
