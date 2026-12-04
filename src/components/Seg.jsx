// A row of buttons where one is selected (like radio buttons).
export function Seg({ options, value, onChange, label, style }) {
  return (
    <div className="seg" role="group" aria-label={label} style={style}>
      {options.map(([v, text]) => (
        <button key={v} type="button" className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}
