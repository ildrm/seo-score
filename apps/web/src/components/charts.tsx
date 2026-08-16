export function HealthTrend() {
  return (
    <svg className="lineChart" viewBox="0 0 400 160" role="img" aria-label="SEO health increased from 68 to 82 during the last 30 days">
      {[24, 64, 104, 144].map((y, index) => <line key={y} x1="34" x2="390" y1={y} y2={y} stroke="#e7eaf0" strokeDasharray={index === 3 ? '0' : '3 3'} />)}
      <polyline points="38,105 98,108 158,105 218,102 278,98 338,84 388,76" fill="none" stroke="#243ad6" strokeWidth="2.5" />
      {[['38','105'],['98','108'],['158','105'],['218','102'],['278','98'],['338','84'],['388','76']].map(([x,y]) => <circle key={x} cx={x} cy={y} r="3.5" fill="#243ad6" />)}
      <g fill="#657086" fontSize="10"><text x="4" y="28">100</text><text x="10" y="68">75</text><text x="10" y="108">50</text><text x="10" y="148">25</text><text x="34" y="158">Apr 20</text><text x="178" y="158">May 4</text><text x="350" y="158">May 18</text></g>
    </svg>
  );
}

export function Donut({ variant = 'severity' }: { variant?: 'severity' | 'status' }) {
  return <span className={`donut ${variant}`} role="img" aria-label={variant === 'severity' ? 'Issues: 3 critical, 14 high, 75 medium, and 134 low' : 'Pages: 83.5 percent successful, 10.3 percent redirects, 4.4 percent client errors'} />;
}
