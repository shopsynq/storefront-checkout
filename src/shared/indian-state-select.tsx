const INDIAN_STATE_NAMES = [
  'Jammu and Kashmir',
  'Himachal Pradesh',
  'Punjab',
  'Chandigarh',
  'Uttarakhand',
  'Haryana',
  'Delhi',
  'Rajasthan',
  'Uttar Pradesh',
  'Bihar',
  'Sikkim',
  'Arunachal Pradesh',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Tripura',
  'Meghalaya',
  'Assam',
  'West Bengal',
  'Jharkhand',
  'Odisha',
  'Chhattisgarh',
  'Madhya Pradesh',
  'Gujarat',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Maharashtra',
  'Karnataka',
  'Goa',
  'Lakshadweep',
  'Kerala',
  'Tamil Nadu',
  'Puducherry',
  'Andaman and Nicobar Islands',
  'Telangana',
  'Andhra Pradesh',
  'Ladakh',
] as const;

type IndianStateSelectProps = {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  triggerClassName?: string;
};

export function IndianStateSelect({
  value,
  onValueChange,
  placeholder = 'Select state',
  disabled,
  id,
  className,
  triggerClassName,
}: IndianStateSelectProps) {
  return (
    <select
      id={id}
      value={value || ''}
      disabled={disabled}
      onChange={(event) => onValueChange(event.target.value)}
      className={[
        'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className,
        triggerClassName,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {INDIAN_STATE_NAMES.map((state) => (
        <option key={state} value={state}>
          {state}
        </option>
      ))}
    </select>
  );
}
