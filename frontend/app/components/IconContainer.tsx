import React from 'react';
import { ICON_CONTAINER_CLASSES } from '../lib/constants';

interface IconContainerProps {
  children: React.ReactNode;
  className?: string;
}

const IconContainer: React.FC<IconContainerProps> = ({ children, className = '' }) => {
  return (
    <div className={`${ICON_CONTAINER_CLASSES} ${className}`}>
      {children}
    </div>
  );
};

export default IconContainer;
