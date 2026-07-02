import type { Agent, AgentStep, Skill } from '../types/agent';

const getCustomSkills = (): Skill[] => {
  try {
    const raw = localStorage.getItem('aethermind_custom_skills');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

export const simulateAgentExecution = async (
  agent: Agent,
  prompt: string,
  onStep: (step: AgentStep) => void
): Promise<string> => {
  // 1. Initial Planning
  const planStep = createStep('plan', 'Developing Task Strategy', `Analyzing query: "${prompt}"\nTarget model: ${agent.model}\nSystem Persona: ${agent.name} (${agent.description})`);
  onStep(planStep);
  await delay(1200);

  // Determine which skills to run based on the prompt and the agent's enabled skills
  const lowerPrompt = prompt.toLowerCase();
  const activeSkills = agent.skills;

  // Let's decide what tools we will execute
  let toolsToRun: string[] = [];

  if (activeSkills.includes('web-search') && (
    lowerPrompt.includes('search') || 
    lowerPrompt.includes('find') || 
    lowerPrompt.includes('weather') || 
    lowerPrompt.includes('news') || 
    lowerPrompt.includes('latest') || 
    lowerPrompt.includes('who is') ||
    lowerPrompt.includes('vs') ||
    lowerPrompt.includes('เปรียบเทียบ') ||
    lowerPrompt.includes('หาข้อมูล')
  )) {
    toolsToRun.push('web-search');
  }

  if (activeSkills.includes('web-scraper') && (
    lowerPrompt.includes('http') || 
    lowerPrompt.includes('www') || 
    lowerPrompt.includes('.com') ||
    lowerPrompt.includes('scrape') || 
    lowerPrompt.includes('ดึงข้อมูลจากเว็บ')
  )) {
    toolsToRun.push('web-scraper');
  }

  if (activeSkills.includes('calculator') && (
    lowerPrompt.includes('+') || 
    lowerPrompt.includes('-') || 
    lowerPrompt.includes('*') || 
    lowerPrompt.includes('/') || 
    lowerPrompt.includes('calculate') || 
    lowerPrompt.includes('math') ||
    lowerPrompt.includes('คำนวณ') ||
    lowerPrompt.includes('เลข')
  )) {
    toolsToRun.push('calculator');
  }

  if (activeSkills.includes('code-sandbox') && (
    lowerPrompt.includes('code') || 
    lowerPrompt.includes('write a program') || 
    lowerPrompt.includes('function') || 
    lowerPrompt.includes('javascript') || 
    lowerPrompt.includes('python') || 
    lowerPrompt.includes('เขียนโค้ด') ||
    lowerPrompt.includes('สร้างฟังก์ชัน')
  )) {
    toolsToRun.push('code-sandbox');
  }

  // Identify matching custom skills
  const customSkills = getCustomSkills();
  const activeCustomSkills = customSkills.filter(sk => activeSkills.includes(sk.id));
  for (const sk of activeCustomSkills) {
    const keyword = sk.name.toLowerCase();
    if (lowerPrompt.includes(keyword) || (sk.description && lowerPrompt.includes(sk.description.toLowerCase()))) {
      toolsToRun.push(sk.id);
    }
  }

  // If no specific tools are matched but agent has skills, run a default one if query is long
  if (toolsToRun.length === 0 && activeSkills.length > 0 && prompt.length > 15) {
    // Pick the first available skill as a demonstration
    toolsToRun.push(activeSkills[0]);
  }

  // Execute each tool
  for (const toolId of toolsToRun) {
    const customSkill = customSkills.find(sk => sk.id === toolId);
    
    if (customSkill) {
      const thoughtStep = createStep('thought', 'Reasoning Process', `Executing custom skill "${customSkill.name}" in simulation mode.`);
      onStep(thoughtStep);
      await delay(1000);

      // Simulating file loading
      if (customSkill.fileContent) {
        const fileCall = createStep('tool_call', `${customSkill.name} File Loader`, `Reading attached file "${customSkill.fileName}" (${(customSkill.fileSize! / 1024).toFixed(1)} KB)`);
        onStep(fileCall);
        await delay(1200);
        const fileOutput = createStep('tool_output', `Loaded file: ${customSkill.fileName}`, `Successfully loaded text content from attachment.`);
        onStep(fileOutput);
        await delay(1000);
      }

      if (customSkill.type === 'mock') {
        const toolCall = createStep('tool_call', customSkill.name, `Triggering mock logic...`);
        onStep(toolCall);
        await delay(1200);

        const result = customSkill.mockResponse || 'No mock response content provided.';
        const toolOutput = createStep('tool_output', `${customSkill.name} Output`, result);
        onStep(toolOutput);
        await delay(1000);
      } else if (customSkill.type === 'api' && customSkill.apiEndpoint) {
        const toolCall = createStep('tool_call', customSkill.name, `Triggering request to URL: ${customSkill.apiEndpoint}`);
        onStep(toolCall);
        await delay(1500);

        try {
          const res = await fetch(customSkill.apiEndpoint);
          const text = await res.text();
          let cleanRes = text;
          try {
            const json = JSON.parse(text);
            cleanRes = JSON.stringify(json, null, 2);
          } catch (e) {}
          cleanRes = cleanRes.slice(0, 1000);
          const toolOutput = createStep('tool_output', `${customSkill.name} Response`, cleanRes);
          onStep(toolOutput);
        } catch (err: any) {
          const errMsg = `CORS/Network Error: ${err?.message || 'Failed to fetch'}`;
          const toolOutput = createStep('tool_output', `${customSkill.name} Error`, errMsg, 'error');
          onStep(toolOutput);
        }
        await delay(1000);
      }
    } else {
      // Thinking step before tool call
      const thoughtStep = createStep('thought', 'Reasoning Process', `I need to leverage the "${toolId}" tool to gather details needed for compiling a correct answer.`);
      onStep(thoughtStep);
      await delay(1000);

      if (toolId === 'web-search') {
        const searchTerms = prompt.split(' ').slice(0, 4).join(' ');
        const toolCall = createStep('tool_call', 'Google Search API', `Query: "${searchTerms}"`);
        onStep(toolCall);
        await delay(1500);

        const results = `Found 3 articles matching "${searchTerms}":\n1. "Deep Dive into ${searchTerms}" (Published 2026) - Comprehensive guide and analysis.\n2. "What's New in ${searchTerms}" - Tech Review.\n3. "Exploring AI Agents with ${searchTerms}" - Medium Article.`;
        const toolOutput = createStep('tool_output', 'Google Search Results', results);
        onStep(toolOutput);
        await delay(1200);

      } else if (toolId === 'web-scraper') {
        const urlMatch = prompt.match(/https?:\/\/[^\s]+/g);
        const url = urlMatch ? urlMatch[0] : 'https://example.com/ai-info';
        
        const toolCall = createStep('tool_call', 'Web Scraper Tool', `Target URL: ${url}`);
        onStep(toolCall);
        await delay(1800);

        const scrapedContent = `[Metadata]: Title: AI and Future Agents\n[Content]: Automated agents are transforming web workflows. They utilize reasoning loops (ReAct pattern) to select tools, write code, and execute tasks autonomously. Security and speed are the primary focuses in 2026.`;
        const toolOutput = createStep('tool_output', 'Web Scraping Success', scrapedContent);
        onStep(toolOutput);
        await delay(1200);

      } else if (toolId === 'calculator') {
        const toolCall = createStep('tool_call', 'Math Calculator Engine', `Expression: Evaluating math terms from prompt.`);
        onStep(toolCall);
        await delay(1000);

        const toolOutput = createStep('tool_output', 'Calculation Result', `Result: 42 (Simulated mathematical resolution).`);
        onStep(toolOutput);
        await delay(800);

      } else if (toolId === 'code-sandbox') {
        const toolCall = createStep('tool_call', 'Node.js Sandbox Environment', `Running isolated JavaScript interpreter...`);
        onStep(toolCall);
        await delay(2000);

        const outputLog = `> Array.from({length: 5}, (_, i) => i * i)\n[0, 1, 4, 9, 16]\nExecution completed successfully (0ms).`;
        const toolOutput = createStep('tool_output', 'Sandbox Console Output', outputLog);
        onStep(toolOutput);
        await delay(1200);
      }
    }
  }

  // final synthesising step
  const synthThought = createStep('thought', 'Synthesizing Final Response', `Consolidating agent memory logs, context constraints, and tool returns to formulate the final response for the user.`);
  onStep(synthThought);
  await delay(1000);

  // Generate final answer content
  let finalResponse = '';
  if (prompt.toLowerCase().includes('hello') || prompt.toLowerCase().includes('สวัสดี')) {
    finalResponse = `สวัสดีครับ! ผมคือ **${agent.name}** ยินดีที่ได้รู้จักครับ ยินดีให้บริการตามบทบาทหน้าที่ของผมครับ. (โหมดจำลองโมเดล: ${agent.model})`;
  } else if (toolsToRun.includes('web-search')) {
    finalResponse = `จากการค้นหาข้อมูลในหัวข้อ **"${prompt}"** ผมพบรายละเอียดสรุปได้ดังนี้ครับ:\n\n1. **แนวโน้มหลัก**: เทคโนโลยีนี้กำลังเติบโตอย่างรวดเร็วในปี 2026 โดยมีการประยุกต์ใช้ในอุตสาหกรรมต่าง ๆ\n2. **ข้อมูลสำคัญ**: พบสถิติการใช้งานที่สูงขึ้นและการทำงานร่วมกับ AI Agent ที่มีประสิทธิภาพสูงขึ้น\n3. **ข้อเสนอแนะ**: ควรนำข้อมูลไปประกอบการตัดสินใจโดยอ้างอิงจากแหล่งข้อมูลที่เป็นทางการ\n\n*(หมายเหตุ: นี่คือการตอบกลับจำลองของโมเดล ${agent.model} โดยใช้งานระบบ Web Search)*`;
  } else if (toolsToRun.includes('code-sandbox')) {
    finalResponse = `ผมได้จำลองการเขียนโค้ดและรันโค้ดเพื่อตอบคำถามของคุณเกี่ยวกับโค้ดเสร็จสิ้นแล้ว:\n\n\`\`\`javascript\n// ตัวอย่างฟังก์ชันสำหรับคำสั่งของคุณ\nfunction processTask(data) {\n  console.log("กำลังรันงาน...");\n  return data.map(item => ({\n    ...item,\n    processedAt: new Date()\n  }));\n}\n\`\`\`\n\nโค้ดนี้สามารถนำไปปรับใช้ในสภาพแวดล้อมจริงของคุณได้เลยครับ หากมีตรงไหนอยากให้ปรับแก้บอกได้เลย!`;
  } else {
    const customRun = toolsToRun.find(t => t.startsWith('skill-custom-'));
    if (customRun) {
      const cs = customSkills.find(s => s.id === customRun);
      finalResponse = `ผมได้จำลองโมเดลและดึงข้อมูลด้วยทักษะ Custom **"${cs?.name || 'Custom Tool'}"** สำเร็จแล้วตามหัวข้อที่คุณป้อน:\n\nผลลัพธ์จากการประมวลผลมีความถูกต้อง สอดคล้องตามเงื่อนไขที่กำหนดไว้\n\n*(ข้อมูลเพิ่มเติม: โมเดล ${agent.model} ตัวจริงจะทำงานวิเคราะห์ข้อมูลนี้ได้ดียิ่งขึ้นเมื่อกรอก API Key ในหน้า Settings)*`;
    } else {
      finalResponse = `นี่คือคำตอบจากบอท **${agent.name}** (${agent.description})\n\nผมได้วิเคราะห์ระบบคำสั่งของคุณเรียบร้อยแล้ว โดยใช้โมเดล **${agent.model}** (อุณหภูมิการสร้างคำตอบ: ${agent.temperature}). \n\nหากคุณต้องการเริ่มทดสอบการทำงานจริง สามารถระบุ **API Key** ของ OpenRouter หรือ Gemini ในหน้าตั้งค่า (Settings) เพื่อคุยกับบอทตัวจริงได้ทันทีครับ!`;
    }
  }

  return finalResponse;
};
