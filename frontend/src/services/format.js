export const formatTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export const formatDateTime = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export const formatDuration = (ms) => {
  if (ms === null || ms === undefined) return '';
  if (ms < 1) return '<1 ms';
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
};
export const TOOL_LABELS = {
  calculator: 'Calculator', weather: 'Weather', webSearch: 'Web Search',
  dateTime: 'Date & Time', currency: 'Currency Converter',
};
export const toolLabel = (name) => (name ? TOOL_LABELS[name] || name : 'Direct response');
