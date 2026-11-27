import { statusClass } from '../../utils/formatters'
export const StatusBadge = ({ status }) => <span className={`badge ${statusClass(status)}`}>{status}</span>