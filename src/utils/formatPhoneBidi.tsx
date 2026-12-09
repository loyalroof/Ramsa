import React from 'react';

const PHONE_SPLIT_REGEX = /(\+?\d[\d\s\-()]{5,}\d)/g;
const IS_PHONE_REGEX = /^\+?\d[\d\s\-()]{5,}\d$/;

/**
 * Wraps only telephone number segments inside `<span dir="ltr">` so phone numbers
 * (such as `+971 50 614 2280`) always render strictly left-to-right even inside
 * Arabic right-to-left copy, while preserving RTL flow for all surrounding text.
 */
export function renderTextWithLtrPhones(text: string): React.ReactNode {
  if (!text) return text;
  const parts = text.split(PHONE_SPLIT_REGEX);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (!part) return null;
    if (IS_PHONE_REGEX.test(part)) {
      return (
        <span key={idx} dir="ltr" className="inline-block tabular-nums">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
