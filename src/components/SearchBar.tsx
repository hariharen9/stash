import type { RefObject } from "react";

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement>;
  value: string;
  onChange: (value: string) => void;
}

/** Instant search input focused with "/". */
export function SearchBar({ inputRef, value, onChange }: SearchBarProps) {
  return (
    <input
      ref={inputRef}
      id="q"
      className="search"
      type="search"
      placeholder="Search everything…  ( / )"
      autoComplete="off"
      aria-label="Search"
      value={value}
      onChange={(ev) => onChange(ev.target.value)}
    />
  );
}
