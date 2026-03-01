import { Check } from 'lucide-react';
import { db } from '../data/mockDb';

const STATUSES = db.ORDER_STATUSES;

export default function StatusTimeline({ currentStatus }) {
    const currentIdx = STATUSES.indexOf(currentStatus);

    return (
        <div className="status-timeline">
            {STATUSES.map((status, idx) => {
                const isCompleted = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                return (
                    <div key={status} className={`timeline-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
                        <div className="timeline-dot">
                            {isCompleted ? <Check size={14} /> : <span>{idx + 1}</span>}
                        </div>
                        {idx < STATUSES.length - 1 && <div className="timeline-line" />}
                        <span className="timeline-label">{status}</span>
                    </div>
                );
            })}
        </div>
    );
}
