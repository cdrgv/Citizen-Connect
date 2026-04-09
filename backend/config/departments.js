// All departments in AP Government System
const DEPARTMENTS = {
  water: {
    id: 'water',
    name: 'Water & Sanitation Board',
    nameTe: 'జల సరఫరా & పారిశుధ్య బోర్డు',
    officer: 'Dept. of Municipal Water Supply',
    categories: ['water'],
    icon: '💧',
    color: '#06b6d4'
  },
  electricity: {
    id: 'electricity',
    name: 'APEPDCL / Electricity Dept.',
    nameTe: 'ఏపీఈపీడీసీఎల్',
    officer: 'Electricity Distribution Company',
    categories: ['electricity'],
    icon: '⚡',
    color: '#f59e0b'
  },
  aadhaar: {
    id: 'aadhaar',
    name: 'UIDAI / Meeseva Center',
    nameTe: 'UIDAI / మీసేవ కేంద్రం',
    officer: 'Unique Identification Authority of India',
    categories: ['aadhaar'],
    icon: '🪪',
    color: '#8b5cf6'
  },
  ration: {
    id: 'ration',
    name: 'Civil Supplies Department',
    nameTe: 'పౌర సరఫరాల శాఖ',
    officer: 'Dept. of Consumer Affairs & Civil Supplies',
    categories: ['ration'],
    icon: '🛒',
    color: '#10b981'
  },
  roads: {
    id: 'roads',
    name: 'Roads & Buildings Dept.',
    nameTe: 'రోడ్లు & భవనాల శాఖ',
    officer: 'Dept. of Roads, Buildings & Infrastructure',
    categories: ['road'],
    icon: '🛣️',
    color: '#64748b'
  },
  sanitation: {
    id: 'sanitation',
    name: 'Municipal Corporation',
    nameTe: 'మున్సిపల్ కార్పొరేషన్',
    officer: 'Urban Local Body / Municipality',
    categories: ['sanitation'],
    icon: '🗑️',
    color: '#84cc16'
  },
  revenue: {
    id: 'revenue',
    name: 'Revenue & Registration',
    nameTe: 'రెవెన్యూ & రిజిస్ట్రేషన్ శాఖ',
    officer: 'Dept. of Revenue & Land Administration',
    categories: ['property'],
    icon: '🏠',
    color: '#f97316'
  },
  welfare: {
    id: 'welfare',
    name: 'Social Welfare Dept.',
    nameTe: 'సాంఘిక సంక్షేమ శాఖ',
    officer: 'Dept. of Social Welfare & Development',
    categories: ['pension'],
    icon: '👴',
    color: '#ec4899'
  },
  police: {
    id: 'police',
    name: 'Police Department',
    nameTe: 'పోలీస్ విభాగం',
    officer: 'District Superintendent of Police',
    categories: ['police'],
    icon: '🚔',
    color: '#3b82f6'
  },
  health: {
    id: 'health',
    name: 'Health & Medical Dept.',
    nameTe: 'ఆరోగ్య & వైద్య శాఖ',
    officer: 'Dept. of Health, Medical & Family Welfare',
    categories: ['health'],
    icon: '🏥',
    color: '#ef4444'
  },
  education: {
    id: 'education',
    name: 'Education Department',
    nameTe: 'విద్యా శాఖ',
    officer: 'Dept. of School Education',
    categories: ['education'],
    icon: '📚',
    color: '#06b6d4'
  },
  sachivalayam: {
    id: 'sachivalayam',
    name: 'AP Sachivalayam',
    nameTe: 'ఏపీ సచివాలయం',
    officer: 'AP Grama/Ward Sachivalayam',
    categories: ['sachivalayam'],
    icon: '🏛️',
    color: '#7c3aed'
  },
  collector: {
    id: 'collector',
    name: "Collector's Office",
    nameTe: "కలెక్టర్ కార్యాలయం",
    officer: 'District Collector / Grievance Cell',
    categories: ['other'],
    icon: '📌',
    color: '#6b7280'
  }
};

// Map complaint category → department id
const CATEGORY_TO_DEPT = {
  water:        'water',
  electricity:  'electricity',
  aadhaar:      'aadhaar',
  ration:       'ration',
  road:         'roads',
  sanitation:   'sanitation',
  property:     'revenue',
  pension:      'welfare',
  police:       'police',
  health:       'health',
  education:    'education',
  sachivalayam: 'sachivalayam',
  other:        'collector'
};

function getDeptForCategory(category) {
  const deptId = CATEGORY_TO_DEPT[category] || 'collector';
  return DEPARTMENTS[deptId];
}

module.exports = { DEPARTMENTS, CATEGORY_TO_DEPT, getDeptForCategory };
