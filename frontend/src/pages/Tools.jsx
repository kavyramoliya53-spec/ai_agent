import ToolCard from '../components/ToolCard.jsx';
import Loading, { ErrorState } from '../components/Loading.jsx';
import { useAgent } from '../context/AgentContext.jsx';
import { useFetch } from '../services/useFetch.js';
import { api } from '../services/api.js';

export default function Tools() {
  const { data, error, loading, reload } = useFetch(api.tools);
  const { settings, toggleTool, isDemo } = useAgent();

  if (loading) return <Loading label="Loading tools..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="page">
      <p className="muted">Turn a tool off and the agent will not run it.</p>
      <div className="grid cards">
        {data.map((tool) => (
          <ToolCard
            key={tool.name}
            tool={tool}
            demo={isDemo}
            enabled={!settings.disabledTools.includes(tool.name)}
            onToggle={() => toggleTool(tool.name)}
          />
        ))}
      </div>
    </div>
  );
}
