import Icon from '../components/Icon';
import { Brand } from '../components/Sidebar';
import { Badge, Card } from '../components/ui';

// Static sample figures until an analytics service is wired up.
const KPIS = [
  { label: 'Weekly active readers', value: '48.2k', delta: '+12.4%', note: 'vs last week', up: true },
  { label: 'Retention (D7)', value: '32.8%', delta: '−2.2 pts', note: 'target 35%', up: false },
  { label: 'New booklists', value: '3,904', delta: 'Sci-Fi', note: 'top genre', up: true },
  { label: 'Reviews posted', value: '12,409', delta: '4.1 ★', note: 'average rating', up: true },
];

const ENGAGEMENT = [
  ['00h', 46],
  ['04h', 28],
  ['08h', 61],
  ['12h', 88],
  ['16h', 79],
  ['20h', 72],
];

const SERVICES = [
  { name: 'Reviews API', status: 'ok', detail: 'p95 320 ms' },
  { name: 'Social API', status: 'ok', detail: 'p95 410 ms' },
  { name: 'Notifications worker', status: 'warn', detail: 'Queue lag 2 min' },
  { name: 'Imports worker', status: 'ok', detail: 'Idle' },
];

const COHORTS = [
  ['Week 1', [78, 52, 31]],
  ['Week 2', [72, 49, 28]],
  ['Week 3', [69, 44, 25]],
];

const AdminView = ({ onRefresh, onLogout, displayName }) => (
  <div className="admin">
    <header className="admin-topbar">
      <div className="button-row">
        <Brand />
        <Badge tone="danger">Admin</Badge>
      </div>
      <div className="button-row">
        <span className="muted small hide-sm">{displayName}</span>
        <button className="btn btn-ghost btn-sm" type="button" onClick={onLogout}>
          <Icon name="logout" size={15} /> Sign out
        </button>
      </div>
    </header>

    <main className="admin-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform analytics</h1>
          <p className="page-subtitle">Sample metrics. Connect the analytics service to show live data.</p>
        </div>
        <button className="btn btn-secondary" type="button" onClick={onRefresh}>
          <Icon name="refresh" size={16} /> Refresh
        </button>
      </div>

      <div className="kpi-grid">
        {KPIS.map((kpi) => (
          <div key={kpi.label} className="card kpi">
            <p className="kpi-label">{kpi.label}</p>
            <p className="kpi-value">{kpi.value}</p>
            <p className="kpi-foot">
              <span className={kpi.up ? 'text-strong' : 'text-danger'}>{kpi.delta}</span> {kpi.note}
            </p>
          </div>
        ))}
      </div>

      <div className="split split-even">
        <Card title="Feed engagement" actions={<span className="muted small">Last 24 h</span>}>
          <div className="bar-chart" role="img" aria-label="Feed engagement by time of day">
            {ENGAGEMENT.map(([label, value]) => (
              <div key={label} className="bar-col">
                <div className="bar-track">
                  <div className="bar" style={{ height: `${value}%` }} title={`${value}%`} />
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Service health" padded={false}>
          <ul className="rows">
            {SERVICES.map((service) => (
              <li key={service.name} className="row">
                <span className={`status-dot status-${service.status}`} aria-hidden="true" />
                <span className="row-main">
                  <span className="row-title">{service.name}</span>
                </span>
                <span className="muted small">{service.detail}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Retention cohorts" actions={<span className="muted small">D1 · D7 · D30</span>}>
        <div className="cohorts">
          {COHORTS.map(([label, values]) => (
            <div key={label} className="cohort">
              <span className="muted small">{label}</span>
              <div className="cohort-bars">
                {values.map((value, index) => (
                  <div key={index} className="cohort-track">
                    <div className={`cohort-fill shade-${index}`} style={{ width: `${value}%` }} />
                    <span>{value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </main>
  </div>
);

export default AdminView;
