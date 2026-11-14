import React from 'react';
import { Tooltip } from '@mui/material';
import { HelpOutlineOutlined } from '@mui/icons-material';
import { FieldRoot, WhyText, HelpTrigger } from '../kyb-wizard.styles';

/**
 * Wraps one input: a short "why we ask" line always visible; the fuller help opens as a tooltip on its icon (hover or
 * focus), so it never changes the layout.
 */
export const KybField = ({ why, help, whyLabel, children, id }) => (
  <FieldRoot>
    {children}
    {why && (
      <WhyText id={id ? `${id}-why` : undefined}>
        {help ? (
          <Tooltip title={help} placement="top-start" arrow enterDelay={150}>
            <HelpTrigger $interactive tabIndex={-1} aria-label={help}>
              <HelpOutlineOutlined sx={{ fontSize: '0.9rem' }} />
            </HelpTrigger>
          </Tooltip>
        ) : (
          <HelpTrigger aria-hidden="true">
            <HelpOutlineOutlined sx={{ fontSize: '0.9rem' }} />
          </HelpTrigger>
        )}
        <span>
          {whyLabel && <strong>{whyLabel}: </strong>}
          {why}
        </span>
      </WhyText>
    )}
  </FieldRoot>
);
