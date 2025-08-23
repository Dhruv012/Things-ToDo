import React from 'react';
import { Status } from '../lib/types';
import { getStatusStyles, getStatusDisplayName } from '../lib/utils';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusStyles(status)} ${className}`}>
      {getStatusDisplayName(status)}
    </span>
  );
};

export default StatusBadge;
