import React from 'react';
import { FORM_INPUT_CLASSES } from '../lib/constants';

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  variant?: 'text' | 'datetime-local' | 'number';
}

const FormInput: React.FC<FormInputProps> = ({ 
  label, 
  error, 
  variant = 'text',
  className = '',
  ...props 
}) => {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <input
        type={variant}
        className={`${FORM_INPUT_CLASSES} ${className} ${
          error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''
        }`}
        {...props}
      />
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

export default FormInput;
