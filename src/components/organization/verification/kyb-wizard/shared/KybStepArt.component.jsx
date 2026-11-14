import React from 'react';
import styled from 'styled-components';
import {
  ApartmentOutlined,
  PlaceOutlined,
  StorefrontOutlined,
  BadgeOutlined,
  GroupsOutlined,
  DescriptionOutlined,
  FactCheckOutlined,
  VerifiedOutlined,
} from '@mui/icons-material';

const ICONS = {
  company: ApartmentOutlined,
  location: PlaceOutlined,
  activity: StorefrontOutlined,
  representative: BadgeOutlined,
  owners: GroupsOutlined,
  documents: DescriptionOutlined,
  review: FactCheckOutlined,
  result: VerifiedOutlined,
};

const Circle = styled.figure`
  flex-shrink: 0;
  margin: 0;
  width: ${(props) => props.$size}px;
  height: ${(props) => props.$size}px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${(props) => `${props.$tint}10`};
`;

/** A flat tinted circle with the step's glyph, in the brand tint. Decorative. */
export const KybStepArt = ({ step = 'company', tint = '#3A2E4F', size = 72 }) => {
  const Icon = ICONS[step] || ICONS.company;

  return (
    <Circle $tint={tint} $size={size} aria-hidden="true">
      <Icon sx={{ fontSize: Math.round(size * 0.4), color: tint }} />
    </Circle>
  );
};
