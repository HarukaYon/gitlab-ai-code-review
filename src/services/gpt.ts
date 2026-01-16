import { config } from '@/server/Config';
import { Logger } from '@/server/Logger';

const { OPENAI_KEY, OPENAI_ORG, OPENAI_MODEL } = config;

// 从环境变量读取 base URL，默认 OpenAI
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';

class GPT {
  private user: string;
  private system:  string;
  private model: string;
  private tokens: number;
  private temperature: number;

  constructor(user: string, system: string, model?:  string) {
    this.user = user;
    this. system = system;
    this.model = model || OPENAI_MODEL || 'gpt-4';
    this. tokens = 2048;
    this. temperature = 0.2;
  }

  async connect(): Promise<any> {
    const url = `${OPENAI_BASE_URL}/chat/completions`;
    
    const headers:  Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization':  `Bearer ${OPENAI_KEY}`,
    };
    
    // 如果有 org，添加到 header
    if (OPENAI_ORG) {
      headers['OpenAI-Organization'] = OPENAI_ORG;
    }

    const payload = {
      model:  this.model,
      messages: [
        { role: 'system', content:  this.system },
        { role: 'user', content:  this.user },
      ],
      max_tokens: this. tokens,
      temperature: this.temperature,
    };

    try {
      Logger.info(`[GPT] Calling ${url} with model: ${this.model}`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        Logger.error(`[GPT] API Error ${response.status}: ${errorText}`);
        return null;
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;

      if (!text) {
        Logger. error(`[GPT] No response content from API`);
        return null;
      }

      Logger.info(`[GPT] Response received, length: ${text.length}`);
      return text;
      
    } catch (error) {
      Logger.error(`[GPT] Error while fetching response: ${error}`);
      return null;
    }
  }
}

export { GPT };
