import type { ReactNode } from "react";

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  children?: ReactNode;
  className?: string;
};

/**
 * A label and a control. `children` is used for selects, textareas and
 * composite controls; otherwise a plain input is rendered.
 */
export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required,
  hint,
  children,
  className,
}: FieldProps) {
  return (
    <div className={className ? `admin-field ${className}` : "admin-field"}>
      <label className="admin-field__label" htmlFor={name}>
        {label}
      </label>
      {children ?? (
        <input
          className="admin-field__input"
          id={name}
          name={name}
          type={type}
          defaultValue={defaultValue}
          placeholder={placeholder}
          required={required}
        />
      )}
      {hint ? <span className="admin-field__hint">{hint}</span> : null}
    </div>
  );
}
