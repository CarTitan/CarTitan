import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';

const STATUS_OPTIONS = [
  { value: 'READ', label: 'Read', color: 'text-emerald-400' },
  { value: 'WANT_TO_READ', label: 'Want to Read', color: 'text-violet-400' },
  { value: 'STUCK_IN_IT', label: 'Stuck in it', color: 'text-orange-400' }
];

export const StatusDropdown = ({ value, onChange, disabled = false }) => {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger 
        className="w-[180px] bg-slate-900 border-slate-700 text-slate-200 focus:ring-teal-500"
        data-testid="status-dropdown"
      >
        <SelectValue placeholder="Select status" />
      </SelectTrigger>
      <SelectContent className="bg-slate-900 border-slate-700">
        {STATUS_OPTIONS.map((option) => (
          <SelectItem 
            key={option.value} 
            value={option.value}
            className={`${option.color} focus:bg-slate-800 focus:text-slate-100`}
            data-testid={`status-option-${option.value}`}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default StatusDropdown;
