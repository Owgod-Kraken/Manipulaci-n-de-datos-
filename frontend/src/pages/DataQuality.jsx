import { useState, useEffect } from 'react'
import {
  FiShield, FiAlertTriangle, FiCheckCircle, FiXCircle,
  FiSearch, FiDownload, FiTool, FiActivity, FiInfo,
  FiFilter, FiArrowUp, FiArrowDown, FiRefreshCw
} from 'react-icons/fi'
import { Bar, Doughnut, Scatter } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, PointElement, Title, Tooltip, Legend
} from 'chart.js'
import { toast } from 'react-toastify'
import { getArchivos, getQualityAnalysis, correctQuality, exportQualityPdf } from '../services/api'
import KPI from '../components/KPI'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, Title, Tooltip, Legend)

export default function DataQuality() {
  const [archivos, setArchivos] = useState([])
  const [selectedFile, setSelectedFile] = useState(0)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [correcting, setCorrecting] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [sortField, setSortField] = useState('type')
  const [sortDir, setSortDir] = useState('asc')

  useEffect(() => {
    getArchivos()
      .then(res => setArchivos(res.data || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchAnalysis()
  }, [selectedFile])

  const fetchAnalysis = async () => {
    setLoading(true)
    try {
      const res = await getQualityAnalysis(selectedFile)
      setAnalysis(res.data)
    } catch (err) {
      toast.error('Error al analizar calidad de datos')
    } finally {
      setLoading(false)
    }
  }

  const handleCorrect = async (operations) => {
    setCorrecting(true)
    try {
      const res = await correctQuality(selectedFile, { operations })
      toast.success('Corrección aplicada exitosamente')
      setAnalysis(res.data.new_analysis)
    } catch (err) {
      toast.error('Error al aplicar correcciones')
    } finally {
      setCorrecting(false)
    }
  }

  const handleExportPdf = () => {
    const url = exportQualityPdf(selectedFile)
    window.open(url, '_blank')
    toast.info('Descargando reporte de calidad...')
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div style={{
          width: '40px', height: '40px', border: '3px solid var(--border)',
          borderTopColor: 'var(--accent)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="fade-in" style={{ textAlign: 'center', padding: '60px 20px' }}>
        <FiShield size={64} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
        <h3 style={{ color: 'var(--text-primary)' }}>No se pudo cargar el análisis</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Cargue un archivo CSV o Excel primero</p>
      </div>
    )
  }

  const { score, level, total_errors, nulls, duplicates, outliers, data_types,
    inconsistencies, empty_columns, error_table, recommendations, summary } = analysis

  const kpis = [
    { title: 'Calidad General', value: `${score}%`, icon: FiShield, color: level.color, subtitle: level.label },
    { title: 'Errores Detectados', value: total_errors, icon: FiAlertTriangle, color: '#ef4444', subtitle: 'Total de problemas' },
    { title: 'Valores Nulos', value: nulls.total, icon: FiXCircle, color: '#f59e0b', subtitle: `${nulls.details.length} columnas afectadas` },
    { title: 'Duplicados', value: duplicates.count, icon: FiFilter, color: '#8b5cf6', subtitle: `${duplicates.percentage}% del total` },
    { title: 'Outliers', value: outliers.count, icon: FiActivity, color: '#06b6d4', subtitle: 'Valores atípicos' },
    { title: 'Columnas Problemáticas', value: empty_columns.count + data_types.count + inconsistencies.count, icon: FiInfo, color: '#ec4899', subtitle: 'Tipos + Inconsistencias' },
  ]

  const tabs = [
    { id: 'overview', label: 'Data Quality Center' },
    { id: 'errors', label: 'Tabla de Errores' },
    { id: 'nulls', label: 'Valores Nulos' },
    { id: 'outliers', label: 'Outliers' },
    { id: 'correct', label: 'Corrección' },
    { id: 'recommendations', label: 'Recomendaciones' },
  ]

  const filteredErrors = (error_table || [])
    .filter(e => filterType === 'all' || e.type === filterType)
    .filter(e =>
      searchTerm === '' ||
      e.column.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.type.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const valA = a[sortField] || ''
      const valB = b[sortField] || ''
      const cmp = String(valA).localeCompare(String(valB), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return sortDir === 'asc' ? <FiArrowUp size={12} /> : <FiArrowDown size={12} />
  }

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2><FiShield style={{ marginRight: '8px', verticalAlign: 'middle' }} />Data Quality Center</h2>
          <p>Análisis automático de calidad y detección de errores en los datos</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="select-custom"
            value={selectedFile}
            onChange={(e) => setSelectedFile(Number(e.target.value))}
          >
            <option value={0}>Dataset por defecto</option>
            {archivos.map(a => (
              <option key={a.id} value={a.id}>{a.nombre}</option>
            ))}
          </select>
          <button className="btn-primary-custom" onClick={handleExportPdf} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FiDownload size={16} /> Exportar PDF
          </button>
          <button className="btn-primary-custom" onClick={fetchAnalysis} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #10b981, #059669)' }}>
            <FiRefreshCw size={16} /> Reanalizar
          </button>
        </div>
      </div>

      {/* Quality Score Hero */}
      <div className="glass-card slide-up" style={{
        padding: '30px',
        marginBottom: '24px',
        textAlign: 'center',
        background: `linear-gradient(135deg, ${level.color}10, ${level.color}05)`,
        borderColor: level.color,
      }}>
        <div style={{ marginBottom: '16px' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '2px' }}>
            Data Quality Score
          </span>
        </div>
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: '16px' }}>
          <svg width="180" height="180" viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="80" fill="none" stroke="var(--border)" strokeWidth="12" />
            <circle
              cx="90" cy="90" r="80" fill="none"
              stroke={level.color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${score / 100 * 502.6} 502.6`}
              transform="rotate(-90 90 90)"
              style={{ transition: 'stroke-dasharray 1s ease' }}
            />
            <text x="90" y="85" textAnchor="middle" fontSize="36" fontWeight="800" fill="var(--text-primary)">
              {score}%
            </text>
            <text x="90" y="110" textAnchor="middle" fontSize="14" fill={level.color} fontWeight="600">
              {level.label}
            </text>
          </svg>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{summary.total_registros}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Registros</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{summary.total_columnas}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Columnas</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>{total_errors}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Errores</div>
          </div>
          <div>
            <div style={{
              fontSize: '1.5rem', fontWeight: 700,
              color: score >= 90 ? '#10b981' : score >= 70 ? '#f59e0b' : '#ef4444'
            }}>
              {score >= 90 ? '\u{1F7E2}' : score >= 70 ? '\u{1F7E1}' : '\u{1F534}'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Semáforo</div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px',
      }}>
        {kpis.map((kpi, i) => (
          <KPI key={i} {...kpi} />
        ))}
      </div>

      {/* Tabs */}
      <div className="tab-custom" style={{ marginBottom: '20px' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={activeTab === tab.id ? 'active' : ''}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab analysis={analysis} />}
      {activeTab === 'errors' && (
        <ErrorsTab
          errors={filteredErrors}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filterType={filterType}
          setFilterType={setFilterType}
          handleSort={handleSort}
          SortIcon={SortIcon}
        />
      )}
      {activeTab === 'nulls' && <NullsTab nulls={nulls} totalRows={summary.total_registros} />}
      {activeTab === 'outliers' && <OutliersTab outliers={outliers} />}
      {activeTab === 'correct' && <CorrectTab onCorrect={handleCorrect} correcting={correcting} analysis={analysis} />}
      {activeTab === 'recommendations' && <RecommendationsTab recommendations={recommendations} analysis={analysis} />}
    </div>
  )
}


function OverviewTab({ analysis }) {
  const { nulls, duplicates, outliers, data_types, inconsistencies, summary } = analysis

  const errorDistData = {
    labels: ['Nulos', 'Duplicados', 'Outliers', 'Tipos', 'Inconsistencias'],
    datasets: [{
      data: [
        nulls.total,
        duplicates.count,
        outliers.count,
        data_types.count,
        inconsistencies.count,
      ],
      backgroundColor: [
        'rgba(245, 158, 11, 0.8)',
        'rgba(139, 92, 246, 0.8)',
        'rgba(6, 182, 212, 0.8)',
        'rgba(236, 72, 153, 0.8)',
        'rgba(239, 68, 68, 0.8)',
      ],
      borderWidth: 0,
    }],
  }

  const nullsByCol = {
    labels: nulls.details.map(d => d.column.length > 15 ? d.column.substring(0, 15) + '..' : d.column),
    datasets: [{
      label: 'Valores nulos',
      data: nulls.details.map(d => d.count),
      backgroundColor: 'rgba(245, 158, 11, 0.7)',
      borderColor: 'rgba(245, 158, 11, 1)',
      borderWidth: 1,
      borderRadius: 6,
    }],
  }

  return (
    <div className="fade-in">
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '20px',
        marginBottom: '24px',
      }}>
        <div className="chart-container slide-up">
          <h6 style={{ fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            <FiActivity style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Distribución de Errores
          </h6>
          <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
            <Doughnut
              data={errorDistData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'bottom' },
                },
              }}
            />
          </div>
        </div>

        {nulls.details.length > 0 && (
          <div className="chart-container slide-up">
            <h6 style={{ fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
              <FiXCircle style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Valores Nulos por Columna
            </h6>
            <div style={{ height: '300px' }}>
              <Bar
                data={nullsByCol}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { grid: { display: false } },
                    y: { grid: { color: 'rgba(0,0,0,0.05)' }, beginAtZero: true },
                  },
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Boxplot Data for Outliers */}
      {outliers.boxplot_data && Object.keys(outliers.boxplot_data).length > 0 && (
        <div className="chart-container slide-up" style={{ marginBottom: '24px' }}>
          <h6 style={{ fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            <FiAlertTriangle style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Boxplot - Detección de Outliers (IQR)
          </h6>
          <div style={{ height: '350px' }}>
            <Bar
              data={{
                labels: Object.keys(outliers.boxplot_data).map(k => k.length > 18 ? k.substring(0, 18) + '..' : k),
                datasets: [
                  {
                    label: 'Min - Q1',
                    data: Object.values(outliers.boxplot_data).map(d => d.q1 - d.min),
                    backgroundColor: 'rgba(41, 98, 255, 0.15)',
                    borderColor: 'rgba(41, 98, 255, 0.3)',
                    borderWidth: 1,
                  },
                  {
                    label: 'Q1 - Mediana',
                    data: Object.values(outliers.boxplot_data).map(d => d.median - d.q1),
                    backgroundColor: 'rgba(26, 35, 126, 0.5)',
                    borderColor: 'rgba(26, 35, 126, 0.8)',
                    borderWidth: 1,
                  },
                  {
                    label: 'Mediana - Q3',
                    data: Object.values(outliers.boxplot_data).map(d => d.q3 - d.median),
                    backgroundColor: 'rgba(41, 98, 255, 0.5)',
                    borderColor: 'rgba(41, 98, 255, 0.8)',
                    borderWidth: 1,
                  },
                  {
                    label: 'Q3 - Max',
                    data: Object.values(outliers.boxplot_data).map(d => d.max - d.q3),
                    backgroundColor: 'rgba(41, 98, 255, 0.15)',
                    borderColor: 'rgba(41, 98, 255, 0.3)',
                    borderWidth: 1,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: {
                  x: { stacked: true, grid: { display: false } },
                  y: { stacked: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                },
              }}
            />
          </div>
        </div>
      )}

      {/* Scatter for outliers */}
      {outliers.details.length > 0 && (
        <div className="chart-container slide-up" style={{ marginBottom: '24px' }}>
          <h6 style={{ fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            Dispersión de Valores Atípicos
          </h6>
          <div style={{ height: '350px' }}>
            <Scatter
              data={{
                datasets: (() => {
                  const grouped = {}
                  outliers.details.forEach(o => {
                    if (!grouped[o.column]) grouped[o.column] = []
                    grouped[o.column].push({ x: o.row, y: o.value })
                  })
                  const colors = ['#ef4444', '#f59e0b', '#8b5cf6', '#06b6d4', '#10b981', '#ec4899']
                  return Object.entries(grouped).map(([col, pts], i) => ({
                    label: col.length > 20 ? col.substring(0, 20) + '..' : col,
                    data: pts,
                    backgroundColor: colors[i % colors.length],
                    pointRadius: 8,
                    pointHoverRadius: 12,
                  }))
                })(),
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: {
                  x: { title: { display: true, text: 'Índice de Registro' }, grid: { color: 'rgba(0,0,0,0.05)' } },
                  y: { title: { display: true, text: 'Valor' }, grid: { color: 'rgba(0,0,0,0.05)' } },
                },
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}


function ErrorsTab({ errors, searchTerm, setSearchTerm, filterType, setFilterType, handleSort, SortIcon }) {
  return (
    <div className="fade-in">
      <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <FiSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Buscar errores..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 10px 10px 36px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                background: 'var(--bg-main)',
                color: 'var(--text-primary)',
                fontSize: '0.9rem',
              }}
            />
          </div>
          <select
            className="select-custom"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">Todos los tipos</option>
            <option value="Nulo">Nulos</option>
            <option value="Duplicado">Duplicados</option>
            <option value="Outlier">Outliers</option>
            <option value="Tipo incorrecto">Tipos incorrectos</option>
            <option value="Inconsistencia">Inconsistencias</option>
          </select>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            {errors.length} resultados
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('type')} style={{ cursor: 'pointer' }}>
                  Tipo de Error <SortIcon field="type" />
                </th>
                <th onClick={() => handleSort('column')} style={{ cursor: 'pointer' }}>
                  Columna <SortIcon field="column" />
                </th>
                <th onClick={() => handleSort('row')} style={{ cursor: 'pointer' }}>
                  Registro <SortIcon field="row" />
                </th>
                <th onClick={() => handleSort('description')} style={{ cursor: 'pointer' }}>
                  Descripción <SortIcon field="description" />
                </th>
              </tr>
            </thead>
            <tbody>
              {errors.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                    <FiCheckCircle size={24} style={{ marginBottom: '8px', display: 'block', margin: '0 auto 8px' }} />
                    No se encontraron errores
                  </td>
                </tr>
              ) : (
                errors.map((err, i) => (
                  <tr key={i}>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 10px',
                        borderRadius: '12px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        background:
                          err.type === 'Nulo' ? 'rgba(245,158,11,0.15)' :
                          err.type === 'Duplicado' ? 'rgba(139,92,246,0.15)' :
                          err.type === 'Outlier' ? 'rgba(6,182,212,0.15)' :
                          err.type === 'Tipo incorrecto' ? 'rgba(236,72,153,0.15)' :
                          'rgba(239,68,68,0.15)',
                        color:
                          err.type === 'Nulo' ? '#f59e0b' :
                          err.type === 'Duplicado' ? '#8b5cf6' :
                          err.type === 'Outlier' ? '#06b6d4' :
                          err.type === 'Tipo incorrecto' ? '#ec4899' :
                          '#ef4444',
                      }}>
                        {err.type}
                      </span>
                    </td>
                    <td title={err.column}>{err.column.length > 25 ? err.column.substring(0, 25) + '...' : err.column}</td>
                    <td>{err.row}</td>
                    <td title={err.description}>{err.description.length > 60 ? err.description.substring(0, 60) + '...' : err.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


function NullsTab({ nulls, totalRows }) {
  if (nulls.details.length === 0) {
    return (
      <div className="glass-card fade-in" style={{ padding: '40px', textAlign: 'center' }}>
        <FiCheckCircle size={48} style={{ color: '#10b981', marginBottom: '12px' }} />
        <h5 style={{ color: 'var(--text-primary)' }}>Sin valores nulos</h5>
        <p style={{ color: 'var(--text-secondary)' }}>El dataset no contiene valores nulos o vacíos</p>
      </div>
    )
  }

  return (
    <div className="fade-in">
      <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
        <h6 style={{ fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
          Detalle de Valores Nulos por Columna
        </h6>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Columna</th>
                <th>Registros Afectados</th>
                <th>Porcentaje</th>
                <th>Impacto</th>
              </tr>
            </thead>
            <tbody>
              {nulls.details.map((item, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{item.column}</td>
                  <td>{item.count} de {totalRows}</td>
                  <td>{item.percentage}%</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '100px', height: '6px', borderRadius: '3px',
                        background: 'var(--border)', overflow: 'hidden',
                      }}>
                        <div style={{
                          height: '100%', borderRadius: '3px',
                          width: `${item.percentage}%`,
                          background: item.percentage > 50 ? '#ef4444' : item.percentage > 20 ? '#f59e0b' : '#10b981',
                          transition: 'width 0.5s ease',
                        }} />
                      </div>
                      <span style={{
                        fontSize: '0.75rem', fontWeight: 600,
                        color: item.percentage > 50 ? '#ef4444' : item.percentage > 20 ? '#f59e0b' : '#10b981',
                      }}>
                        {item.percentage > 50 ? 'Alto' : item.percentage > 20 ? 'Medio' : 'Bajo'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


function OutliersTab({ outliers }) {
  if (outliers.details.length === 0) {
    return (
      <div className="glass-card fade-in" style={{ padding: '40px', textAlign: 'center' }}>
        <FiCheckCircle size={48} style={{ color: '#10b981', marginBottom: '12px' }} />
        <h5 style={{ color: 'var(--text-primary)' }}>Sin valores atípicos</h5>
        <p style={{ color: 'var(--text-secondary)' }}>No se detectaron outliers en el dataset</p>
      </div>
    )
  }

  return (
    <div className="fade-in">
      <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
        <h6 style={{ fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
          <FiAlertTriangle style={{ marginRight: '6px', verticalAlign: 'middle', color: '#06b6d4' }} />
          Valores Atípicos Detectados (Método IQR + Z-Score)
        </h6>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Columna</th>
                <th>Registro</th>
                <th>Valor</th>
                <th>Z-Score</th>
                <th>Rango IQR</th>
                <th>Severidad</th>
              </tr>
            </thead>
            <tbody>
              {outliers.details.map((item, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{item.column}</td>
                  <td>{item.row}</td>
                  <td style={{ fontWeight: 600, color: '#06b6d4' }}>{item.value}</td>
                  <td>{item.z_score}</td>
                  <td style={{ fontSize: '0.8rem' }}>{item.iqr_lower} - {item.iqr_upper}</td>
                  <td>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '12px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      background: item.severity === 'alto' ? 'rgba(239,68,68,0.15)' : item.severity === 'medio' ? 'rgba(245,158,11,0.15)' : 'rgba(6,182,212,0.15)',
                      color: item.severity === 'alto' ? '#ef4444' : item.severity === 'medio' ? '#f59e0b' : '#06b6d4',
                    }}>
                      {item.severity === 'alto' ? 'Alto' : item.severity === 'medio' ? 'Medio' : 'Bajo'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


function CorrectTab({ onCorrect, correcting, analysis }) {
  const corrections = [
    {
      id: 'duplicates',
      title: 'Eliminar Duplicados',
      desc: `${analysis.duplicates.count} registros duplicados encontrados`,
      color: '#8b5cf6',
      icon: FiFilter,
    },
    {
      id: 'nulls',
      title: 'Rellenar Valores Nulos',
      desc: `${analysis.nulls.total} valores nulos (mediana para numéricos, moda para texto)`,
      color: '#f59e0b',
      icon: FiXCircle,
    },
    {
      id: 'types',
      title: 'Convertir Tipos de Datos',
      desc: `Intentar convertir texto a numérico donde sea posible`,
      color: '#ec4899',
      icon: FiTool,
    },
    {
      id: 'empty_columns',
      title: 'Eliminar Columnas Vacías',
      desc: `${analysis.empty_columns.count} columnas con >80% nulos`,
      color: '#ef4444',
      icon: FiXCircle,
    },
    {
      id: 'normalize',
      title: 'Normalizar Datos',
      desc: 'Aplicar normalización Min-Max a columnas numéricas',
      color: '#06b6d4',
      icon: FiActivity,
    },
  ]

  return (
    <div className="fade-in">
      <div className="glass-card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h6 style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>
          <FiTool style={{ marginRight: '6px', verticalAlign: 'middle' }} />
          Corrección Automática
        </h6>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
          Seleccione las correcciones a aplicar. Los cambios se guardarán directamente en el archivo.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {corrections.map(c => (
            <div key={c.id} className="kpi-card" style={{ cursor: 'pointer', position: 'relative' }}
              onClick={() => !correcting && onCorrect([c.id])}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '10px',
                  background: `${c.color}15`, color: c.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <c.icon size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{c.title}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{c.desc}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          className="btn-primary-custom"
          onClick={() => onCorrect(['duplicates', 'nulls', 'types', 'empty_columns'])}
          disabled={correcting}
          style={{
            width: '100%',
            padding: '14px',
            fontSize: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            opacity: correcting ? 0.7 : 1,
          }}
        >
          {correcting ? (
            <>
              <FiRefreshCw size={18} style={{ animation: 'spin 1s linear infinite' }} />
              Aplicando correcciones...
            </>
          ) : (
            <>
              <FiTool size={18} />
              Corregir Todo Automáticamente
            </>
          )}
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}


function RecommendationsTab({ recommendations, analysis }) {
  const { score, level } = analysis

  return (
    <div className="fade-in">
      <div className="glass-card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h6 style={{ fontWeight: 600, marginBottom: '20px', color: 'var(--text-primary)' }}>
          <FiInfo style={{ marginRight: '6px', verticalAlign: 'middle' }} />
          Recomendaciones de Inteligencia Artificial
        </h6>

        <div style={{
          padding: '16px 20px',
          borderRadius: '10px',
          background: `${level.color}10`,
          borderLeft: `4px solid ${level.color}`,
          marginBottom: '20px',
        }}>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
            Estado General del Dataset
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            El dataset tiene un score de calidad de <strong style={{ color: level.color }}>{score}%</strong> ({level.label}).
            {score >= 90
              ? ' Los datos están en excelente condición para aplicar algoritmos de minería de datos.'
              : score >= 70
              ? ' Se recomienda revisar y corregir los problemas detectados antes de aplicar modelos.'
              : ' Es necesario realizar una limpieza exhaustiva antes de continuar con el análisis.'
            }
          </div>
        </div>

        {recommendations.map((rec, i) => (
          <div key={i} style={{
            padding: '14px 18px',
            borderRadius: '10px',
            background: 'var(--bg-main)',
            border: '1px solid var(--border)',
            marginBottom: '10px',
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-start',
          }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary), var(--accent))',
              color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: '0.8rem', flexShrink: 0,
            }}>
              {i + 1}
            </div>
            <p style={{ color: 'var(--text-primary)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
              {rec}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
