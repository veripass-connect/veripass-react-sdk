import React, { useEffect, useMemo, useState } from 'react';
import { Box, Slider } from '@mui/material';
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import PasswordOutlinedIcon from '@mui/icons-material/PasswordOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import {
  PeopleButton,
  PeopleDialog,
  PeopleSwitchRow,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import {
  CHARACTER_LIMITS,
  GENERATOR_MODES,
  WORD_LIMITS,
  generatePassword,
  generatePhrase,
  generatedBitsOf,
} from '@/utils/vault-crypto';

import {
  VAULT_MONOSPACE,
  VaultIconButton,
  VaultStrength,
  VaultText,
  useVaultClipboard,
} from '../../shared/elements/VeripassVaultElements.component';

const INITIAL_OPTIONS = Object.freeze({ uppercase: true, digits: true, symbols: true, avoidLookalikes: false });

/** The level the meter shows for what was generated: from its bits, since the generator knows them. */
const levelOfBits = (bits) => (bits >= 56 ? 4 : bits >= 36 ? 3 : bits >= 28 ? 2 : 1);

/** What the generator makes with its settings, renewed on «Generar otra». */
export function useVaultGenerator({ locale = 'en' } = {}) {
  const [mode, setMode] = useState(GENERATOR_MODES.characters);
  const [length, setLength] = useState(CHARACTER_LIMITS.initial);
  const [count, setCount] = useState(WORD_LIMITS.initial);
  const [options, setOptions] = useState(INITIAL_OPTIONS);
  const [turn, setTurn] = useState(0);

  const value = useMemo(
    () =>
      mode === GENERATOR_MODES.words
        ? generatePhrase({ count, locale, uppercase: options.uppercase, digits: options.digits, symbols: options.symbols })
        : generatePassword({ length, ...options }),
    [mode, length, count, options, locale, turn],
  );
  const bits = generatedBitsOf({ mode, length, count, locale, ...options });

  return {
    mode,
    setMode,
    length,
    setLength,
    count,
    setCount,
    options,
    setOption: (key, isOn) => setOptions((current) => ({ ...current, [key]: isOn })),
    value,
    bits,
    level: levelOfBits(bits),
    again: () => setTurn((current) => current + 1),
  };
}

/**
 * The password generator: characters or words, made on this device with an unbiased random source.
 * «Usar esta» hands the value to the field that opened it.
 */
export const VeripassVaultGenerator = ({ isOpen, copy, colors, locale, onClose, onUse }) => {
  const generator = useVaultGenerator({ locale });
  const copyText = useVaultClipboard();
  const isWords = generator.mode === GENERATOR_MODES.words;

  useEffect(() => {
    if (isOpen) {
      generator.again();
    }
  }, [isOpen]);

  const toggles = [
    { key: 'uppercase', title: copy.generator.uppercase },
    { key: 'digits', title: copy.generator.digits },
    { key: 'symbols', title: copy.generator.symbols },
    { key: 'avoidLookalikes', title: copy.generator.lookalikes, reason: isWords ? copy.generator.lookalikesReason : '' },
  ];

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.generator.title}
      icon={PasswordOutlinedIcon}
      width={520}
      bodyHeight={560}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton kind="main" colors={colors} onClick={() => onUse(generator.value)}>
            {copy.generator.use}
          </PeopleButton>
        </>
      }
    >
      <PeopleTabs
        label={copy.generator.title}
        idPrefix="veripass-vault-generator"
        colors={colors}
        current={generator.mode}
        onChange={generator.setMode}
        tabs={Object.values(GENERATOR_MODES).map((key) => ({ key, label: copy.generator.tabs[key] }))}
      />
      <Box
        role="tabpanel"
        id={`veripass-vault-generator-panel-${generator.mode}`}
        aria-labelledby={`veripass-vault-generator-tab-${generator.mode}`}
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto' }}
      >
        <Box
          className="veripass-d-flex veripass-align-items-center"
          sx={{ gap: '6px', padding: '10px 12px', borderRadius: '8px', backgroundColor: colors.subtle }}
        >
          <Box
            component="output"
            aria-live="polite"
            sx={{
              flex: 1,
              minWidth: 0,
              fontFamily: VAULT_MONOSPACE,
              fontSize: 16,
              lineHeight: '24px',
              color: colors.ink,
              overflowWrap: 'anywhere',
            }}
          >
            {generator.value}
          </Box>
          <VaultIconButton
            icon={AutorenewOutlinedIcon}
            label={copy.generator.again}
            tone="quiet"
            size={30}
            colors={colors}
            onClick={generator.again}
          />
          <VaultIconButton
            icon={ContentCopyOutlinedIcon}
            label={copy.common.copy}
            tone="quiet"
            size={30}
            colors={colors}
            onClick={() => copyText(generator.value)}
          />
        </Box>
        <VaultStrength
          level={generator.level}
          label={copy.phrase.levels[generator.level]}
          hint={copy.generator.local}
          ariaLabel={copy.phrase.meter}
          colors={colors}
        />
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '4px' }}>
          <Box className="veripass-d-flex" sx={{ justifyContent: 'space-between', fontSize: 14, lineHeight: '20px' }}>
            <Box component="span" id="veripass-vault-generator-length" sx={{ fontWeight: 600, color: colors.ink }}>
              {copy.generator.length}
            </Box>
            <Box component="span" sx={{ color: colors.soft }}>
              {isWords
                ? fill(copy.generator.words, { count: generator.count })
                : fill(copy.generator.characters, { count: generator.length })}
            </Box>
          </Box>
          <Slider
            aria-labelledby="veripass-vault-generator-length"
            value={isWords ? generator.count : generator.length}
            min={isWords ? WORD_LIMITS.min : CHARACTER_LIMITS.min}
            max={isWords ? WORD_LIMITS.max : CHARACTER_LIMITS.max}
            step={1}
            onChange={(event, value) => (isWords ? generator.setCount(value) : generator.setLength(value))}
            sx={{ color: colors.accent }}
          />
        </Box>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
          {toggles.map((toggle) => (
            <PeopleSwitchRow
              key={toggle.key}
              title={toggle.title}
              summary={toggle.reason || ''}
              isOn={toggle.reason ? false : generator.options[toggle.key]}
              reason={toggle.reason}
              colors={colors}
              onChange={(isOn) => generator.setOption(toggle.key, isOn)}
            />
          ))}
        </Box>
        <VaultText colors={colors} size={13}>
          {copy.generator.local}
        </VaultText>
      </Box>
    </PeopleDialog>
  );
};
