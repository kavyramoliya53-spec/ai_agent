export default function StatCard({ label, value, icon: Icon, tone = '' }) {
  return (
    <div className={`card stat ${tone}`}>
      <span className="stat-icon"><Icon size={20} /></span>
      <div>
        <p className="muted">{label}</p>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
