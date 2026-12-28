import React, { useRef } from 'react';
import { Box } from '@mui/material';

import { fill } from '../access.copy';
import { lookOf } from '@constants/compact-look';

const LENGTH = 6;
const onlyDigits = (text) => String(text || '').replace(/\D/g, '');

/**
 * The six boxes of a code. The value is one string kept by the parent. Typing moves forward,
 * backspace moves back, and a pasted or autofilled code fills every box at once.
 *
 * @component
 * @param {Object} props
 * @param {string} props.value The digits typed so far.
 * @param {function(string): void} props.onChange Called with the new digits.
 * @param {function(string): void} [props.onComplete] Called once the six digits are there.
 * @param {boolean} [props.hasError] Draws the boxes as wrong.
 * @param {boolean} [props.disabled] Stops typing while a request is out. The boxes keep the focus.
 * @param {boolean} [props.autoFocus]
 */
export const VeripassAccessCodeInput = ({
  value = '',
  onChange,
  onComplete = null,
  hasError = false,
  disabled = false,
  autoFocus = false,
  colors,
  copy,
  describedBy = undefined,
}) => {
  const boxes = useRef([]);
  const digits = onlyDigits(value).slice(0, LENGTH);

  const focusBox = (index) => boxes.current[Math.max(0, Math.min(LENGTH - 1, index))]?.focus();

  const commit = (next) => {
    const cleaned = onlyDigits(next).slice(0, LENGTH);

    onChange(cleaned);

    if (cleaned.length === LENGTH && onComplete) {
      onComplete(cleaned);
    }

    return cleaned;
  };

  const handleChange = (index) => (event) => {
    const typed = onlyDigits(event.target.value);

    if (!typed) {
      commit(digits.slice(0, index) + digits.slice(index + 1));
      return;
    }

    // More than one digit in a box is a paste or an autofill: it replaces from this box on.
    const cleaned = commit(digits.slice(0, index) + typed + (typed.length === 1 ? digits.slice(index + 1) : ''));

    focusBox(Math.min(index + typed.length, cleaned.length));
  };

  const handleKeyDown = (index) => (event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      commit(digits.slice(0, index - 1) + digits.slice(index));
      focusBox(index - 1);
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusBox(index - 1);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (event) => {
    const pasted = onlyDigits(event.clipboardData?.getData('text'));

    if (!pasted) {
      return;
    }

    event.preventDefault();
    focusBox(commit(pasted).length);
  };

  return (
    <Box
      role="group"
      aria-label={copy.common.codeLabel}
      aria-describedby={describedBy}
      className="veripass-d-flex"
      sx={{ gap: '8px' }}
      onPaste={handlePaste}
    >
      {Array.from({ length: LENGTH }, (unused, index) => (
        <Box
          key={index}
          component="input"
          ref={(node) => {
            boxes.current[index] = node;
          }}
          value={digits[index] || ''}
          onChange={handleChange(index)}
          onKeyDown={handleKeyDown(index)}
          onFocus={(event) => event.target.select()}
          aria-label={fill(copy.common.digit, { position: index + 1 })}
          aria-invalid={hasError || undefined}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          data-veripass-focus={autoFocus && index === 0 ? 'true' : undefined}
          readOnly={disabled}
          aria-disabled={disabled || undefined}
          sx={{
            flex: 1,
            minWidth: 0,
            height: lookOf('code', '56px'),
            boxSizing: 'border-box',
            border: `1px solid ${hasError ? colors.dangerLine : colors.line}`,
            borderRadius: '8px',
            textAlign: 'center',
            font: 'inherit',
            fontSize: lookOf('code-text', '24px'),
            fontWeight: lookOf('strong', 600),
            color: colors.ink,
            backgroundColor: colors.surface,
            '&:focus': { outline: 'none', borderWidth: '2px', borderColor: hasError ? colors.dangerLine : colors.accent },
            '&[aria-disabled="true"]': { backgroundColor: colors.subtle, color: colors.soft },
          }}
        />
      ))}
    </Box>
  );
};
