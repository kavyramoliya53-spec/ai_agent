import { env } from '../config/env.js';
import { AppError, fetchJson } from '../utils/http.js';

const stripHtml = (html) =>
  String(html)
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

async function tavily(query) {
  const data = await fetchJson('https://api.tavily.com/search', {
    method: 'POST',
    label: 'Tavily search',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.tavilyKey}` },
    body: JSON.stringify({ query, max_results: 5, search_depth: 'basic' }),
  });
  return (data.results || []).map((r) => ({ title: r.title, url: r.url, snippet: String(r.content || '').slice(0, 300) }));
}

async function wikipedia(query) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=${encodeURIComponent(query)}`;
  const data = await fetchJson(url, {
    label: 'Wikipedia search',
    headers: { 'User-Agent': 'AgentFlowAI/1.0 (student learning project)' },
  });
  return (data.query?.search || []).map((r) => ({
    title: r.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, '_'))}`,
    snippet: stripHtml(r.snippet),
  }));
}

const provider = () => (env.tavilyKey ? 'Tavily' : 'Wikipedia');

export default {
  name: 'webSearch',
  label: 'Web Search',
  icon: 'Search',
  description: 'Real search results with source links (Tavily, or Wikipedia without a key).',
  parameters: '{"query": "short search query"}',
  provider,
  validate: ({ query } = {}) => {
    const text = String(query || '').trim();
    if (!text) throw new AppError('Please tell me what to search for.', 400);
    return { query: text.slice(0, 300) };
  },
  execute: async ({ query }) => {
    const found = env.tavilyKey ? await tavily(query) : await wikipedia(query);
    const results = found.filter((r) => /^https?:\/\//.test(r.url));
    if (!results.length) throw new AppError(`No search results found for "${query}".`, 404);
    return { query, results, source: provider() };
  },
  describe: (r) =>
    `Top ${r.source} results for "${r.query}":\n\n${r.results
      .slice(0, 3)
      .map((item, i) => `${i + 1}. ${item.title}: ${item.snippet}`)
      .join('\n')}`,
};
